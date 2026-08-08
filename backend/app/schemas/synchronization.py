"""Synchronization schemas - Request/response models for offline synchronization."""

from datetime import datetime
from typing import List, Optional, Dict, Any
from uuid import UUID

from pydantic import BaseModel, Field


class SyncOperation(BaseModel):
    """Single synchronization operation from offline queue."""
    
    operationId: str = Field(..., description="Unique operation identifier")
    operationType: str = Field(..., description="Type of operation (CHECK_IN, ACTIVITY_PROGRESS, etc.)")
    createdAt: str = Field(..., description="ISO-8601 timestamp when operation was created offline")
    payload: Dict[str, Any] = Field(..., description="Operation-specific data")


class SyncRequest(BaseModel):
    """Request body for offline synchronization."""
    
    deviceId: UUID = Field(..., description="Unique device identifier")
    lastSyncAt: Optional[str] = Field(None, description="ISO-8601 timestamp of previous successful synchronization")
    operations: List[SyncOperation] = Field(..., description="Queue of pending offline operations")


class SyncOperationResult(BaseModel):
    """Result of processing a single operation."""
    
    operationId: str
    status: str  # SUCCESS or FAILED
    reason: Optional[str] = None
    
    class Config:
        # Exclude None values from serialization
        exclude_none = True


class SyncResponse(BaseModel):
    """Response body for offline synchronization."""
    
    processed: int = Field(..., description="Total number of operations processed")
    successful: int = Field(..., description="Number of successfully processed operations")
    failed: int = Field(..., description="Number of failed operations")
    lastSyncAt: str = Field(..., description="ISO-8601 timestamp of this synchronization")
    results: List[SyncOperationResult] = Field(..., description="Detailed results for each operation")


class LastSynchronization(BaseModel):
    """Information about the last synchronization attempt."""
    
    startedAt: str
    completedAt: str
    processedOperations: int
    successfulOperations: int
    failedOperations: int


class SyncStatusResponse(BaseModel):
    """Response body for synchronization status."""
    
    status: str = Field(..., description="Connection status (ONLINE/OFFLINE)")
    syncState: str = Field(..., description="Synchronization state (IDLE/IN_PROGRESS)")
    lastSuccessfulSyncAt: Optional[str] = Field(None, description="ISO-8601 timestamp of last successful sync")
    pendingOperations: int = Field(..., description="Number of operations waiting to be synchronized")
    failedOperations: int = Field(..., description="Number of operations that failed")
    isSynchronizationInProgress: bool = Field(..., description="Whether synchronization is currently running")
    lastSynchronization: Optional[LastSynchronization] = Field(None, description="Details of last synchronization")
