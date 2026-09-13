"""Unit tests for app/api/notifications.py - Notifications API endpoints."""

import pytest
from uuid import uuid4
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient

from app.main import app
from app.core.security import get_current_user
from app.models.user import User, UserRole
from app.models.activity_history import ActivityHistory, HistoryCategory, ActivityType


# ============================================================================
# Fixtures
# ============================================================================

@pytest.fixture
def mock_user():
    """Create mock authenticated user."""
    user = MagicMock(spec=User)
    user.id = uuid4()
    user.role = UserRole.MEMBER
    return user


def create_mock_notification(user_id: uuid4, title: str, description: str):
    """Helper to create a mock ActivityHistory notification."""
    notification = MagicMock(spec=ActivityHistory)
    notification.id = uuid4()
    notification.user_id = user_id
    notification.category = HistoryCategory.NOTIFICATION
    notification.activity_type = ActivityType.NOTIFICATION_SENT
    notification.title = title
    notification.description = description
    notification.extra_data = {"type": "activity_update"}
    notification.created_at = datetime.now(timezone.utc)
    return notification


# ============================================================================
# Tests: list_notifications (LINES 28-52)
# ============================================================================

def test_list_notifications_empty(mock_user):
    """Test list_notifications returns empty list (LINES 28-52)."""
    async def override_get_current_user():
        return mock_user
    
    async def mock_get_db_empty():
        class MockDB:
            async def execute(self, query):
                class MockResult:
                    def scalars(self):
                        class MockScalars:
                            def all(self):
                                return []
                        return MockScalars()
                return MockResult()
        return MockDB()
    
    from app.core.database import get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.dependency_overrides[get_db] = mock_get_db_empty
    
    try:
        client = TestClient(app)
        response = client.get("/notifications")
        
        # COVERAGE: Lines 28-52 - empty list
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["data"]["items"] == []
    finally:
        app.dependency_overrides.clear()


def test_list_notifications_returns_notifications(mock_user):
    """Test list_notifications returns user's notifications (LINES 28-52)."""
    notif1 = create_mock_notification(
        mock_user.id,
        "Activity Assigned",
        "You have been assigned to activity X"
    )
    notif2 = create_mock_notification(
        mock_user.id,
        "Attendance Confirmed",
        "Your attendance has been confirmed"
    )
    
    async def override_get_current_user():
        return mock_user
    
    async def mock_get_db_with_notifs():
        class MockDB:
            async def execute(self, query):
                class MockResult:
                    def scalars(self):
                        class MockScalars:
                            def all(self):
                                return [notif1, notif2]
                        return MockScalars()
                return MockResult()
        return MockDB()
    
    from app.core.database import get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.dependency_overrides[get_db] = mock_get_db_with_notifs
    
    try:
        client = TestClient(app)
        response = client.get("/notifications")
        
        # COVERAGE: Lines 28-52 - returns notifications
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert len(data["data"]["items"]) == 2
        assert data["data"]["items"][0]["title"] == "Activity Assigned"
        assert data["data"]["items"][1]["title"] == "Attendance Confirmed"
    finally:
        app.dependency_overrides.clear()


def test_list_notifications_with_status_filter(mock_user):
    """Test list_notifications ignores status filter (LINES 28-52)."""
    notif = create_mock_notification(
        mock_user.id,
        "Test Notification",
        "Test message"
    )
    
    async def override_get_current_user():
        return mock_user
    
    async def mock_get_db():
        class MockDB:
            async def execute(self, query):
                class MockResult:
                    def scalars(self):
                        class MockScalars:
                            def all(self):
                                return [notif]
                        return MockScalars()
                return MockResult()
        return MockDB()
    
    from app.core.database import get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.dependency_overrides[get_db] = mock_get_db
    
    try:
        client = TestClient(app)
        response = client.get("/notifications?status=UNREAD")
        
        # COVERAGE: Lines 28-52 - with status param
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert len(data["data"]["items"]) == 1
    finally:
        app.dependency_overrides.clear()


def test_list_notifications_includes_extra_data(mock_user):
    """Test list_notifications includes extra_data (LINES 28-52)."""
    notif = create_mock_notification(
        mock_user.id,
        "Activity Update",
        "Activity X has been updated"
    )
    notif.extra_data = {
        "activity_id": str(uuid4()),
        "activity_name": "Cleanup"
    }
    
    async def override_get_current_user():
        return mock_user
    
    async def mock_get_db():
        class MockDB:
            async def execute(self, query):
                class MockResult:
                    def scalars(self):
                        class MockScalars:
                            def all(self):
                                return [notif]
                        return MockScalars()
                return MockResult()
        return MockDB()
    
    from app.core.database import get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.dependency_overrides[get_db] = mock_get_db
    
    try:
        client = TestClient(app)
        response = client.get("/notifications")
        
        # COVERAGE: Lines 28-52 - includes extra_data
        assert response.status_code == 200
        data = response.json()
        items = data["data"]["items"]
        assert items[0]["data"]["activity_name"] == "Cleanup"
    finally:
        app.dependency_overrides.clear()


def test_list_notifications_requires_auth():
    """Test list_notifications requires authentication."""
    client = TestClient(app)
    response = client.get("/notifications")
    assert response.status_code in [401, 403, 422]


# ============================================================================
# Tests: mark_notification_read (LINES 74-91)
# ============================================================================

def test_mark_notification_read_success(mock_user):
    """Test mark_notification_read succeeds (LINES 74-91)."""
    notification_id = uuid4()
    notif = create_mock_notification(mock_user.id, "Test", "Test message")
    notif.id = notification_id
    
    async def override_get_current_user():
        return mock_user
    
    async def mock_get_db():
        class MockDB:
            async def execute(self, query):
                class MockResult:
                    def scalar_one_or_none(self):
                        return notif
                return MockResult()
        return MockDB()
    
    from app.core.database import get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.dependency_overrides[get_db] = mock_get_db
    
    try:
        client = TestClient(app)
        response = client.patch(f"/notifications/{notification_id}/read")
        
        # COVERAGE: Lines 74-91 - success
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["message"] == "Notification marked as read."
    finally:
        app.dependency_overrides.clear()


def test_mark_notification_read_not_found(mock_user):
    """Test mark_notification_read returns 404 (LINES 74-91)."""
    notification_id = uuid4()
    
    async def override_get_current_user():
        return mock_user
    
    async def mock_get_db():
        class MockDB:
            async def execute(self, query):
                class MockResult:
                    def scalar_one_or_none(self):
                        return None
                return MockResult()
        return MockDB()
    
    from app.core.database import get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.dependency_overrides[get_db] = mock_get_db
    
    try:
        client = TestClient(app)
        response = client.patch(f"/notifications/{notification_id}/read")
        
        # COVERAGE: Lines 74-91 - 404 not found
        assert response.status_code == 404
        data = response.json()
        assert data["detail"]["code"] == "NOT_FOUND"
    finally:
        app.dependency_overrides.clear()


def test_mark_notification_read_requires_auth():
    """Test mark_notification_read requires authentication."""
    client = TestClient(app)
    response = client.patch(f"/notifications/{uuid4()}/read")
    assert response.status_code in [401, 403, 422]


# ============================================================================
# Response structure tests
# ============================================================================

def test_list_notifications_response_structure(mock_user):
    """Test list_notifications returns correct response structure."""
    notif = create_mock_notification(
        mock_user.id,
        "Notification Title",
        "Notification description"
    )
    
    async def override_get_current_user():
        return mock_user
    
    async def mock_get_db():
        class MockDB:
            async def execute(self, query):
                class MockResult:
                    def scalars(self):
                        class MockScalars:
                            def all(self):
                                return [notif]
                        return MockScalars()
                return MockResult()
        return MockDB()
    
    from app.core.database import get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.dependency_overrides[get_db] = mock_get_db
    
    try:
        client = TestClient(app)
        response = client.get("/notifications")
        data = response.json()
        
        # Verify response structure
        assert "success" in data
        assert "message" in data
        assert "data" in data
        assert "items" in data["data"]
        
        # Verify item structure
        item = data["data"]["items"][0]
        assert "id" in item
        assert "type" in item
        assert "title" in item
        assert "message" in item
    finally:
        app.dependency_overrides.clear()
