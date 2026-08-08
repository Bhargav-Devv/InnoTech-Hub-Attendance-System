"""Audit log service - business logic for audit logging."""

from uuid import UUID
from typing import Optional, Dict, Any
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc
from fastapi import HTTPException, status, Request
from math import ceil

from app.models.audit_log import AuditLog, AuditActionType


async def record_event(
    db: AsyncSession,
    action_type: AuditActionType,
    entity_type: str,
    description: str,
    actor_id: Optional[UUID] = None,
    entity_id: Optional[UUID] = None,
    event_id: Optional[UUID] = None,
    attendance_id: Optional[UUID] = None,
    previous_values: Optional[Dict[str, Any]] = None,
    new_values: Optional[Dict[str, Any]] = None,
    metadata: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    retention_until: Optional[datetime] = None,
    request: Optional[Request] = None
) -> AuditLog:
    """
    Record an audit event.
    
    Args:
        db: Database session
        action_type: Type of action performed
        entity_type: Type of entity affected
        description: Human-readable description
        actor_id: ID of user who performed the action
        entity_id: ID of affected entity
        event_id: Related event/session ID
        attendance_id: Related attendance record ID
        previous_values: Values before the change
        new_values: Values after the change
        metadata: Additional contextual information
        ip_address: Client IP address
        user_agent: Client user agent
        retention_until: Optional retention expiration
        request: FastAPI request object (to extract IP/user agent)
        
    Returns:
        Created AuditLog object
    """
    # Extract IP and user agent from request if provided
    if request:
        if not ip_address:
            ip_address = request.client.host if request.client else None
        if not user_agent:
            user_agent = request.headers.get("user-agent")
    
    # Create audit log entry
    audit_log = AuditLog(
        actor_id=actor_id,
        action_type=action_type,
        entity_type=entity_type,
        entity_id=entity_id,
        event_id=event_id,
        attendance_id=attendance_id,
        description=description,
        previous_values=previous_values,
        new_values=new_values,
        audit_metadata=metadata,
        ip_address=ip_address,
        user_agent=user_agent,
        retention_until=retention_until,
        created_at=datetime.now(timezone.utc)
    )
    
    db.add(audit_log)
    await db.flush()
    
    return audit_log


async def get_audit_history(
    db: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    actor_id: Optional[UUID] = None,
    action_type: Optional[str] = None,
    resource_type: Optional[str] = None,
    from_date: Optional[datetime] = None,
    to_date: Optional[datetime] = None
) -> tuple[list[AuditLog], int, int]:
    """
    Get paginated audit history with optional filters.
    
    Args:
        db: Database session
        page: Page number (1-indexed)
        page_size: Records per page
        actor_id: Filter by administrator
        action_type: Filter by action type
        resource_type: Filter by affected resource
        from_date: Start date filter
        to_date: End date filter
        
    Returns:
        Tuple of (audit logs list, total records, total pages)
    """
    # Build query with filters
    conditions = []
    
    if actor_id:
        conditions.append(AuditLog.actor_id == actor_id)
    
    if action_type:
        try:
            action_enum = AuditActionType[action_type.upper()]
            conditions.append(AuditLog.action_type == action_enum)
        except KeyError:
            # Invalid action type - return empty result
            return [], 0, 0
    
    if resource_type:
        conditions.append(AuditLog.entity_type == resource_type)
    
    if from_date:
        conditions.append(AuditLog.created_at >= from_date)
    
    if to_date:
        conditions.append(AuditLog.created_at <= to_date)
    
    # Count total records
    count_query = select(AuditLog)
    if conditions:
        count_query = count_query.where(and_(*conditions))
    
    count_result = await db.execute(count_query)
    total_records = len(count_result.scalars().all())
    
    # Calculate pagination
    total_pages = ceil(total_records / page_size) if total_records > 0 else 1
    offset = (page - 1) * page_size
    
    # Get paginated results
    query = select(AuditLog)
    if conditions:
        query = query.where(and_(*conditions))
    
    query = query.order_by(desc(AuditLog.created_at)).offset(offset).limit(page_size)
    
    result = await db.execute(query)
    audit_logs = result.scalars().all()
    
    return list(audit_logs), total_records, total_pages


async def get_entity_history(
    db: AsyncSession,
    entity_type: str,
    entity_id: UUID,
    page: int = 1,
    page_size: int = 20
) -> tuple[list[AuditLog], int, int]:
    """
    Get audit history for a specific entity.
    
    Args:
        db: Database session
        entity_type: Type of entity
        entity_id: ID of entity
        page: Page number (1-indexed)
        page_size: Records per page
        
    Returns:
        Tuple of (audit logs list, total records, total pages)
    """
    # Count total records for this entity
    count_query = select(AuditLog).where(
        and_(
            AuditLog.entity_type == entity_type,
            AuditLog.entity_id == entity_id
        )
    )
    
    count_result = await db.execute(count_query)
    total_records = len(count_result.scalars().all())
    
    # Calculate pagination
    total_pages = ceil(total_records / page_size) if total_records > 0 else 1
    offset = (page - 1) * page_size
    
    # Get paginated results
    query = select(AuditLog).where(
        and_(
            AuditLog.entity_type == entity_type,
            AuditLog.entity_id == entity_id
        )
    ).order_by(desc(AuditLog.created_at)).offset(offset).limit(page_size)
    
    result = await db.execute(query)
    audit_logs = result.scalars().all()
    
    return list(audit_logs), total_records, total_pages


async def get_audit_log_by_id(
    db: AsyncSession,
    audit_id: UUID
) -> AuditLog:
    """
    Get single audit log by ID.
    
    Args:
        db: Database session
        audit_id: Audit log ID
        
    Returns:
        AuditLog object
        
    Raises:
        404: Audit log not found
    """
    result = await db.execute(select(AuditLog).where(AuditLog.id == audit_id))
    audit_log = result.scalar_one_or_none()
    
    if not audit_log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "AUDIT_RECORD_NOT_FOUND", "message": "Audit record not found"}
        )
    
    return audit_log
