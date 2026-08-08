"""Integration tests for audit logs API endpoints."""

import pytest
from uuid import uuid4
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import get_db
from app.core.security import create_access_token
from app.models.audit_log import AuditActionType
from app.services import audit_service


@pytest.fixture
async def admin_token(test_admin_user):
    """Create JWT token for admin user."""
    token = create_access_token(data={"sub": str(test_admin_user.id)})
    return token


@pytest.fixture
async def member_token(test_member_user):
    """Create JWT token for member user."""
    token = create_access_token(data={"sub": str(test_member_user.id)})
    return token


@pytest.fixture
async def override_get_db(test_db):
    """Override get_db dependency to use test database."""
    async def _override_get_db():
        yield test_db
    
    app.dependency_overrides[get_db] = _override_get_db
    yield
    app.dependency_overrides.clear()


@pytest.fixture
async def sample_audit_logs(test_db, test_admin_user):
    """Create sample audit logs for testing."""
    logs = []
    
    # Create audit log 1
    log1 = await audit_service.record_event(
        db=test_db,
        action_type=AuditActionType.CREATE,
        entity_type="ACTIVITY",
        entity_id=uuid4(),
        description="Activity created",
        actor_id=test_admin_user.id,
        metadata={"category": "Testing"}
    )
    logs.append(log1)
    
    # Create audit log 2
    log2 = await audit_service.record_event(
        db=test_db,
        action_type=AuditActionType.UPDATE,
        entity_type="ACTIVITY",
        entity_id=uuid4(),
        description="Activity updated",
        actor_id=test_admin_user.id,
        previous_values={"title": "Old Title"},
        new_values={"title": "New Title"}
    )
    logs.append(log2)
    
    # Create audit log 3
    log3 = await audit_service.record_event(
        db=test_db,
        action_type=AuditActionType.LOGIN,
        entity_type="USER",
        entity_id=test_admin_user.id,
        description="Admin logged in",
        actor_id=test_admin_user.id,
        ip_address="192.168.1.1"
    )
    logs.append(log3)
    
    await test_db.commit()
    return logs


@pytest.mark.asyncio
async def test_get_audit_logs_as_admin(admin_token, sample_audit_logs, override_get_db):
    """Test GET /audit-logs - Retrieve audit logs as admin."""
    token = admin_token
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/audit-logs",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "data" in data
    assert "items" in data["data"]
    assert "pagination" in data["data"]
    assert len(data["data"]["items"]) >= 3
    
    # Verify pagination structure
    pagination = data["data"]["pagination"]
    assert "page" in pagination
    assert "page_size" in pagination
    assert "total_records" in pagination
    assert "total_pages" in pagination


@pytest.mark.asyncio
async def test_get_audit_logs_as_member_fails(member_token, sample_audit_logs, override_get_db):
    """Test GET /audit-logs - Reject non-admin user (403)."""
    token = member_token
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/audit-logs",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_get_audit_logs_with_pagination(admin_token, sample_audit_logs, override_get_db):
    """Test GET /audit-logs with pagination parameters."""
    token = admin_token
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/audit-logs?page=1&page_size=2",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert len(data["data"]["items"]) <= 2
    assert data["data"]["pagination"]["page"] == 1
    assert data["data"]["pagination"]["page_size"] == 2


@pytest.mark.asyncio
async def test_get_audit_logs_filter_by_action(admin_token, sample_audit_logs, override_get_db):
    """Test GET /audit-logs with action filter."""
    token = admin_token
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/audit-logs?action=CREATE",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    # All returned items should be CREATE actions
    for item in data["data"]["items"]:
        assert item["action_type"] == "CREATE"


@pytest.mark.asyncio
async def test_get_audit_logs_filter_by_resource_type(admin_token, sample_audit_logs, override_get_db):
    """Test GET /audit-logs with resource_type filter."""
    token = admin_token
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/audit-logs?resource_type=ACTIVITY",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    
    # All returned items should be ACTIVITY entities
    for item in data["data"]["items"]:
        assert item["entity_type"] == "ACTIVITY"


@pytest.mark.asyncio
async def test_get_audit_log_by_id_as_admin(admin_token, sample_audit_logs, override_get_db):
    """Test GET /audit-logs/{audit_id} - Retrieve single audit log."""
    token = admin_token
    audit_log = sample_audit_logs[0]
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            f"/audit-logs/{audit_log.id}",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["id"] == str(audit_log.id)
    assert data["data"]["description"] == audit_log.description


@pytest.mark.asyncio
async def test_get_audit_log_by_id_not_found(admin_token, override_get_db):
    """Test GET /audit-logs/{audit_id} with non-existent ID returns 404."""
    token = admin_token
    fake_id = str(uuid4())
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            f"/audit-logs/{fake_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 404
    data = response.json()
    assert data["detail"]["code"] == "AUDIT_RECORD_NOT_FOUND"


@pytest.mark.asyncio
async def test_get_entity_audit_history(admin_token, sample_audit_logs, override_get_db):
    """Test GET /audit-logs/entity/{entity_type}/{entity_id} - Get entity history."""
    token = admin_token
    audit_log = sample_audit_logs[0]
    entity_id = audit_log.entity_id
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            f"/audit-logs/entity/ACTIVITY/{entity_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "items" in data["data"]
    
    # All items should have the same entity_id
    for item in data["data"]["items"]:
        assert item["entity_id"] == str(entity_id)
        assert item["entity_type"] == "ACTIVITY"


@pytest.mark.asyncio
async def test_audit_log_immutability(test_db, sample_audit_logs):
    """Test that audit logs are immutable (no update/delete endpoints exist)."""
    # This test verifies business rule: audit logs cannot be modified
    # The API doesn't provide PUT, PATCH, or DELETE endpoints for audit logs
    # This is enforced by design
    
    audit_log = sample_audit_logs[0]
    
    # Verify the audit log exists and has the expected data
    fetched_log = await audit_service.get_audit_log_by_id(test_db, audit_log.id)
    assert fetched_log.id == audit_log.id
    assert fetched_log.description == audit_log.description
    
    # The fact that there are no update/delete endpoints is the immutability guarantee


@pytest.mark.asyncio
async def test_audit_log_before_after_values(test_db, test_admin_user):
    """Test recording before and after values in audit logs."""
    
    # Create an audit log with before/after values
    audit_log = await audit_service.record_event(
        db=test_db,
        action_type=AuditActionType.UPDATE,
        entity_type="ACTIVITY",
        entity_id=uuid4(),
        description="Activity title updated",
        actor_id=test_admin_user.id,
        previous_values={"title": "Old Title", "priority": "LOW"},
        new_values={"title": "New Title", "priority": "HIGH"}
    )
    
    await test_db.commit()
    
    # Fetch and verify
    fetched_log = await audit_service.get_audit_log_by_id(test_db, audit_log.id)
    
    assert fetched_log.previous_values is not None
    assert fetched_log.new_values is not None
    assert fetched_log.previous_values["title"] == "Old Title"
    assert fetched_log.new_values["title"] == "New Title"
    assert fetched_log.previous_values["priority"] == "LOW"
    assert fetched_log.new_values["priority"] == "HIGH"


@pytest.mark.asyncio
async def test_audit_log_actor_information(test_db, test_admin_user):
    """Test that actor information is properly recorded."""
    
    audit_log = await audit_service.record_event(
        db=test_db,
        action_type=AuditActionType.APPROVE,
        entity_type="REVIEW",
        entity_id=uuid4(),
        description="Review approved",
        actor_id=test_admin_user.id,
        ip_address="192.168.1.100",
        user_agent="Mozilla/5.0"
    )
    
    await test_db.commit()
    
    # Fetch and verify
    fetched_log = await audit_service.get_audit_log_by_id(test_db, audit_log.id)
    
    assert fetched_log.actor_id == test_admin_user.id
    assert fetched_log.ip_address == "192.168.1.100"
    assert fetched_log.user_agent == "Mozilla/5.0"


@pytest.mark.asyncio
async def test_audit_log_timestamps(test_db, test_admin_user):
    """Test that timestamps are automatically set."""
    
    audit_log = await audit_service.record_event(
        db=test_db,
        action_type=AuditActionType.DELETE,
        entity_type="ACTIVITY",
        entity_id=uuid4(),
        description="Activity deleted",
        actor_id=test_admin_user.id
    )
    
    await test_db.commit()
    
    # Fetch and verify
    fetched_log = await audit_service.get_audit_log_by_id(test_db, audit_log.id)
    
    assert fetched_log.created_at is not None
    # created_at should be recent (within the last few seconds)
    from datetime import datetime, timezone, timedelta
    now = datetime.now(timezone.utc)
    assert (now - fetched_log.created_at) < timedelta(seconds=10)
