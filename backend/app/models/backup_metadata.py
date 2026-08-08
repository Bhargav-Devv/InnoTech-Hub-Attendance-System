"""Backup Metadata Model"""

from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, UUID, BigInteger, Integer
from sqlalchemy.orm import relationship
import uuid

from app.core.database import Base


class BackupMetadata(Base):
    """
    Stores metadata for application backup operations.
    
    This table stores metadata only. Actual backup files remain external
    to the application database.
    """
    __tablename__ = "backup_metadata"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    backup_type = Column(String(50), nullable=False, index=True)  # MANUAL, SCHEDULED
    started_at = Column(DateTime(timezone=True), nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(50), nullable=False, index=True)  # IN_PROGRESS, COMPLETED, FAILED, VERIFIED, RESTORING, RESTORED
    verification_status = Column(String(50), nullable=True)  # PENDING, VERIFYING, VERIFIED, FAILED
    retention_until = Column(DateTime(timezone=True), nullable=True)
    initiated_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    description = Column(Text, nullable=True)
    size_bytes = Column(BigInteger, nullable=True)
    checksum = Column(String(64), nullable=True)
    storage_location = Column(String(500), nullable=True)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    restore_count = Column(Integer, nullable=False, default=0)
    last_restored_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)

    # Relationships
    initiated_by_user = relationship("User", foreign_keys=[initiated_by])
