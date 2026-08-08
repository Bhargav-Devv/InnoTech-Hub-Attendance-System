"""Activity progress API routes."""

from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.progress import ProgressCreate, ProgressRead, ProgressTimelineItem
from app.services import progress_service

router = APIRouter()


@router.post(
    "/assignments/{assignment_id}/start",
    response_model=dict,
    status_code=200
)
async def start_assignment(
    assignment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Start an assigned activity.
    
    Only the assigned member can start the activity.
    Assignment must be in ASSIGNED status.
    """
    assignment = await progress_service.start_assignment(
        assignment_id=assignment_id,
        member_id=current_user.id,
        db=db
    )
    
    return {
        "success": True,
        "message": "Activity started successfully.",
        "data": {
            "assignment_id": str(assignment.id),
            "status": assignment.status.value,
            "started_at": assignment.started_at.isoformat() if assignment.started_at else None
        }
    }


@router.post(
    "/assignments/{assignment_id}/progress",
    response_model=dict,
    status_code=201
)
async def add_progress(
    assignment_id: UUID,
    data: ProgressCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Add a progress update to an activity.
    
    Only the assigned member can add progress updates.
    Progress updates are recorded chronologically.
    """
    progress = await progress_service.add_progress(
        assignment_id=assignment_id,
        data=data,
        member_id=current_user.id,
        db=db
    )
    
    return {
        "success": True,
        "message": "Progress update recorded successfully.",
        "data": {
            "progress_id": str(progress.id)
        }
    }


@router.get(
    "/assignments/{assignment_id}/progress",
    response_model=dict
)
async def get_progress_timeline(
    assignment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve the complete progress timeline.
    
    Members can view their own progress.
    Admins can view progress for activities they created.
    """
    progress_updates = await progress_service.get_progress_timeline(
        assignment_id=assignment_id,
        user_id=current_user.id,
        db=db
    )
    
    # Format response
    items = [
        {
            "progress_id": str(progress.id),
            "title": progress.title,
            "description": progress.description,
            "created_at": progress.created_at.isoformat()
        }
        for progress in progress_updates
    ]
    
    return {
        "success": True,
        "message": "Progress timeline retrieved successfully.",
        "data": {
            "items": items
        }
    }


@router.post(
    "/assignments/{assignment_id}/submit",
    response_model=dict,
    status_code=200
)
async def submit_for_review(
    assignment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Submit the completed activity for review.
    
    Activity must be IN_PROGRESS.
    At least one progress update is required.
    At least one evidence item is required.
    Only the assigned member can submit.
    """
    assignment = await progress_service.submit_for_review(
        assignment_id=assignment_id,
        member_id=current_user.id,
        db=db
    )
    
    return {
        "success": True,
        "message": "Activity submitted successfully.",
        "data": {
            "assignment_id": str(assignment.id),
            "status": assignment.status.value,
            "submitted_at": assignment.submitted_at.isoformat() if assignment.submitted_at else None
        }
    }


@router.get(
    "/assignments/{assignment_id}",
    response_model=dict
)
async def get_assignment_details(
    assignment_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve complete assignment details.
    
    Returns assignment status, activity info, and lifecycle timestamps.
    """
    from sqlalchemy import select
    from sqlalchemy.orm import joinedload
    from app.models.activity_assignment import ActivityAssignment
    
    # Fetch assignment with activity
    result = await db.execute(
        select(ActivityAssignment)
        .where(ActivityAssignment.id == assignment_id)
        .options(joinedload(ActivityAssignment.activity))
    )
    assignment = result.scalar_one_or_none()
    
    if not assignment:
        from fastapi import HTTPException, status as http_status
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail={"code": "ASSIGNMENT_NOT_FOUND", "message": "Assignment not found"}
        )
    
    # Check authorization
    if assignment.user_id != current_user.id and assignment.activity.created_by != current_user.id:
        from fastapi import HTTPException, status as http_status
        raise HTTPException(
            status_code=http_status.HTTP_403_FORBIDDEN,
            detail={"code": "NOT_AUTHORIZED", "message": "Not authorized to view this assignment"}
        )
    
    return {
        "success": True,
        "message": "Assignment retrieved successfully.",
        "data": {
            "assignment_id": str(assignment.id),
            "activity": {
                "id": str(assignment.activity_id),
                "title": assignment.activity.title,
                "priority": assignment.activity.priority.value
            },
            "status": assignment.status.value,
            "started_at": assignment.started_at.isoformat() if assignment.started_at else None,
            "submitted_at": assignment.submitted_at.isoformat() if assignment.submitted_at else None
        }
    }
