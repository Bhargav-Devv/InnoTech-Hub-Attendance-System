# PHASE BREAKDOWN REQUIREMENTS DOCUMENT

**Project**: Island Health Volunteering Management System  
**Date**: July 29, 2026  
**Status**: Strategic Phase Plan  

---

## Executive Summary

This document defines a 3-phase delivery strategy for 6 core features, prioritized by:
1. **Business value** - Immediate organizational impact
2. **Technical dependencies** - What must be built first
3. **User value** - What enables other features
4. **Scope management** - Realistic timeline and complexity

### Phase Overview

| Phase | Duration | Primary Focus | Team Effort | Business Value |
|-------|----------|---------------|-------------|-----------------|
| **Phase 1** | 6-8 weeks | Foundation + Core Check-in | 60 person-days | Critical |
| **Phase 2** | 6-8 weeks | Real-time Monitoring + Notifications | 50 person-days | High |
| **Phase 3** | 8-10 weeks | Advanced Features + Automation | 40 person-days | Medium |

---

## FEATURE MATRIX: Phase Distribution

```
Feature                  Phase 1   Phase 2   Phase 3
---------------------------------------------------
1. Attendance            ████░░    ████░░    ░░░░░░   (80% P1, 20% P2)
2. Monitoring            ░░░░░░    ██████    ░░░░░░   (0% P1, 100% P2)
3. Notifications         ░░░░░░    ██████    ░░░░░░   (0% P1, 100% P2)
4. Reporting             ░░██░░    ██░░░░    ██░░░░   (20% P1, 40% P2, 40% P3)
5. Emergency Tickets     ░░░░░░    ░░░░░░    ██████   (0% P1, 0% P2, 100% P3)
6. Activity History      ░░░░░░    ░░░░░░    ██████   (0% P1, 0% P2, 100% P3)
```

---

# PHASE 1: CORE CHECK-IN & FOUNDATION

**Duration**: 6-8 weeks  
**Goal**: Launch attendance tracking system with basic reporting  
**Delivers**: Members can check in, admins can track attendance  

## Feature 1: ATTENDANCE (Check-in/Check-out) - 70% of P1

### Member Check-In Workflow

✅ **What Members Do**:
1. Open app → See "Upcoming Events"
2. Select event from dropdown
3. Capture live GPS location + accuracy reading
4. Take photo (proof of presence)
5. Submit check-in
6. Receive confirmation + check-in record ID

✅ **Validation Rules**:
- GPS accuracy must be < 50m
- Must be within geofence boundary (1000m default radius)
- Can only check in during event hours + 30m grace period
- Photo file must be valid image

✅ **Check-Out Workflow**:
- Auto-checkout at event end time
- Manual checkout button available
- Records checkout time + duration

✅ **Response Data**:
- Check-in success: `{ checkInId, timestamp, status }`
- Check-in failure: `{ error, reason, blockDetails }`

---

### Admin Attendance View

✅ **Admin Can**:
1. View event → See all check-ins in table
2. See columns: Name, Check-In Time, GPS Distance, Accuracy, Status
3. Manual record creation (for offline members)
4. Mark records: Present / Late / Absent
5. Export attendance list (CSV)

✅ **Status Meanings**:
- **Present**: Checked in within grace period
- **Late**: Checked in after grace period
- **Absent**: No check-in record
- **Pending**: Awaiting admin verification

---

### Member Attendance History

✅ **Members View**:
1. Dashboard → "My Attendance"
2. List all their check-ins (all time)
3. Filter: All / Present / Late / Absent
4. Sort: Newest / Oldest
5. See: Event, Date, Time, Duration, Status

---

### Basic Metrics (P1)

✅ **Metrics Available**:
- Total check-ins per event
- On-time vs. late arrivals
- No-show rate
- Average attendance rate
- Total volunteer hours

✅ **Where Displayed**:
- Admin dashboard
- Event details page
- Reports page (basic CSV export)

---

## Feature 2: NOTIFICATIONS - 20% of P1

### Notification Types

✅ **Triggered Notifications**:
- `CHECK_IN_SUCCESS`: "You checked in at 9:00 AM"
- `CHECK_IN_FAILED`: "Check-in blocked - GPS accuracy too low"
- `CHECK_OUT_SUCCESS`: "You checked out after 4 hours"
- `ADMIN_ALERT`: "High no-show rate (40%)"

✅ **Delivery Method** (P1):
- In-app notification center (icon in header)
- Toast notifications (5-second popup)
- Notification bell shows unread count

✅ **Member Notification Center**:
1. Click bell icon → See all notifications
2. Filter: All / Unread
3. Mark as read
4. List sorted newest first
5. 30-day retention

---

## Feature 3: ACTIVITY HISTORY - 10% of P1

### Immutable Audit Log

✅ **Events Tracked**:
- `CHECK_IN`: Member checked in
- `CHECK_OUT`: Member checked out
- `VALIDATION_FAILED`: Check-in rejected
- `RECORD_CREATED`: Admin created attendance manually
- `RECORD_MODIFIED`: Admin changed attendance status
- `SYSTEM_EVENT`: System generated event

✅ **Log Contains**:
- Timestamp (precise)
- Event type
- Actor (member/admin ID)
- Target (session, member)
- Details (JSON object with context)
- Cannot be deleted or modified

✅ **Admin Access**:
- View activity per event
- Search by date range
- Download activity report (CSV)
- No delete capability (write-once log)

---

## PHASE 1: BACKEND REQUIREMENTS

### Database Tables

**`sessions` (Events)**
```
- id: UUID PRIMARY KEY
- title: VARCHAR
- event_date: DATE
- start_time: TIME
- end_time: TIME
- grace_period_minutes: INT DEFAULT 15
- boundary_latitude: FLOAT
- boundary_longitude: FLOAT
- boundary_radius_meters: INT DEFAULT 1000
- gps_accuracy_threshold: INT DEFAULT 50
- status: ENUM('scheduled', 'open', 'closed')
- created_by: UUID (FK admin)
- created_at: TIMESTAMP
```

**`attendance_records` (Check-ins)**
```
- id: UUID PRIMARY KEY
- session_id: UUID (FK sessions)
- member_id: UUID (FK members)
- check_in_time: TIMESTAMP
- check_in_latitude: FLOAT
- check_in_longitude: FLOAT
- gps_accuracy: INT
- photo_file_path: VARCHAR
- photo_file_size: INT
- status: ENUM('present', 'late', 'absent', 'pending')
- check_out_time: TIMESTAMP
- distance_from_boundary: FLOAT
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

**`notifications`**
```
- id: UUID PRIMARY KEY
- member_id: UUID (FK members)
- type: VARCHAR
- title: VARCHAR
- message: VARCHAR
- is_read: BOOLEAN DEFAULT FALSE
- created_at: TIMESTAMP
- read_at: TIMESTAMP
```

**`activity_log` (Immutable)**
```
- id: UUID PRIMARY KEY
- event_type: VARCHAR
- actor_id: UUID (FK members/admins)
- actor_type: ENUM('member', 'admin', 'system')
- target_id: UUID
- target_type: VARCHAR
- details: JSON
- created_at: TIMESTAMP (indexed)
- NO UPDATE, NO DELETE
```

---

### APIs Required (Phase 1)

**POST /attendance/check-in** (multipart/form-data)
```json
Request:
{
  "session_id": "uuid",
  "latitude": 23.1815,
  "longitude": 79.9864,
  "accuracy": 25,
  "photo": <file>
}

Response 200:
{
  "checkInId": "uuid",
  "timestamp": "2024-01-15T09:00:00Z",
  "status": "present"
}

Response 400:
{
  "error": "GPS_ACCURACY_FAILED",
  "message": "GPS accuracy 85m exceeds threshold 50m"
}
```

**POST /attendance/check-out**
```json
Request:
{
  "session_id": "uuid"
}

Response 200:
{
  "checkOutTime": "2024-01-15T13:00:00Z",
  "duration": 240
}
```

**GET /attendance/session/:sessionId**
```json
Response:
{
  "sessionId": "uuid",
  "attendanceRecords": [
    {
      "memberId": "uuid",
      "memberName": "John Doe",
      "checkInTime": "2024-01-15T09:05:00Z",
      "status": "present",
      "distance": 45.2
    }
  ],
  "summary": {
    "totalRegistered": 50,
    "totalPresent": 42,
    "totalLate": 5,
    "totalAbsent": 3
  }
}
```

**GET /notifications** (paginated)
```json
Response:
{
  "notifications": [
    {
      "id": "uuid",
      "type": "CHECK_IN_SUCCESS",
      "message": "You checked in at 9:00 AM",
      "createdAt": "2024-01-15T09:00:00Z",
      "isRead": false
    }
  ],
  "unreadCount": 3,
  "total": 150
}
```

**GET /activity-log** (paginated)
```json
Response:
{
  "events": [
    {
      "id": "uuid",
      "eventType": "CHECK_IN",
      "actorId": "uuid",
      "targetId": "uuid",
      "details": {...},
      "createdAt": "2024-01-15T09:00:00Z"
    }
  ]
}
```

---

## PHASE 1: FRONTEND REQUIREMENTS

### Pages to Build/Complete

1. **Member Dashboard**
   - Welcome message
   - Next event card
   - Recent check-ins (5)
   - Quick check-in button

2. **Check-In Page** (4-step form)
   - Select event
   - Capture GPS + accuracy
   - Capture photo
   - Review & submit

3. **Member Attendance History**
   - Table of all check-ins
   - Filter by status
   - Sort options
   - Export CSV

4. **Admin Dashboard**
   - Summary cards (events, members, check-ins)
   - Recent activity

5. **Admin Event Details**
   - Attendance table
   - Filter/search
   - Manual record creation
   - Export attendance

6. **Admin Activity Log**
   - Searchable audit log
   - Date range filter
   - Download report

7. **Notification Center**
   - Unread count badge
   - Notification list
   - Mark as read
   - Filter options

### Components to Build

- `CheckInForm` (GPS + Photo capture)
- `AttendanceTable` (display records)
- `NotificationCenter` (modal/drawer)
- `StatusBadge` (color-coded status)
- `ActivityLog` (immutable events)

### Hooks to Create

- `useCheckIn()` - POST check-in
- `useCheckOut()` - POST check-out
- `useAttendanceHistory()` - GET member's attendance
- `useSessionAttendance()` - GET session attendance
- `useNotifications()` - GET notifications
- `useActivityLog()` - GET activity log

---



---

# PHASE 2: REAL-TIME MONITORING & NOTIFICATIONS

**Duration**: 6-8 weeks  
**Goal**: Add live presence tracking, notifications, and enhanced reporting  
**Depends On**: Phase 1 foundation complete  
**Delivers**: Admin can monitor members in real-time, notifications keep users informed  

## Feature 1: MONITORING (Live Presence Tracking) - 50% of P2

### Real-Time Member Tracking

✅ **What Admins See**:
1. Open event → "Live Monitoring" tab
2. Real-time participant status (5-second refresh)
3. Grouped by status:
   - 🟢 Present (in boundary)
   - 🟡 Temporarily Absent (left boundary)
   - 🔵 Pending (waiting for check-in)
   - ⚫ Completed (checked out)

✅ **Participant Card Shows**:
- Member name + photo
- Current status + time in status
- Distance from boundary (if absent)
- Last location update timestamp

✅ **Timeline View**:
- Chronological log of movements
- "John checked in at 9:00 AM"
- "John left boundary at 10:30 AM"
- "John returned at 10:45 AM"
- "John checked out at 1:00 PM"

✅ **Health Status**:
- ✅ Healthy (all members accounted for)
- ⚠️ Attention needed (members absent 30+ min)
- 🔴 Critical (multiple absences, unexpected issues)

✅ **Admin Actions Available**:
- Manual member status update (if GPS fails)
- Send "return to boundary" notification
- End event early
- Extend event time

---

### Real-Time Data Pipeline

✅ **Backend Tracking**:
- Accept GPS updates from mobile app (every 30 seconds)
- Calculate distance from boundary
- Track boundary crossing events
- Trigger notifications on boundary breach
- Generate monitoring summary every 5 seconds

✅ **Optimization Strategy**:
- Only store boundary crossing events (not all GPS points)
- Aggregate member status by group
- 5-second cache for admin clients
- 30-second refresh interval (configurable)

---

## Feature 2: NOTIFICATIONS - 50% of P2

### Expanded Notification System

✅ **New Notification Types**:
- `LEFT_BOUNDARY`: "Member left event area"
- `RETURNED`: "Member returned to boundary"
- `NO_CHECKIN_REMINDER`: "Member has not checked in (10 min)"
- `PENDING_CHECKOUT`: "Reminder to checkout"
- `ADMIN_UPDATE`: "Admin adjusted your status"
- `EVENT_EXTENDED`: "Event time extended"
- `EVENT_CANCELLED`: "Event cancelled"

✅ **Delivery Channels** (P2):
- ✅ In-app (notification center)
- ✅ Toast notifications
- 🚀 SMS (optional backend integration)
- 🚀 Email (optional backend integration)
- 🚀 Push notifications (optional, app-only)

✅ **Notification Rules**:
- Immediate delivery for time-sensitive alerts
- Batch delivery for non-urgent notifications
- Do not disturb hours (configurable)
- Delivery attempt retry (3 attempts)

✅ **Enhanced Notification Center**:
- Grouped notifications by date
- Action buttons in notifications
  - "Check In Now" button
  - "Acknowledge" button
  - "View Details" link
- Search notifications
- Archive old notifications

---

### Smart Notification Delivery

✅ **Trigger Rules**:
- Check-in success → immediate toast + center
- Boundary exit → immediate to admin + member
- No check-in 10 min → reminder to member only
- Event ending in 10 min → reminder to all

✅ **Delivery Optimization**:
- Deduplicate similar notifications (1 per member per event)
- Throttle notifications (max 5 per minute per user)
- Respect member preferences (in settings, Phase 3)

---

## Feature 3: REPORTING - 20% of P2

### Enhanced Reporting

✅ **Reports Available**:
1. **Attendance Report**
   - Event name, date, time
   - Total registered, attended, no-show
   - Attendance rate (%)
   - On-time vs. late breakdown

2. **Member Timeline Report**
   - Detailed member history
   - All events attended
   - Average attendance rate
   - Total volunteer hours

3. **Boundary Events Report**
   - Members who left boundary
   - Time left, time returned
   - Frequency of absences

4. **No-Show Analysis**
   - Members with highest no-shows
   - Patterns (days, times)
   - Trend analysis

✅ **Export Formats**:
- CSV (all reports)
- PDF (formatted reports)
- Excel with charts (Phase 3)

✅ **Date Range Filtering**:
- Last 7 days
- Last 30 days
- Last 90 days
- Custom date range

---

## PHASE 2: BACKEND REQUIREMENTS

### New Database Tables

**`gps_updates` (Tracking events)**
```
- id: UUID PRIMARY KEY
- session_id: UUID (FK sessions)
- member_id: UUID (FK members)
- latitude: FLOAT
- longitude: FLOAT
- accuracy: INT
- event_type: ENUM('check_in', 'boundary_exit', 'boundary_return', 'check_out')
- recorded_at: TIMESTAMP
- TTL: 24 hours (auto-delete old data)
```

**`monitoring_summary` (Cached)**
```
- id: UUID PRIMARY KEY
- session_id: UUID
- timestamp: TIMESTAMP
- total_present: INT
- total_absent: INT
- total_pending: INT
- total_completed: INT
- health_status: ENUM('healthy', 'attention_needed', 'critical')
- updated_at: TIMESTAMP
```

**`notification_preferences` (Member settings)**
```
- id: UUID PRIMARY KEY
- member_id: UUID (FK members)
- sms_enabled: BOOLEAN
- email_enabled: BOOLEAN
- push_enabled: BOOLEAN
- do_not_disturb_start: TIME
- do_not_disturb_end: TIME
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

---

### New APIs (Phase 2)

**POST /gps/update** (real-time GPS tracking)
```json
Request:
{
  "session_id": "uuid",
  "latitude": 23.1815,
  "longitude": 79.9864,
  "accuracy": 25
}

Response 200:
{
  "recorded": true,
  "eventType": "boundary_exit",
  "distanceFromBoundary": 250.5
}
```

**GET /monitoring/session/:sessionId** (real-time status)
```json
Response:
{
  "sessionId": "uuid",
  "timestamp": "2024-01-15T10:30:00Z",
  "healthStatus": "attention_needed",
  "summary": {
    "present": 38,
    "absent": 2,
    "pending": 8,
    "completed": 2
  },
  "participantsByStatus": [
    {
      "status": "present",
      "members": [...],
      "count": 38
    }
  ],
  "timeline": [
    {
      "memberId": "uuid",
      "eventType": "boundary_exit",
      "timestamp": "2024-01-15T10:15:00Z"
    }
  ]
}
```

**GET /reports/attendance** (analytics)
```json
Request params: ?startDate=2024-01-01&endDate=2024-01-31&format=csv

Response:
- Content-Type: text/csv
- Attendance data with statistics
```

**PUT /notifications/:id/read**
```json
Response 200:
{
  "success": true,
  "readAt": "2024-01-15T10:30:00Z"
}
```

---

## PHASE 2: FRONTEND REQUIREMENTS

### New Pages

1. **Admin Monitoring Dashboard** (main monitoring page)
   - Live event selector
   - Health status indicator
   - Participant summary cards
   - Tab: Overview (cards), Timeline, Details

2. **Reports Page**
   - Report type selector
   - Date range picker
   - Export buttons (CSV/PDF)
   - Preview table

### New Components

- `LiveMonitoringView` - Real-time participant display
- `ParticipantCard` - Status display
- `TimelineView` - Chronological events
- `HealthStatusIndicator` - Visual health status
- `ReportBuilder` - Report generation
- `NotificationBadge` - Unread count

### New Hooks

- `useEventMonitoring()` - Real-time monitoring data (5-sec refresh)
- `useMonitoringSummary()` - Grouped participant data
- `useMonitoringTimeline()` - Boundary events
- `useReports()` - Generate reports
- `useNotificationPreferences()` - User settings

---



---

# PHASE 3: ADVANCED FEATURES & AUTOMATION

**Duration**: 8-10 weeks  
**Goal**: Add emergency tickets, activity insights, advanced automation  
**Depends On**: Phase 1 + Phase 2 complete  
**Delivers**: Full-featured system with member autonomy and admin automation  

## Feature 1: EMERGENCY TICKETS (Early Checkout) - 40% of P3

### Emergency Leave Request System

✅ **Member Use Case**:
1. Member clicks "Request Early Checkout" during event
2. Fill form:
   - Reason (dropdown: illness, family emergency, transportation, other)
   - Description/notes (optional)
3. Submit request
4. Get confirmation: "Awaiting admin approval"

✅ **Request Statuses**:
- 🔵 PENDING - Awaiting admin review
- 🟢 APPROVED - Early checkout allowed
- 🔴 REJECTED - Not approved
- ⚫ EXPIRED - Request older than 48 hours

✅ **Admin Approval Workflow**:
1. Admin sees "Pending Requests" in dashboard
2. View ticket with reason + member details
3. Two buttons: Approve / Reject
4. Optional approval note
5. Click → Ticket status updates
6. Member notified immediately

✅ **After Approval**:
- Member can immediately check out
- System records "approved early checkout"
- Member marked as "present" (not absent)
- Activity log shows approval

---

### Ticket Data & Tracking

✅ **What's Recorded**:
- Request ID
- Member ID
- Reason code
- Description
- Request time
- Admin ID (who approved/rejected)
- Decision time
- Admin notes
- Final status

✅ **Ticket Lifecycle**:
- Create → Pending → Admin Review → Approve/Reject → Complete
- Member can view all their tickets
- Admin can view all tickets (filtered by status)

---

## Feature 2: ACTIVITY HISTORY (Audit Log) - 30% of P3

### Member-Visible Activity Log

✅ **Members Can See**:
1. Open app → "My Activity"
2. Timeline of all their events
3. Per-event timeline:
   - 09:00 - "Checked in (GPS: accurate, Photo: captured)"
   - 10:30 - "Left event boundary"
   - 10:45 - "Returned to boundary"
   - 13:00 - "Checked out (Duration: 4 hours)"

✅ **Activity Details**:
- Timestamp
- Action taken
- Result (success/failure)
- Any errors/blocks
- Context (GPS accuracy, distance, etc.)

✅ **Filters Available**:
- Event name (search)
- Date range
- Action type (all / check-in / boundary / admin)
- Status (success / failed / pending)

✅ **Export Options**:
- Download activity report (PDF)
- Email activity summary (Phase 3)

---

### Admin Activity Log Enhancements

✅ **Advanced Filtering**:
- Filter by member ID
- Filter by action type
- Filter by date range
- Filter by outcome (success/failed)
- Search by member name

✅ **Audit Reports**:
- Member activity history (30/60/90 days)
- Event activity summary
- Failed check-ins report
- Admin action audit trail

---

## Feature 3: REPORTING - 50% of P3

### Advanced Analytics & Insights

✅ **New Reports**:

1. **Member Performance Report**
   - Total events attended
   - Attendance rate
   - On-time rate
   - Average duration
   - Trend (improving/declining)

2. **Event Analysis Report**
   - Attendance trend (over time)
   - No-show pattern
   - Early checkout requests
   - Member feedback summary

3. **Organizational Dashboard**
   - Total volunteer hours (month/year)
   - Member growth trend
   - Retention rate
   - Event participation rate
   - Peak hours/days for volunteering

4. **Compliance Report**
   - Attendance vs. requirements
   - Members at risk (low attendance)
   - Failed verifications
   - Appeals/rejections

✅ **Visualization Features**:
- Line charts (trends over time)
- Bar charts (comparisons)
- Pie charts (distributions)
- Heat maps (peak times)
- Tables with sorting/filtering

✅ **Data Export**:
- Excel with multiple sheets
- PDF with charts
- API access for integration
- Scheduled report delivery (email)

---

### Insights & Recommendations

✅ **AI-Assisted Analytics**:
- "John's attendance is declining (60% → 40%)"
- "Tuesday events have highest no-show rate (15%)"
- "Early checkout requests spike on Fridays"
- "Recommended: Extend deadline for Saturday events"

✅ **Predictive Alerts**:
- "Member likely to no-show (pattern analysis)"
- "Event at risk (multiple absences expected)"
- "Capacity concern (high attendance expected)"

---

## Feature 4: AUTOMATION & WORKFLOWS - 30% of P3

### Smart Automation Rules

✅ **Attendance Rules** (configurable by admin):
- Rule: If member late 3+ times → send warning
- Rule: If member absent 2+ times → suspend check-in
- Rule: If early checkout approved → skip check-out requirement

✅ **Notification Rules**:
- If boundary exit > 15 min → alert admin + send return reminder
- If member pending checkout 30+ min after end → auto-checkout
- If event cancelled → notify all registered members

✅ **Escalation Rules**:
- If member absent 3 times → escalate to admin
- If no-show rate > 20% → escalate event
- If boundary breach > 5 members → escalate

---

## Feature 5: USER PREFERENCES - 20% of P3

### Member Settings

✅ **Notification Preferences**:
- Which notifications to receive
- Delivery methods (app, SMS, email)
- Do not disturb hours
- Frequency (real-time, hourly digest, daily)

✅ **Profile Settings**:
- Display name + photo
- Contact information
- Emergency contact
- Preferred language

✅ **Privacy Settings**:
- GPS tracking consent
- Photo sharing consent
- Activity visibility

---

## PHASE 3: BACKEND REQUIREMENTS

### New Database Tables

**`emergency_tickets`**
```
- id: UUID PRIMARY KEY
- session_id: UUID (FK sessions)
- member_id: UUID (FK members)
- reason: VARCHAR
- description: TEXT
- status: ENUM('pending', 'approved', 'rejected', 'expired')
- requested_at: TIMESTAMP
- reviewed_by: UUID (FK admins, nullable)
- reviewed_at: TIMESTAMP
- admin_notes: TEXT
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

**`member_insights`** (Cached analytics)
```
- id: UUID PRIMARY KEY
- member_id: UUID
- period: VARCHAR (month_YYYY)
- total_events: INT
- events_attended: INT
- attendance_rate: FLOAT
- on_time_rate: FLOAT
- early_checkouts: INT
- no_shows: INT
- total_hours: DECIMAL
- trend: VARCHAR (improving, stable, declining)
- updated_at: TIMESTAMP
```

**`automation_rules`**
```
- id: UUID PRIMARY KEY
- rule_name: VARCHAR
- rule_type: VARCHAR
- conditions: JSON
- actions: JSON
- enabled: BOOLEAN
- created_by: UUID
- created_at: TIMESTAMP
```

---

### New APIs (Phase 3)

**POST /tickets/request** (member request)
```json
Request:
{
  "sessionId": "uuid",
  "reason": "illness",
  "description": "Not feeling well"
}

Response 200:
{
  "ticketId": "uuid",
  "status": "pending",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**PATCH /tickets/:id/approve** (admin action)
```json
Request:
{
  "notes": "Approved by admin"
}

Response 200:
{
  "ticketId": "uuid",
  "status": "approved",
  "approvedAt": "2024-01-15T10:35:00Z"
}
```

**GET /members/:id/activity-log** (member activity)
```json
Response:
{
  "activities": [
    {
      "timestamp": "2024-01-15T09:00:00Z",
      "action": "CHECK_IN",
      "result": "success",
      "details": {...}
    }
  ]
}
```

**GET /reports/insights/:memberId** (analytics)
```json
Response:
{
  "totalEvents": 25,
  "attended": 20,
  "attendanceRate": 0.80,
  "onTimeRate": 0.85,
  "trend": "improving",
  "insights": ["Your attendance is improving!"]
}
```

---

## PHASE 3: FRONTEND REQUIREMENTS

### New Pages

1. **Emergency Tickets**
   - Request form (reason, description)
   - My tickets view (status, history)

2. **Member Settings**
   - Profile settings
   - Notification preferences
   - Privacy settings

3. **Advanced Reports**
   - Analytics dashboard
   - Chart visualizations
   - Export options

4. **Member Insights**
   - Performance summary
   - Trend charts
   - Recommendations

### New Components

- `TicketRequestForm` - Emergency request creation
- `TicketList` - Member/admin ticket display
- `SettingsPanel` - User preferences
- `AnalyticsChart` - Data visualization
- `InsightCard` - Recommendation display

### New Hooks

- `useTicket()` - CRUD emergency tickets
- `useUserPreferences()` - User settings
- `useAnalytics()` - Generate analytics
- `useInsights()` - Generate insights

---



---

# CROSS-PHASE SUMMARY

## Feature Completion Timeline

```
Week 1-2:   Phase 1 Backend - Database + APIs
Week 3-4:   Phase 1 Frontend - Pages + Components
Week 5-6:   Phase 1 Testing + Beta Launch

Week 7-8:   Phase 2 Backend - Monitoring + Notifications
Week 9-10:  Phase 2 Frontend - Live Dashboard + Reports
Week 11-12: Phase 2 Testing + Production Deployment

Week 13-14: Phase 3 Backend - Tickets + Analytics
Week 15-16: Phase 3 Frontend - Tickets + Settings + Insights
Week 17-18: Phase 3 Testing + Full Feature Release
```

---

## Dependencies & Sequencing

### Hard Dependencies
```
Phase 1: Attendance API + Frontend
    ↓
Phase 2: Monitoring API (needs P1 check-in data) + Notifications
    ↓
Phase 3: Tickets (needs P1 + P2) + Activity (needs all P1 + P2)
```

### Can Be Parallelized
- Phase 1 Backend and Frontend (after API specs finalized)
- Phase 2 Monitoring and Notifications (independent)
- Phase 3 Tickets and Reporting (independent)

---

## Success Criteria per Phase

### Phase 1 ✅
- [ ] Members can check in with GPS + photo
- [ ] Members can check out
- [ ] Admins can view attendance per event
- [ ] Notifications sent on check-in success/failure
- [ ] Activity log records all events
- [ ] Basic metrics available (check-in rate, no-show %)
- [ ] No critical bugs found
- [ ] 95%+ check-in success rate

### Phase 2 ✅
- [ ] Real-time monitoring updates every 5 seconds
- [ ] Boundary crossing events tracked
- [ ] All notifications delivered
- [ ] Reports can be generated and exported
- [ ] Health status accurately reflects attendance
- [ ] Zero data loss with auto-refresh
- [ ] 99%+ notification delivery

### Phase 3 ✅
- [ ] Emergency tickets can be requested and approved
- [ ] Member activity log viewable and filterable
- [ ] Advanced analytics dashboards working
- [ ] Automation rules execute correctly
- [ ] User preferences persisted and respected
- [ ] All insights accurate and actionable
- [ ] System scales to 1000+ members

---

## Testing Strategy per Phase

### Phase 1 Testing
- **Unit Tests**: API endpoints, validation rules
- **Integration Tests**: Check-in flow end-to-end
- **E2E Tests**: Member check-in → Admin view
- **Performance**: 1000+ check-ins per event
- **Security**: GPS validation, file upload security

### Phase 2 Testing
- **Unit Tests**: Monitoring calculations, boundary detection
- **Integration Tests**: Real-time updates
- **E2E Tests**: Live monitoring workflow
- **Load Tests**: 500+ concurrent members
- **Notification Tests**: Delivery, deduplication

### Phase 3 Testing
- **Unit Tests**: Ticket approval logic
- **Integration Tests**: Activity log queries
- **E2E Tests**: Ticket request → approval
- **Analytics Tests**: Report accuracy
- **Automation Tests**: Rule triggering

---

## Acceptance Criteria by Feature

### ATTENDANCE (P1) ✅
**Backend**:
- [ ] GPS validation rejects < 50m accuracy
- [ ] Boundary detection works within 1m error margin
- [ ] Check-in timestamp accurate to 1 second
- [ ] All check-in photos stored with path + size
- [ ] Status calculations correct (present/late/absent)
- [ ] No data loss on check-in
- [ ] API returns within 500ms
- [ ] Handles 100+ concurrent check-ins

**Frontend**:
- [ ] GPS location captured with accuracy display
- [ ] Photo taken and previewed
- [ ] Validation errors clear and actionable
- [ ] Success confirmation shown immediately
- [ ] Attendance history loads in < 2 seconds
- [ ] Export generates valid CSV file
- [ ] Mobile-responsive on 320px screens

### MONITORING (P2) ✅
**Backend**:
- [ ] GPS updates captured without latency
- [ ] Boundary detection accurate
- [ ] 5-second cache prevents duplicate requests
- [ ] Monitoring summary updates every 5 seconds
- [ ] Health status calculation correct
- [ ] Timeline events immutable
- [ ] Scales to 1000+ members

**Frontend**:
- [ ] Live dashboard updates every 5 seconds
- [ ] No UI lag during updates
- [ ] Participant cards render fast
- [ ] Timeline shows events in correct order
- [ ] Manual refresh works
- [ ] Connection loss handled gracefully

### NOTIFICATIONS (P2) ✅
**Backend**:
- [ ] Notification created within 1 second of trigger
- [ ] Delivery attempted 3 times on failure
- [ ] Duplicate notifications filtered
- [ ] Unread count accurate
- [ ] Read status persisted

**Frontend**:
- [ ] Toast shown within 500ms
- [ ] Unread count displays correctly
- [ ] Mark as read works immediately
- [ ] Filter options functional
- [ ] Notification center accessible from anywhere

### TICKETS (P3) ✅
**Backend**:
- [ ] Ticket created with unique ID
- [ ] Status transitions immutable (no direct status update)
- [ ] Admin approval/rejection recorded
- [ ] Member notified within 2 seconds
- [ ] Expired tickets aged out daily

**Frontend**:
- [ ] Request form validates reason + description
- [ ] Submission shows success/error
- [ ] Member can view all their tickets
- [ ] Admin approval workflow clear
- [ ] Status changes reflected immediately

---

## API Contract Summary

### Phase 1 APIs (Required)
```
POST   /attendance/check-in
POST   /attendance/check-out
GET    /attendance/session/:id
GET    /attendance/member/:id/history
GET    /notifications
POST   /notifications/:id/read
GET    /activity-log
```

### Phase 2 APIs (Additional)
```
POST   /gps/update
GET    /monitoring/session/:id
GET    /reports/attendance
GET    /reports/timeline
```

### Phase 3 APIs (Additional)
```
POST   /tickets/request
PATCH  /tickets/:id/approve
PATCH  /tickets/:id/reject
GET    /members/:id/activity-log
GET    /reports/insights/:id
```

---

## Risk Mitigation

### Phase 1 Risks
- **GPS Accuracy**: May vary by location/device → Test with multiple devices
- **Photo Quality**: Network latency → Compress before upload
- **Data Loss**: If check-in fails → Implement retry queue on client

### Phase 2 Risks
- **Real-Time Scale**: Too many GPS updates → Aggregate on backend
- **Notification Spam**: Too many notifications → Implement throttling + deduplication
- **False Boundaries**: GPS drift → Use 3-point averaging

### Phase 3 Risks
- **Automation Loops**: Rules trigger other rules → Limit rule depth to 3
- **Data Privacy**: Storing activity logs → Implement 90-day retention policy
- **Analytics Accuracy**: Miscalculated insights → Validate against source data

---

## Go/No-Go Decisions

### Phase 1 Go-Live Checklist
- [ ] ✅ 95%+ check-in success rate in production test
- [ ] ✅ All notifications delivered
- [ ] ✅ Activity log complete + immutable
- [ ] ✅ Admin can view attendance
- [ ] ✅ Basic metrics accurate
- [ ] ✅ Zero data loss issues
- [ ] ✅ Security audit passed

### Phase 2 Go-Live Checklist
- [ ] ✅ Real-time monitoring accurate (within 5s)
- [ ] ✅ Handles 500+ concurrent monitoring clients
- [ ] ✅ All notification types working
- [ ] ✅ Reports generate in < 5 seconds
- [ ] ✅ No false boundary alerts

### Phase 3 Go-Live Checklist
- [ ] ✅ Ticket workflow end-to-end
- [ ] ✅ Member activity log accessible
- [ ] ✅ Analytics dashboards performing
- [ ] ✅ Automation rules not causing loops
- [ ] ✅ System handles 1000+ members

---

## Handoff & Documentation

### Phase 1 Deliverables
- [ ] API documentation (Swagger/OpenAPI)
- [ ] Database schema SQL file
- [ ] Frontend component library
- [ ] Testing checklist
- [ ] Deployment guide

### Phase 2 Deliverables
- [ ] Real-time architecture document
- [ ] Notification service documentation
- [ ] Monitoring dashboard guide
- [ ] Performance baseline (response times)

### Phase 3 Deliverables
- [ ] Advanced features guide
- [ ] Analytics formula documentation
- [ ] Automation rules guide
- [ ] Operations manual

---

## Metrics & KPIs to Track

### Operational Metrics
- Check-in success rate (target: 98%+)
- Average check-in time (target: < 30 seconds)
- Notification delivery rate (target: 99%+)
- System uptime (target: 99.5%+)
- Average response time (target: < 500ms)

### Business Metrics
- Member adoption rate (% checked in)
- Early checkout rate (% requesting early)
- No-show rate (% absence)
- Attendance trend (month-over-month)
- Volunteer hours tracked

### Quality Metrics
- Bug density (bugs per 1000 LOC)
- Test coverage (target: 80%+)
- Code review cycle time
- Deployment frequency
- Mean time to recovery (MTTR)

---

## Document Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2024-07-29 | Initial phase breakdown |

---

## Questions & Clarifications

### For Stakeholders
1. Is 3-phase timeline realistic given current team size?
2. Which phase impacts organization most? (Phase 1 recommended)
3. Any additional features or constraints?
4. Budget/resource constraints?
5. Preferred tech stack confirmed?

### For Development Team
1. Feasibility of each phase?
2. Resource estimates (person-days)?
3. Risk areas to focus on?
4. Testing infrastructure ready?
5. Deployment process defined?

---

**END OF DOCUMENT**

Created: July 29, 2026  
Status: Ready for Stakeholder Review  

