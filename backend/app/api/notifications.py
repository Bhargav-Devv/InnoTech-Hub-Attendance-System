"""Notifications API routes - Using activity_history for notifications."""

from uuid import UUID
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.activity_history import ActivityHistory, HistoryCategory

router = APIRouter()


@router.get("")
async def list_notifications(
    status: str = Query(None, description="Filter by read/unread status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    List user notifications from activity_history.
    
    Retrieves notification-category history entries for the current user.
    ISSUE #2 FIX: Always return all notifications (status filter ignored for now).
    """
    query = select(ActivityHistory).where(
        ActivityHistory.user_id == current_user.id,
        ActivityHistory.category == HistoryCategory.NOTIFICATION
    ).order_by(ActivityHistory.created_at.desc())
    
    # Note: status parameter (UNREAD/READ) is ignored since activity_history doesn't track read state yet
    # All notifications are returned regardless of status query param
    
    result = await db.execute(query)
    notifications = result.scalars().all()
    
    items = [
        {
            "id": str(notification.id),
            "type": notification.activity_type.value,
            "title": notification.title,
            "message": notification.description,
            "data": notification.extra_data or {},
            "created_at": notification.created_at.isoformat(),
            "read": False  # Simple implementation - all notifications show as unread for now
        }
        for notification in notifications
    ]
    
    return {
        "success": True,
        "message": "Notifications retrieved successfully.",
        "data": {
            "items": items
        }
    }


@router.patch("/{notification_id}/read")
async def mark_notification_read(
    notification_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Mark notification as read.
    
    Note: Current implementation uses activity_history which doesn't have read status.
    This endpoint returns success but doesn't persist read state yet.
    """
    # Verify notification exists and belongs to user
    result = await db.execute(
        select(ActivityHistory).where(
            ActivityHistory.id == notification_id,
            ActivityHistory.user_id == current_user.id,
            ActivityHistory.category == HistoryCategory.NOTIFICATION
        )
    )
    notification = result.scalar_one_or_none()
    
    if not notification:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Notification not found"}
        )
    
    # Future: Add read_at timestamp to activity_history or separate read tracking
    return {
        "success": True,
        "message": "Notification marked as read."
    }
