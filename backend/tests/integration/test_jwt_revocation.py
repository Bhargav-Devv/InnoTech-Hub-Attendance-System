"""Integration tests for JWT revocation."""

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timezone

from app.main import app
from app.models.user import User
from app.core.security import hash_password, create_access_token
from app.services.jwt_revocation_service import JWTRevocationService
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
async def test_revoke_user_sessions(test_db: AsyncSession, override_get_db):
    """Test that administrator can revoke user sessions."""
    # Create admin and member users
    admin = User(
        full_name="Admin User",
        email="jwt_admin@test.com",
        password_hash=hash_password("admin_pass"),
        role="admin"
    )
    member = User(
        full_name="Member User",
        email="jwt_member@test.com",
        password_hash=hash_password("member_pass"),
        role="member"
    )
    test_db.add_all([admin, member])
    await test_db.commit()
    
    # Revoke member's sessions
    revocation_service = JWTRevocationService(test_db)
    await revocation_service.revoke_user_sessions(str(member.id), str(admin.id))
    
    # Verify member is in revoked list
    revoked_users = revocation_service.get_revoked_users()
    assert str(member.id) in revoked_users


@pytest.mark.asyncio
async def test_revoked_token_is_rejected(test_db: AsyncSession, override_get_db):
    """Test that revoked tokens are rejected during authentication."""
    # Create member user
    member = User(
        full_name="Member User",
        email="jwt_revoke_test@test.com",
        password_hash=hash_password("member_pass"),
        role="member"
    )
    test_db.add(member)
    await test_db.commit()
    
    # Create token before revocation
    old_token = create_access_token(data={"sub": str(member.id)})
    
    # Revoke sessions
    revocation_service = JWTRevocationService(test_db)
    await revocation_service.revoke_user_sessions(str(member.id), "admin_id")
    
    # Try to use old token
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/me",
            headers={"Authorization": f"Bearer {old_token}"}
        )
    
    assert response.status_code == 401
    assert "revoked" in response.json()["detail"].lower()


@pytest.mark.asyncio
async def test_new_token_after_revocation_works(test_db: AsyncSession, override_get_db):
    """Test that new tokens work after revocation."""
    # Create member user
    member = User(
        full_name="Member User",
        email="jwt_new_token@test.com",
        password_hash=hash_password("member_pass"),
        role="member"
    )
    test_db.add(member)
    await test_db.commit()
    
    # Create and revoke old token
    old_token = create_access_token(data={"sub": str(member.id)})
    revocation_service = JWTRevocationService(test_db)
    await revocation_service.revoke_user_sessions(str(member.id), "admin_id")
    
    # Login to get new token
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        login_response = await client.post(
            "/auth/login",
            json={
                "email": "jwt_new_token@test.com",
                "password": "member_pass"
            }
        )
    
    assert login_response.status_code == 200
    new_token = login_response.json()["access_token"]
    
    # New token should work
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        me_response = await client.get(
            "/me",
            headers={"Authorization": f"Bearer {new_token}"}
        )
    
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "jwt_new_token@test.com"


@pytest.mark.asyncio
async def test_revocation_is_user_specific(test_db: AsyncSession, override_get_db):
    """Test that revocation only affects the targeted user."""
    # Create two member users
    member1 = User(
        full_name="Member 1",
        email="jwt_member1@test.com",
        password_hash=hash_password("pass1"),
        role="member"
    )
    member2 = User(
        full_name="Member 2",
        email="jwt_member2@test.com",
        password_hash=hash_password("pass2"),
        role="member"
    )
    test_db.add_all([member1, member2])
    await test_db.commit()
    
    # Create tokens for both
    token1 = create_access_token(data={"sub": str(member1.id)})
    token2 = create_access_token(data={"sub": str(member2.id)})
    
    # Revoke only member1's sessions
    revocation_service = JWTRevocationService(test_db)
    await revocation_service.revoke_user_sessions(str(member1.id), "admin_id")
    
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Member1's token should be rejected
        response1 = await client.get(
            "/me",
            headers={"Authorization": f"Bearer {token1}"}
        )
        assert response1.status_code == 401
        
        # Member2's token should still work
        response2 = await client.get(
            "/me",
            headers={"Authorization": f"Bearer {token2}"}
        )
        assert response2.status_code == 200
        assert response2.json()["email"] == "jwt_member2@test.com"


@pytest.mark.asyncio
async def test_clear_revocation(test_db: AsyncSession, override_get_db):
    """Test clearing revocation for a user."""
    # Create member user
    member = User(
        full_name="Member User",
        email="jwt_clear@test.com",
        password_hash=hash_password("member_pass"),
        role="member"
    )
    test_db.add(member)
    await test_db.commit()
    
    # Revoke and then clear
    revocation_service = JWTRevocationService(test_db)
    await revocation_service.revoke_user_sessions(str(member.id), "admin_id")
    
    assert str(member.id) in revocation_service.get_revoked_users()
    
    revocation_service.clear_revocation(str(member.id))
    
    assert str(member.id) not in revocation_service.get_revoked_users()


@pytest.mark.asyncio
async def test_revoke_nonexistent_user_raises_error(test_db: AsyncSession, override_get_db):
    """Test that revoking sessions for nonexistent user raises error."""
    revocation_service = JWTRevocationService(test_db)
    
    with pytest.raises(ValueError, match="not found"):
        await revocation_service.revoke_user_sessions(
            "00000000-0000-0000-0000-000000000000",
            "admin_id"
        )


@pytest.fixture(autouse=True)
async def cleanup_revocations():
    """Clean up revocations after each test."""
    yield
    JWTRevocationService.clear_all_revocations()
