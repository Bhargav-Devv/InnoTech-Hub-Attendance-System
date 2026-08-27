"""
Integration tests for emergency tickets API.
Tests the complete workflow: create, list, approve, reject, cancel.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.models.emergency_ticket import EmergencyTicket, TicketStatus
from app.models.attendance import AttendanceRecord


client = TestClient(app)


@pytest.fixture
def admin_token(db: Session):
    """Get admin JWT token."""
    response = client.post(
        "/auth/login",
        json={"email": "admin@example.com", "password": "admin123"}
    )
    return response.json()["data"]["access_token"]


@pytest.fixture
def member_token(db: Session):
    """Get member JWT token."""
    response = client.post(
        "/auth/login",
        json={"email": "member@example.com", "password": "member123"}
    )
    return response.json()["data"]["access_token"]


@pytest.fixture
def member2_token(db: Session):
    """Get another member JWT token."""
    # Assuming a second member exists
    response = client.post(
        "/auth/login",
        json={"email": "member2@example.com", "password": "member123"}
    )
    return response.json()["data"]["access_token"]


@pytest.fixture
def active_attendance(db: Session, member_token: str):
    """Create an active attendance record for testing."""
    # First create a session
    response = client.post(
        "/sessions",
        json={
            "title": "Test Session for Emergency Leave",
            "description": "Test session",
            "location_name": "Test Location",
            "latitude": 40.7128,
            "longitude": -74.0060,
            "boundary_radius_meters": 100,
            "start_time": "2026-08-15T10:00:00Z",
            "end_time": "2026-08-15T16:00:00Z"
        },
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    session_id = response.json()["data"]["id"]
    
    # Check in as member
    response = client.post(
        f"/sessions/{session_id}/check-in",
        json={
            "latitude": 40.7128,
            "longitude": -74.0060,
            "gps_accuracy_meters": 10.0,
            "photo_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        },
        headers={"Authorization": f"Bearer {member_token}"}
    )
    
    attendance_id = response.json()["data"]["attendance"]["id"]
    return attendance_id


class TestCreateTicket:
    """Tests for POST /tickets"""
    
    def test_create_ticket_success(self, active_attendance: str, member_token: str):
        """Member can create emergency ticket for their active attendance."""
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "Need to leave early for doctor appointment"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        assert response.status_code == 201
        data = response.json()
        assert data["success"] is True
        assert "ticket_id" in data["data"]
        assert data["data"]["status"] == "PENDING"
    
    def test_create_ticket_duplicate_pending(self, active_attendance: str, member_token: str):
        """Cannot create duplicate PENDING ticket for same attendance."""
        # Create first ticket
        client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "First ticket"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        # Try to create second ticket
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Family emergency",
                "description": "Second ticket"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        assert response.status_code == 409
        data = response.json()
        assert data["success"] is False
        assert data["error_code"] == "EMERGENCY_TICKET_EXISTS"
    
    def test_create_ticket_invalid_attendance(self, member_token: str):
        """Cannot create ticket for non-existent attendance."""
        response = client.post(
            "/tickets",
            json={
                "attendance_id": "00000000-0000-0000-0000-000000000000",
                "reason": "Medical emergency",
                "description": "Test"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        assert response.status_code == 404
        data = response.json()
        assert data["error_code"] == "ATTENDANCE_NOT_FOUND"
    
    def test_create_ticket_description_too_long(self, active_attendance: str, member_token: str):
        """Description must not exceed 100 characters."""
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "A" * 101  # 101 characters
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        assert response.status_code == 422


class TestListTickets:
    """Tests for GET /tickets"""
    
    def test_list_tickets_admin_sees_all(self, db: Session, admin_token: str):
        """Admin can see all tickets."""
        response = client.get(
            "/tickets",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert isinstance(data["data"], list)
    
    def test_list_tickets_member_sees_own(self, db: Session, member_token: str, active_attendance: str):
        """Member can only see their own tickets."""
        # Create ticket
        client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "Test"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        # List tickets
        response = client.get(
            "/tickets",
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert len(data["data"]) >= 1
    
    def test_list_tickets_filter_by_status(self, admin_token: str):
        """Can filter tickets by status."""
        response = client.get(
            "/tickets?status=PENDING",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True


class TestApproveTicket:
    """Tests for POST /tickets/{id}/approve"""
    
    def test_approve_ticket_success(self, active_attendance: str, member_token: str, admin_token: str):
        """Admin can approve pending ticket."""
        # Create ticket
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "Test"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        ticket_id = response.json()["data"]["ticket_id"]
        
        # Approve ticket
        response = client.post(
            f"/tickets/{ticket_id}/approve",
            json={"admin_notes": "Approved for medical reasons"},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
    
    def test_approve_ticket_member_forbidden(self, active_attendance: str, member_token: str):
        """Member cannot approve tickets."""
        # Create ticket
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "Test"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        ticket_id = response.json()["data"]["ticket_id"]
        
        # Try to approve own ticket
        response = client.post(
            f"/tickets/{ticket_id}/approve",
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        assert response.status_code == 403


class TestRejectTicket:
    """Tests for POST /tickets/{id}/reject"""
    
    def test_reject_ticket_success(self, active_attendance: str, member_token: str, admin_token: str):
        """Admin can reject pending ticket."""
        # Create ticket
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "Test"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        ticket_id = response.json()["data"]["ticket_id"]
        
        # Reject ticket
        response = client.post(
            f"/tickets/{ticket_id}/reject",
            json={"admin_notes": "Insufficient reason"},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
    
    def test_reject_ticket_requires_notes(self, active_attendance: str, member_token: str, admin_token: str):
        """Rejection requires admin_notes."""
        # Create ticket
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "Test"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        ticket_id = response.json()["data"]["ticket_id"]
        
        # Try to reject without notes
        response = client.post(
            f"/tickets/{ticket_id}/reject",
            json={},
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 422


class TestCancelTicket:
    """Tests for POST /tickets/{id}/cancel"""
    
    def test_cancel_ticket_success(self, active_attendance: str, member_token: str):
        """Member can cancel their own pending ticket."""
        # Create ticket
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "Test"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        ticket_id = response.json()["data"]["ticket_id"]
        
        # Cancel ticket
        response = client.post(
            f"/tickets/{ticket_id}/cancel",
            headers={"Authorization": f"Bearer {member_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
    
    def test_cancel_ticket_other_member_forbidden(self, active_attendance: str, member_token: str, member2_token: str):
        """Member cannot cancel another member's ticket."""
        # Create ticket as member1
        response = client.post(
            "/tickets",
            json={
                "attendance_id": active_attendance,
                "reason": "Medical emergency",
                "description": "Test"
            },
            headers={"Authorization": f"Bearer {member_token}"}
        )
        ticket_id = response.json()["data"]["ticket_id"]
        
        # Try to cancel as member2
        response = client.post(
            f"/tickets/{ticket_id}/cancel",
            headers={"Authorization": f"Bearer {member2_token}"}
        )
        
        assert response.status_code == 404  # Appears as not found for security
