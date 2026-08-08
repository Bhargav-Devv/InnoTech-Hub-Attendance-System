# Milestone 12 Implementation Guide - Next Steps

## ✅ Completed
- Database migration created and tested
- Spec documentation complete (design.md, requirements.md, tasks.md)

## 🎯 Remaining Implementation

### Status
**Database**: ✅ Complete  
**Models**: ⏳ Next  
**Schemas**: ⏳ Pending  
**Services**: ⏳ Pending  
**API Routes**: ⏳ Pending  
**Testing**: ⏳ Pending  

---

## Next: Create Activity Model

**File**: `backend/app/models/activity.py`

**Reference**: 
- `.kiro/specs/phase3-milestone12-activity-backend/design.md` (Component 1)
- `backend/app/models/attendance.py` (existing pattern)

**Implementation**:

```python
"""Activity model for Phase 3 Activity Management."""
import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class ActivityStatus(str, enum.Enum):
    """Activity status enum."""
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    CANCELLED = "CANCELLED"
    ARCHIVED = "ARCHIVED"


class ActivityPriority(str, enum.Enum):
    """Activity priority enum."""
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class Activity(Base):
    """Activity model."""
    __tablename__ = "activities"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=False)
    priority = Column(SQLEnum(ActivityPriority), nullable=False, default=ActivityPriority.MEDIUM)
    status = Column(SQLEnum(ActivityStatus), nullable=False, default=ActivityStatus.DRAFT)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    cancelled_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    cancelled_reason = Column(Text, nullable=True)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)
    archived_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    session = relationship("Session", back_populates="activities")
    creator = relationship("User", foreign_keys=[created_by], back_populates="created_activities")
    canceller = relationship("User", foreign_keys=[cancelled_by], back_populates="cancelled_activities")

    def __repr__(self):
        return f"<Activity(id={self.id}, title='{self.title}', status={self.status})>"
```

**After creating the model**:
1. Add to `backend/app/models/__init__.py`: `from app.models.activity import Activity, ActivityStatus, ActivityPriority`
2. Update Session model to add `activities = relationship("Activity", back_populates="session")`
3. Update User model to add:
   - `created_activities = relationship("Activity", foreign_keys="Activity.created_by", back_populates="creator")`
   - `cancelled_activities = relationship("Activity", foreign_keys="Activity.cancelled_by", back_populates="canceller")`

---

## Then: Create Activity Schemas

**File**: `backend/app/schemas/activity.py`

**Reference**: 
- `.kiro/specs/phase3-milestone12-activity-backend/design.md` (Component 2)
- `backend/app/schemas/attendance.py` (existing pattern)

**Implementation**:

```python
"""Activity schemas for Phase 3 Activity Management."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict


class ActivityCreate(BaseModel):
    """Schema for creating an activity."""
    session_id: Optional[UUID] = None
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    category: str = Field(..., min_length=1, max_length=100)
    priority: str = Field(..., pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$")


class ActivityUpdate(BaseModel):
    """Schema for updating an activity."""
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    category: Optional[str] = Field(None, min_length=1, max_length=100)
    priority: Optional[str] = Field(None, pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$")


class ActivityRead(BaseModel):
    """Schema for reading an activity."""
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    session_id: Optional[UUID]
    title: str
    description: Optional[str]
    category: str
    priority: str
    status: str
    created_by: UUID
    cancelled_by: Optional[UUID]
    cancelled_reason: Optional[str]
    cancelled_at: Optional[datetime]
    archived_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
```

---

## Then: Create Activity Service

**File**: `backend/app/services/activity_service.py`

**Reference**: 
- `.kiro/specs/phase3-milestone12-activity-backend/design.md` (Component 3 + Algorithms)
- `backend/backend_todo.md` (Milestone 12 Activity Service checklist)
- `backend/app/services/attendance_service.py` (existing pattern)

**Key Methods** (from backend_todo.md):
- `create_activity()` - Create with DRAFT status
- `update_activity()` - Update with ownership + status checks
- `publish_activity()` - Change status DRAFT → PUBLISHED
- `cancel_activity()` - Change status to CANCELLED with reason
- `archive_activity()` - Change status to ARCHIVED
- `get_activity()` - Retrieve by ID
- `list_activities()` - Role-based filtering

**Implementation outline**:

```python
"""Activity service for Phase 3 Activity Management."""
from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity import Activity, ActivityStatus, ActivityPriority
from app.models.session import Session
from app.schemas.activity import ActivityCreate, ActivityUpdate


async def create_activity(
    data: ActivityCreate,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """Create a new activity (admin only)."""
    # Validate session_id if provided
    if data.session_id:
        result = await db.execute(select(Session).where(Session.id == data.session_id))
        session = result.scalar_one_or_none()
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SESSION_NOT_FOUND", "message": "Session not found"}
            )
    
    # Create activity with DRAFT status
    activity = Activity(
        session_id=data.session_id,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=ActivityPriority[data.priority],
        status=ActivityStatus.DRAFT,
        created_by=admin_id,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    
    db.add(activity)
    await db.flush()
    await db.commit()
    await db.refresh(activity)
    
    return activity


async def get_activity(
    activity_id: UUID,
    db: AsyncSession
) -> Activity:
    """Get activity by ID."""
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    return activity


async def list_activities(
    db: AsyncSession,
    user_id: UUID,
    user_role: str,
    session_id: Optional[UUID] = None
) -> List[Activity]:
    """List activities (filtered by role and session)."""
    if user_role == "member":
        # Members see only assigned activities (Milestone 13)
        return []
    
    # Admin sees only their created activities
    query = select(Activity).where(Activity.created_by == user_id)
    
    if session_id:
        query = query.where(Activity.session_id == session_id)
    
    query = query.order_by(Activity.created_at.desc())
    
    result = await db.execute(query)
    return list(result.scalars().all())


async def update_activity(
    activity_id: UUID,
    data: ActivityUpdate,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """Update an activity (admin only, not cancelled/archived)."""
    # Fetch activity
    activity = await get_activity(activity_id, db)
    
    # Verify ownership (don't leak info)
    if activity.created_by != admin_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Check status
    if activity.status == ActivityStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ACTIVITY_CANCELLED", "message": "Cannot update cancelled activity"}
        )
    
    if activity.status == ActivityStatus.ARCHIVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ACTIVITY_ARCHIVED", "message": "Cannot update archived activity"}
        )
    
    # Update fields
    if data.title is not None:
        activity.title = data.title
    if data.description is not None:
        activity.description = data.description
    if data.category is not None:
        activity.category = data.category
    if data.priority is not None:
        activity.priority = ActivityPriority[data.priority]
    
    activity.updated_at = datetime.now(timezone.utc)
    
    await db.commit()
    await db.refresh(activity)
    
    return activity


async def publish_activity(
    activity_id: UUID,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """Publish an activity (DRAFT → PUBLISHED)."""
    activity = await get_activity(activity_id, db)
    
    # Verify ownership
    if activity.created_by != admin_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Validate state transition
    if activity.status != ActivityStatus.DRAFT:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "INVALID_STATE_TRANSITION", "message": "Can only publish DRAFT activities"}
        )
    
    activity.status = ActivityStatus.PUBLISHED
    activity.updated_at = datetime.now(timezone.utc)
    
    await db.commit()
    await db.refresh(activity)
    
    return activity


async def cancel_activity(
    activity_id: UUID,
    admin_id: UUID,
    reason: str,
    db: AsyncSession
) -> Activity:
    """Cancel an activity."""
    activity = await get_activity(activity_id, db)
    
    # Verify ownership
    if activity.created_by != admin_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Validate state transition
    if activity.status in [ActivityStatus.CANCELLED, ActivityStatus.ARCHIVED]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "INVALID_STATE_TRANSITION", "message": "Cannot cancel already cancelled or archived activity"}
        )
    
    activity.status = ActivityStatus.CANCELLED
    activity.cancelled_by = admin_id
    activity.cancelled_reason = reason
    activity.cancelled_at = datetime.now(timezone.utc)
    activity.updated_at = datetime.now(timezone.utc)
    
    await db.commit()
    await db.refresh(activity)
    
    return activity


async def archive_activity(
    activity_id: UUID,
    admin_id: UUID,
    db: AsyncSession
) -> Activity:
    """Archive an activity."""
    activity = await get_activity(activity_id, db)
    
    # Verify ownership
    if activity.created_by != admin_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "ACTIVITY_NOT_FOUND", "message": "Activity not found"}
        )
    
    # Validate state transition
    if activity.status == ActivityStatus.ARCHIVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "INVALID_STATE_TRANSITION", "message": "Activity already archived"}
        )
    
    activity.status = ActivityStatus.ARCHIVED
    activity.archived_at = datetime.now(timezone.utc)
    activity.updated_at = datetime.now(timezone.utc)
    
    await db.commit()
    await db.refresh(activity)
    
    return activity
```

---

## Then: Create Activity API Routes

**File**: `backend/app/api/activities.py`

**Reference**: 
- `.kiro/specs/phase3-milestone12-activity-backend/design.md` (Component 4)
- `backend/backend_todo.md` (Milestone 12 API checklist)
- `backend/app/api/attendance.py` (existing pattern)

**Endpoints** (from backend_todo.md):
- POST /activities
- GET /activities
- GET /activities/{id}
- PATCH /activities/{id}
- POST /activities/{id}/publish
- POST /activities/{id}/cancel
- POST /activities/{id}/archive

**Implementation outline**:

```python
"""Activity API routes for Phase 3 Activity Management."""
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.user import User
from app.schemas.activity import ActivityCreate, ActivityUpdate, ActivityRead
from app.services import activity_service

router = APIRouter()


@router.post("", response_model=ActivityRead, status_code=201)
async def create_activity(
    data: ActivityCreate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Create a new activity (admin only)."""
    activity = await activity_service.create_activity(data, current_user.id, db)
    return activity


@router.get("", response_model=List[ActivityRead])
async def list_activities(
    session_id: Optional[UUID] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List activities (role-based filtering)."""
    activities = await activity_service.list_activities(
        db, current_user.id, current_user.role, session_id
    )
    return activities


@router.get("/{activity_id}", response_model=ActivityRead)
async def get_activity(
    activity_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get activity by ID."""
    activity = await activity_service.get_activity(activity_id, db)
    return activity


@router.patch("/{activity_id}", response_model=ActivityRead)
async def update_activity(
    activity_id: UUID,
    data: ActivityUpdate,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Update activity (admin only)."""
    activity = await activity_service.update_activity(activity_id, data, current_user.id, db)
    return activity


@router.post("/{activity_id}/publish", response_model=ActivityRead)
async def publish_activity(
    activity_id: UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Publish activity (DRAFT → PUBLISHED)."""
    activity = await activity_service.publish_activity(activity_id, current_user.id, db)
    return activity


@router.post("/{activity_id}/cancel", response_model=ActivityRead)
async def cancel_activity(
    activity_id: UUID,
    reason: str = Query(..., description="Cancellation reason"),
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Cancel activity."""
    activity = await activity_service.cancel_activity(activity_id, current_user.id, reason, db)
    return activity


@router.post("/{activity_id}/archive", response_model=ActivityRead)
async def archive_activity(
    activity_id: UUID,
    current_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Archive activity."""
    activity = await activity_service.archive_activity(activity_id, current_user.id, db)
    return activity
```

---

## Finally: Register Router

**File**: `backend/app/main.py`

**Add**:
```python
from app.api import activities

app.include_router(activities.router, prefix="/activities", tags=["activities"])
```

---

## Testing

**Run**:
```bash
# Start server
cd backend
uvicorn app.main:app --reload

# Visit http://localhost:8000/docs
# Test endpoints manually
```

**Backend TODO Checklist**:
- [ ] Test activity creation
- [ ] Test activity publication
- [ ] Test activity cancellation
- [ ] Test activity archival
- [ ] Test activity retrieval

---

## Reference Documents

1. **Spec Files**: `.kiro/specs/phase3-milestone12-activity-backend/`
   - design.md - Complete architecture
   - requirements.md - All acceptance criteria
   - tasks.md - Implementation tasks

2. **Backend Docs**: `backend/`
   - backend_todo.md - Milestone 12 checklist
   - backend_database_schema.md - Activities table schema
   - backend_services.md - ActivityService architecture
   - API_contract.md - Locked API endpoints

3. **Existing Patterns**:
   - `backend/app/models/attendance.py` - Model pattern
   - `backend/app/schemas/attendance.py` - Schema pattern
   - `backend/app/services/attendance_service.py` - Service pattern
   - `backend/app/api/attendance.py` - API route pattern

---

## Summary

Follow this sequence:
1. Create Activity Model → Update relationships
2. Create Activity Schemas
3. Create Activity Service (all 8 methods)
4. Create Activity API Routes (7 endpoints)
5. Register router in main.py
6. Test all endpoints

All code patterns and algorithms are provided above. The spec files contain additional details if needed.
