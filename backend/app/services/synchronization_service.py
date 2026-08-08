"""Synchronization service - Processes offline synchronization operations."""

from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.user import User


class SynchronizationResult:
    """Result of processing a single synchronization operation."""
    
    def __init__(self, operation_id: str, status: str, reason: Optional[str] = None):
        self.operation_id = operation_id
        self.status = status  # SUCCESS or FAILED
        self.reason = reason


async def process_sync(
    device_id: UUID,
    last_sync_at: Optional[datetime],
    operations: List[Dict[str, Any]],
    member_id: UUID,
    db: AsyncSession
) -> Dict[str, Any]:
    """
    Process offline synchronization queue.
    
    Processes operations in chronological order, preserves data consistency,
    ignores duplicates, and continues processing even if some operations fail.
    
    Args:
        device_id: Unique device identifier
        last_sync_at: Timestamp of previous successful synchronization
        operations: Queue of pending offline operations
        member_id: ID of authenticated member
        db: Database session
        
    Returns:
        Synchronization result summary with operation statuses
        
    Raises:
        HTTPException 400: Empty synchronization queue
        HTTPException 422: Validation failed
    """
    # Validate queue is not empty
    if not operations or len(operations) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "EMPTY_QUEUE", "message": "Synchronization queue cannot be empty"}
        )
    
    # Sort operations by createdAt to preserve chronological order
    sorted_operations = sorted(operations, key=lambda op: op.get("createdAt", ""))
    
    results: List[SynchronizationResult] = []
    successful = 0
    failed = 0
    processed = 0
    
    # Track processed operation IDs to detect and ignore duplicates
    processed_ids = set()
    
    # Process each operation
    for operation in sorted_operations:
        processed += 1
        operation_id = operation.get("operationId")
        operation_type = operation.get("operationType")
        payload = operation.get("payload", {})
        
        # Check for duplicate operation
        if operation_id in processed_ids:
            # Duplicate - ignore and mark as success (idempotent)
            results.append(SynchronizationResult(operation_id, "SUCCESS"))
            successful += 1
            continue
        
        processed_ids.add(operation_id)
        
        try:
            # Validate operation structure
            if not operation_id or not operation_type:
                results.append(
                    SynchronizationResult(
                        operation_id or "unknown",
                        "FAILED",
                        "Missing operationId or operationType"
                    )
                )
                failed += 1
                continue
            
            # Process operation based on type
            await _process_operation(operation_type, payload, member_id, db)
            
            results.append(SynchronizationResult(operation_id, "SUCCESS"))
            successful += 1
            
        except HTTPException as e:
            # Business rule validation failed
            error_detail = e.detail
            if isinstance(error_detail, dict):
                reason = error_detail.get("message", str(e.detail))
            else:
                reason = str(error_detail)
            
            results.append(SynchronizationResult(operation_id, "FAILED", reason))
            failed += 1
            
        except Exception as e:
            # Unexpected error
            results.append(
                SynchronizationResult(operation_id, "FAILED", f"Internal error: {str(e)}")
            )
            failed += 1
    
    # Generate synchronization result
    now = datetime.now(timezone.utc)
    
    return {
        "processed": processed,
        "successful": successful,
        "failed": failed,
        "lastSyncAt": now.isoformat(),
        "results": [
            {
                "operationId": r.operation_id,
                "status": r.status,
                **({} if r.reason is None else {"reason": r.reason})
            }
            for r in results
        ]
    }


async def _process_operation(
    operation_type: str,
    payload: Dict[str, Any],
    member_id: UUID,
    db: AsyncSession
) -> None:
    """
    Process a single synchronization operation.
    
    Routes operation to appropriate service based on operation type.
    
    Args:
        operation_type: Type of operation (CHECK_IN, ACTIVITY_PROGRESS, etc.)
        payload: Operation-specific data
        member_id: ID of authenticated member
        db: Database session
        
    Raises:
        HTTPException: If operation fails business validation
    """
    # Import services dynamically to avoid circular imports
    from app.services import attendance_service, progress_service
    
    if operation_type == "CHECK_IN":
        # Process attendance check-in
        session_id = payload.get("sessionId")
        latitude = payload.get("latitude")
        longitude = payload.get("longitude")
        gps_accuracy = payload.get("gpsAccuracyMeters")
        photo_path = payload.get("photoPath")  # Already uploaded file path
        
        if not all([session_id, latitude, longitude, gps_accuracy]):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={"code": "INVALID_PAYLOAD", "message": "Missing required check-in fields"}
            )
        
        # Note: For synchronization, we assume photo is already uploaded
        # The check_in service expects an UploadFile, but for offline sync we skip photos
        # TODO: Handle photo synchronization separately if needed
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "CHECK_IN_NOT_SUPPORTED", "message": "CHECK_IN synchronization not yet implemented"}
        )
        
    elif operation_type == "ACTIVITY_PROGRESS":
        # Process activity progress update
        from app.schemas.progress import ProgressCreate
        
        assignment_id = payload.get("assignmentId")
        title = payload.get("title")
        description = payload.get("description")
        
        if not assignment_id or not title:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={"code": "INVALID_PAYLOAD", "message": "Missing required progress fields"}
            )
        
        # Create progress data object
        progress_data = ProgressCreate(title=title, description=description)
        
        # Call existing progress service
        await progress_service.add_progress(
            assignment_id=UUID(assignment_id),
            data=progress_data,
            member_id=member_id,
            db=db
        )
        
    else:
        # Unsupported operation type
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "UNSUPPORTED_OPERATION", "message": f"Operation type '{operation_type}' is not supported"}
        )


async def get_sync_status(member_id: UUID, db: AsyncSession) -> Dict[str, Any]:
    """
    Get synchronization status for the authenticated member.
    
    Returns current synchronization state. Since the queue is managed
    client-side, this primarily confirms the member's online status.
    
    Args:
        member_id: ID of authenticated member
        db: Database session
        
    Returns:
        Synchronization status information
    """
    # Verify member exists
    result = await db.execute(select(User).where(User.id == member_id))
    member = result.scalar_one_or_none()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "USER_NOT_FOUND", "message": "User not found"}
        )
    
    # Return synchronization status
    # Note: Since queue is managed client-side, we return a simplified status
    # The client maintains the queue and decides what to sync
    return {
        "status": "ONLINE",
        "syncState": "IDLE",
        "lastSuccessfulSyncAt": None,  # Client should track this
        "pendingOperations": 0,  # Client-side information
        "failedOperations": 0,  # Client-side information
        "isSynchronizationInProgress": False,
        "lastSynchronization": None
    }
