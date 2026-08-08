"""Audit log API routes."""

from uuid import UUID
from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_admin
from app.schemas.audit import AuditLogRead, AuditLogListResponse
from app.services import audit_service

router = APIRouter()


@router.get("", response_model=dict)
async def get_audit_logs(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Records per page"),
    actor_id: Optional[UUID] = Query(None, description="Filter by administrator"),
    action: Optional[str] = Query(None, description="Filter by action type"),
    resource_type: Optional[str] = Query(None, description="Filter by affected resource"),
    from_date: Optional[datetime] = Query(None, alias="from", description="Start date"),
    to_date: Optional[datetime] = Query(None, alias="to", description="End date"),
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve audit log records (admin only).
    
    Returns paginated audit logs with optional filters.
    """
    audit_logs, total_records, total_pages = await audit_service.get_audit_history(
        db=db,
        page=page,
        page_size=page_size,
        actor_id=actor_id,
        action_type=action,
        resource_type=resource_type,
        from_date=from_date,
        to_date=to_date
    )
    
    # Convert to response format
    items = [AuditLogRead.model_validate(log) for log in audit_logs]
    
    return {
        "success": True,
        "message": "Audit logs retrieved successfully.",
        "data": {
            "items": items,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_records": total_records,
                "total_pages": total_pages
            }
        }
    }


@router.get("/{audit_id}", response_model=dict)
async def get_audit_log(
    audit_id: UUID,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve a single audit log record by ID (admin only).
    """
    audit_log = await audit_service.get_audit_log_by_id(db, audit_id)
    
    return {
        "success": True,
        "message": "Audit record retrieved successfully.",
        "data": AuditLogRead.model_validate(audit_log)
    }


@router.get("/entity/{entity_type}/{entity_id}", response_model=dict)
async def get_entity_audit_history(
    entity_type: str,
    entity_id: UUID,
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Records per page"),
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve audit history for a specific entity (admin only).
    """
    audit_logs, total_records, total_pages = await audit_service.get_entity_history(
        db=db,
        entity_type=entity_type,
        entity_id=entity_id,
        page=page,
        page_size=page_size
    )
    
    # Convert to response format
    items = [AuditLogRead.model_validate(log) for log in audit_logs]
    
    return {
        "success": True,
        "message": "Entity audit history retrieved successfully.",
        "data": {
            "items": items,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_records": total_records,
                "total_pages": total_pages
            }
        }
    }
