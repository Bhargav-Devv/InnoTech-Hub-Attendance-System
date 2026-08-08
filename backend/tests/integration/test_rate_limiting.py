"""Integration tests for login rate limiting."""

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timedelta, timezone

from app.main import app
from app.models.user import User
from app.core.security import hash_password
from app.core.database import get_db


@pytest.fixture
async def override_get_db(test_db):
    """Override get_db dependency to use test database."""
    async def _override_get_db():
        yield test_db
    
    app.dependency_overrides[get_db] = _override_get_db
    yield
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_successful_login_resets_failed_attempts(test_db: AsyncSession, override_get_db):
    """Test that successful login resets failed attempt counter."""
    # Create test user
    user = User(
        full_name="Test User",
        email="ratelimit_test1@test.com",
        password_hash=hash_password("correct_password"),
        role="member",
        failed_login_attempts=3  # Pre-set failed attempts
    )
    test_db.add(user)
    await test_db.commit()
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Successful login should reset counter
        response = await client.post(
            "/auth/login",
            json={
                "email": "ratelimit_test1@test.com",
                "password": "correct_password"
            }
        )
    
    assert response.status_code == 200
    assert "access_token" in response.json()
    
    # Verify failed attempts reset
    await test_db.refresh(user)
    assert user.failed_login_attempts == 0
    assert user.locked_until is None


@pytest.mark.asyncio
async def test_failed_login_increments_counter(test_db: AsyncSession, override_get_db):
    """Test that failed login increments failed attempt counter."""
    # Create test user
    user = User(
        full_name="Test User",
        email="ratelimit_test2@test.com",
        password_hash=hash_password("correct_password"),
        role="member"
    )
    test_db.add(user)
    await test_db.commit()
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Failed login
        response = await client.post(
            "/auth/login",
            json={
                "email": "ratelimit_test2@test.com",
                "password": "wrong_password"
            }
        )
    
    assert response.status_code == 401
    
    # Verify failed attempts incremented
    await test_db.refresh(user)
    assert user.failed_login_attempts == 1
    assert user.last_failed_login is not None


@pytest.mark.asyncio
async def test_account_locks_after_max_attempts(test_db: AsyncSession, override_get_db):
    """Test that account locks after 5 failed attempts."""
    # Create test user
    user = User(
        full_name="Test User",
        email="ratelimit_test3@test.com",
        password_hash=hash_password("correct_password"),
        role="member"
    )
    test_db.add(user)
    await test_db.commit()
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Make 5 failed login attempts
        for i in range(5):
            response = await client.post(
                "/auth/login",
                json={
                    "email": "ratelimit_test3@test.com",
                    "password": "wrong_password"
                }
            )
            
            if i < 4:
                assert response.status_code == 401
            else:
                # 5th attempt should lock account
                assert response.status_code == 423
                assert response.json()["detail"]["code"] == "ACCOUNT_LOCKED"
    
    # Verify account is locked
    await test_db.refresh(user)
    assert user.failed_login_attempts == 5
    assert user.locked_until is not None
    assert user.is_locked()


@pytest.mark.asyncio
async def test_locked_account_rejects_correct_password(test_db: AsyncSession, override_get_db):
    """Test that locked account rejects even correct password."""
    # Create locked user
    user = User(
        full_name="Test User",
        email="ratelimit_test4@test.com",
        password_hash=hash_password("correct_password"),
        role="member",
        failed_login_attempts=5,
        locked_until=datetime.now(timezone.utc) + timedelta(minutes=15)
    )
    test_db.add(user)
    await test_db.commit()
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Try login with correct password
        response = await client.post(
            "/auth/login",
            json={
                "email": "ratelimit_test4@test.com",
                "password": "correct_password"
            }
        )
    
    assert response.status_code == 423
    assert response.json()["detail"]["code"] == "ACCOUNT_LOCKED"


@pytest.mark.asyncio
async def test_account_unlocks_after_timeout(test_db: AsyncSession, override_get_db):
    """Test that account automatically unlocks after lockout period."""
    # Create user locked in the past
    past_time = datetime.now(timezone.utc) - timedelta(minutes=1)
    user = User(
        full_name="Test User",
        email="ratelimit_test5@test.com",
        password_hash=hash_password("correct_password"),
        role="member",
        failed_login_attempts=5,
        locked_until=past_time  # Locked until 1 minute ago
    )
    test_db.add(user)
    await test_db.commit()
    
    # Verify account is not locked (lockout expired)
    assert not user.is_locked()
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Should be able to login
        response = await client.post(
            "/auth/login",
            json={
                "email": "ratelimit_test5@test.com",
                "password": "correct_password"
            }
        )
    
    assert response.status_code == 200
    assert "access_token" in response.json()
    
    # Verify counter reset
    await test_db.refresh(user)
    assert user.failed_login_attempts == 0


@pytest.mark.asyncio
async def test_administrator_can_unlock_account(test_db: AsyncSession, override_get_db):
    """Test that administrators can manually unlock accounts."""
    from app.services.rate_limiting_service import RateLimitingService
    
    # Create locked user
    user = User(
        full_name="Locked User",
        email="ratelimit_test6@test.com",
        password_hash=hash_password("correct_password"),
        role="member",
        failed_login_attempts=5,
        locked_until=datetime.now(timezone.utc) + timedelta(minutes=15)
    )
    test_db.add(user)
    await test_db.commit()
    
    assert user.is_locked()
    
    # Administrator unlocks account
    rate_limiter = RateLimitingService(test_db)
    await rate_limiter.unlock_account(str(user.id))
    
    # Verify account unlocked
    await test_db.refresh(user)
    assert not user.is_locked()
    assert user.failed_login_attempts == 0
    assert user.locked_until is None


@pytest.mark.asyncio
async def test_rate_limiting_is_user_specific(test_db: AsyncSession, override_get_db):
    """Test that rate limiting is per-user, not global."""
    # Create two users
    user1 = User(
        full_name="User 1",
        email="ratelimit_test7@test.com",
        password_hash=hash_password("password1"),
        role="member"
    )
    user2 = User(
        full_name="User 2",
        email="ratelimit_test8@test.com",
        password_hash=hash_password("password2"),
        role="member"
    )
    test_db.add_all([user1, user2])
    await test_db.commit()
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Lock user1 with failed attempts
        for _ in range(5):
            await client.post(
                "/auth/login",
                json={
                    "email": "ratelimit_test7@test.com",
                    "password": "wrong_password"
                }
            )
        
        # User2 should still be able to login
        response = await client.post(
            "/auth/login",
            json={
                "email": "ratelimit_test8@test.com",
                "password": "password2"
            }
        )
    
    assert response.status_code == 200
    assert "access_token" in response.json()
    
    # Verify user1 is locked but user2 is not
    await test_db.refresh(user1)
    await test_db.refresh(user2)
    assert user1.is_locked()
    assert not user2.is_locked()
