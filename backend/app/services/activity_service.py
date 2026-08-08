"""Activity service - business logic for activity management."""

from uuid import UUID
from typing import Optional, List
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status

from app.models.activity import Activity, ActivityStatus, ActivityPriority
from app.models.session import Session
from app.schemas.activity import ActivityCreate, ActivityUpdate


async def create_activity(
    data: ActivityCreate,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """
    Create a new activity (admin only).
    
    Args:
        data: Activity creation data
        admin_id: Admin user ID
        db: Database session
        
    Returns:
        Created Activity object
        
    Raises:
        404: Session not found if session_id provided but doesn't exist
    """
    # Validate optional session_id
    if data.session_id is not None:
        result = await db.execute(select(Session).where(Session.id == data.session_id))
        session = result.scalar_one_or_none()
        
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SESSION_NOT_FOUND", "message": "Session not found"}
            )
    
    # Create activity with DRAFT status
    activity = Activity(
        session_id=data.session_id,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=ActivityPriority[data.priority],
        status=ActivityStatus.DRAFT,
        created_by=admin_id,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    
    # Persist to database
    db.add(activity)
    await db.flush()
    await db.commit()
    await db.refresh(activity)
    
    return activity


async def get_activity(
    activity_id: UUID,
    db: AsyncSession
) -> Activity:
    """
    Get activity by ID.
    
    Args:
        activity_id: Activity ID
        db: Database session
        
    Returns:
        Activity object
        
    Raises:
        404: Activity not found
    """
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    return activity


async def list_activities(
    db: AsyncSession,
    user_id: UUID,
    user_role: str,
    session_id: Optional[UUID] = None
) -> List[Activity]:
    """
    List activities (filtered by role and session).
    
    Args:
        db: Database session
        user_id: User ID
        user_role: User role ("admin" or "member")
        session_id: Optional session filter
        
    Returns:
        List of Activity objects
    """
    from app.models.activity_assignment import ActivityAssignment
    from sqlalchemy.orm import joinedload
    
    # Build base query
    query = select(Activity)
    
    # Apply role-based filtering
    if user_role == "admin":
        # Admin sees all activities they created
        query = query.where(Activity.created_by == user_id)
    elif user_role == "member":
        # Member sees only assigned activities
        # Join with activity_assignments to get assigned activities
        query = (
            select(Activity)
            .join(ActivityAssignment, ActivityAssignment.activity_id == Activity.id)
            .where(ActivityAssignment.user_id == user_id)
        )
    
    # Apply optional session filter
    if session_id is not None:
        query = query.where(Activity.session_id == session_id)
    
    # Order by creation date (newest first)
    query = query.order_by(Activity.created_at.desc())
    
    # Execute query
    result = await db.execute(query)
    activities = result.scalars().all()
    
    return list(activities)


async def update_activity(
    activity_id: UUID,
    data: ActivityUpdate,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """
    Update an activity (admin only, not cancelled/archived).
    
    Args:
        activity_id: Activity ID
        data: Activity update data
        admin_id: Admin user ID
        db: Database session
        
    Returns:
        Updated Activity object
        
    Raises:
        404: Activity not found or admin doesn't own it
        409: Activity is cancelled or archived
    """
    # Fetch activity
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Verify ownership (admin can only update their own activities)
    if activity.created_by != admin_id:
        # Don't leak ownership info - return 404 instead of 403
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Prevent updates to cancelled or archived activities
    if activity.status == ActivityStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ACTIVITY_CANCELLED", "message": "Cannot update cancelled activity"}
        )
    
    if activity.status == ActivityStatus.ARCHIVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ACTIVITY_ARCHIVED", "message": "Cannot update archived activity"}
        )
    
    # Update fields if provided
    if data.title is not None:
        activity.title = data.title
    
    if data.description is not None:
        activity.description = data.description
    
    if data.category is not None:
        activity.category = data.category
    
    if data.priority is not None:
        activity.priority = ActivityPriority[data.priority]
    
    # Update timestamp
    activity.updated_at = datetime.now(timezone.utc)
    
    # Persist changes
    await db.commit()
    await db.refresh(activity)
    
    return activity



async def publish_activity(
    activity_id: UUID,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """
    Publish an activity (DRAFT → PUBLISHED).
    
    Args:
        activity_id: Activity ID
        admin_id: Admin user ID
        db: Database session
        
    Returns:
        Updated Activity object
        
    Raises:
        404: Activity not found or admin doesn't own it
        409: Invalid state transition
    """
    # Fetch activity
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Verify ownership
    if activity.created_by != admin_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Validate state transition
    if activity.status != ActivityStatus.DRAFT:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "INVALID_STATE_TRANSITION", "message": "Only DRAFT activities can be published"}
        )
    
    # Update status
    activity.status = ActivityStatus.PUBLISHED
    activity.updated_at = datetime.now(timezone.utc)
    
    # Persist changes
    await db.commit()
    await db.refresh(activity)
    
    return activity


async def cancel_activity(
    activity_id: UUID,
    admin_id: UUID,
    reason: str,
    db: AsyncSession
) -> Activity:
    """
    Cancel an activity.
    
    Args:
        activity_id: Activity ID
        admin_id: Admin user ID
        reason: Cancellation reason
        db: Database session
        
    Returns:
        Updated Activity object
        
    Raises:
        404: Activity not found or admin doesn't own it
        409: Invalid state transition
    """
    # Fetch activity
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Verify ownership
    if activity.created_by != admin_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Validate state transition
    if activity.status in [ActivityStatus.CANCELLED, ActivityStatus.ARCHIVED]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "INVALID_STATE_TRANSITION", "message": "Cannot cancel already cancelled or archived activity"}
        )
    
    # Update status
    activity.status = ActivityStatus.CANCELLED
    activity.cancelled_by = admin_id
    activity.cancelled_reason = reason
    activity.cancelled_at = datetime.now(timezone.utc)
    activity.updated_at = datetime.now(timezone.utc)
    
    # Persist changes
    await db.commit()
    await db.refresh(activity)
    
    return activity


async def archive_activity(
    activity_id: UUID,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """
    Archive an activity.
    
    Args:
        activity_id: Activity ID
        admin_id: Admin user ID
        db: Database session
        
    Returns:
        Updated Activity object
        
    Raises:
        404: Activity not found or admin doesn't own it
        409: Invalid state transition
    """
    # Fetch activity
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Verify ownership
    if activity.created_by != admin_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Validate state transition
    if activity.status == ActivityStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "INVALID_STATE_TRANSITION", "message": "Cannot archive cancelled activity"}
        )
    
    if activity.status == ActivityStatus.ARCHIVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "INVALID_STATE_TRANSITION", "message": "Activity already archived"}
        )
    
    # Update status
    activity.status = ActivityStatus.ARCHIVED
    activity.archived_at = datetime.now(timezone.utc)
    activity.updated_at = datetime.now(timezone.utc)
    
    # Persist changes
    await db.commit()
    await db.refresh(activity)
    
    return activity
