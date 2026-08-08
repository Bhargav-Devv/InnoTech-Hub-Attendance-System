import uuid
import enum
from sqlalchemy import Column, String, Text, Enum as SQLEnum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB, INET
from sqlalchemy.sql import func
from sqlalchemy.types import DateTime, String as SQLString
from sqlalchemy.orm import relationship

from app.core.database import Base


class AuditActionType(str, enum.Enum):
    """Audit action type enum."""
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DELETE = "DELETE"
    APPROVE = "APPROVE"
    REJECT = "REJECT"
    CHECK_IN = "CHECK_IN"
    CHECK_OUT = "CHECK_OUT"
    BLOCK = "BLOCK"
    UNBLOCK = "UNBLOCK"
    LOGIN = "LOGIN"
    LOGOUT = "LOGOUT"


class AuditLog(Base):
    """Audit log model for tracking security-sensitive and administrative actions."""
    
    __tablename__ = "audit_logs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    actor_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action_type = Column(SQLEnum(AuditActionType, name="audit_action_type"), nullable=False)
    entity_type = Column(String(100), nullable=False)
    entity_id = Column(UUID(as_uuid=True), nullable=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="SET NULL"), nullable=True)
    attendance_id = Column(UUID(as_uuid=True), ForeignKey("attendance_records.id", ondelete="SET NULL"), nullable=True)
    description = Column(Text, nullable=False)
    previous_values = Column(JSONB, nullable=True)
    new_values = Column(JSONB, nullable=True)
    audit_metadata = Column("metadata", JSONB, nullable=True)  # Use "metadata" in DB, "audit_metadata" in Python
    ip_address = Column(SQLString(45), nullable=True)  # Use String instead of INET for SQLite compatibility (IPv4/IPv6 max length)
    user_agent = Column(Text, nullable=True)
    retention_until = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationships
    actor = relationship("User", foreign_keys=[actor_id])
    event = relationship("Session", foreign_keys=[event_id])
    attendance = relationship("AttendanceRecord", foreign_keys=[attendance_id])
    
    def __repr__(self):
        return f"<AuditLog(id={self.id}, action={self.action_type}, entity={self.entity_type})>"
