"""
Integration tests for runtime fixes - verifying actual HTTP flows.
Tests Issues #1, #3, #5 from browser evidence.
"""
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity import Activity, ActivityStatus, ActivityPriority
from app.models.activity_assignment import ActivityAssignment, AssignmentStatus
from app.models.emergency_ticket import EmergencyTicket, TicketStatus
from app.models.attendance import AttendanceRecord
from app.models.activity_history import ActivityHistory, HistoryCategory, ActivityType
import uuid


@pytest.mark.asyncio
async def test_issue1_assignment_detail_returns_correct_fields(
    client: AsyncClient,
    admin_token: str,
    member_token: str,
    db: AsyncSession
):
    """
    Issue #1: Verify GET /assignments/{id} returns correct envelope structure.
    Browser showed HTTP 200 with correct envelope but page failed to load.
    """
    # Create activity and assignment
    activity = Activity(
        id=uuid.uuid4(),
        title="Test Activity",
        description="Test",
        category="community_service",
        priority=ActivityPriority.MEDIUM,
        status=ActivityStatus.PUBLISHED,
        created_by=uuid.UUID(admin_token.split(":")[0]) if ":" in admin_token else uuid.uuid4()
    )
    db.add(activity)
    await db.commit()
    
    # Get admin and member IDs from tokens (simplified)
    admin_id = uuid.uuid4()
    member_id = uuid.uuid4()
    
    assignment = ActivityAssignment(
        id=uuid.uuid4(),
        activity_id=activity.id,
        user_id=member_id,
        status=AssignmentStatus.IN_PROGRESS
    )
    db.add(assignment)
    await db.commit()
    
    # Test: GET /assignments/{id} as member
    response = await client.get(
        f"/assignments/{assignment.id}",
        headers={"Authorization": f"Bearer {member_token}"}
    )
    
    assert response.status_code == 200
    data = response.json()
    
    # Verify envelope structure
    assert data["success"] is True
    assert "message" in data
    assert "data" in data
    
    # Verify required fields in data
    assignment_data = data["data"]
    assert "assignment_id" in assignment_data
    assert "activity_id" in assignment_data
    assert "member_id" in assignment_data
    assert "status" in assignment_data
    assert assignment_data["status"] == "IN_PROGRESS"
    assert "assigned_at" in assignment_data
    
    # These can be None but must exist
    assert "started_at" in assignment_data
    assert "submitted_at" in assignment_data
    assert "verified_at" in assignment_data


@pytest.mark.asyncio
async def test_issue3_emergency_approval_creates_volunteer_notification(
    client: AsyncClient,
    admin_token: str,
    member_token: str,
    db: AsyncSession
):
    """
    Issue #3: Verify emergency approval creates notification for VOLUNTEER, not admin.
    Backend creates ActivityHistory with user_id=volunteer_id and category=NOTIFICATION.
    """
    # Create attendance and ticket
    session_id = uuid.uuid4()
    member_id = uuid.uuid4()
    admin_id = uuid.uuid4()
    
    attendance = AttendanceRecord(
        id=uuid.uuid4(),
        session_id=session_id,
        member_id=member_id,
        checked_in=True,
        checked_out=False
    )
    db.add(attendance)
    await db.commit()
    
    ticket = EmergencyTicket(
        id=uuid.uuid4(),
        attendance_id=attendance.id,
        user_id=member_id,
        event_id=session_id,
        reason="Emergency",
        description="Need to leave",
        status=TicketStatus.PENDING
    )
    db.add(ticket)
    await db.commit()
    
    # Admin approves ticket
    response = await client.post(
        f"/tickets/{ticket.id}/approve",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"admin_notes": "Approved"}
    )
    
    assert response.status_code == 200
    
    # Verify notification was created for VOLUNTEER
    from sqlalchemy import select
    result = await db.execute(
        select(ActivityHistory).where(
            ActivityHistory.user_id == member_id,
            ActivityHistory.category == HistoryCategory.NOTIFICATION,
            ActivityHistory.activity_type == ActivityType.EMERGENCY_APPROVED
        )
    )
    notification = result.scalar_one_or_none()
    
    assert notification is not None, "Notification should be created for volunteer"
    assert notification.user_id == member_id, "Notification user_id must be volunteer, not admin"
    assert notification.title == "Emergency Leave Approved"
    assert "approved" in notification.description.lower()


@pytest.mark.asyncio
async def test_issue5_submit_for_review_transitions_status(
    client: AsyncClient,
    member_token: str,
    db: AsyncSession
):
    """
    Issue #5: Verify POST /assignments/{id}/submit transitions IN_PROGRESS → UNDER_REVIEW.
    """
    # Create activity, assignment, and minimal progress/evidence
    activity = Activity(
        id=uuid.uuid4(),
        title="Test Activity",
        description="Test",
        category="community_service",
        priority=ActivityPriority.MEDIUM,
        status=ActivityStatus.PUBLISHED,
        created_by=uuid.uuid4()
    )
    db.add(activity)
    
    member_id = uuid.uuid4()
    assignment = ActivityAssignment(
        id=uuid.uuid4(),
        activity_id=activity.id,
        user_id=member_id,
        status=AssignmentStatus.IN_PROGRESS
    )
    db.add(assignment)
    await db.commit()
    
    # Add progress update and evidence (required by contract)
    from app.models.progress_update import ProgressUpdate
    from app.models.evidence import Evidence, EvidenceType
    
    progress = ProgressUpdate(
        id=uuid.uuid4(),
        assignment_id=assignment.id,
        title="Progress",
        description="Done"
    )
    db.add(progress)
    await db.commit()
    
    evidence = Evidence(
        id=uuid.uuid4(),
        progress_update_id=progress.id,
        evidence_type=EvidenceType.PHOTO,
        file_path="test.jpg"
    )
    db.add(evidence)
    await db.commit()
    
    # Submit for review
    response = await client.post(
        f"/assignments/{assignment.id}/submit",
        headers={"Authorization": f"Bearer {member_token}"}
    )
    
    assert response.status_code == 200
    data = response.json()
    
    # Verify response structure
    assert data["success"] is True
    assert "data" in data
    assert data["data"]["status"] == "UNDER_REVIEW"
    assert "submitted_at" in data["data"]
    
    # Verify database was updated
    await db.refresh(assignment)
    assert assignment.status == AssignmentStatus.UNDER_REVIEW
    assert assignment.submitted_at is not None
