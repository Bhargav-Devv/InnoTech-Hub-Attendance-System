# Complete Remaining Backend Files

This document contains all remaining file content. Copy each section to create the files.

## Status: 21/31 files complete, 10 remaining

---

## 1. app/services/attendance_service.py

```python
"""Attendance service - check-in with boundary detection (NO RADIUS)."""

from uuid import UUID
from typing import Optional
from datetime import datetime, timedelta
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
    
    # Get session
    result = await db.execute(select(Session).where(Session.id == session_id))
    session = result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    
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
    elif session.boundary_type.value == "CAPTURED_POINTS":
        inside = boundary_service.point_in_captured_points(lat, lng, session.captured_points)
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
        now = datetime.utcnow()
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
        check_in_time=datetime.utcnow(),
        latitude=lat,
        longitude=lng,
        gps_accuracy_meters=gps_accuracy,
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
    result = await db.execute(
        select(AttendanceRecord).where(AttendanceRecord.member_id == member_id).order_by(AttendanceRecord.created_at.desc())
    )
    return result.scalars().all()
```

---

## 2. app/services/presence_service.py

```python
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
```

---

## 3. app/services/reports_service.py

```python
"""Reports service - Excel export."""

from uuid import UUID
from io import BytesIO
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException
from openpyxl import Workbook

from app.models.session import Session
from app.models.attendance import AttendanceRecord
from app.models.user import User


async def generate_attendance_excel(session_id: UUID, admin_id: UUID, db: AsyncSession) -> BytesIO:
    """Generate Excel attendance report."""
    
    # Get session
    result = await db.execute(
        select(Session).where(Session.id == session_id, Session.created_by == admin_id)
    )
    session = result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "Session not found"})
    
    # Get attendance records
    result = await db.execute(
        select(AttendanceRecord, User).join(User, AttendanceRecord.member_id == User.id).where(AttendanceRecord.session_id == session_id)
    )
    records = result.all()
    
    # Create workbook
    wb = Workbook()
    
    # Sheet 1: Attendance Summary
    ws1 = wb.active
    ws1.title = "Attendance Summary"
    ws1.append(["Member ID", "Name", "Session", "Date", "Check-in Time", "GPS Accuracy (m)", "Final Status"])
    
    for attendance, user in records:
        ws1.append([
            str(attendance.member_id),
            user.full_name,
            session.title,
            str(session.date),
            str(attendance.check_in_time),
            attendance.gps_accuracy_meters,
            attendance.final_status.value
        ])
    
    # Sheet 2: Photo Evidence
    ws2 = wb.create_sheet("Photo Evidence")
    ws2.append(["Member ID", "Session ID", "Photo Reference", "Capture Time"])
    
    for attendance, user in records:
        ws2.append([
            str(attendance.member_id),
            str(session_id),
            attendance.photo_path,
            str(attendance.check_in_time)
        ])
    
    # Save to BytesIO
    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    return output
```

---

## 4. app/api/__init__.py

```python
# API routes
```

---

## 5. app/api/auth.py

```python
"""Authentication API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.schemas.auth import LoginRequest, TokenResponse, UserRead
from app.services import auth_service

router = APIRouter()


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Authenticate and return JWT token."""
    result = await auth_service.login(data.email, data.password, db)
    return result


@router.get("/me", response_model=UserRead)
async def get_me(current_user = Depends(get_current_user)):
    """Get current user profile."""
    return current_user
```

---

## 6. app/api/sessions.py

```python
"""Sessions API routes."""

from uuid import UUID
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.schemas.session import SessionCreate, SessionRead, SessionListItem
from app.services import sessions_service

router = APIRouter()


@router.post("", response_model=SessionRead, status_code=201)
async def create_session(
    data: SessionCreate,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Create a new session (admin only)."""
    session = await sessions_service.create_session(data, current_user.id, db)
    return session


@router.get("", response_model=List[SessionListItem])
async def list_sessions(
    current_user = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List sessions (role-filtered)."""
    sessions = await sessions_service.get_sessions(current_user, db)
    return sessions


@router.get("/{session_id}", response_model=SessionRead)
async def get_session(
    session_id: UUID,
    current_user = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get session detail."""
    session = await sessions_service.get_session(session_id, current_user, db)
    return session


@router.patch("/{session_id}/close", response_model=SessionRead)
async def close_session(
    session_id: UUID,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Close a session (admin only)."""
    session = await sessions_service.close_session(session_id, current_user.id, db)
    return session
```

---

## 7. app/api/attendance.py

```python
"""Attendance API routes."""

from uuid import UUID
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_member
from app.schemas.attendance import AttendanceCheckInResponse, AttendanceHistoryItem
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
```

---

## 8. app/api/presence.py

```python
"""Presence monitoring API routes."""

from uuid import UUID
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_member
from app.schemas.presence import PresenceLocationCreate, PresenceLocationResponse, PresenceTimelineResponse
from app.services import presence_service

router = APIRouter()


@router.post("/location", response_model=PresenceLocationResponse)
async def submit_location(
    data: PresenceLocationCreate,
    current_user = Depends(require_member),
    db: AsyncSession = Depends(get_db)
):
    """Submit GPS location update."""
    result = await presence_service.submit_location_update(
        attendance_id=data.attendance_id,
        lat=data.latitude,
        lng=data.longitude,
        accuracy=data.accuracy,
        provider=data.provider,
        captured_at=data.captured_at,
        db=db
    )
    return {
        "success": True,
        "message": "Location received.",
        "data": result
    }


@router.get("/{attendance_id}", response_model=PresenceTimelineResponse)
async def get_presence_timeline(
    attendance_id: UUID,
    current_user = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get presence timeline."""
    events = await presence_service.get_presence_timeline(attendance_id, db)
    
    return {
        "attendance_id": attendance_id,
        "member_id": events[0].attendance_record.member_id if events else None,
        "session_id": events[0].attendance_record.session_id if events else None,
        "events": events,
        "current_status": events[-1].status.value if events else None,
        "last_update": events[-1].recorded_at if events else None
    }
```

---

## 9. app/api/reports.py

```python
"""Reports API routes."""

from uuid import UUID
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_admin
from app.services import reports_service

router = APIRouter()


@router.get("/attendance.xlsx")
async def export_attendance(
    session_id: UUID,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Export attendance report as Excel."""
    excel_file = await reports_service.generate_attendance_excel(session_id, current_user.id, db)
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=attendance_{session_id}.xlsx"}
    )
```

---

## 10. app/main.py

```python
"""FastAPI main application."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api import auth, sessions, attendance, presence, reports

# Create FastAPI app
app = FastAPI(
    title=settings.APP_TITLE,
    version=settings.APP_VERSION,
    debug=settings.DEBUG
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(sessions.router, prefix="/sessions", tags=["Sessions"])
app.include_router(attendance.router, prefix="/attendance", tags=["Attendance"])
app.include_router(presence.router, prefix="/presence", tags=["Presence"])
app.include_router(reports.router, prefix="/reports", tags=["Reports"])


@app.get("/")
def root():
    """API root endpoint."""
    return {
        "message": "InnoTech Hub Attendance API - Phase 2",
        "version": settings.APP_VERSION,
        "docs": "/docs"
    }


@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}
```

---

## NEXT: Create Migration

After creating all files above, run:

```bash
cd backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic revision --autogenerate -m "initial schema with boundaries and presence"
alembic upgrade head
```

Then create seed data and run the server.
