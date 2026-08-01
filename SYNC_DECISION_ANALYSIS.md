# API Contract Sync Decision Analysis

**Date**: July 28, 2026  
**Topic**: Two modules flagged for decision: Monitoring (Phase 2) and Activities (Phase 3)  
**Status**: Analysis Only - Awaiting Your Decision

---

## Overview

As you sync frontend with API contract, two modules need decisions:

1. **Monitoring** - Currently uses `/events/:id/monitoring` (non-contract path)
2. **Activities** - Currently fabricated CRUD endpoints, not routed

---

## Decision 1: Monitoring Module

### Current State

**Route**: `/admin/events/:eventId/monitoring`  
**Component**: `AdminMonitoringPage.tsx`  
**Service**: `monitoring-service.ts`  
**Hooks**: `use-monitoring.ts`, `useEventMonitoring()`, `useMonitoringSummary()`, `useMonitoringTimeline()`

### API Contract Reality

**Contract Endpoints** (from API_contract.md):
```
GET /presence/{attendanceId}
GET /presence (with optional filters: event_id, volunteer_id, status)
POST /presence/location (submit GPS update)
```

**Contract Structure**:
- Presence monitoring is **per-attendance-record** and **per-location-update**
- Not a per-event overview dashboard
- Real-time GPS tracking focus
- No aggregated "event monitoring" endpoint

**Current Implementation**:
- Calls `useEventMonitoring(eventId)` — expects event-level overview
- Displays: total_participants, present_count, absent_count, completed_count
- Shows: monitoring_alerts, elapsed_seconds, expected_duration_seconds
- Contract does NOT define these aggregation fields

### Problem Analysis

| Aspect | Contract | Frontend |
|--------|----------|----------|
| Endpoint | `/presence/{attendanceId}` | `/events/:eventId/monitoring` |
| Scope | Per-attendance real-time | Per-event aggregate |
| Data Model | Real-time GPS + status | Aggregated statistics |
| Status Values | ACTIVE, OUTSIDE, LEFT, RETURNED, DISCONNECTED, COMPLETED | (different model) |

### Options

#### Option A: Rewrite (Phase 2 Build)
**Goal**: Build real Phase 2 monitoring using contract endpoints

**What to do**:
1. Remove `/events/:eventId/monitoring` route
2. Remove `AdminMonitoringPage.tsx` (not contract-compliant)
3. Keep `monitoring-service.ts` but align with `/presence` contract
4. Build new Phase 2 monitoring features based on contract
5. Timeline: 2-3 days

**Pros**:
- ✅ Becomes contract-compliant
- ✅ Builds real Phase 2 feature
- ✅ No technical debt
- ✅ Frontend ready for Phase 2

**Cons**:
- ❌ Current monitoring page disappears
- ❌ Admin loses dashboard visibility temporarily
- ❌ Requires Phase 2 backend endpoints first

**When**: If backend has Phase 2 `/presence` endpoints ready

---

#### Option B: Leave Flagged (Placeholder)
**Goal**: Keep current monitoring as Phase 2 placeholder

**What to do**:
1. Add prominent **PHASE 2** flag in code
2. Add banner/warning in UI: "This is a placeholder"
3. Add `// TODO: Implement Phase 2 presence monitoring from /presence endpoints`
4. Keep current implementation as-is
5. Document in README what needs updating for Phase 2

**Pros**:
- ✅ Admin keeps monitoring visibility now
- ✅ No code deletion/changes
- ✅ Clear marker for future work
- ✅ Allows Phase 1 → Phase 2 gradual migration

**Cons**:
- ❌ Technical debt persists
- ❌ Non-contract endpoints in production
- ❌ Future rewrite still needed
- ❌ May confuse backend about expectations

**When**: If Phase 2 backend not ready yet

---

### Recommendation

**SHORT-TERM (Next 1-2 weeks)**: **LEAVE FLAGGED** ✅

**Reason**:
- Backend Phase 2 `/presence` endpoints not contract-specified in detail yet
- Frontend has working monitoring for admin use
- Phase 1 contract is complete; Phase 2 is still being designed
- Placeholder prevents breaking changes

**LONG-TERM (Phase 2 implementation)**: **REWRITE** 📋

**Specification needed from backend**:
1. How to fetch per-event aggregates from `/presence` endpoints?
2. What aggregation logic does backend provide?
3. Should frontend aggregate from individual records or backend provides summary?

---

## Decision 2: Activities Module

### Current State

**Routes**: NONE (not routed)  
**Components**: 
- `MemberActivitiesPage.tsx` (exists but not routed)
- `ActivityCard.tsx` (exists but not rendered)
- `AdminActivitiesPage.tsx` (doesn't exist yet)

**Service**: `activity-service.ts` with 8 fabricated endpoints  
**Hooks**: `use-activity.ts`, `use-activity-mutation.ts`  
**Types**: `src/types/activity.ts`

### API Contract Reality

**Contract Endpoints** (from API_contract.md):
```
GET /activity/me (member's activity history)
GET /activity/{user_id} (admin viewing volunteer history)
```

**Contract Purpose**:
- Activity History module is **read-only**, **audit/reporting focused**
- Shows past events: CHECK_IN, CHECK_OUT, LEFT, RETURNED, EMERGENCY_*, ACTIVITY_ASSIGNED, ACTIVITY_COMPLETED, etc.
- NOT a task management system
- NOT a CRUD activity creation system

**Current Implementation**:
- `GET /events/:eventId/activities` - List activities (fabricated)
- `POST /events/:eventId/activities` - Create activity (fabricated)
- `PUT /events/:eventId/activities/:id` - Update activity (fabricated)
- `DELETE /events/:eventId/activities/:id` - Delete activity (fabricated)
- `GET /me/activities` - Get member's activities (should be `/activity/me`)

### Problem Analysis

| Aspect | Contract | Frontend |
|--------|----------|----------|
| Purpose | Audit history (read-only) | Task management (CRUD) |
| Scope | Volunteer activity history | Event-specific tasks |
| Operations | GET only | GET, POST, PUT, DELETE |
| Data Model | Activity history records | Activity assignments |

### Options

#### Option A: Remove Fabricated Code
**Goal**: Delete all Activities code (it's Phase 3, not contract-defined)

**What to delete**:
1. `src/services/activity-service.ts` (all 8 endpoints are fabricated)
2. `src/types/activity.ts` (no contract definition)
3. `src/hooks/use-activity.ts` and `src/hooks/use-activity-mutation.ts`
4. `MemberActivitiesPage.tsx` (not routed)
5. `ActivityCard.tsx` (not used)
6. Route references in `AppRoutes.tsx`
7. Navigation links to activities

**What to keep**:
- Activity History viewing when contract `/activity/me` endpoints are ready
- Rename/repurpose for contract compliance at that time

**Pros**:
- ✅ Removes ALL fabricated code
- ✅ Eliminates technical debt
- ✅ No confusion about what's supported
- ✅ Clean codebase
- ✅ 100+ lines of dead code removed
- ✅ Tests that call fabricated endpoints removed

**Cons**:
- ❌ Member loses activities feature
- ❌ Requires UI/UX redesign for Phase 3
- ❌ Some component work (ActivityCard) gets discarded

**When**: Immediately (Phase 3 not started; no contract yet)

---

#### Option B: Leave Flagged (Placeholder)
**Goal**: Keep Activities code but mark as Phase 3 placeholder

**What to do**:
1. Add `⚠️ PHASE 3` flag to every Activities file
2. Add `TODO: Replace with contract-compliant /activity/me endpoints`
3. Disable route or show feature-disabled warning
4. Keep all code as reference for Phase 3 implementation
5. Document in README what Phase 3 will replace

**Pros**:
- ✅ Preserves component work for reference
- ✅ Design and UX already explored
- ✅ Can fast-track Phase 3 implementation
- ✅ Clear placeholder status

**Cons**:
- ❌ Dead code in repository
- ❌ Confusion about what's real vs placeholder
- ❌ Tests run against fabricated endpoints
- ❌ Future maintenance burden
- ❌ Not routed anyway (no user can access)

**When**: If you want to reference the design for Phase 3

---

### Recommendation

**SHORT-TERM (Now)**: **REMOVE FABRICATED CODE** ✅

**Reason**:
1. **Not routed** - Users can't access it anyway
2. **Completely fabricated** - Every endpoint is non-contract
3. **No Phase 3 yet** - No customer requirements exist
4. **Clean code** - Remove dead code, not keep it
5. **Clear status** - Don't leave confusion

**LONG-TERM (Phase 3 implementation)**: **BUILD FROM SCRATCH** 📋

**Why**:
- Phase 3 requirements unknown
- Contract `/activity/me` is read-only audit history, not task management
- Current code is wrong model anyway (CRUD vs read-only)
- Better to start fresh than refactor fabricated code

**Specification needed from Phase 3**:
- Is Phase 3 really "Activities" (volunteer tasks)?
- Should it use `/activity/me` audit endpoint?
- Or does Phase 3 introduce new endpoints?
- What's the user story?

---

## Summary Table

| Module | Contract Match | Routed | Recommendation | Action |
|--------|---|---|---|---|
| Monitoring | ❌ No (Phase 2) | ✅ Yes | Leave Flagged | Add TODO comments |
| Activities | ❌ No (Phase 3) | ❌ No | Remove | Delete all fabricated code |

---

## Files to Consider

### If You Choose Option A for Monitoring (Rewrite)
Delete:
- `src/pages/admin/AdminMonitoringPage.tsx`
- Route: `/admin/events/:eventId/monitoring`

Keep:
- `src/services/monitoring-service.ts` (refactor to use `/presence`)
- `src/hooks/use-monitoring.ts` (refactor)
- Components: `ParticipantPresenceCard.tsx`, `PresenceTimeline.tsx`

---

### If You Choose Option A for Activities (Remove)
Delete:
- `src/services/activity-service.ts` (all 8 endpoints)
- `src/types/activity.ts`
- `src/hooks/use-activity.ts`
- `src/hooks/use-activity-mutation.ts`
- `src/pages/member/MemberActivitiesPage.tsx`
- `src/components/activities/ActivityCard.tsx`
- Route references in `AppRoutes.tsx`

---

## Decision Template

Please provide your decision for each:

### Monitoring

Choose one:
- [ ] **Option A**: Rewrite using Phase 2 contract endpoints (requires backend `/presence` endpoints)
- [ ] **Option B**: Leave Flagged with Phase 2 placeholder

### Activities

Choose one:
- [ ] **Option A**: Remove all fabricated code now (clean, correct)
- [ ] **Option B**: Leave Flagged as Phase 3 reference (keeps exploratory code)

---

## Impact Assessment

### If Option A (Rewrite) for Monitoring + Option A (Remove) for Activities:

**Deletions**:
- 1 page: `AdminMonitoringPage.tsx`
- 1 service file: `activity-service.ts`
- 4 hook files: `use-activity.ts`, `use-activity-mutation.ts`
- 1 type file: `activity.ts`
- 1 component: `ActivityCard.tsx`
- 1 page: `MemberActivitiesPage.tsx`
- 2 route entries

**Additions**: TODO comments in monitoring-service.ts

**Result**: 
- ✅ Frontend matches Phase 1 contract 100%
- ✅ Clear Phase 2 and Phase 3 placeholders removed
- ✅ No dead code
- ✅ ~200 lines of fabricated code deleted
- ✅ Ready for Phase 2 when contract ready

---

## Appendix: File-by-File Impact

### Monitoring

**AdminMonitoringPage.tsx**:
- Status: ⚠️ Non-contract compliant
- Used: Yes (routed)
- Decision: Keep until Phase 2 backend ready

**monitoring-service.ts**:
- Status: ⚠️ Mixes contract (`/presence`) with non-contract assumptions
- Used: Yes (current monitoring page calls it)
- Decision: Refactor when rewriting

### Activities

**activity-service.ts**:
- Status: ❌ 100% fabricated (8 endpoints not in contract)
- Used: No (page not routed)
- Decision: Remove now

**MemberActivitiesPage.tsx**:
- Status: ❌ Not routed, references fabricated endpoints
- Used: No (not in routing table)
- Decision: Remove now

**ActivityCard.tsx**:
- Status: ⚠️ Component-only, not used anywhere
- Used: No (MemberActivitiesPage not routed)
- Decision: Remove now

**use-activity.ts** and **use-activity-mutation.ts**:
- Status: ❌ Hook wrapper around fabricated endpoints
- Used: No (page not routed)
- Decision: Remove now

---

**Awaiting Your Decision** ✋

Please indicate which option you prefer for each module.
