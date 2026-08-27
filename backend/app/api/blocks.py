"""Blocks API routes - Stub implementation."""

from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import require_admin

router = APIRouter()


@router.get("")
async def list_blocks(
    status: Optional[str] = Query(None),
    volunteer_id: Optional[UUID] = Query(None),
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    List volunteer blocks with optional filters.
    
    Stub endpoint - returns empty data until fully implemented.
    """
    return {
        "success": True,
        "message": "Blocks retrieved successfully.",
        "data": {
            "items": []
        }
    }


@router.get("/{block_id}")
async def get_block(
    block_id: UUID,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Get block detail.
    
    Stub endpoint - returns 404 until fully implemented.
    """
    from fastapi import HTTPException, status
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "NOT_FOUND", "message": "Block not found"}
    )


@router.delete("/{block_id}")
async def remove_block(
    block_id: UUID,
    current_user = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Remove a block.
    
    Stub endpoint - returns 404 until fully implemented.
    """
    from fastapi import HTTPException, status
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"code": "NOT_FOUND", "message": "Block not found"}
    )
