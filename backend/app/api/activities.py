"""Activity API routes."""

from uuid import UUID
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.schemas.activity import ActivityCreate, ActivityUpdate, ActivityRead
from app.services import activity_service

router = APIRouter()


@router.post("", response_model=ActivityRead, status_code=201)
async def create_activity(
    data: ActivityCreate,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Create a new activity (admin only)."""
    activity = await activity_service.create_activity(data, current_user.id, db)
    return activity


@router.get("", response_model=List[ActivityRead])
async def list_activities(
    session_id: Optional[UUID] = Query(None),
    current_user = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List activities (role-based filtering)."""
    activities = await activity_service.list_activities(db, current_user.id, current_user.role, session_id)
    return activities


@router.get("/{activity_id}", response_model=ActivityRead)
async def get_activity(
    activity_id: UUID,
    current_user = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get activity by ID."""
    activity = await activity_service.get_activity(activity_id, db)
    return activity


@router.patch("/{activity_id}", response_model=ActivityRead)
async def update_activity(
    activity_id: UUID,
    data: ActivityUpdate,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Update activity (admin only)."""
    activity = await activity_service.update_activity(activity_id, data, current_user.id, db)
    return activity



@router.post("/{activity_id}/publish", response_model=ActivityRead)
async def publish_activity(
    activity_id: UUID,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Publish activity (DRAFT → PUBLISHED)."""
    activity = await activity_service.publish_activity(activity_id, current_user.id, db)
    return activity


@router.post("/{activity_id}/cancel", response_model=ActivityRead)
async def cancel_activity(
    activity_id: UUID,
    reason: str = Query(..., description="Cancellation reason"),
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Cancel activity."""
    activity = await activity_service.cancel_activity(activity_id, current_user.id, reason, db)
    return activity


@router.post("/{activity_id}/archive", response_model=ActivityRead)
async def archive_activity(
    activity_id: UUID,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Archive activity."""
    activity = await activity_service.archive_activity(activity_id, current_user.id, db)
    return activity
