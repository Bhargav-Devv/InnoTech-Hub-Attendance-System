"""Integration tests for activities API endpoints."""

import pytest
from uuid import uuid4
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import get_db
from app.core.security import create_access_token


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


@pytest.mark.asyncio
async def test_create_activity_as_admin(test_admin_user, admin_token, override_get_db):
    """Test POST /activities - Create activity as admin."""
    user = test_admin_user
    token = admin_token
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Test Activity",
                "description": "Test description",
                "category": "Testing",
                "priority": "HIGH"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Activity"
    assert data["status"] == "DRAFT"
    assert data["priority"] == "HIGH"
    assert data["created_by"] == str(user.id)


@pytest.mark.asyncio
async def test_create_activity_as_member_fails(member_token, override_get_db):
    """Test POST /activities - Reject non-admin user (403)."""
    token = member_token
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Unauthorized Activity",
                "description": "Should fail",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_create_activity_with_invalid_session(admin_token, override_get_db):
    """Test POST /activities with non-existent session_id returns 404."""
    token = admin_token
    fake_session_id = str(uuid4())
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/activities",
            json={
                "session_id": fake_session_id,
                "title": "Bad Activity",
                "description": "Invalid session",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 404
    data = response.json()
    assert data["detail"]["code"] == "SESSION_NOT_FOUND"


@pytest.mark.asyncio
async def test_list_activities_as_admin(test_admin_user, admin_token, override_get_db):
    """Test GET /activities - List activities as admin."""
    user = test_admin_user
    token = admin_token
    
    # Create two activities first
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Activity 1",
                "description": "First",
                "category": "Testing",
                "priority": "HIGH"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Activity 2",
                "description": "Second",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # List activities
        response = await client.get(
            "/activities",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert all(item["created_by"] == str(user.id) for item in data)


@pytest.mark.asyncio
async def test_list_activities_as_member(member_token, override_get_db):
    """Test GET /activities - List activities as member (empty for M12)."""
    token = member_token
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            "/activities",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data == []


@pytest.mark.asyncio
async def test_list_activities_with_session_filter(test_session, admin_token, override_get_db):
    """Test GET /activities?session_id=X - Filter by session."""
    session = test_session
    token = admin_token
    
    # Create one activity with session, one without
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        await client.post(
            "/activities",
            json={
                "session_id": str(session.id),
                "title": "Session Activity",
                "description": "Has session",
                "category": "Event",
                "priority": "HIGH"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Independent Activity",
                "description": "No session",
                "category": "General",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Filter by session
        response = await client.get(
            f"/activities?session_id={session.id}",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["session_id"] == str(session.id)


@pytest.mark.asyncio
async def test_get_activity_by_id(admin_token, override_get_db):
    """Test GET /activities/{id} - Get specific activity."""
    token = admin_token
    
    # Create activity first
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Single Activity",
                "description": "To retrieve",
                "category": "Testing",
                "priority": "MEDIUM"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        # Get it
        response = await client.get(
            f"/activities/{activity_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == activity_id
    assert data["title"] == "Single Activity"


@pytest.mark.asyncio
async def test_get_activity_not_found(admin_token, override_get_db):
    """Test GET /activities/{id} - 404 for invalid ID."""
    token = admin_token
    fake_id = str(uuid4())
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get(
            f"/activities/{fake_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 404
    data = response.json()
    assert data["detail"]["code"] == "ACTIVITY_NOT_FOUND"


@pytest.mark.asyncio
async def test_update_activity_as_admin(admin_token, override_get_db):
    """Test PATCH /activities/{id} - Update activity as admin."""
    token = admin_token
    
    # Create activity first
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Original Title",
                "description": "Original description",
                "category": "Original",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        # Update it
        response = await client.patch(
            f"/activities/{activity_id}",
            json={
                "title": "Updated Title",
                "priority": "CRITICAL"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Updated Title"
    assert data["priority"] == "CRITICAL"
    assert data["description"] == "Original description"  # Unchanged


@pytest.mark.asyncio
async def test_update_activity_as_member_fails(admin_token, member_token, override_get_db):
    """Test PATCH /activities/{id} - Reject non-admin user."""
    admin_tok = admin_token
    member_tok = member_token
    
    # Admin creates activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Admin Activity",
                "description": "Owned by admin",
                "category": "Testing",
                "priority": "HIGH"
            },
            headers={"Authorization": f"Bearer {admin_tok}"}
        )
        activity_id = create_response.json()["id"]
        
        # Member tries to update
        response = await client.patch(
            f"/activities/{activity_id}",
            json={"title": "Hacked Title"},
            headers={"Authorization": f"Bearer {member_tok}"}
        )
    
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_update_activity_not_found(admin_token, override_get_db):
    """Test PATCH /activities/{id} - 404 for non-existent activity."""
    token = admin_token
    fake_id = str(uuid4())
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.patch(
            f"/activities/{fake_id}",
            json={"title": "New Title"},
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 404
    data = response.json()
    assert data["detail"]["code"] == "ACTIVITY_NOT_FOUND"



@pytest.mark.asyncio
async def test_publish_activity_success(admin_token, override_get_db):
    """Test POST /activities/{id}/publish - Publish DRAFT activity."""
    token = admin_token
    # Create DRAFT activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "To Publish",
                "description": "Will be published",
                "category": "Testing",
                "priority": "HIGH"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        assert create_response.json()["status"] == "DRAFT"
        
        # Publish it
        response = await client.post(
            f"/activities/{activity_id}/publish",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "PUBLISHED"
    assert data["id"] == activity_id


@pytest.mark.asyncio
async def test_publish_activity_invalid_state(admin_token, override_get_db):
    """Test POST /activities/{id}/publish - Cannot publish non-DRAFT activity."""
    token = admin_token
    # Create and publish activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Already Published",
                "description": "Test",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        await client.post(
            f"/activities/{activity_id}/publish",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Try to publish again
        response = await client.post(
            f"/activities/{activity_id}/publish",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 409
    data = response.json()
    assert data["detail"]["code"] == "INVALID_STATE_TRANSITION"


@pytest.mark.asyncio
async def test_cancel_activity_success(admin_token, override_get_db):
    """Test POST /activities/{id}/cancel - Cancel activity with reason."""
    token = admin_token
    # Create activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "To Cancel",
                "description": "Will be cancelled",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        # Cancel it
        response = await client.post(
            f"/activities/{activity_id}/cancel?reason=Weather+conditions",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "CANCELLED"
    assert data["cancelled_reason"] == "Weather conditions"
    assert data["cancelled_at"] is not None


@pytest.mark.asyncio
async def test_cancel_activity_already_cancelled(admin_token, override_get_db):
    """Test POST /activities/{id}/cancel - Cannot cancel already cancelled activity."""
    token = admin_token
    # Create and cancel activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Already Cancelled",
                "description": "Test",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        await client.post(
            f"/activities/{activity_id}/cancel?reason=First+cancel",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Try to cancel again
        response = await client.post(
            f"/activities/{activity_id}/cancel?reason=Second+cancel",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 409
    data = response.json()
    assert data["detail"]["code"] == "INVALID_STATE_TRANSITION"


@pytest.mark.asyncio
async def test_archive_activity_success(admin_token, override_get_db):
    """Test POST /activities/{id}/archive - Archive activity."""
    token = admin_token
    # Create and publish activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "To Archive",
                "description": "Will be archived",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        await client.post(
            f"/activities/{activity_id}/publish",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Archive it
        response = await client.post(
            f"/activities/{activity_id}/archive",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ARCHIVED"
    assert data["archived_at"] is not None


@pytest.mark.asyncio
async def test_archive_cancelled_activity_fails(admin_token, override_get_db):
    """Test POST /activities/{id}/archive - Cannot archive cancelled activity."""
    token = admin_token
    # Create and cancel activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Cancelled Activity",
                "description": "Test",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        await client.post(
            f"/activities/{activity_id}/cancel?reason=Cancelled",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Try to archive
        response = await client.post(
            f"/activities/{activity_id}/archive",
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 409
    data = response.json()
    assert data["detail"]["code"] == "INVALID_STATE_TRANSITION"


@pytest.mark.asyncio
async def test_update_cancelled_activity_fails(admin_token, override_get_db):
    """Test PATCH /activities/{id} - Cannot update cancelled activity."""
    token = admin_token
    # Create and cancel activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Cancelled Activity",
                "description": "Test",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        await client.post(
            f"/activities/{activity_id}/cancel?reason=Cancelled",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Try to update
        response = await client.patch(
            f"/activities/{activity_id}",
            json={"title": "New Title"},
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 409
    data = response.json()
    assert data["detail"]["code"] == "ACTIVITY_CANCELLED"


@pytest.mark.asyncio
async def test_update_archived_activity_fails(admin_token, override_get_db):
    """Test PATCH /activities/{id} - Cannot update archived activity."""
    token = admin_token
    # Create, publish and archive activity
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        create_response = await client.post(
            "/activities",
            json={
                "session_id": None,
                "title": "Archived Activity",
                "description": "Test",
                "category": "Testing",
                "priority": "LOW"
            },
            headers={"Authorization": f"Bearer {token}"}
        )
        activity_id = create_response.json()["id"]
        
        await client.post(
            f"/activities/{activity_id}/publish",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        await client.post(
            f"/activities/{activity_id}/archive",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        # Try to update
        response = await client.patch(
            f"/activities/{activity_id}",
            json={"title": "New Title"},
            headers={"Authorization": f"Bearer {token}"}
        )
    
    assert response.status_code == 409
    data = response.json()
    assert data["detail"]["code"] == "ACTIVITY_ARCHIVED"
