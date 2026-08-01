# Monitoring Rewrite - Critical Clarifications Needed

**Status**: 🛑 BLOCKED - Awaiting Your Decisions Before Proceeding

---

## The Challenge

The API contract defines **3 Presence endpoints**:

1. `POST /presence/location` - Submit GPS update (member)
2. `GET /presence/{attendanceId}` - Get presence history for one attendance record (admin)
3. `GET /presence` - List presence events with filters (admin)

The **current monitoring page** (`AdminMonitoringPage.tsx`) displays:
- Per-event aggregated statistics (total participants, present count, absent count)
- Live monitoring dashboard
- Admin overview of entire event

These are **fundamentally incompatible** with the contract endpoints.

---

## The Core Problem

**What the contract provides** (per-attendance, individual records):
```json
{
  "attendance_id": "uuid",
  "status": "ACTIVE",
  "inside_boundary": true,
  "captured_at": "2026-08-01T10:15:30Z"
}
```

**What the admin page needs** (per-event aggregates):
```json
{
  "total_participants": 110,
  "present_count": 98,
  "absent_count": 12,
  "completed_count": 95,
  "health_status": "healthy"
}
```

**The gap**: Contract doesn't provide a summary endpoint. Backend would need to aggregate all attendance records.

---

## Three Possible Approaches

### Approach 1: Contract-Literal Implementation ✅ Cleanest

**What to do**:
- Rewrite monitoring to use ONLY contract endpoints
- Remove per-event dashboard concept
- Build per-attendance detailed view instead
- Admin navigates to individual attendance records
- No aggregation (frontend or backend)

**Frontend changes**:
- Remove `AdminMonitoringPage` (per-event dashboard)
- Create `ParticipantAttendanceDetailPage` (per-attendance detail view)
- Route: `/admin/attendance/:attendanceId/history`
- Display timeline of presence updates for ONE attendance record
- Call `GET /presence/{attendanceId}` for data

**Result**:
- ✅ 100% contract-compliant
- ✅ No "per-event overview" admin feature
- ✅ Simple, direct mapping
- ✅ Matches contract intent (real-time per-user tracking)
- ❌ Different UX (no dashboard)
- ❌ Admin must drill into individual records
- ❌ No event-level overview

**Timeline**: 3-4 hours

**Example navigation**:
```
Admin views event → Admin wants to see participant John's timeline
→ Clicks "View Attendance" on John's record
→ Route: /admin/attendance/{attendanceId}/history
→ Calls GET /presence/{attendanceId}
→ Shows John's CHECK_IN → PRESENCE_OK → LEFT → RETURNED → CHECK_OUT
```

---

### Approach 2: Backend Aggregation (Hybrid) ⚠️ Requires Backend

**What to do**:
- Keep per-event admin dashboard
- Ask backend to provide aggregation endpoint: `GET /events/{eventId}/monitoring/summary`
- This endpoint aggregates data from per-attendance records
- Backend is source of truth; frontend just displays

**Frontend changes**:
- Keep `AdminMonitoringPage`
- Keep current hooks and components
- Update `monitoring-service.ts` to call real backend endpoint
- Refactor data types to match what backend returns

**Backend required to add**:
- `GET /events/{eventId}/monitoring/summary` — aggregates presence across all attendances
- Returns: { total_participants, present_count, absent_count, completed_count, ... }

**Result**:
- ✅ Admin keeps dashboard UX
- ✅ Aggregation is backend responsibility (correct)
- ✅ Frontend contract-compliant
- ❌ Requires backend endpoint not in current contract
- ❌ Extends contract with new endpoint
- ⏱️ Needs backend implementation first

**Timeline**: 2-3 hours (frontend only; backend adds their endpoint)

**Frontend waiting on**:
- Backend specifies: what does aggregation endpoint return?
- Backend specifies: which `GET /presence` filters are supported?

---

### Approach 3: Hybrid Client-Side (Quick Fix) ⚡ Most Practical

**What to do**:
- Rewrite to call contract endpoints
- Frontend fetches individual presence records and aggregates locally
- `GET /presence?event_id={eventId}` to get all records for event
- Frontend calculates: total_participants, present_count, absent_count
- Same admin dashboard UX

**Frontend changes**:
- Keep `AdminMonitoringPage` and components
- Update `monitoring-service.ts`:
  - `getEventMonitoring()` → calls `GET /presence?event_id={eventId}`
  - Fetch all records (paginated if needed)
  - Aggregate counts on frontend
  - Return aggregated structure

**Backend required**:
- `GET /presence` supports `?event_id=...` filter
- Already in contract ✅

**Result**:
- ✅ Admin keeps dashboard UX
- ✅ Uses only contract endpoints
- ✅ No backend changes needed
- ✅ Frontend aggregates for display (acceptable)
- ⚠️ Aggregation not ideal on frontend, but not critical
- ⚠️ Potential performance issue if many records
- ✅ Can work immediately

**Timeline**: 2-3 hours

**Example flow**:
```
GET /presence?event_id=evt123
← Returns 1000+ individual presence records
→ Frontend aggregates: count statuses
→ Calculate: 98 PRESENCE_OK, 10 LEFT, 2 RETURNED = present_count=98
→ Display dashboard
```

---

## My Recommendation

**For Phase 2 MVP**: Approach 3 (Hybrid Client-Side)

**Reasoning**:
1. ✅ Uses only contract endpoints (no new backend work)
2. ✅ Preserves admin dashboard UX
3. ✅ Can implement immediately
4. ✅ Not performance-critical for monitoring
5. ✅ No blocking dependencies
6. ⚠️ Aggregation on frontend is acceptable for presentation logic

**For Future Enhancement**: Approach 2 (Backend Aggregation)

**Why**: Once backend is stable, move aggregation to backend for better separation of concerns. But Approach 3 is production-ready now.

---

## Decision Required

Before I proceed, please choose:

### Option A: Contract-Literal (Individual Records Only)
```
/admin/attendance/{attendanceId}/history
→ Shows one person's presence timeline
→ No per-event dashboard
→ ✅ Simplest to implement
→ ❌ Different UX
```

### Option B: Backend Aggregation (Requires Backend)
```
/admin/events/{eventId}/monitoring
→ Backend provides GET /events/{eventId}/monitoring/summary
→ Frontend displays aggregated dashboard
→ ✅ Current UX preserved
→ ❌ Blocked on backend endpoint
```

### Option C: Hybrid Client-Side (Recommended)
```
/admin/events/{eventId}/monitoring
→ Frontend calls GET /presence?event_id={eventId}
→ Frontend aggregates locally
→ Frontend displays aggregated dashboard
→ ✅ Works immediately with current contract
```

---

## Additional Questions

Regardless of which approach you choose, I need clarification on:

### 1. Presence State Terminology

**Contract defines** (uppercase, all caps):
```
CHECK_IN
PRESENCE_OK
LEFT
RETURNED
CHECK_OUT
```

**Current frontend uses** (lowercase):
```
present
temporarily_absent
left
unknown
```

**Question**: Should I update all `PresenceState` enums in frontend to match contract?

**Options**:
- [ ] Yes - Use exact contract terminology
- [ ] No - Keep existing UI terminology, map internally

### 2. Real-Time Updates

**Current implementation**: Calls monitoring endpoint once, no refresh

**Contract allows**:
- Polling `GET /presence/{attendanceId}` repeatedly
- Or WebSocket (not mentioned in contract but possible)

**Question**: For Phase 2, should admin dashboard auto-refresh?

**Options**:
- [ ] Yes - Poll every 5 seconds
- [ ] Yes - Poll every 10 seconds
- [ ] No - Manual refresh button only

### 3. Route Path

**Current**: `/admin/events/:eventId/monitoring`  
**Alternative per-record**: `/admin/attendance/:attendanceId/history`

**Question**: Which path structure should I use?

**Options**:
- [ ] Keep current: `/admin/events/:eventId/monitoring` (aggregated)
- [ ] Change to: `/admin/attendance/:attendanceId/history` (per-record)
- [ ] Both (keep both routes)

---

## Summary of Blockers

Before I can proceed, you must decide:

| Item | Options | Status |
|------|---------|--------|
| Aggregation approach | A (contract-literal), B (backend), C (hybrid) | 🛑 Awaiting decision |
| Presence state enum | Update to contract, or keep current | 🛑 Awaiting decision |
| Real-time updates | Poll frequency or manual only | 🛑 Awaiting decision |
| Route path | Keep current, change, or both | 🛑 Awaiting decision |

---

## Files That Will Change

Regardless of approach, these files will be modified:

**Definite changes**:
- `src/services/monitoring-service.ts` - Rewrite all 6 methods to use contract endpoints
- `src/types/monitoring.ts` - Update data types to match contract responses
- `src/hooks/use-monitoring.ts` - Update to use new service methods

**Likely changes**:
- `src/pages/admin/AdminMonitoringPage.tsx` - Update to new data model
- `src/components/monitoring/` - Components may need adjustments

**Possible deletion** (Approach A only):
- `src/pages/admin/AdminMonitoringPage.tsx` - Remove if doing per-record view

---

## No Code Changes Yet

**Status**: ✋ **All analysis, no implementation**

Once you decide on:
1. Aggregation approach (A/B/C)
2. Presence state terminology
3. Real-time update frequency
4. Route path

I will execute the rewrite.

---

**Awaiting Your Decisions** ✋
