# Milestone 3: Check-out & Duration Implementation

## Overview
Implement check-out functionality and attendance duration calculation for Phase 2.

## Requirements

### Functional Requirements
1. Members can check out of an active session
2. System calculates total attendance duration
3. System tracks time spent outside venue
4. Final attendance status reflects completion
5. Check-out creates final presence event

### Business Rules
1. **Duration Calculation**:
   - `total_duration = check_out_time - check_in_time`
   - `inside_duration = total_duration - outside_duration`
   - `outside_duration` = sum of all time spent with status = LEFT

2. **Check-out Validation**:
   - Can only check out if already checked in
   - Cannot check out twice
   - Must provide current GPS location
   - Check-out location recorded but not validated against boundary

3. **Auto-timeout**:
   - If session ends without check-out, system auto-closes attendance
   - Uses session end_time + auto_timeout_minutes
   - Final duration calculated based on session end time

## Database Changes

### Add columns to `attendance_records` table:
```sql
ALTER TABLE attendance_records 
ADD COLUMN check_out_time TIMESTAMPTZ,
ADD COLUMN attendance_duration_minutes INTEGER,
ADD COLUMN outside_duration_minutes INTEGER,
ADD COLUMN checked_out BOOLEAN DEFAULT FALSE;
```

## Implementation Tasks

### 1. Database Migration
- [x] Create Alembic migration for new columns
- [ ] Test migration up/down

### 2. Update Models
- [ ] Add fields to AttendanceRecord model:
  - `check_out_time: Optional[datetime]`
  - `attendance_duration_minutes: Optional[int]`
  - `outside_duration_minutes: Optional[int]`
  - `checked_out: bool = False`

### 3. Update Schemas
- [ ] Create `AttendanceCheckOut` request schema
  - `attendance_id: UUID`
  - `latitude: float`
  - `longitude: float`
  - `accuracy: float`
  - `captured_at: Optional[datetime]`
  
- [ ] Create `AttendanceCheckOutResponse` schema
  - All attendance fields
  - `attendance_duration_minutes`
  - `outside_duration_minutes`
  - `check_out_time`

### 4. Implement Duration Calculation Service
Create `duration_service.py`:
- [ ] `calculate_outside_duration(attendance_id, db)` 
  - Query all presence events for attendance
  - Find periods with status = LEFT or OUTSIDE
  - Calculate total minutes outside
  
- [ ] `calculate_attendance_duration(check_in_time, check_out_time, outside_minutes)`
  - Total minutes = check_out - check_in (in minutes)
  - Inside minutes = total - outside
  - Return both values

### 5. Implement Check-out Service
Update `attendance_service.py`:
- [ ] `check_out_attendance(attendance_id, lat, lng, accuracy, captured_at, db)`
  - Validate attendance exists
  - Validate not already checked out
  - Calculate outside duration
  - Calculate attendance duration
  - Update attendance record
  - Create CHECK_OUT presence event
  - Return updated attendance

### 6. Implement Check-out API
Update `attendance.py` router:
- [ ] `POST /attendance/check-out`
  - Accept JSON body with location data
  - Verify member owns the attendance record
  - Call check_out service
  - Return updated attendance with duration

### 7. Update Session Detail Response
- [ ] Include duration fields in attendance records
- [ ] Show check-out times in session detail

### 8. Testing
- [ ] Test happy path (check-in → check-out)
- [ ] Test with leave/return (check-in → leave → return → check-out)
- [ ] Test multiple leave/return cycles
- [ ] Test duplicate check-out attempt
- [ ] Test check-out for different user's attendance
- [ ] Test duration calculations accuracy

## API Specification

### POST /attendance/check-out

**Request:**
```json
{
  "attendance_id": "uuid",
  "latitude": 17.385044,
  "longitude": 78.486671,
  "accuracy": 10.5,
  "captured_at": "2026-07-28T10:30:00Z"
}
```

**Response (200):**
```json
{
  "id": "uuid",
  "session_id": "uuid",
  "member_id": "uuid",
  "check_in_time": "2026-07-28T09:05:00Z",
  "check_out_time": "2026-07-28T10:30:00Z",
  "attendance_duration_minutes": 85,
  "outside_duration_minutes": 0,
  "final_status": "PRESENT",
  "checked_out": true
}
```

**Error Responses:**
- 404: Attendance not found
- 403: Not authorized (not your attendance)
- 409: Already checked out

## Acceptance Criteria

- ✅ Member can check out successfully
- ✅ Duration calculated correctly for simple case (no leaves)
- ✅ Duration calculated correctly with leave/return events
- ✅ Outside duration tracks time spent outside venue
- ✅ Cannot check out twice
- ✅ CHECK_OUT event created in presence timeline
- ✅ Session detail shows all durations
- ✅ Check-out location recorded

## Next Steps After Completion
- Move to Milestone 4: Live monitoring & reporting
- Update progress.md
- Update IMPLEMENTATION_STATUS.md
