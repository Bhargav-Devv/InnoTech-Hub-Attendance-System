"""Reports API routes."""

from uuid import UUID
from typing import Optional
from fastapi import APIRouter, Depends, Query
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


@router.get("/activities.xlsx")
async def export_activities_report(
    event_id: Optional[UUID] = Query(None, description="Filter by event"),
    category: Optional[str] = Query(None, description="Filter by category"),
    priority: Optional[str] = Query(None, description="Filter by priority"),
    status: Optional[str] = Query(None, description="Filter by activity status"),
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Export bulk activities report as Excel with optional filters.
    
    Contract: GET /reports/activities.xlsx
    """
    excel_file = await reports_service.generate_activities_bulk_excel(
        admin_id=current_user.id,
        db=db,
        event_id=event_id,
        category=category,
        priority=priority,
        status=status
    )
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=activities_report.xlsx"}
    )


@router.get("/activities/{activity_id}.xlsx")
async def export_activity_report(
    activity_id: UUID,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Export comprehensive activity report as Excel.
    
    Includes assignments, progress history, evidence references, and review history.
    
    Contract: GET /reports/activities/{activityId}.xlsx
    """
    excel_file = await reports_service.generate_activity_report_excel(activity_id, current_user.id, db)
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=activity_report_{activity_id}.xlsx"}
    )
