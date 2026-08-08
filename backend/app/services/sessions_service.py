"""Sessions service - CRUD operations with boundary validation."""

from uuid import UUID
from typing import List, Optional
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status

from app.models.session import Session, SessionStatus
from app.models.user import User
from app.schemas.session import SessionCreate
from app.services import boundary_service


async def create_session(data: SessionCreate, admin_id: UUID, db: AsyncSession) -> Session:
    """
    Create a new session with boundary validation.
    
    Args:
        data: Session creation data
        admin_id: Admin user ID
        db: Database session
        
    Returns:
        Created session
    """
    # Validate and convert boundary
    if data.boundary_type == "GEOJSON":
        # Validate GeoJSON
        boundary_dict = data.boundary.dict() if hasattr(data.boundary, 'dict') else data.boundary
        boundary_service.validate_geojson(boundary_dict)
        geojson = boundary_dict
        captured_points = None
    elif data.boundary_type == "CAPTURED_POINTS":
        # Validate captured points
        points = [p.dict() if hasattr(p, 'dict') else p for p in data.boundary]
        boundary_service.validate_captured_points(points)
        # Convert to GeoJSON for storage
        geojson = boundary_service.convert_captured_points_to_geojson(points)
        captured_points = points
    else:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "code": "INVALID_BOUNDARY_TYPE",
                "message": "boundary_type must be GEOJSON or CAPTURED_POINTS"
            }
        )
    
    # Create session
    session = Session(
        title=data.title,
        purpose=data.purpose,
        date=data.date,
        start_time=data.start_time,
        end_time=data.end_time,
        grace_period_minutes=data.grace_period_minutes,
        boundary_type=data.boundary_type,
        geojson=geojson,
        captured_points=captured_points,
        gps_update_interval=data.gps_update_interval,
        outside_grace_period=data.outside_grace_period,
        auto_timeout_minutes=data.auto_timeout_minutes,
        created_by=admin_id,
        status=SessionStatus.SCHEDULED
    )
    
    db.add(session)
    await db.commit()
    await db.refresh(session)
    
    return session


async def get_sessions(user: User, db: AsyncSession) -> List[Session]:
    """
    Get sessions based on user role.
    
    Args:
        user: Current user
        db: Database session
        
    Returns:
        List of sessions
    """
    if user.role.value == "admin":
        # Admin sees all their sessions
        result = await db.execute(
            select(Session).where(Session.created_by == user.id).order_by(Session.created_at.desc())
        )
    else:
        # Member sees only open sessions
        result = await db.execute(
            select(Session).where(Session.status == SessionStatus.OPEN).order_by(Session.start_time)
        )
    
    return result.scalars().all()


async def get_session(session_id: UUID, user: User, db: AsyncSession) -> Session:
    """
    Get session detail.
    
    Args:
        session_id: Session ID
        user: Current user
        db: Database session
        
    Returns:
        Session with attendance records
    """
    result = await db.execute(
        select(Session).where(Session.id == session_id)
    )
    session = result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Session not found"}
        )
    
    # Admin must own the session
    if user.role.value == "admin" and session.created_by != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Session not found or not owned by this admin"}
        )
    
    return session


async def close_session(session_id: UUID, admin_id: UUID, db: AsyncSession) -> Session:
    """
    Manually close a session.
    
    Args:
        session_id: Session ID
        admin_id: Admin user ID
        db: Database session
        
    Returns:
        Updated session
    """
    result = await db.execute(
        select(Session).where(Session.id == session_id, Session.created_by == admin_id)
    )
    session = result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Session not found or not owned by this admin"}
        )
    
    if session.status == SessionStatus.CLOSED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ALREADY_CLOSED", "message": "Session is already closed"}
        )
    
    session.status = SessionStatus.CLOSED
    await db.commit()
    await db.refresh(session)
    
    return session
