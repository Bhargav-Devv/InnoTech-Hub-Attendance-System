"""Backup API Endpoints"""

from datetime import datetime
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, UserRole
from app.services.backup_service import BackupService
from app.schemas.backup import (
    BackupCreate,
    BackupResponse,
    BackupListResponse,
    BackupDetail,
    RestoreRequest,
    RestoreResponse,
    VerifyResponse
)


router = APIRouter(prefix="/backups", tags=["backups"])


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to require admin role"""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator permission required"
        )
    return current_user


@router.post("", response_model=BackupResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_backup(
    backup_data: BackupCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a manual backup.
    
    Only administrators may create manual backups.
    """
    # Validate backup type
    if backup_data.type != "MANUAL":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Only manual backups may be requested through this endpoint"
        )
    
    service = BackupService(db)
    return await service.create_backup(
        backup_type=backup_data.type,
        description=backup_data.description,
        initiated_by=current_user.id
    )


@router.get("", response_model=BackupListResponse)
async def get_backups(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100, alias="pageSize"),
    backup_type: Optional[str] = Query(None, alias="type"),
    status: Optional[str] = None,
    verified: Optional[bool] = None,
    start_date: Optional[datetime] = Query(None, alias="startDate"),
    end_date: Optional[datetime] = Query(None, alias="endDate"),
    search: Optional[str] = None,
    sort_by: str = Query("created_at", alias="sortBy"),
    sort_order: str = Query("desc", alias="sortOrder"),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Get paginated list of backups.
    
    Only administrators may retrieve backup information.
    """
    service = BackupService(db)
    return await service.get_backups(
        page=page,
        page_size=page_size,
        backup_type=backup_type,
        status=status,
        verified=verified,
        start_date=start_date,
        end_date=end_date,
        search=search,
        sort_by=sort_by,
        sort_order=sort_order
    )


@router.get("/{backup_id}", response_model=BackupDetail)
async def get_backup_detail(
    backup_id: UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Get detailed information about a specific backup.
    
    Only administrators may retrieve backup details.
    """
    service = BackupService(db)
    return await service.get_backup_detail(backup_id)


@router.post("/{backup_id}/restore", response_model=RestoreResponse, status_code=status.HTTP_202_ACCEPTED)
async def restore_backup(
    backup_id: UUID,
    restore_data: RestoreRequest,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Restore from a backup.
    
    Only administrators may restore backups.
    Only verified backups may be restored.
    """
    service = BackupService(db)
    return await service.restore_backup(
        backup_id=backup_id,
        reason=restore_data.reason,
        initiated_by=current_user.id
    )


@router.post("/{backup_id}/verify", response_model=VerifyResponse, status_code=status.HTTP_202_ACCEPTED)
async def verify_backup(
    backup_id: UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Verify backup integrity.
    
    Only administrators may initiate backup verification manually.
    """
    service = BackupService(db)
    return await service.verify_backup(backup_id)
