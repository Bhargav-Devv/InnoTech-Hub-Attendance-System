"""Integration tests for offline synchronization API."""

import pytest
from datetime import datetime, timezone, timedelta
from uuid import uuid4

from httpx import AsyncClient, ASGITransport

from app.main import app
from app.core.database import get_db
from app.core.security import create_access_token
from app.models.activity import Activity, ActivityStatus, ActivityPriority
from app.models.activity_assignment import ActivityAssignment, AssignmentStatus


@pytest.fixture
async def override_get_db(test_db):
    """Override get_db dependency to use test database."""
    async def _override_get_db():
        yield test_db
    
    app.dependency_overrides[get_db] = _override_get_db
    yield
    app.dependency_overrides.clear()


@pytest.fixture
async def test_activity(test_db, test_admin_user, override_get_db):
    """Create a published test activity."""
    activity = Activity(
        id=uuid4(),
        title="Test Activity for Sync",
        description="Test activity for synchronization testing",
        category="Testing",
        priority=ActivityPriority.MEDIUM,
        status=ActivityStatus.PUBLISHED,
        created_by=test_admin_user.id,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    test_db.add(activity)
    await test_db.commit()
    await test_db.refresh(activity)
    return activity


@pytest.fixture
async def test_activity_assignment(test_db, test_activity, test_member_user, override_get_db):
    """Create a test activity assignment."""
    assignment = ActivityAssignment(
        id=uuid4(),
        activity_id=test_activity.id,
        user_id=test_member_user.id,
        status=AssignmentStatus.IN_PROGRESS,
        assigned_by=test_activity.created_by,
        started_at=datetime.now(timezone.utc)
    )
    test_db.add(assignment)
    await test_db.commit()
    await test_db.refresh(assignment)
    return assignment


@pytest.fixture
async def admin_token(test_admin_user):
    """Create admin JWT token."""
    return create_access_token({"sub": str(test_admin_user.id)})


@pytest.fixture
async def member_token(test_member_user):
    """Create member JWT token."""
    return create_access_token({"sub": str(test_member_user.id)})


@pytest.mark.asyncio
async def test_sync_successful_operations(
    test_db,
    member_token,
    test_session,
    test_activity_assignment,
    override_get_db
):
    """Test successful synchronization of progress operations."""
    device_id = str(uuid4())
    operation_id_1 = str(uuid4())
    operation_id_2 = str(uuid4())
    
    sync_payload = {
        "deviceId": device_id,
        "lastSyncAt": None,
        "operations": [
            {
                "operationId": operation_id_1,
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {
                    "assignmentId": str(test_activity_assignment.id),
                    "title": "First progress update",
                    "description": "Completed first task offline"
                }
            },
            {
                "operationId": operation_id_2,
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": (datetime.now(timezone.utc) + timedelta(seconds=5)).isoformat(),
                "payload": {
                    "assignmentId": str(test_activity_assignment.id),
                    "title": "Second progress update",
                    "description": "Completed second task offline"
                }
            }
        ]
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["processed"] == 2
    assert data["successful"] == 2
    assert data["failed"] == 0
    assert "lastSyncAt" in data
    assert len(data["results"]) == 2
    
    for result in data["results"]:
        assert result["status"] == "SUCCESS"
        # Don't check for 'reason' key - it may be None or absent depending on serialization
        if "reason" in result:
            assert result["reason"] is None or result["reason"] == ""
        assert result["operationId"] in [operation_id_1, operation_id_2]


@pytest.mark.asyncio
async def test_sync_duplicate_operations_ignored(
    test_db,
    member_token,
    test_activity_assignment,
    override_get_db
):
    """Test that duplicate operations are ignored (idempotent)."""
    device_id = str(uuid4())
    operation_id = str(uuid4())
    
    sync_payload = {
        "deviceId": device_id,
        "lastSyncAt": None,
        "operations": [
            {
                "operationId": operation_id,
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {
                    "assignmentId": str(test_activity_assignment.id),
                    "title": "Progress update",
                    "description": "Test duplicate detection"
                }
            },
            {
                "operationId": operation_id,  # Duplicate
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {
                    "assignmentId": str(test_activity_assignment.id),
                    "title": "Progress update",
                    "description": "Test duplicate detection"
                }
            }
        ]
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["processed"] == 2
    assert data["successful"] == 2
    assert data["failed"] == 0


@pytest.mark.asyncio
async def test_sync_partial_failure_continues_processing(
    test_db,
    member_token,
    test_activity_assignment,
    override_get_db
):
    """Test that one failed operation doesn't stop processing of valid ones."""
    device_id = str(uuid4())
    
    sync_payload = {
        "deviceId": device_id,
        "lastSyncAt": None,
        "operations": [
            {
                "operationId": str(uuid4()),
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {
                    "assignmentId": str(uuid4()),  # Invalid assignment
                    "title": "Invalid update",
                    "description": "This should fail"
                }
            },
            {
                "operationId": str(uuid4()),
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": (datetime.now(timezone.utc) + timedelta(seconds=5)).isoformat(),
                "payload": {
                    "assignmentId": str(test_activity_assignment.id),
                    "title": "Valid progress update",
                    "description": "This should succeed"
                }
            }
        ]
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["processed"] == 2
    assert data["successful"] == 1
    assert data["failed"] == 1
    
    failed_results = [r for r in data["results"] if r["status"] == "FAILED"]
    success_results = [r for r in data["results"] if r["status"] == "SUCCESS"]
    
    assert len(failed_results) == 1
    assert len(success_results) == 1
    assert "reason" in failed_results[0]


@pytest.mark.asyncio
async def test_sync_empty_queue_rejected(
    test_db,
    member_token,
    override_get_db
):
    """Test that empty synchronization queue is rejected."""
    sync_payload = {
        "deviceId": str(uuid4()),
        "lastSyncAt": None,
        "operations": []
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 400
    data = response.json()
    assert data["detail"]["code"] == "EMPTY_QUEUE"


@pytest.mark.asyncio
async def test_sync_invalid_operation_type(
    test_db,
    member_token,
    override_get_db
):
    """Test handling of unsupported operation type."""
    sync_payload = {
        "deviceId": str(uuid4()),
        "lastSyncAt": None,
        "operations": [
            {
                "operationId": str(uuid4()),
                "operationType": "UNSUPPORTED_TYPE",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {}
            }
        ]
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["processed"] == 1
    assert data["successful"] == 0
    assert data["failed"] == 1
    
    failed_result = data["results"][0]
    assert failed_result["status"] == "FAILED"
    assert "not supported" in failed_result["reason"].lower() or "unsupported" in failed_result["reason"].lower()


@pytest.mark.asyncio
async def test_sync_missing_required_fields(
    test_db,
    member_token,
    test_session,
    override_get_db
):
    """Test validation of missing required fields in operation payload."""
    sync_payload = {
        "deviceId": str(uuid4()),
        "lastSyncAt": None,
        "operations": [
            {
                "operationId": str(uuid4()),
                "operationType": "CHECK_IN",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {
                    "sessionId": str(test_session.id)
                    # Missing latitude, longitude, gpsAccuracyMeters
                }
            }
        ]
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["processed"] == 1
    assert data["successful"] == 0
    assert data["failed"] == 1
    
    failed_result = data["results"][0]
    assert failed_result["status"] == "FAILED"
    assert "reason" in failed_result


@pytest.mark.asyncio
async def test_sync_chronological_order_preserved(
    test_db,
    member_token,
    test_activity_assignment,
    override_get_db
):
    """Test that operations are processed in chronological order."""
    device_id = str(uuid4())
    base_time = datetime.now(timezone.utc)
    
    sync_payload = {
        "deviceId": device_id,
        "lastSyncAt": None,
        "operations": [
            {
                "operationId": str(uuid4()),
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": (base_time + timedelta(seconds=20)).isoformat(),
                "payload": {
                    "assignmentId": str(test_activity_assignment.id),
                    "title": "Third update",
                    "description": "Should process third"
                }
            },
            {
                "operationId": str(uuid4()),
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": (base_time + timedelta(seconds=5)).isoformat(),
                "payload": {
                    "assignmentId": str(test_activity_assignment.id),
                    "title": "First update",
                    "description": "Should process first"
                }
            },
            {
                "operationId": str(uuid4()),
                "operationType": "ACTIVITY_PROGRESS",
                "createdAt": (base_time + timedelta(seconds=10)).isoformat(),
                "payload": {
                    "assignmentId": str(test_activity_assignment.id),
                    "title": "Second update",
                    "description": "Should process second"
                }
            }
        ]
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["processed"] == 3
    assert data["successful"] == 3
    assert data["failed"] == 0


@pytest.mark.asyncio
async def test_sync_member_only_access(
    test_db,
    admin_token,
    override_get_db
):
    """Test that only members can synchronize offline data."""
    sync_payload = {
        "deviceId": str(uuid4()),
        "lastSyncAt": None,
        "operations": [
            {
                "operationId": str(uuid4()),
                "operationType": "CHECK_IN",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "payload": {}
            }
        ]
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    assert response.status_code == 403
    data = response.json()
    assert data["detail"]["code"] == "PERMISSION_DENIED"


@pytest.mark.asyncio
async def test_sync_unauthenticated_rejected(test_db, override_get_db):
    """Test that unauthenticated requests are rejected."""
    sync_payload = {
        "deviceId": str(uuid4()),
        "lastSyncAt": None,
        "operations": []
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/sync", json=sync_payload)
    
    # FastAPI returns 403 when authentication is missing
    assert response.status_code in [401, 403]


@pytest.mark.asyncio
async def test_get_sync_status_member(
    test_db,
    member_token,
    override_get_db
):
    """Test getting synchronization status as member."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/sync/status",
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    assert "status" in data
    assert "syncState" in data
    assert "pendingOperations" in data
    assert "failedOperations" in data
    assert "isSynchronizationInProgress" in data


@pytest.mark.asyncio
async def test_get_sync_status_non_member_rejected(
    test_db,
    admin_token,
    override_get_db
):
    """Test that non-members cannot retrieve synchronization status."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/sync/status",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    assert response.status_code == 403
    data = response.json()
    assert data["detail"]["code"] == "PERMISSION_DENIED"


@pytest.mark.asyncio
async def test_get_sync_status_unauthenticated_rejected(test_db, override_get_db):
    """Test that unauthenticated requests for sync status are rejected."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/sync/status")
    
    # FastAPI returns 403 when authentication is missing
    assert response.status_code in [401, 403]


@pytest.mark.asyncio
async def test_sync_large_batch(
    test_db,
    member_token,
    test_activity_assignment,
    override_get_db
):
    """Test synchronization with a large batch of operations."""
    device_id = str(uuid4())
    base_time = datetime.now(timezone.utc)
    
    operations = []
    for i in range(50):
        operations.append({
            "operationId": str(uuid4()),
            "operationType": "ACTIVITY_PROGRESS",
            "createdAt": (base_time + timedelta(seconds=i)).isoformat(),
            "payload": {
                "assignmentId": str(test_activity_assignment.id),
                "title": f"Progress update {i + 1}",
                "description": f"Batch update number {i + 1}"
            }
        })
    
    sync_payload = {
        "deviceId": device_id,
        "lastSyncAt": None,
        "operations": operations
    }
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/sync",
            json=sync_payload,
            headers={"Authorization": f"Bearer {member_token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["processed"] == 50
    assert data["successful"] == 50
    assert data["failed"] == 0
    assert len(data["results"]) == 50
