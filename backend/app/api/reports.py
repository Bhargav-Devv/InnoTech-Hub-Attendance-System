"""Reports API routes."""

from uuid import UUID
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


@router.get("/activity.xlsx")
async def export_activity_report(
    activity_id: UUID = Query(..., description="Activity ID to generate report for"),
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Export comprehensive activity report as Excel.
    
    Includes assignments, progress history, evidence references, and review history.
    
    Milestone 17: Activity Reporting
    """
    excel_file = await reports_service.generate_activity_report_excel(activity_id, current_user.id, db)
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=activity_report_{activity_id}.xlsx"}
    )
