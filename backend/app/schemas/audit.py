"""Audit log schemas for request/response validation."""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict, Any
from datetime import datetime
from uuid import UUID


class AuditLogRead(BaseModel):
    """Audit log response."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    
    id: UUID
    actor_id: Optional[UUID]
    action_type: str
    entity_type: str
    entity_id: Optional[UUID]
    event_id: Optional[UUID]
    attendance_id: Optional[UUID]
    description: str
    previous_values: Optional[Dict[str, Any]]
    new_values: Optional[Dict[str, Any]]
    metadata: Optional[Dict[str, Any]] = Field(None, alias="audit_metadata")
    ip_address: Optional[str]
    user_agent: Optional[str]
    retention_until: Optional[datetime]
    created_at: datetime


class AuditLogListResponse(BaseModel):
    """Paginated audit logs response."""
    items: list[AuditLogRead]
    page: int
    page_size: int
    total_records: int
    total_pages: int
