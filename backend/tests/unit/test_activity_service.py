"""Unit tests for activity_service.py - Tests CRUD operations for activities."""

import pytest
from uuid import uuid4
from fastapi import HTTPException
from app.services import activity_service
from app.schemas.activity import ActivityCreate, ActivityUpdate
from app.models.activity import ActivityStatus, ActivityPriority


@pytest.mark.asyncio
async def test_create_activity_success(test_db, test_admin_user):
    """Verify activity created with DRAFT status."""
    data = ActivityCreate(
        session_id=None,
        title="Test Activity",
        description="Test description",
        category="Testing",
        priority="HIGH"
    )
    
    activity = await activity_service.create_activity(data, test_admin_user.id, test_db)
    
    assert activity.id is not None
    assert activity.title == "Test Activity"
    assert activity.description == "Test description"
    assert activity.category == "Testing"
    assert activity.priority == ActivityPriority.HIGH
    assert activity.status == ActivityStatus.DRAFT
    assert activity.created_by == test_admin_user.id
    assert activity.created_at is not None
    assert activity.updated_at is not None


@pytest.mark.asyncio
async def test_create_activity_with_session(test_db, test_admin_user, test_session):
    """Verify session_id properly linked."""
    data = ActivityCreate(
        session_id=test_session.id,
        title="Session Activity",
        description="Linked to session",
        category="Event",
        priority="MEDIUM"
    )
    
    activity = await activity_service.create_activity(data, test_admin_user.id, test_db)
    
    assert activity.session_id == test_session.id
    assert activity.status == ActivityStatus.DRAFT


@pytest.mark.asyncio
async def test_create_activity_invalid_session(test_db, test_admin_user):
    """Verify 404 when session doesn't exist."""
    fake_session_id = uuid4()
    data = ActivityCreate(
        session_id=fake_session_id,
        title="Bad Activity",
        description="Invalid session",
        category="Testing",
        priority="LOW"
    )
    
    with pytest.raises(HTTPException) as exc_info:
        await activity_service.create_activity(data, test_admin_user.id, test_db)
    
    assert exc_info.value.status_code == 404
    assert exc_info.value.detail["code"] == "SESSION_NOT_FOUND"


@pytest.mark.asyncio
async def test_get_activity_success(test_db, test_admin_user):
    """Verify activity retrieved by ID."""
    # Create activity first
    data = ActivityCreate(
        session_id=None,
        title="Get Test Activity",
        description="Testing retrieval",
        category="Testing",
        priority="LOW"
    )
    created = await activity_service.create_activity(data, test_admin_user.id, test_db)
    
    # Retrieve it
    activity = await activity_service.get_activity(created.id, test_db)
    
    assert activity.id == created.id
    assert activity.title == "Get Test Activity"


@pytest.mark.asyncio
async def test_get_activity_not_found(test_db):
    """Verify 404 for invalid ID."""
    fake_id = uuid4()
    
    with pytest.raises(HTTPException) as exc_info:
        await activity_service.get_activity(fake_id, test_db)
    
    assert exc_info.value.status_code == 404
    assert exc_info.value.detail["code"] == "ACTIVITY_NOT_FOUND"


@pytest.mark.asyncio
async def test_list_activities_admin(test_db, test_admin_user):
    """Verify admin sees only their activities."""
    # Create two activities
    data1 = ActivityCreate(
        session_id=None,
        title="Admin Activity 1",
        description="First",
        category="Testing",
        priority="HIGH"
    )
    data2 = ActivityCreate(
        session_id=None,
        title="Admin Activity 2",
        description="Second",
        category="Testing",
        priority="LOW"
    )
    
    await activity_service.create_activity(data1, test_admin_user.id, test_db)
    await activity_service.create_activity(data2, test_admin_user.id, test_db)
    
    # List activities
    activities = await activity_service.list_activities(
        test_db,
        test_admin_user.id,
        "admin",
        session_id=None
    )
    
    assert len(activities) == 2
    assert all(a.created_by == test_admin_user.id for a in activities)


@pytest.mark.asyncio
async def test_list_activities_member(test_db, test_member_user):
    """Verify member gets empty list (assignments not implemented in Milestone 12)."""
    activities = await activity_service.list_activities(
        test_db,
        test_member_user.id,
        "member",
        session_id=None
    )
    
    assert activities == []


@pytest.mark.asyncio
async def test_list_activities_with_session_filter(test_db, test_admin_user, test_session):
    """Verify filtering works."""
    # Create one activity with session, one without
    data_with_session = ActivityCreate(
        session_id=test_session.id,
        title="Session Activity",
        description="Has session",
        category="Event",
        priority="HIGH"
    )
    data_without_session = ActivityCreate(
        session_id=None,
        title="Independent Activity",
        description="No session",
        category="General",
        priority="LOW"
    )
    
    await activity_service.create_activity(data_with_session, test_admin_user.id, test_db)
    await activity_service.create_activity(data_without_session, test_admin_user.id, test_db)
    
    # Filter by session
    activities = await activity_service.list_activities(
        test_db,
        test_admin_user.id,
        "admin",
        session_id=test_session.id
    )
    
    assert len(activities) == 1
    assert activities[0].session_id == test_session.id


@pytest.mark.asyncio
async def test_update_activity_success(test_db, test_admin_user):
    """Verify fields updated, status unchanged."""
    # Create activity
    data = ActivityCreate(
        session_id=None,
        title="Original Title",
        description="Original description",
        category="Original",
        priority="LOW"
    )
    activity = await activity_service.create_activity(data, test_admin_user.id, test_db)
    original_status = activity.status
    
    # Update it
    update_data = ActivityUpdate(
        title="Updated Title",
        priority="CRITICAL"
    )
    updated = await activity_service.update_activity(
        activity.id,
        update_data,
        test_admin_user.id,
        test_db
    )
    
    assert updated.title == "Updated Title"
    assert updated.priority == ActivityPriority.CRITICAL
    assert updated.description == "Original description"  # Unchanged
    assert updated.category == "Original"  # Unchanged
    assert updated.status == original_status  # Status unchanged
    assert updated.created_by == test_admin_user.id  # Owner unchanged


@pytest.mark.asyncio
async def test_update_activity_not_found(test_db, test_admin_user):
    """Verify 404 for non-existent activity."""
    fake_id = uuid4()
    update_data = ActivityUpdate(title="New Title")
    
    with pytest.raises(HTTPException) as exc_info:
        await activity_service.update_activity(
            fake_id,
            update_data,
            test_admin_user.id,
            test_db
        )
    
    assert exc_info.value.status_code == 404
    assert exc_info.value.detail["code"] == "ACTIVITY_NOT_FOUND"


@pytest.mark.asyncio
async def test_update_activity_wrong_owner(test_db, test_admin_user, test_member_user):
    """Verify 404 when admin doesn't own activity (don't leak ownership info)."""
    # Create activity as admin
    data = ActivityCreate(
        session_id=None,
        title="Admin Activity",
        description="Owned by admin",
        category="Testing",
        priority="HIGH"
    )
    activity = await activity_service.create_activity(data, test_admin_user.id, test_db)
    
    # Try to update as different user
    update_data = ActivityUpdate(title="Hacked Title")
    
    with pytest.raises(HTTPException) as exc_info:
        await activity_service.update_activity(
            activity.id,
            update_data,
            test_member_user.id,  # Different user
            test_db
        )
    
    # Should return 404, not 403 (don't leak ownership)
    assert exc_info.value.status_code == 404
    assert exc_info.value.detail["code"] == "ACTIVITY_NOT_FOUND"


@pytest.mark.asyncio
async def test_update_activity_cancelled(test_db, test_admin_user):
    """Verify 409 for cancelled activity."""
    # Create activity
    data = ActivityCreate(
        session_id=None,
        title="To Be Cancelled",
        description="Will cancel",
        category="Testing",
        priority="LOW"
    )
    activity = await activity_service.create_activity(data, test_admin_user.id, test_db)
    
    # Manually set status to CANCELLED (cancel_activity not implemented yet)
    activity.status = ActivityStatus.CANCELLED
    await test_db.commit()
    await test_db.refresh(activity)
    
    # Try to update
    update_data = ActivityUpdate(title="Should Fail")
    
    with pytest.raises(HTTPException) as exc_info:
        await activity_service.update_activity(
            activity.id,
            update_data,
            test_admin_user.id,
            test_db
        )
    
    assert exc_info.value.status_code == 409
    assert exc_info.value.detail["code"] == "ACTIVITY_CANCELLED"


@pytest.mark.asyncio
async def test_update_activity_archived(test_db, test_admin_user):
    """Verify 409 for archived activity."""
    # Create activity
    data = ActivityCreate(
        session_id=None,
        title="To Be Archived",
        description="Will archive",
        category="Testing",
        priority="LOW"
    )
    activity = await activity_service.create_activity(data, test_admin_user.id, test_db)
    
    # Manually set status to ARCHIVED (archive_activity not implemented yet)
    activity.status = ActivityStatus.ARCHIVED
    await test_db.commit()
    await test_db.refresh(activity)
    
    # Try to update
    update_data = ActivityUpdate(title="Should Fail")
    
    with pytest.raises(HTTPException) as exc_info:
        await activity_service.update_activity(
            activity.id,
            update_data,
            test_admin_user.id,
            test_db
        )
    
    assert exc_info.value.status_code == 409
    assert exc_info.value.detail["code"] == "ACTIVITY_ARCHIVED"
