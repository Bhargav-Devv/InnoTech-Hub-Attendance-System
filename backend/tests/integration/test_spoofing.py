"""Integration tests for spoofing detection functionality"""

import pytest
from datetime import datetime, timezone, timedelta
from uuid import uuid4
from decimal import Decimal

from app.models.user import User, UserRole
from app.models.session import Session, SessionStatus, BoundaryType
from app.models.attendance import AttendanceRecord, AttendanceStatus
from app.models.spoofing_event import SpoofingEvent
from app.services.spoofing_detection_service import SpoofingDetectionService
from app.schemas.spoofing import LocationEvaluation
from app.core.security import hash_password


@pytest.fixture
async def test_user(test_db):
    """Create a test member user"""
    user = User(
        id=uuid4(),
        full_name="Test Member",
        email=f"member_{uuid4()}@test.com",
        password_hash=hash_password("password"),
        role=UserRole.MEMBER,
        created_at=datetime.now(timezone.utc)
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def test_session(test_db, test_admin_user):
    """Create a test session"""
    session = Session(
        id=uuid4(),
        title="Test Session",
        purpose="Testing",
        date=datetime.now(timezone.utc).date(),
        start_time=datetime.now(timezone.utc),
        end_time=datetime.now(timezone.utc) + timedelta(hours=2),
        grace_period_minutes=10,
        boundary_type=BoundaryType.GEOJSON,
        geojson={
            "type": "Polygon",
            "coordinates": [[[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]]]
        },
        status=SessionStatus.OPEN,
        created_by=test_admin_user.id,
        created_at=datetime.now(timezone.utc)
    )
    test_db.add(session)
    await test_db.commit()
    await test_db.refresh(session)
    return session


@pytest.fixture
def spoofing_service(test_db):
    """Create spoofing detection service instance"""
    return SpoofingDetectionService(test_db)


class TestMockGPSDetection:
    """Test mock GPS detection capabilities"""
    
    @pytest.mark.asyncio
    async def test_detect_perfect_accuracy(self, spoofing_service, test_user):
        """Should detect suspiciously perfect accuracy"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=3.0,  # Suspiciously perfect
            device_info={"device_id": "test123", "platform": "android", "os_version": "12"},
            user_id=test_user.id
        )
        
        result = await spoofing_service.detect_mock_location(location_data)
        assert result is True
    
    @pytest.mark.asyncio
    async def test_detect_mock_location_flag(self, spoofing_service, test_user):
        """Should detect explicit mock location flag"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=15.0,
            device_info={
                "device_id": "test123",
                "platform": "android",
                "os_version": "12",
                "mock_location_enabled": True
            },
            user_id=test_user.id
        )
        
        result = await spoofing_service.detect_mock_location(location_data)
        assert result is True
    
    @pytest.mark.asyncio
    async def test_detect_developer_options(self, spoofing_service, test_user):
        """Should detect developer options enabled"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=15.0,
            device_info={
                "device_id": "test123",
                "platform": "android",
                "os_version": "12",
                "developer_options_enabled": True
            },
            user_id=test_user.id
        )
        
        result = await spoofing_service.detect_mock_location(location_data)
        assert result is True
    
    @pytest.mark.asyncio
    async def test_detect_spoofing_apps(self, spoofing_service, test_user):
        """Should detect GPS spoofing apps"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=15.0,
            device_info={
                "device_id": "test123",
                "platform": "android",
                "os_version": "12",
                "installed_apps": ["com.whatsapp", "com.fake.gps.location", "com.chrome"]
            },
            user_id=test_user.id
        )
        
        result = await spoofing_service.detect_mock_location(location_data)
        assert result is True
    
    @pytest.mark.asyncio
    async def test_legitimate_location(self, spoofing_service, test_user):
        """Should not flag legitimate location data"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=15.0,
            device_info={
                "device_id": "test123",
                "platform": "android",
                "os_version": "12",
                "mock_location_enabled": False,
                "developer_options_enabled": False
            },
            user_id=test_user.id
        )
        
        result = await spoofing_service.detect_mock_location(location_data)
        assert result is False


class TestImpossibleTravelDetection:
    """Test impossible travel detection"""
    
    @pytest.mark.asyncio
    async def test_detect_impossible_travel(self, spoofing_service, test_user, test_db):
        """Should detect impossible travel speed"""
        # Record first location
        first_event = SpoofingEvent(
            id=uuid4(),
            user_id=test_user.id,
            detection_type="TEST",
            confidence=Decimal("50.00"),
            description="First location",
            location_snapshot={"latitude": 0.0, "longitude": 0.0, "accuracy": 10.0},
            created_at=datetime.now(timezone.utc) - timedelta(minutes=5)
        )
        test_db.add(first_event)
        await test_db.commit()
        
        # Check location that would require impossible speed (thousands of km in 5 minutes)
        result = await spoofing_service.detect_impossible_travel(
            user_id=test_user.id,
            current_lat=40.0,  # ~4400 km from origin
            current_lon=40.0
        )
        
        assert result is True
    
    @pytest.mark.asyncio
    async def test_reasonable_travel(self, spoofing_service, test_user, test_db):
        """Should not flag reasonable travel"""
        # Record first location
        first_event = SpoofingEvent(
            id=uuid4(),
            user_id=test_user.id,
            detection_type="TEST",
            confidence=Decimal("50.00"),
            description="First location",
            location_snapshot={"latitude": 0.0, "longitude": 0.0, "accuracy": 10.0},
            created_at=datetime.now(timezone.utc) - timedelta(minutes=5)
        )
        test_db.add(first_event)
        await test_db.commit()
        
        # Check nearby location (reasonable walking distance)
        result = await spoofing_service.detect_impossible_travel(
            user_id=test_user.id,
            current_lat=0.001,  # ~110 meters
            current_lon=0.001
        )
        
        assert result is False
    
    @pytest.mark.asyncio
    async def test_no_previous_location(self, spoofing_service, test_user):
        """Should not flag when no previous location exists"""
        result = await spoofing_service.detect_impossible_travel(
            user_id=test_user.id,
            current_lat=0.5,
            current_lon=0.5
        )
        
        assert result is False


class TestDeviceEvaluation:
    """Test device profile evaluation"""
    
    @pytest.mark.asyncio
    async def test_detect_emulator(self, spoofing_service):
        """Should detect emulator"""
        device_info = {
            "device_id": "test123",
            "platform": "android",
            "os_version": "12",
            "is_emulator": True
        }
        
        result = await spoofing_service.evaluate_device(device_info)
        assert result is True
    
    @pytest.mark.asyncio
    async def test_detect_rooted_device(self, spoofing_service):
        """Should detect rooted device"""
        device_info = {
            "device_id": "test123",
            "platform": "android",
            "os_version": "12",
            "is_rooted": True
        }
        
        result = await spoofing_service.evaluate_device(device_info)
        assert result is True
    
    @pytest.mark.asyncio
    async def test_detect_jailbroken_device(self, spoofing_service):
        """Should detect jailbroken device"""
        device_info = {
            "device_id": "test123",
            "platform": "ios",
            "os_version": "15",
            "is_jailbroken": True
        }
        
        result = await spoofing_service.evaluate_device(device_info)
        assert result is True
    
    @pytest.mark.asyncio
    async def test_detect_missing_identifiers(self, spoofing_service):
        """Should detect missing critical identifiers"""
        device_info = {
            "platform": "android"
            # Missing device_id and os_version
        }
        
        result = await spoofing_service.evaluate_device(device_info)
        assert result is True
    
    @pytest.mark.asyncio
    async def test_legitimate_device(self, spoofing_service):
        """Should not flag legitimate device"""
        device_info = {
            "device_id": "test123",
            "platform": "android",
            "os_version": "12",
            "is_emulator": False,
            "is_rooted": False
        }
        
        result = await spoofing_service.evaluate_device(device_info)
        assert result is False
    
    @pytest.mark.asyncio
    async def test_no_device_info(self, spoofing_service):
        """Should handle missing device info gracefully"""
        result = await spoofing_service.evaluate_device(None)
        assert result is False


class TestComprehensiveEvaluation:
    """Test comprehensive location evaluation"""
    
    @pytest.mark.asyncio
    async def test_evaluate_suspicious_location(self, spoofing_service, test_user, test_db):
        """Should generate assessment for suspicious location"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=3.0,  # Suspiciously perfect
            device_info={
                "device_id": "test123",
                "platform": "android",
                "os_version": "12",
                "mock_location_enabled": True
            },
            user_id=test_user.id
        )
        
        assessment = await spoofing_service.evaluate_location(location_data)
        
        assert assessment.is_suspicious is True
        assert assessment.confidence > 0
        assert assessment.detection_type in ["MOCK_GPS", "SUSPICIOUS_DEVICE", "IMPOSSIBLE_TRAVEL", "ABNORMAL_MOVEMENT"]
        assert len(assessment.description) > 0
        assert assessment.device_information is not None
        assert assessment.location_snapshot is not None
    
    @pytest.mark.asyncio
    async def test_evaluate_legitimate_location(self, spoofing_service, test_user):
        """Should not flag legitimate location"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=15.0,
            device_info={
                "device_id": "test123",
                "platform": "android",
                "os_version": "12",
                "is_emulator": False
            },
            user_id=test_user.id
        )
        
        assessment = await spoofing_service.evaluate_location(location_data)
        
        assert assessment.is_suspicious is False
        assert assessment.confidence == 0.0
        assert assessment.detection_type == "NONE"


class TestRepeatedBehavior:
    """Test repeated suspicious behavior detection"""
    
    @pytest.mark.asyncio
    async def test_track_repeated_behavior(self, spoofing_service, test_user, test_db):
        """Should track repeated suspicious events"""
        # Create multiple suspicious events
        for i in range(3):
            event = SpoofingEvent(
                id=uuid4(),
                user_id=test_user.id,
                detection_type="MOCK_GPS",
                confidence=Decimal("75.00"),
                description=f"Suspicious event {i+1}",
                location_snapshot={"latitude": 0.0, "longitude": 0.0, "accuracy": 3.0},
                created_at=datetime.now(timezone.utc) - timedelta(hours=i)
            )
            test_db.add(event)
        await test_db.commit()
        
        # Evaluate new suspicious location
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=3.0,
            device_info={"device_id": "test123", "platform": "android", "os_version": "12"},
            user_id=test_user.id
        )
        
        assessment = await spoofing_service.evaluate_location(location_data)
        
        assert assessment.repeated_behavior_count >= 3
        assert assessment.threshold_exceeded is True
        assert "threshold" in assessment.description.lower() or len(assessment.recommended_actions) > 0
    
    @pytest.mark.asyncio
    async def test_first_time_offense(self, spoofing_service, test_user):
        """Should handle first-time suspicious behavior appropriately"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=3.0,
            device_info={"device_id": "test123", "platform": "android", "os_version": "12"},
            user_id=test_user.id
        )
        
        assessment = await spoofing_service.evaluate_location(location_data)
        
        assert assessment.repeated_behavior_count == 1
        assert assessment.threshold_exceeded is False


class TestSpoofingHistory:
    """Test spoofing event history retrieval"""
    
    @pytest.mark.asyncio
    async def test_get_user_history(self, spoofing_service, test_user, test_db):
        """Should retrieve user's spoofing history"""
        # Create some events
        for i in range(5):
            event = SpoofingEvent(
                id=uuid4(),
                user_id=test_user.id,
                detection_type="MOCK_GPS",
                confidence=Decimal("75.00"),
                description=f"Event {i+1}",
                location_snapshot={"latitude": 0.0, "longitude": 0.0, "accuracy": 3.0},
                created_at=datetime.now(timezone.utc) - timedelta(hours=i)
            )
            test_db.add(event)
        await test_db.commit()
        
        # Get history
        history = await spoofing_service.get_user_spoofing_history(test_user.id)
        
        assert history.total == 5
        assert len(history.events) == 5
        assert history.page == 1
        assert history.page_size == 20
    
    @pytest.mark.asyncio
    async def test_paginated_history(self, spoofing_service, test_user, test_db):
        """Should support pagination"""
        # Create many events
        for i in range(25):
            event = SpoofingEvent(
                id=uuid4(),
                user_id=test_user.id,
                detection_type="MOCK_GPS",
                confidence=Decimal("75.00"),
                description=f"Event {i+1}",
                location_snapshot={"latitude": 0.0, "longitude": 0.0, "accuracy": 3.0},
                created_at=datetime.now(timezone.utc) - timedelta(hours=i)
            )
            test_db.add(event)
        await test_db.commit()
        
        # Get first page
        page1 = await spoofing_service.get_user_spoofing_history(test_user.id, page=1, page_size=10)
        assert len(page1.events) == 10
        assert page1.total == 25
        
        # Get second page
        page2 = await spoofing_service.get_user_spoofing_history(test_user.id, page=2, page_size=10)
        assert len(page2.events) == 10
        
        # Events should be different
        assert page1.events[0].id != page2.events[0].id
    
    @pytest.mark.asyncio
    async def test_empty_history(self, spoofing_service, test_user):
        """Should handle users with no spoofing history"""
        history = await spoofing_service.get_user_spoofing_history(test_user.id)
        
        assert history.total == 0
        assert len(history.events) == 0


class TestEventPersistence:
    """Test that spoofing events are properly recorded"""
    
    @pytest.mark.asyncio
    async def test_events_are_immutable(self, spoofing_service, test_user, test_db):
        """Spoofing events should be permanent historical records"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=3.0,
            device_info={"device_id": "test123", "platform": "android", "os_version": "12"},
            user_id=test_user.id
        )
        
        # Generate assessment (which records the event)
        await spoofing_service.evaluate_location(location_data)
        
        # Verify event was recorded
        history = await spoofing_service.get_user_spoofing_history(test_user.id)
        assert history.total == 1
        assert history.events[0].user_id == test_user.id
        
        # Events should have all required data
        event = history.events[0]
        assert event.detection_type is not None
        assert event.confidence > 0
        assert event.description is not None
        assert event.created_at is not None
    
    @pytest.mark.asyncio
    async def test_events_include_context(self, spoofing_service, test_user, test_session, test_db):
        """Events should include attendance and session context when available"""
        # Create attendance record
        attendance = AttendanceRecord(
            id=uuid4(),
            session_id=test_session.id,
            member_id=test_user.id,
            check_in_time=datetime.now(timezone.utc),
            latitude=0.5,
            longitude=0.5,
            gps_accuracy_meters=15.0,
            photo_path="/photos/test.jpg",
            final_status=AttendanceStatus.PRESENT,
            created_at=datetime.now(timezone.utc)
        )
        test_db.add(attendance)
        await test_db.commit()
        
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=3.0,
            device_info={"device_id": "test123", "platform": "android", "os_version": "12"},
            user_id=test_user.id,
            event_id=test_session.id,
            attendance_id=attendance.id
        )
        
        await spoofing_service.evaluate_location(location_data)
        
        # Verify context was recorded
        history = await spoofing_service.get_user_spoofing_history(test_user.id)
        event = history.events[0]
        assert event.event_id == test_session.id
        assert event.attendance_id == attendance.id


class TestAdministratorNotifications:
    """Test administrator notification generation"""
    
    @pytest.mark.asyncio
    async def test_high_confidence_generates_urgent_actions(self, spoofing_service, test_user):
        """High confidence detections should generate urgent recommended actions"""
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=2.0,  # Very suspicious
            device_info={
                "device_id": "test123",
                "platform": "android",
                "os_version": "12",
                "mock_location_enabled": True,
                "is_rooted": True
            },
            user_id=test_user.id
        )
        
        assessment = await spoofing_service.evaluate_location(location_data)
        
        assert assessment.confidence >= 60.0
        assert len(assessment.recommended_actions) > 0
        assert any("review" in action.lower() or "monitor" in action.lower() 
                   for action in assessment.recommended_actions)
    
    @pytest.mark.asyncio
    async def test_threshold_exceeded_notification(self, spoofing_service, test_user, test_db):
        """Exceeding threshold should generate specific recommendations"""
        # Create previous events to exceed threshold
        for i in range(3):
            event = SpoofingEvent(
                id=uuid4(),
                user_id=test_user.id,
                detection_type="MOCK_GPS",
                confidence=Decimal("75.00"),
                description=f"Event {i+1}",
                location_snapshot={"latitude": 0.0, "longitude": 0.0, "accuracy": 3.0},
                created_at=datetime.now(timezone.utc) - timedelta(hours=i+1)
            )
            test_db.add(event)
        await test_db.commit()
        
        location_data = LocationEvaluation(
            latitude=0.5,
            longitude=0.5,
            accuracy=3.0,
            device_info={"device_id": "test123", "platform": "android", "os_version": "12"},
            user_id=test_user.id
        )
        
        assessment = await spoofing_service.evaluate_location(location_data)
        
        assert assessment.threshold_exceeded is True
        assert any("threshold" in action.lower() or "investigation" in action.lower()
                   for action in assessment.recommended_actions)

