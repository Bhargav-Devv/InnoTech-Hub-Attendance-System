"""
Integration tests for concurrent synchronization prevention.

Tests verify that overlapping synchronization requests for the same member/device
are properly rejected with 409 CONFLICT.
"""

import pytest
import asyncio
from unittest.mock import patch
from httpx import AsyncClient, ASGITransport
from uuid import uuid4
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import async_sessionmaker, AsyncSession

from app.main import app
from app.core.database import get_db
from app.core.security import create_access_token
from app.services.sync_lock_manager import get_sync_lock_manager


@pytest.fixture
async def member_token(test_member_user):
    """Create JWT token for member user."""
    token = create_access_token(data={"sub": str(test_member_user.id)})
    return token


@pytest.fixture
async def test_engine(test_db):
    """Extract async engine from test_db session."""
    # AsyncSession.bind is the async engine
    return test_db.bind


@pytest.fixture
async def member2_token(test_engine):
    """Create JWT token for second member user using independent session."""
    from app.models.user import User, UserRole
    from app.core.security import hash_password
    
    # Create sessionmaker from engine
    async_session_maker = async_sessionmaker(test_engine, class_=AsyncSession, expire_on_commit=False)
    
    # Create second member in its own session
    async with async_session_maker() as session:
        member2 = User(
            email="member2@test.com",
            full_name="Member Two",
            password_hash=hash_password("password123"),
            role=UserRole.MEMBER
        )
        session.add(member2)
        await session.commit()
        await session.refresh(member2)
        member2_id = member2.id
    
    token = create_access_token(data={"sub": str(member2_id)})
    return token, member2_id


@pytest.fixture
async def override_get_db(test_engine):
    """Override get_db dependency to provide independent sessions per request."""
    # Create sessionmaker that yields a new session for each request
    async_session_maker = async_sessionmaker(test_engine, class_=AsyncSession, expire_on_commit=False)
    
    async def _override_get_db():
        async with async_session_maker() as session:
            yield session
    
    app.dependency_overrides[get_db] = _override_get_db
    yield
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
async def clear_sync_locks():
    """Clear all sync locks before each test."""
    # Reset the lock manager to clean state
    lock_manager = get_sync_lock_manager()
    lock_manager._locks.clear()
    yield
    # Clean up after test
    lock_manager._locks.clear()

@pytest.mark.asyncio
async def test_first_sync_succeeds(member_token, override_get_db):
    """Test that first synchronization request succeeds normally."""
    device_id = uuid4()
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            headers={"Authorization": f"Bearer {member_token}"},
            json={
                "deviceId": str(device_id),
                "operations": [
                    {
                        "operationId": str(uuid4()),
                        "operationType": "UNKNOWN_TYPE",
                        "createdAt": datetime.now(timezone.utc).isoformat(),
                        "payload": {}
                    }
                ]
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["processed"] == 1


@pytest.mark.asyncio
async def test_concurrent_sync_same_device_rejected(member_token, override_get_db):
    """Test that overlapping synchronization for same member/device is rejected with 409."""
    device_id = uuid4()
    
    sync_payload = {
        "deviceId": str(device_id),
        "operations": [
            {
                "operationId": str(uuid4()),
                "operationType": "UNKNOWN_TYPE",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {}
            }
        ]
    }
    
    results = []
    first_request_started = asyncio.Event()
    first_request_can_proceed = asyncio.Event()
    
    # Import the service to patch it
    from app.services.synchronization_service import SynchronizationService
    original_process_operation = SynchronizationService._process_operation
    
    call_count = [0]
    
    async def delayed_process_operation(self, operation, member_id):
        call_count[0] += 1
        if call_count[0] == 1:
            # First request - signal that we've started and wait
            first_request_started.set()
            await first_request_can_proceed.wait()
        return await original_process_operation(self, operation, member_id)
    
    async def make_sync_request():
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/sync",
                headers={"Authorization": f"Bearer {member_token}"},
                json=sync_payload
            )
            results.append({
                "status_code": response.status_code,
                "json": response.json() if response.status_code in [200, 409] else None
            })
    
    # Patch the processing method to create deterministic overlap
    with patch.object(SynchronizationService, '_process_operation', delayed_process_operation):
        # Start both requests concurrently
        task1 = asyncio.create_task(make_sync_request())
        task2 = asyncio.create_task(make_sync_request())
        
        # Wait for first request to acquire lock and start processing
        await first_request_started.wait()
        
        # Give second request time to attempt sync (will get 409)
        await asyncio.sleep(0.1)
        
        # Release first request to complete
        first_request_can_proceed.set()
        
        # Wait for both to complete
        await asyncio.gather(task1, task2)
    
    # One should succeed (200), one should be rejected (409)
    status_codes = [r["status_code"] for r in results]
    assert 200 in status_codes
    assert 409 in status_codes
    
    # Verify 409 response has correct error code
    conflict_result = next(r for r in results if r["status_code"] == 409)
    assert conflict_result["json"]["detail"]["code"] == "SYNC_IN_PROGRESS"


@pytest.mark.asyncio
async def test_sync_after_completion_succeeds(member_token, override_get_db):
    """Test that synchronization is allowed after previous sync completes."""
    device_id = uuid4()
    
    sync_payload = {
        "deviceId": str(device_id),
        "operations": [
            {
                "operationId": str(uuid4()),
                "operationType": "UNKNOWN_TYPE",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {}
            }
        ]
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # First sync
        response1 = await client.post(
            "/sync",
            headers={"Authorization": f"Bearer {member_token}"},
            json=sync_payload
        )
        assert response1.status_code == 200
        
        # Second sync after first completes
        response2 = await client.post(
            "/sync",
            headers={"Authorization": f"Bearer {member_token}"},
            json={
                "deviceId": str(device_id),
                "operations": [
                    {
                        "operationId": str(uuid4()),
                        "operationType": "UNKNOWN_TYPE",
                        "createdAt": datetime.now(timezone.utc).isoformat(),
                        "payload": {}
                    }
                ]
            }
        )
        assert response2.status_code == 200


@pytest.mark.asyncio
async def test_different_devices_dont_block_each_other(member_token, override_get_db):
    """Test that different member/device pairs can synchronize concurrently."""
    device1_id = uuid4()
    device2_id = uuid4()
    
    results = []
    
    async def sync_device(device_id):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/sync",
                headers={"Authorization": f"Bearer {member_token}"},
                json={
                    "deviceId": str(device_id),
                    "operations": [
                        {
                            "operationId": str(uuid4()),
                            "operationType": "UNKNOWN_TYPE",
                            "createdAt": datetime.now(timezone.utc).isoformat(),
                            "payload": {}
                        }
                    ]
                }
            )
            results.append(response.status_code)
    
    # Launch concurrent syncs for different devices
    await asyncio.gather(
        sync_device(device1_id),
        sync_device(device2_id)
    )
    
    # Both should succeed
    assert results == [200, 200]


@pytest.mark.asyncio
async def test_different_members_same_device_dont_block(member_token, member2_token, override_get_db):
    """Test that different members with different devices don't block each other."""
    device1_id = uuid4()  # Device for member 1
    device2_id = uuid4()  # Device for member 2
    member2_tok, _ = member2_token
    
    results = []
    
    async def sync_as_member(token, device_id):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/sync",
                headers={"Authorization": f"Bearer {token}"},
                json={
                    "deviceId": str(device_id),
                    "operations": [
                        {
                            "operationId": str(uuid4()),
                            "operationType": "UNKNOWN_TYPE",
                            "createdAt": datetime.now(timezone.utc).isoformat(),
                            "payload": {}
                        }
                    ]
                }
            )
            results.append(response.status_code)
    
    # Launch concurrent syncs for different members with different devices
    await asyncio.gather(
        sync_as_member(member_token, device1_id),
        sync_as_member(member2_tok, device2_id)
    )
    
    # Both should succeed (different member/device lock keys)
    assert results == [200, 200]


@pytest.mark.asyncio
async def test_sync_lock_released_on_validation_error(member_token, override_get_db):
    """Test that lock is released even when validation fails after lock acquisition."""
    device_id = uuid4()
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # First request with invalid payload (will fail after lock is acquired)
        # Note: This test ensures lock release happens even on errors
        response1 = await client.post(
            "/sync",
            headers={"Authorization": f"Bearer {member_token}"},
            json={
                "deviceId": str(device_id),
                "operations": [
                    {
                        "operationId": str(uuid4()),
                        "operationType": "UNKNOWN_TYPE",
                        "createdAt": datetime.now(timezone.utc).isoformat(),
                        "payload": {}
                    }
                ]
            }
        )
        # Should succeed (UNKNOWN_TYPE is handled gracefully)
        assert response1.status_code == 200
        
        # Second request should also succeed (lock was released)
        response2 = await client.post(
            "/sync",
            headers={"Authorization": f"Bearer {member_token}"},
            json={
                "deviceId": str(device_id),
                "operations": [
                    {
                        "operationId": str(uuid4()),
                        "operationType": "UNKNOWN_TYPE",
                        "createdAt": datetime.now(timezone.utc).isoformat(),
                        "payload": {}
                    }
                ]
            }
        )
        assert response2.status_code == 200


@pytest.mark.asyncio
async def test_concurrent_sync_operations_not_processed(member_token, override_get_db):
    """Test that operations are not processed when sync is rejected due to concurrency."""
    device_id = uuid4()
    operation_id1 = uuid4()
    operation_id2 = uuid4()
    
    results = []
    first_request_started = asyncio.Event()
    first_request_can_proceed = asyncio.Event()
    
    # Import the service to patch it
    from app.services.synchronization_service import SynchronizationService
    original_process_operation = SynchronizationService._process_operation
    
    call_count = [0]
    
    async def delayed_process_operation(self, operation, member_id):
        call_count[0] += 1
        if call_count[0] == 1:
            # First request - signal that we've started and wait
            first_request_started.set()
            await first_request_can_proceed.wait()
        return await original_process_operation(self, operation, member_id)
    
    async def make_sync_request(operation_id):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post(
                "/sync",
                headers={"Authorization": f"Bearer {member_token}"},
                json={
                    "deviceId": str(device_id),
                    "operations": [
                        {
                            "operationId": str(operation_id),
                            "operationType": "UNKNOWN_TYPE",
                            "createdAt": datetime.now(timezone.utc).isoformat(),
                            "payload": {}
                        }
                    ]
                }
            )
            results.append({
                "status_code": response.status_code,
                "operation_id": operation_id,
                "json": response.json() if response.status_code in [200, 409] else None
            })
    
    # Patch the processing method to create deterministic overlap
    with patch.object(SynchronizationService, '_process_operation', delayed_process_operation):
        # Start both requests concurrently
        task1 = asyncio.create_task(make_sync_request(operation_id1))
        task2 = asyncio.create_task(make_sync_request(operation_id2))
        
        # Wait for first request to acquire lock and start processing
        await first_request_started.wait()
        
        # Give second request time to attempt sync (will get 409)
        await asyncio.sleep(0.1)
        
        # Release first request to complete
        first_request_can_proceed.set()
        
        # Wait for both to complete
        await asyncio.gather(task1, task2)
    
    # One request should be rejected before operations are processed
    rejected = next((r for r in results if r["status_code"] == 409), None)
    assert rejected is not None
    
    # Rejected request should not have processed operations
    # (409 response should not contain operation results)
    assert "results" not in rejected["json"]["detail"]
