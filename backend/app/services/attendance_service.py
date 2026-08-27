"""Attendance service - check-in with boundary detection (NO RADIUS)."""

from uuid import UUID
from typing import Optional
from datetime import datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status, UploadFile
import os
import hashlib

from app.models.session import Session, SessionStatus
from app.models.attendance import AttendanceRecord, AttendanceStatus
from app.models.presence_event import PresenceEvent, PresenceEventType, PresenceStatus
from app.services import boundary_service


async def check_in(
    session_id: UUID,
    member_id: UUID,
    lat: float,
    lng: float,
    gps_accuracy: float,
    photo_file: UploadFile,
    db: AsyncSession
) -> AttendanceRecord:
    """Check-in using boundary detection (NO Haversine distance)."""
    from app.services import sessions_service
    
    # Get session
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    
    # Compute current status
    computed_status = sessions_service.compute_session_status(session)
    if session.status != computed_status:
        session.status = computed_status
        await db.commit()
        await db.refresh(session)
    
    # Check session is open
    if session.status != SessionStatus.OPEN:
        raise HTTPException(422, detail={"code": "SESSION_NOT_OPEN", "message": "Session is not currently open for check-in"})
    
    # Check for duplicate
    dup_result = await db.execute(
        select(AttendanceRecord).where(
            AttendanceRecord.session_id == session_id,
            AttendanceRecord.member_id == member_id
        )
    )
    if dup_result.scalar_one_or_none():
        raise HTTPException(409, detail={"code": "DUPLICATE_CHECK_IN", "message": "You have already checked in to this session"})
    
    # Detect if inside boundary (NO HAVERSINE - use shapely)
    if session.boundary_type.value == "GEOJSON":
        inside = boundary_service.point_in_geojson(lat, lng, session.geojson)
        distance_meters = boundary_service.calculate_distance_to_boundary(lat, lng, session.geojson)
    elif session.boundary_type.value == "CAPTURED_POINTS":
        inside = boundary_service.point_in_captured_points(lat, lng, session.captured_points)
        # Convert captured points to GeoJSON for distance calculation
        geojson = boundary_service.convert_captured_points_to_geojson(session.captured_points)
        distance_meters = boundary_service.calculate_distance_to_boundary(lat, lng, geojson)
    else:
        raise HTTPException(500, detail={"code": "INVALID_BOUNDARY_TYPE", "message": "Unknown boundary type"})
    
    # Determine status
    if not inside:
        if gps_accuracy <= 30:
            raise HTTPException(422, detail={
                "code": "OUTSIDE_BOUNDARY",
                "message": "You are outside the event boundary"
            })
        else:
            final_status = AttendanceStatus.PENDING_VERIFICATION
            flag_reason = "GPS_ACCURACY_TOO_LOW"
    else:
        # Check if late
        now = datetime.now(timezone.utc)
        grace_end = session.start_time + timedelta(minutes=session.grace_period_minutes)
        if now > grace_end:
            final_status = AttendanceStatus.LATE
        else:
            final_status = AttendanceStatus.PRESENT
        flag_reason = None
    
    # Save photo
    photo_path = await save_photo(photo_file, member_id, session_id)
    
    # Create attendance record
    attendance = AttendanceRecord(
        session_id=session_id,
        member_id=member_id,
        check_in_time=datetime.now(timezone.utc),
        latitude=lat,
        longitude=lng,
        gps_accuracy_meters=gps_accuracy,
        distance_meters=distance_meters,
        photo_path=photo_path,
        final_status=final_status,
        flag_reason=flag_reason
    )
    
    db.add(attendance)
    await db.flush()
    
    # Create CHECK_IN presence event
    presence_event = PresenceEvent(
        attendance_id=attendance.id,
        event_type=PresenceEventType.CHECK_IN,
        latitude=lat,
        longitude=lng,
        accuracy=gps_accuracy,
        provider="gps",
        captured_at=None,
        inside_boundary=inside,
        status=PresenceStatus.ACTIVE
    )
    
    db.add(presence_event)
    await db.commit()
    await db.refresh(attendance)
    
    return attendance


async def save_photo(photo_file: UploadFile, member_id: UUID, session_id: UUID) -> str:
    """Save uploaded photo and return path."""
    # Create media directory
    media_dir = "media"
    os.makedirs(media_dir, exist_ok=True)
    
    # Generate filename
    ext = photo_file.filename.split(".")[-1] if "." in photo_file.filename else "jpg"
    filename = f"{session_id}_{member_id}.{ext}"
    filepath = os.path.join(media_dir, filename)
    
    # Save file
    with open(filepath, "wb") as f:
        content = await photo_file.read()
        f.write(content)
    
    return filepath


async def get_attendance_history(member_id: UUID, db: AsyncSession):
    """Get member's attendance history."""
    from sqlalchemy.orm import selectinload
    
    result = await db.execute(
        select(AttendanceRecord)
        .options(selectinload(AttendanceRecord.session))
        .where(AttendanceRecord.member_id == member_id)
        .order_by(AttendanceRecord.created_at.desc())
    )
    return result.scalars().all()



async def check_out(
    attendance_id: UUID,
    member_id: UUID,
    lat: float,
    lng: float,
    accuracy: float,
    captured_at: Optional[datetime],
    db: AsyncSession
) -> AttendanceRecord:
    """
    Check out from an attendance session.
    
    Args:
        attendance_id: Attendance record ID
        member_id: Member performing check-out (for authorization)
        lat: Current latitude
        lng: Current longitude
        accuracy: GPS accuracy in meters
        captured_at: Client device timestamp (optional)
        db: Database session
        
    Returns:
        Updated attendance record with duration calculated
        
    Raises:
        404: Attendance not found
        403: Not authorized (not member's own attendance)
        409: Already checked out
    """
    from app.services import duration_service, presence_service
    
    # Get attendance record
    result = await db.execute(
        select(AttendanceRecord).where(AttendanceRecord.id == attendance_id)
    )
    attendance = result.scalar_one_or_none()
    
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Attendance record not found"}
        )
    
    # Verify member owns this attendance
    if attendance.member_id != member_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "FORBIDDEN", "message": "You can only check out your own attendance"}
        )
    
    # Check if already checked out
    if attendance.checked_out:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ALREADY_CHECKED_OUT", "message": "Already checked out"}
        )
    
    # Calculate outside duration
    outside_minutes = await duration_service.calculate_outside_duration(attendance_id, db)
    
    # Set check-out time
    check_out_time = datetime.now(timezone.utc)
    
    # Calculate total duration
    total_minutes, inside_minutes = duration_service.calculate_attendance_duration(
        attendance.check_in_time,
        check_out_time,
        outside_minutes
    )
    
    # Update attendance record
    attendance.check_out_time = check_out_time
    attendance.attendance_duration_minutes = total_minutes
    attendance.outside_duration_minutes = outside_minutes
    attendance.checked_out = True
    
    # Create CHECK_OUT presence event
    await presence_service.record_presence_event(
        db=db,
        attendance_id=attendance_id,
        event_type="CHECK_OUT",
        lat=lat,
        lng=lng,
        accuracy=accuracy,
        provider="gps",
        captured_at=captured_at,
        inside_boundary=True,  # Check-out location not validated
        status="ACTIVE"
    )
    
    await db.commit()
    await db.refresh(attendance)
    
    return attendance
