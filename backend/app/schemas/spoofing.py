"""Spoofing Detection Schemas"""

from datetime import datetime
from typing import Optional, Dict, Any, List
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


class SpoofingEventRead(BaseModel):
    """Schema for reading a spoofing event"""
    model_config = ConfigDict(from_attributes=True)
    
    id: UUID
    attendance_id: Optional[UUID] = None
    event_id: Optional[UUID] = None
    user_id: UUID
    detection_type: str = Field(..., description="Detection category (MOCK_GPS, IMPOSSIBLE_TRAVEL, etc.)")
    confidence: float = Field(..., ge=0, le=100, description="Detection confidence score (0-100)")
    description: str = Field(..., description="Detection details")
    device_information: Optional[Dict[str, Any]] = Field(None, description="Device metadata used during evaluation")
    location_snapshot: Optional[Dict[str, Any]] = Field(None, description="GPS information captured during detection")
    created_at: datetime


class SpoofingAssessment(BaseModel):
    """
    Comprehensive spoofing assessment result.
    
    Used internally to evaluate suspicious behavior and determine actions.
    """
    is_suspicious: bool = Field(..., description="Whether suspicious behavior was detected")
    confidence: float = Field(..., ge=0, le=100, description="Overall confidence score (0-100)")
    detection_type: str = Field(..., description="Primary detection type")
    description: str = Field(..., description="Detailed description of findings")
    device_information: Optional[Dict[str, Any]] = Field(None, description="Device metadata")
    location_snapshot: Optional[Dict[str, Any]] = Field(None, description="Location data")
    repeated_behavior_count: int = Field(0, description="Number of previous suspicious events for this user")
    threshold_exceeded: bool = Field(False, description="Whether configurable threshold was exceeded")
    recommended_actions: List[str] = Field(default_factory=list, description="Recommended administrator actions")


class LocationEvaluation(BaseModel):
    """Internal schema for location evaluation data"""
    latitude: float
    longitude: float
    accuracy: float
    device_info: Optional[Dict[str, Any]] = None
    user_id: UUID
    event_id: Optional[UUID] = None
    attendance_id: Optional[UUID] = None


class SpoofingEventListResponse(BaseModel):
    """Paginated list of spoofing events"""
    events: List[SpoofingEventRead]
    total: int
    page: int
    page_size: int
