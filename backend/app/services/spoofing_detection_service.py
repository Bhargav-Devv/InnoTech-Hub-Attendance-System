"""Spoofing Detection Service

This service provides spoofing detection capabilities for identifying potentially
suspicious client behavior that may affect attendance integrity.

Key Principles:
- Backend-only evaluation (clients never determine spoofing outcomes)
- Records security events without automatic enforcement
- Preserves administrator authority over enforcement decisions
- Maintains immutable historical records
"""

from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List
from uuid import UUID
from decimal import Decimal
import uuid
import math

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.spoofing_event import SpoofingEvent
from app.models.user import User
from app.schemas.spoofing import (
    SpoofingAssessment,
    SpoofingEventRead,
    LocationEvaluation,
    SpoofingEventListResponse
)


# Configurable thresholds
MOCK_GPS_CONFIDENCE_THRESHOLD = 75.0  # Confidence level to flag mock GPS
IMPOSSIBLE_TRAVEL_SPEED_KMH = 800.0  # Speed threshold in km/h (faster than commercial flights)
IMPOSSIBLE_TRAVEL_TIME_WINDOW_MINUTES = 10  # Time window to check for impossible travel
SUSPICIOUS_BEHAVIOR_THRESHOLD = 3  # Number of events before threshold is exceeded
ABNORMAL_ACCURACY_THRESHOLD_METERS = 5.0  # Suspiciously perfect accuracy


class SpoofingDetectionService:
    """Service for detecting and recording spoofing events"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def evaluate_location(
        self,
        location_data: LocationEvaluation
    ) -> SpoofingAssessment:
        """
        Comprehensive location evaluation combining multiple detection methods.
        
        This is the main entry point for spoofing detection. It orchestrates
        all detection methods and generates a comprehensive assessment.
        
        Args:
            location_data: Location and device information to evaluate
            
        Returns:
            SpoofingAssessment with complete evaluation results
        """
        # Run all detection methods
        mock_gps_detected = await self.detect_mock_location(location_data)
        impossible_travel_detected = await self.detect_impossible_travel(
            location_data.user_id,
            location_data.latitude,
            location_data.longitude,
            location_data.event_id
        )
        device_suspicious = await self.evaluate_device(location_data.device_info)
        
        # Get repeated behavior count
        repeated_count = await self._get_repeated_behavior_count(location_data.user_id)
        
        # Determine if this is suspicious
        is_suspicious = mock_gps_detected or impossible_travel_detected or device_suspicious
        
        if not is_suspicious:
            return SpoofingAssessment(
                is_suspicious=False,
                confidence=0.0,
                detection_type="NONE",
                description="No suspicious behavior detected",
                device_information=location_data.device_info,
                location_snapshot={
                    "latitude": location_data.latitude,
                    "longitude": location_data.longitude,
                    "accuracy": location_data.accuracy
                },
                repeated_behavior_count=repeated_count,
                threshold_exceeded=False,
                recommended_actions=[]
            )
        
        # Generate detailed assessment
        return await self.generate_assessment(
            user_id=location_data.user_id,
            detection_type=self._determine_primary_detection_type(
                mock_gps_detected,
                impossible_travel_detected,
                device_suspicious
            ),
            confidence=self._calculate_confidence(
                mock_gps_detected,
                impossible_travel_detected,
                device_suspicious,
                location_data.accuracy
            ),
            device_info=location_data.device_info,
            location_snapshot={
                "latitude": location_data.latitude,
                "longitude": location_data.longitude,
                "accuracy": location_data.accuracy
            },
            attendance_id=location_data.attendance_id,
            event_id=location_data.event_id
        )
    
    async def detect_mock_location(self, location_data: LocationEvaluation) -> bool:
        """
        Detect if GPS data appears to be mocked or spoofed.
        
        Detection heuristics:
        - Suspiciously perfect accuracy (< 5 meters consistently)
        - Device information indicating mock location enabled
        - Patterns in GPS data suggesting simulation
        
        Args:
            location_data: Location information to evaluate
            
        Returns:
            True if mock GPS is detected, False otherwise
        """
        # Check for suspiciously perfect accuracy
        if location_data.accuracy < ABNORMAL_ACCURACY_THRESHOLD_METERS:
            return True
        
        # Check device information for mock location indicators
        if location_data.device_info:
            # Check for explicit mock location flag
            if location_data.device_info.get("mock_location_enabled", False):
                return True
            
            # Check for developer options enabled (Android)
            if location_data.device_info.get("developer_options_enabled", False):
                return True
            
            # Check for GPS spoofing app signatures
            suspicious_apps = location_data.device_info.get("installed_apps", [])
            gps_spoofing_keywords = ["fake", "mock", "spoof", "gps"]
            for app in suspicious_apps:
                app_lower = str(app).lower()
                if any(keyword in app_lower for keyword in gps_spoofing_keywords):
                    return True
        
        return False
    
    async def detect_impossible_travel(
        self,
        user_id: UUID,
        current_lat: float,
        current_lon: float,
        event_id: Optional[UUID] = None
    ) -> bool:
        """
        Detect if the user has traveled an impossible distance in a short time.
        
        Checks if the distance between the current location and the most recent
        location exceeds what would be physically possible given the time elapsed.
        
        Args:
            user_id: User to check
            current_lat: Current latitude
            current_lon: Current longitude
            event_id: Current event/session ID (optional)
            
        Returns:
            True if impossible travel is detected, False otherwise
        """
        # Get the most recent location for this user
        cutoff_time = datetime.now(timezone.utc) - timedelta(minutes=IMPOSSIBLE_TRAVEL_TIME_WINDOW_MINUTES)
        
        stmt = select(SpoofingEvent).where(
            and_(
                SpoofingEvent.user_id == user_id,
                SpoofingEvent.created_at >= cutoff_time,
                SpoofingEvent.location_snapshot.isnot(None)
            )
        ).order_by(SpoofingEvent.created_at.desc()).limit(1)
        
        result = await self.db.execute(stmt)
        recent_event = result.scalar_one_or_none()
        
        if not recent_event or not recent_event.location_snapshot:
            # No recent location to compare against
            return False
        
        # Calculate distance
        prev_lat = recent_event.location_snapshot.get("latitude")
        prev_lon = recent_event.location_snapshot.get("longitude")
        
        if prev_lat is None or prev_lon is None:
            return False
        
        distance_km = self._calculate_distance(prev_lat, prev_lon, current_lat, current_lon)
        
        # Calculate time elapsed
        time_elapsed = datetime.now(timezone.utc) - recent_event.created_at.replace(tzinfo=timezone.utc)
        time_hours = time_elapsed.total_seconds() / 3600
        
        if time_hours == 0:
            # Same second - consider suspicious if distance > 0.1 km
            return distance_km > 0.1
        
        # Calculate required speed
        speed_kmh = distance_km / time_hours
        
        return speed_kmh > IMPOSSIBLE_TRAVEL_SPEED_KMH
    
    async def evaluate_device(self, device_info: Optional[Dict[str, Any]]) -> bool:
        """
        Evaluate device profile for suspicious characteristics.
        
        Checks device information for indicators of potential spoofing:
        - Emulator detection
        - Rooted/jailbroken devices
        - Missing or inconsistent device identifiers
        
        Args:
            device_info: Device metadata dictionary
            
        Returns:
            True if device appears suspicious, False otherwise
        """
        if not device_info:
            # Missing device info is somewhat suspicious
            return False
        
        # Check for emulator
        if device_info.get("is_emulator", False):
            return True
        
        # Check for rooted/jailbroken device
        if device_info.get("is_rooted", False) or device_info.get("is_jailbroken", False):
            return True
        
        # Check for missing critical identifiers
        required_fields = ["device_id", "platform", "os_version"]
        if not all(device_info.get(field) for field in required_fields):
            return True
        
        return False
    
    async def generate_assessment(
        self,
        user_id: UUID,
        detection_type: str,
        confidence: float,
        device_info: Optional[Dict[str, Any]],
        location_snapshot: Dict[str, Any],
        attendance_id: Optional[UUID] = None,
        event_id: Optional[UUID] = None
    ) -> SpoofingAssessment:
        """
        Generate a comprehensive spoofing assessment and record the event.
        
        This method:
        1. Calculates repeated behavior count
        2. Determines if threshold is exceeded
        3. Generates recommended actions
        4. Records the spoofing event in the database
        
        Args:
            user_id: User being evaluated
            detection_type: Primary detection type
            confidence: Confidence score (0-100)
            device_info: Device metadata
            location_snapshot: GPS data
            attendance_id: Related attendance record (optional)
            event_id: Related session (optional)
            
        Returns:
            Complete SpoofingAssessment
        """
        # Get repeated behavior count
        repeated_count = await self._get_repeated_behavior_count(user_id)
        
        # Check if threshold exceeded
        threshold_exceeded = repeated_count >= SUSPICIOUS_BEHAVIOR_THRESHOLD
        
        # Generate description
        description = self._generate_description(detection_type, confidence, repeated_count)
        
        # Determine recommended actions
        recommended_actions = self._generate_recommended_actions(
            detection_type,
            confidence,
            threshold_exceeded
        )
        
        # Record the spoofing event
        await self._record_spoofing_event(
            user_id=user_id,
            detection_type=detection_type,
            confidence=confidence,
            description=description,
            device_info=device_info,
            location_snapshot=location_snapshot,
            attendance_id=attendance_id,
            event_id=event_id
        )
        
        return SpoofingAssessment(
            is_suspicious=True,
            confidence=confidence,
            detection_type=detection_type,
            description=description,
            device_information=device_info,
            location_snapshot=location_snapshot,
            repeated_behavior_count=repeated_count + 1,  # Include current event
            threshold_exceeded=threshold_exceeded,
            recommended_actions=recommended_actions
        )
    
    async def get_user_spoofing_history(
        self,
        user_id: UUID,
        page: int = 1,
        page_size: int = 20
    ) -> SpoofingEventListResponse:
        """
        Retrieve spoofing event history for a specific user.
        
        Args:
            user_id: User to query
            page: Page number (1-indexed)
            page_size: Number of events per page
            
        Returns:
            Paginated list of spoofing events
        """
        offset = (page - 1) * page_size
        
        # Get total count
        count_stmt = select(func.count()).select_from(SpoofingEvent).where(
            SpoofingEvent.user_id == user_id
        )
        total_result = await self.db.execute(count_stmt)
        total = total_result.scalar_one()
        
        # Get events
        stmt = select(SpoofingEvent).where(
            SpoofingEvent.user_id == user_id
        ).order_by(SpoofingEvent.created_at.desc()).offset(offset).limit(page_size)
        
        result = await self.db.execute(stmt)
        events = result.scalars().all()
        
        return SpoofingEventListResponse(
            events=[SpoofingEventRead.model_validate(event) for event in events],
            total=total,
            page=page,
            page_size=page_size
        )
    
    async def _record_spoofing_event(
        self,
        user_id: UUID,
        detection_type: str,
        confidence: float,
        description: str,
        device_info: Optional[Dict[str, Any]],
        location_snapshot: Dict[str, Any],
        attendance_id: Optional[UUID] = None,
        event_id: Optional[UUID] = None
    ) -> SpoofingEvent:
        """Record a spoofing event in the database"""
        event = SpoofingEvent(
            id=uuid.uuid4(),
            user_id=user_id,
            attendance_id=attendance_id,
            event_id=event_id,
            detection_type=detection_type,
            confidence=Decimal(str(confidence)),
            description=description,
            device_information=device_info,
            location_snapshot=location_snapshot,
            created_at=datetime.now(timezone.utc)
        )
        
        self.db.add(event)
        await self.db.commit()
        await self.db.refresh(event)
        
        return event
    
    async def _get_repeated_behavior_count(self, user_id: UUID) -> int:
        """Get count of previous suspicious events for a user"""
        stmt = select(func.count()).select_from(SpoofingEvent).where(
            SpoofingEvent.user_id == user_id
        )
        result = await self.db.execute(stmt)
        return result.scalar_one()
    
    def _determine_primary_detection_type(
        self,
        mock_gps: bool,
        impossible_travel: bool,
        device_suspicious: bool
    ) -> str:
        """Determine the primary detection type from multiple indicators"""
        if mock_gps:
            return "MOCK_GPS"
        elif impossible_travel:
            return "IMPOSSIBLE_TRAVEL"
        elif device_suspicious:
            return "SUSPICIOUS_DEVICE"
        else:
            return "ABNORMAL_MOVEMENT"
    
    def _calculate_confidence(
        self,
        mock_gps: bool,
        impossible_travel: bool,
        device_suspicious: bool,
        accuracy: float
    ) -> float:
        """Calculate overall confidence score based on detection indicators"""
        confidence = 0.0
        
        if mock_gps:
            confidence += 40.0
        if impossible_travel:
            confidence += 35.0
        if device_suspicious:
            confidence += 25.0
        
        # Adjust based on accuracy (suspiciously perfect = higher confidence)
        if accuracy < ABNORMAL_ACCURACY_THRESHOLD_METERS:
            confidence += 15.0
        
        return min(confidence, 100.0)
    
    def _generate_description(
        self,
        detection_type: str,
        confidence: float,
        repeated_count: int
    ) -> str:
        """Generate human-readable description of the detection"""
        descriptions = {
            "MOCK_GPS": "Mock GPS or location spoofing detected",
            "IMPOSSIBLE_TRAVEL": "Impossible travel speed detected between locations",
            "SUSPICIOUS_DEVICE": "Suspicious device characteristics detected",
            "ABNORMAL_MOVEMENT": "Abnormal location movement pattern detected"
        }
        
        base_desc = descriptions.get(detection_type, "Suspicious behavior detected")
        
        if repeated_count > 0:
            return f"{base_desc}. User has {repeated_count} previous suspicious event(s). Confidence: {confidence:.1f}%"
        else:
            return f"{base_desc}. Confidence: {confidence:.1f}%"
    
    def _generate_recommended_actions(
        self,
        detection_type: str,
        confidence: float,
        threshold_exceeded: bool
    ) -> List[str]:
        """Generate recommended administrator actions"""
        actions = []
        
        if confidence >= 80.0:
            actions.append("Review user's recent activity immediately")
            actions.append("Consider temporary access restriction")
        elif confidence >= 60.0:
            actions.append("Monitor user's future activity closely")
        
        if threshold_exceeded:
            actions.append("User has exceeded suspicious behavior threshold")
            actions.append("Recommend administrative investigation")
        
        if detection_type == "MOCK_GPS":
            actions.append("Verify device compliance with location policies")
        elif detection_type == "IMPOSSIBLE_TRAVEL":
            actions.append("Verify legitimate travel or account sharing")
        elif detection_type == "SUSPICIOUS_DEVICE":
            actions.append("Require device re-verification")
        
        return actions
    
    @staticmethod
    def _calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """
        Calculate distance between two GPS coordinates using Haversine formula.
        
        Returns distance in kilometers.
        """
        R = 6371  # Earth's radius in kilometers
        
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = (math.sin(delta_lat / 2) ** 2 +
             math.cos(lat1_rad) * math.cos(lat2_rad) *
             math.sin(delta_lon / 2) ** 2)
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        
        return R * c
