"""Backup Service

This service manages backup metadata and coordinates backup operations.

NOTE: This implementation tracks backup metadata only. Actual database backup/restore
operations would be performed by external tools (pg_dump, pg_restore) or backup systems
in a production environment.
"""

from datetime import datetime, timezone, timedelta
from typing import Optional, List
from uuid import UUID
import uuid
import hashlib

from sqlalchemy import select, func, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.backup_metadata import BackupMetadata
from app.models.user import User
from app.schemas.backup import (
    BackupResponse,
    BackupListResponse,
    BackupListItem,
    BackupDetail,
    CreatedByInfo,
    StorageInfo,
    RestoreHistoryInfo,
    RestoreResponse,
    VerifyResponse
)


class BackupService:
    """Service for managing backup operations and metadata"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create_backup(
        self,
        backup_type: str,
        description: Optional[str],
        initiated_by: Optional[UUID]
    ) -> BackupResponse:
        """
        Create a new backup operation.
        
        This creates metadata for a backup and initiates the backup process.
        In production, this would trigger actual pg_dump or backup tool execution.
        
        Args:
            backup_type: Type of backup (MANUAL, SCHEDULED)
            description: Optional description
            initiated_by: User ID who initiated (None for scheduled)
            
        Returns:
            BackupResponse with backup details
            
        Raises:
            HTTPException: If another backup is in progress
        """
        # Check if another backup is in progress
        if await self._is_backup_in_progress():
            raise HTTPException(
                status_code=409,
                detail="Another backup operation is already in progress"
            )
        
        # Create backup metadata
        backup = BackupMetadata(
            id=uuid.uuid4(),
            backup_type=backup_type,
            started_at=datetime.now(timezone.utc),
            completed_at=None,
            status="IN_PROGRESS",
            verification_status="PENDING",
            initiated_by=initiated_by,
            description=description,
            storage_location="Local Storage",
            created_at=datetime.now(timezone.utc)
        )
        
        self.db.add(backup)
        await self.db.commit()
        await self.db.refresh(backup)
        
        # In production, this would trigger actual backup execution
        # For now, we'll mark it as a simulated backup
        
        return BackupResponse(
            backup_id=backup.id,
            type=backup.backup_type,
            status=backup.status,
            started_at=backup.started_at,
            message="Backup started successfully."
        )
    
    async def get_backups(
        self,
        page: int = 1,
        page_size: int = 20,
        backup_type: Optional[str] = None,
        status: Optional[str] = None,
        verified: Optional[bool] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        search: Optional[str] = None,
        sort_by: str = "created_at",
        sort_order: str = "desc"
    ) -> BackupListResponse:
        """
        Retrieve paginated list of backups with filtering.
        
        Args:
            page: Page number (1-indexed)
            page_size: Records per page
            backup_type: Filter by type
            status: Filter by status
            verified: Filter by verification status
            start_date: Filter by creation date (start)
            end_date: Filter by creation date (end)
            search: Search in description
            sort_by: Sort field
            sort_order: Sort direction
            
        Returns:
            Paginated backup list
        """
        # Build query
        query = select(BackupMetadata)
        
        # Apply filters
        if backup_type:
            query = query.where(BackupMetadata.backup_type == backup_type)
        if status:
            query = query.where(BackupMetadata.status == status)
        if verified is not None:
            if verified:
                query = query.where(BackupMetadata.verification_status == "VERIFIED")
            else:
                query = query.where(or_(
                    BackupMetadata.verification_status.is_(None),
                    BackupMetadata.verification_status != "VERIFIED"
                ))
        if start_date:
            query = query.where(BackupMetadata.created_at >= start_date)
        if end_date:
            query = query.where(BackupMetadata.created_at <= end_date)
        if search:
            query = query.where(BackupMetadata.description.ilike(f"%{search}%"))
        
        # Get total count
        count_query = select(func.count()).select_from(query.subquery())
        total_result = await self.db.execute(count_query)
        total_records = total_result.scalar_one()
        
        # Apply sorting
        sort_column = getattr(BackupMetadata, sort_by, BackupMetadata.created_at)
        if sort_order.lower() == "asc":
            query = query.order_by(sort_column.asc())
        else:
            query = query.order_by(sort_column.desc())
        
        # Apply pagination
        offset = (page - 1) * page_size
        query = query.offset(offset).limit(page_size)
        
        # Execute query
        result = await self.db.execute(query)
        backups = result.scalars().all()
        
        # Calculate total pages
        total_pages = (total_records + page_size - 1) // page_size
        
        # Convert to list items
        backup_items = [
            BackupListItem(
                backup_id=backup.id,
                type=backup.backup_type,
                status=backup.status,
                verified=(backup.verification_status == "VERIFIED"),
                size=self._format_size(backup.size_bytes) if backup.size_bytes else None,
                created_at=backup.created_at,
                completed_at=backup.completed_at,
                description=backup.description
            )
            for backup in backups
        ]
        
        return BackupListResponse(
            page=page,
            pageSize=page_size,
            totalRecords=total_records,
            totalPages=total_pages,
            backups=backup_items
        )
    
    async def get_backup_detail(self, backup_id: UUID) -> BackupDetail:
        """
        Get detailed information about a specific backup.
        
        Args:
            backup_id: Backup identifier
            
        Returns:
            Detailed backup information
            
        Raises:
            HTTPException: If backup not found
        """
        stmt = select(BackupMetadata).where(BackupMetadata.id == backup_id)
        result = await self.db.execute(stmt)
        backup = result.scalar_one_or_none()
        
        if not backup:
            raise HTTPException(status_code=404, detail="Backup not found")
        
        # Get creator info
        if backup.initiated_by:
            stmt = select(User).where(User.id == backup.initiated_by)
            result = await self.db.execute(stmt)
            user = result.scalar_one_or_none()
            created_by = CreatedByInfo(
                user_id=user.id if user else None,
                name=user.full_name if user else "Unknown User"
            )
        else:
            created_by = CreatedByInfo(
                user_id=None,
                name="System Scheduler"
            )
        
        return BackupDetail(
            backup_id=backup.id,
            type=backup.backup_type,
            status=backup.status,
            verified=(backup.verification_status == "VERIFIED"),
            description=backup.description,
            size=self._format_size(backup.size_bytes) if backup.size_bytes else None,
            created_at=backup.created_at,
            completed_at=backup.completed_at,
            verified_at=backup.verified_at,
            created_by=created_by,
            storage=StorageInfo(
                location=backup.storage_location or "Local Storage",
                checksum=backup.checksum
            ),
            restore_history=RestoreHistoryInfo(
                restoreCount=backup.restore_count,
                lastRestoredAt=backup.last_restored_at
            )
        )
    
    async def restore_backup(
        self,
        backup_id: UUID,
        reason: str,
        initiated_by: UUID
    ) -> RestoreResponse:
        """
        Restore from a backup.
        
        Args:
            backup_id: Backup to restore
            reason: Reason for restoration
            initiated_by: User initiating restore
            
        Returns:
            Restore response
            
        Raises:
            HTTPException: If backup invalid or operation in progress
        """
        # Get backup
        stmt = select(BackupMetadata).where(BackupMetadata.id == backup_id)
        result = await self.db.execute(stmt)
        backup = result.scalar_one_or_none()
        
        if not backup:
            raise HTTPException(status_code=404, detail="Backup not found")
        
        # Validate backup status
        if backup.verification_status != "VERIFIED":
            raise HTTPException(
                status_code=409,
                detail="Only verified backups may be restored"
            )
        
        # Check if another operation is in progress
        if await self._is_backup_in_progress():
            raise HTTPException(
                status_code=409,
                detail="Another backup or restore operation is already in progress"
            )
        
        # Update backup status
        backup.status = "RESTORING"
        backup.restore_count += 1
        backup.last_restored_at = datetime.now(timezone.utc)
        
        await self.db.commit()
        await self.db.refresh(backup)
        
        # In production, this would trigger actual pg_restore execution
        
        return RestoreResponse(
            backup_id=backup.id,
            status=backup.status,
            started_at=backup.last_restored_at,
            message="Backup restoration started successfully."
        )
    
    async def verify_backup(self, backup_id: UUID) -> VerifyResponse:
        """
        Verify backup integrity.
        
        Args:
            backup_id: Backup to verify
            
        Returns:
            Verification response
            
        Raises:
            HTTPException: If backup invalid or verification in progress
        """
        # Get backup
        stmt = select(BackupMetadata).where(BackupMetadata.id == backup_id)
        result = await self.db.execute(stmt)
        backup = result.scalar_one_or_none()
        
        if not backup:
            raise HTTPException(status_code=404, detail="Backup not found")
        
        # Validate backup status
        if backup.status != "COMPLETED":
            raise HTTPException(
                status_code=409,
                detail="Only completed backups may be verified"
            )
        
        # Check if verification already in progress
        if backup.verification_status == "VERIFYING":
            raise HTTPException(
                status_code=409,
                detail="Backup verification is already in progress"
            )
        
        # Update verification status
        backup.verification_status = "VERIFYING"
        verification_start = datetime.now(timezone.utc)
        
        await self.db.commit()
        await self.db.refresh(backup)
        
        # In production, this would trigger actual backup verification
        
        return VerifyResponse(
            backup_id=backup.id,
            status=backup.verification_status,
            started_at=verification_start,
            message="Backup verification started successfully."
        )
    
    async def complete_backup(
        self,
        backup_id: UUID,
        success: bool,
        size_bytes: Optional[int] = None,
        checksum: Optional[str] = None
    ) -> None:
        """
        Mark a backup as completed (used internally or by background processes).
        
        Args:
            backup_id: Backup identifier
            success: Whether backup succeeded
            size_bytes: Backup file size
            checksum: Backup checksum
        """
        stmt = select(BackupMetadata).where(BackupMetadata.id == backup_id)
        result = await self.db.execute(stmt)
        backup = result.scalar_one_or_none()
        
        if backup:
            backup.completed_at = datetime.now(timezone.utc)
            backup.status = "COMPLETED" if success else "FAILED"
            if success:
                backup.size_bytes = size_bytes
                backup.checksum = checksum
            await self.db.commit()
    
    async def complete_verification(
        self,
        backup_id: UUID,
        success: bool
    ) -> None:
        """
        Mark backup verification as completed.
        
        Args:
            backup_id: Backup identifier
            success: Whether verification succeeded
        """
        stmt = select(BackupMetadata).where(BackupMetadata.id == backup_id)
        result = await self.db.execute(stmt)
        backup = result.scalar_one_or_none()
        
        if backup:
            backup.verification_status = "VERIFIED" if success else "FAILED"
            backup.verified_at = datetime.now(timezone.utc)
            if success:
                backup.status = "VERIFIED"
            else:
                backup.status = "FAILED"
            await self.db.commit()
    
    async def complete_restore(
        self,
        backup_id: UUID,
        success: bool
    ) -> None:
        """
        Mark restore operation as completed.
        
        Args:
            backup_id: Backup identifier
            success: Whether restore succeeded
        """
        stmt = select(BackupMetadata).where(BackupMetadata.id == backup_id)
        result = await self.db.execute(stmt)
        backup = result.scalar_one_or_none()
        
        if backup:
            backup.status = "RESTORED" if success else "FAILED"
            await self.db.commit()
    
    async def _is_backup_in_progress(self) -> bool:
        """Check if any backup or restore operation is in progress"""
        stmt = select(func.count()).select_from(BackupMetadata).where(
            or_(
                BackupMetadata.status == "IN_PROGRESS",
                BackupMetadata.status == "RESTORING",
                BackupMetadata.verification_status == "VERIFYING"
            )
        )
        result = await self.db.execute(stmt)
        count = result.scalar_one()
        return count > 0
    
    @staticmethod
    def _format_size(size_bytes: Optional[int]) -> str:
        """Format bytes as human-readable size"""
        if size_bytes is None:
            return "Unknown"
        
        for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
            if size_bytes < 1024.0:
                return f"{size_bytes:.0f} {unit}"
            size_bytes /= 1024.0
        return f"{size_bytes:.0f} PB"
