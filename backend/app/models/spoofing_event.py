"""Spoofing Event Model"""

from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, UUID, Numeric
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
import uuid

from app.core.database import Base


class SpoofingEvent(Base):
    """
    Stores detected spoofing events for security monitoring and administrative review.
    
    Each suspicious event is stored independently. Repeated suspicious behaviour
    is determined from accumulated historical events rather than a separate score table.
    """
    __tablename__ = "spoofing_events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    attendance_id = Column(UUID(as_uuid=True), ForeignKey("attendance_records.id", ondelete="SET NULL"), nullable=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="SET NULL"), nullable=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    detection_type = Column(String(100), nullable=False, index=True)  # MOCK_GPS, IMPOSSIBLE_TRAVEL, etc.
    confidence = Column(Numeric(5, 2), nullable=False)  # 0.00 to 100.00
    description = Column(Text, nullable=False)
    device_information = Column(JSONB, nullable=True)  # Device metadata used during evaluation
    location_snapshot = Column(JSONB, nullable=True)  # GPS information captured during detection
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)

    # Relationships
    user = relationship("User", back_populates="spoofing_events")
    attendance = relationship("AttendanceRecord", back_populates="spoofing_events")
    session = relationship("Session", back_populates="spoofing_events")
