"""Backup Schemas"""

from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


class BackupCreate(BaseModel):
    """Schema for creating a manual backup"""
    type: str = Field(..., description="Backup type (MANUAL)")
    description: Optional[str] = Field(None, description="Optional backup description")


class BackupResponse(BaseModel):
    """Schema for backup operation response"""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    
    backup_id: UUID = Field(..., alias="backupId", description="Unique backup identifier")
    type: str = Field(..., description="Backup type")
    status: str = Field(..., description="Current backup status")
    started_at: datetime = Field(..., alias="startedAt", description="Backup start time")
    message: str = Field(..., description="Operation message")


class BackupListItem(BaseModel):
    """Schema for backup list item"""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    
    backup_id: UUID = Field(..., alias="backupId")
    type: str
    status: str
    verified: bool
    size: Optional[str] = None  # Human-readable size
    created_at: datetime = Field(..., alias="createdAt")
    completed_at: Optional[datetime] = Field(None, alias="completedAt")
    description: Optional[str] = None


class BackupListResponse(BaseModel):
    """Schema for paginated backup list"""
    page: int
    page_size: int = Field(..., alias="pageSize")
    total_records: int = Field(..., alias="totalRecords")
    total_pages: int = Field(..., alias="totalPages")
    backups: List[BackupListItem]


class CreatedByInfo(BaseModel):
    """Schema for creator information"""
    user_id: Optional[UUID] = Field(None, alias="userId")
    name: str


class StorageInfo(BaseModel):
    """Schema for storage information"""
    location: str
    checksum: Optional[str] = None


class RestoreHistoryInfo(BaseModel):
    """Schema for restore history"""
    restore_count: int = Field(..., alias="restoreCount")
    last_restored_at: Optional[datetime] = Field(None, alias="lastRestoredAt")


class BackupDetail(BaseModel):
    """Schema for detailed backup information"""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    
    backup_id: UUID = Field(..., alias="backupId")
    type: str
    status: str
    verified: bool
    description: Optional[str] = None
    size: Optional[str] = None  # Human-readable size
    created_at: datetime = Field(..., alias="createdAt")
    completed_at: Optional[datetime] = Field(None, alias="completedAt")
    verified_at: Optional[datetime] = Field(None, alias="verifiedAt")
    created_by: CreatedByInfo = Field(..., alias="createdBy")
    storage: StorageInfo
    restore_history: RestoreHistoryInfo = Field(..., alias="restoreHistory")


class RestoreRequest(BaseModel):
    """Schema for restore request"""
    reason: str = Field(..., min_length=1, description="Reason for restoration")


class RestoreResponse(BaseModel):
    """Schema for restore operation response"""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    
    backup_id: UUID = Field(..., alias="backupId")
    status: str
    started_at: datetime = Field(..., alias="startedAt")
    message: str


class VerifyResponse(BaseModel):
    """Schema for verify operation response"""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    
    backup_id: UUID = Field(..., alias="backupId")
    status: str
    started_at: datetime = Field(..., alias="startedAt")
    message: str
