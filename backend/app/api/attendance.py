"""Attendance API routes."""

from uuid import UUID
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_member
from app.schemas.attendance import (
    AttendanceCheckInResponse, 
    AttendanceHistoryItem,
    AttendanceCheckOut,
    AttendanceCheckOutResponse
)
from app.services import attendance_service

router = APIRouter()


@router.post("/check-in", response_model=AttendanceCheckInResponse, status_code=201)
async def check_in(
    session_id: UUID = Form(...),
    latitude: float = Form(...),
    longitude: float = Form(...),
    gps_accuracy_meters: float = Form(...),
    photo: UploadFile = File(...),
    current_user = Depends(require_member),
    db: AsyncSession = Depends(get_db)
):
    """Check in to a session (member only)."""
    attendance = await attendance_service.check_in(
        session_id=session_id,
        member_id=current_user.id,
        lat=latitude,
        lng=longitude,
        gps_accuracy=gps_accuracy_meters,
        photo_file=photo,
        db=db
    )
    return attendance


@router.get("/history", response_model=List[AttendanceHistoryItem])
async def get_attendance_history(
    current_user = Depends(require_member),
    db: AsyncSession = Depends(get_db)
):
    """Get member's attendance history."""
    records = await attendance_service.get_attendance_history(current_user.id, db)
    return [
        {
            "session_id": r.session_id,
            "session_title": r.session.title,
            "check_in_time": r.check_in_time,
            "final_status": r.final_status.value
        }
        for r in records
    ]



@router.post("/check-out", response_model=AttendanceCheckOutResponse)
async def check_out(
    data: AttendanceCheckOut,
    current_user = Depends(require_member),
    db: AsyncSession = Depends(get_db)
):
    """Check out from a session (member only)."""
    attendance = await attendance_service.check_out(
        attendance_id=data.attendance_id,
        member_id=current_user.id,
        lat=data.latitude,
        lng=data.longitude,
        accuracy=data.accuracy,
        captured_at=data.captured_at,
        db=db
    )
    return attendance
