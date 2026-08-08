"""Synchronization API endpoints - Offline data synchronization."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.synchronization import SyncRequest, SyncResponse, SyncStatusResponse
from app.services import synchronization_service


router = APIRouter()


@router.post("", response_model=SyncResponse, status_code=status.HTTP_200_OK)
async def synchronize_offline_data(
    sync_request: SyncRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Synchronize offline operations.
    
    Processes the entire synchronization queue in a single request.
    Operations are processed in chronological order.
    
    **Member access only.**
    
    Business Rules:
    - Members may synchronize only their own offline data
    - Operations processed in chronological order
    - Duplicate operations ignored (idempotent)
    - Invalid operations don't stop valid ones
    - Queue cannot be empty
    """
    # Verify member role
    if current_user.role.value != "member":
        from fastapi import HTTPException
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "PERMISSION_DENIED", "message": "Only members can synchronize offline data"}
        )
    
    # Process synchronization
    result = await synchronization_service.process_sync(
        device_id=sync_request.deviceId,
        last_sync_at=sync_request.lastSyncAt,
        operations=[op.model_dump() for op in sync_request.operations],
        member_id=current_user.id,
        db=db
    )
    
    return result


@router.get("/status", response_model=SyncStatusResponse, status_code=status.HTTP_200_OK)
async def get_synchronization_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get synchronization status.
    
    Returns the current synchronization status for the authenticated member.
    
    **Member access only.**
    
    Business Rules:
    - Members may retrieve only their own synchronization status
    - Status reflects current state of local synchronization queue
    - Retrieving status does not trigger synchronization
    - Retrieving status does not modify synchronization queue
    """
    # Verify member role
    if current_user.role.value != "member":
        from fastapi import HTTPException
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "PERMISSION_DENIED", "message": "Only members can retrieve synchronization status"}
        )
    
    # Get synchronization status
    status_result = await synchronization_service.get_sync_status(
        member_id=current_user.id,
        db=db
    )
    
    return status_result
