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
    
    # Initialize assignment_count for new activity
    activity.assignment_count = 0
    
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
        Activity object with assignment_count populated
        
    Raises:
        404: Activity not found
    """
    from sqlalchemy import func, select as sql_select
    from app.models.activity_assignment import ActivityAssignment
    
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Populate assignment_count
    count_query = sql_select(func.count()).select_from(ActivityAssignment).where(
        ActivityAssignment.activity_id == activity.id
    )
    count_result = await db.execute(count_query)
    activity.assignment_count = count_result.scalar() or 0
    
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
        List of Activity objects with assignment_count populated
    """
    from app.models.activity_assignment import ActivityAssignment
    from sqlalchemy.orm import joinedload
    from sqlalchemy import func, select as sql_select
    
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
    
    # Populate assignment_count for each activity
    for activity in activities:
        count_query = sql_select(func.count()).select_from(ActivityAssignment).where(
            ActivityAssignment.activity_id == activity.id
        )
        count_result = await db.execute(count_query)
        activity.assignment_count = count_result.scalar() or 0
    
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


async def duplicate_activity(
    activity_id: UUID,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """
    Duplicate an activity by creating a copy with a new ID.
    
    Creates a new activity copying only the core fields (title, description,
    category, priority, session_id). Does NOT copy: assignments, evidence,
    progress, reviews, notifications, history, status, or metadata.
    
    The new activity always starts as DRAFT with a new ID.
    
    Args:
        activity_id: Original activity ID to duplicate
        admin_id: Admin user ID (becomes creator of the duplicate)
        db: Database session
        
    Returns:
        Newly created Activity object
        
    Raises:
        404: Original activity not found or admin doesn't own it
    """
    # Fetch original activity
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    original = result.scalar_one_or_none()
    
    if not original:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Verify ownership (only owner can duplicate)
    if original.created_by != admin_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Create duplicate with NEW ID and DRAFT status
    duplicate = Activity(
        session_id=original.session_id,  # Copy session association
        title=f"{original.title} (Copy)",  # Indicate it's a copy
        description=original.description,  # Copy description
        category=original.category,  # Copy category
        priority=original.priority,  # Copy priority
        status=ActivityStatus.DRAFT,  # Always start as DRAFT
        created_by=admin_id,  # Current admin is creator
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
        # Do NOT copy: cancelled fields, archived fields, assignments, etc.
    )
    
    # Persist to database
    db.add(duplicate)
    await db.flush()
    await db.commit()
    await db.refresh(duplicate)
    
    return duplicate


async def choose_activity(
    activity_id: UUID,
    member_id: UUID,
    db: AsyncSession
):
    """
    Member self-assigns to a published activity (member only).
    
    Business rules:
    - Activity must exist
    - Activity status must be PUBLISHED
    - Activity must belong to a session (session_id not null)
    - Member must not already have an assignment for this activity
    - Creates ActivityAssignment with assigned_by = member_id (self-assignment)
    
    Args:
        activity_id: Activity ID to choose
        member_id: Member user ID (from JWT)
        db: Database session
        
    Returns:
        Created ActivityAssignment object
        
    Raises:
        404: Activity not found
        409: Activity not published, no session, or already assigned
    """
    from app.models.activity_assignment import ActivityAssignment, AssignmentStatus
    
    # Fetch activity
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Verify activity is published
    if activity.status != ActivityStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ACTIVITY_NOT_PUBLISHED", "message": "Only published activities can be chosen"}
        )
    
    # Verify activity belongs to a session
    if activity.session_id is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ACTIVITY_NOT_IN_SESSION", "message": "Activity must belong to a session"}
        )
    
    # Check for existing assignment (duplicate prevention)
    result = await db.execute(
        select(ActivityAssignment).where(
            ActivityAssignment.activity_id == activity_id,
            ActivityAssignment.user_id == member_id
        )
    )
    existing = result.scalar_one_or_none()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ALREADY_ASSIGNED", "message": "You are already assigned to this activity"}
        )
    
    # Create self-assignment
    assignment = ActivityAssignment(
        activity_id=activity_id,
        user_id=member_id,
        assigned_by=member_id,  # Member assigns themselves
        status=AssignmentStatus.ASSIGNED,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    
    db.add(assignment)
    await db.commit()
    await db.refresh(assignment)
    
    return assignment
