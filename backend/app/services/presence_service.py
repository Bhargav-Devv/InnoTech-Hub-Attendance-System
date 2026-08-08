"""Presence service - record and track presence events."""

from uuid import UUID
from typing import List, Optional
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.presence_event import PresenceEvent, PresenceEventType, PresenceStatus
from app.models.attendance import AttendanceRecord
from app.models.session import Session
from app.services import boundary_service


async def record_presence_event(
    db: AsyncSession,
    attendance_id: UUID,
    event_type: str,
    lat: float,
    lng: float,
    accuracy: float,
    provider: str,
    captured_at: Optional[datetime],
    inside_boundary: bool,
    status: str
) -> PresenceEvent:
    """Record a presence event."""
    
    event = PresenceEvent(
        attendance_id=attendance_id,
        event_type=PresenceEventType[event_type],
        latitude=lat,
        longitude=lng,
        accuracy=accuracy,
        provider=provider,
        captured_at=captured_at,
        inside_boundary=inside_boundary,
        status=PresenceStatus[status] if status else None
    )
    
    db.add(event)
    await db.commit()
    await db.refresh(event)
    
    return event


async def submit_location_update(
    attendance_id: UUID,
    lat: float,
    lng: float,
    accuracy: float,
    provider: str,
    captured_at: Optional[datetime],
    db: AsyncSession
) -> dict:
    """Submit location update and determine status."""
    
    # Get attendance record and session
    result = await db.execute(
        select(AttendanceRecord).where(AttendanceRecord.id == attendance_id)
    )
    attendance = result.scalar_one_or_none()
    
    if not attendance:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Attendance record not found"})
    
    # Get session
    result = await db.execute(
        select(Session).where(Session.id == attendance.session_id)
    )
    session = result.scalar_one_or_none()
    
    # Check if inside boundary
    if session.boundary_type.value == "GEOJSON":
        inside = boundary_service.point_in_geojson(lat, lng, session.geojson)
    else:
        inside = boundary_service.point_in_captured_points(lat, lng, session.captured_points)
    
    # Determine status
    if inside:
        status = PresenceStatus.ACTIVE
        event_type = PresenceEventType.LOCATION_UPDATE
    else:
        status = PresenceStatus.OUTSIDE
        event_type = PresenceEventType.LEFT
    
    # Record event
    await record_presence_event(
        db=db,
        attendance_id=attendance_id,
        event_type=event_type.value,
        lat=lat,
        lng=lng,
        accuracy=accuracy,
        provider=provider,
        captured_at=captured_at,
        inside_boundary=inside,
        status=status.value
    )
    
    return {
        "status": status.value,
        "inside_boundary": inside
    }


async def get_presence_timeline(attendance_id: UUID, db: AsyncSession) -> List[PresenceEvent]:
    """Get presence timeline for an attendance record."""
    result = await db.execute(
        select(PresenceEvent).where(PresenceEvent.attendance_id == attendance_id).order_by(PresenceEvent.recorded_at)
    )
    return result.scalars().all()
