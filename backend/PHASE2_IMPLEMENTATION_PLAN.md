# Phase 2 Backend Implementation Plan

## Current Status: Milestone 1 ✅ COMPLETE

### What's Built (Milestone 1)
- ✅ Database schema with `presence_events` table
- ✅ Boundary-based session detection (GEOJSON + CAPTURED_POINTS)
- ✅ Authentication & authorization (JWT, role-based)
- ✅ Session CRUD operations
- ✅ Attendance check-in with boundary validation
- ✅ Presence monitoring infrastructure (`POST /presence/location`)
- ✅ Presence timeline (`GET /presence/attendance/{attendance_id}`)

---

## Remaining Milestones

### **Milestone 2: Leave/Return Workflow** 🎯 NEXT

**Backend Tasks:**
1. ✅ Already implemented in `presence_service.py`:
   - Automatic LEFT detection when outside boundary
   - Automatic RETURNED detection when back inside
   - 15-second grace period before marking LEFT
   - Outside duration tracking

2. **Verification Needed:**
   - Test leave detection logic
   - Test return detection logic
   - Verify outside duration calculation
   - Test grace period behavior

**API Endpoints:**
- ✅ `POST /presence/location` - Already handles leave/return detection
- ✅ `GET /presence/attendance/{attendance_id}` - Already returns timeline with leave/return events

**Definition of Done:**
- Member leaving venue triggers LEFT event
- Member returning triggers RETURNED event
- Outside duration calculated correctly
- Events appear in presence timeline

---

### **Milestone 3: Check-out & Duration**

**Backend Tasks:**
1. Implement check-out endpoint
   - `POST /attendance/check-out`
   - Validate attendance exists and not already checked out
   - Calculate total attendance duration
   - Mark attendance as completed
   - Create final presence event

2. Update attendance duration calculation
   - Total time = check-out time - check-in time - total_outside_duration
   - Handle early check-out (before session end)
   - Handle auto-timeout (session ends without check-out)

**API Endpoints:**
- `POST /attendance/check-out` (NEW)
- Update `GET /sessions/{id}` to show attendance durations

**Definition of Done:**
- Members can check out successfully
- Attendance duration calculated correctly
- Final status reflects completion
- Session shows all member durations

---

### **Milestone 4: Live Monitoring & Extended Reporting**

**Backend Tasks:**
1. Live attendance dashboard endpoints
   - `GET /sessions/{id}/live-status` - Real-time attendance summary
   - Show all checked-in members with current status (PRESENT/LEFT/RETURNED)
   - Show last location update timestamp

2. Extended Excel reporting
   - Add presence events sheet
   - Add duration column to attendance summary
   - Include outside duration breakdown
   - Add leave/return event timestamps

**API Endpoints:**
- `GET /sessions/{id}/live-status` (NEW)
- `GET /reports/attendance.xlsx?session_id={id}` (ENHANCE)

**Definition of Done:**
- Admins can see live attendance status
- Excel report includes Phase 2 data
- Report shows complete presence timeline
- Duration calculations visible in export

---

### **Milestone 5: Phase 2 Validation**

**Backend Tasks:**
1. Comprehensive testing
   - Test complete attendance lifecycle
   - Test edge cases (no GPS, poor accuracy, multiple leaves)
   - Test boundary calculations
   - Test duration calculations
   - Verify reporting accuracy

2. Documentation
   - Update API contract with Phase 2 endpoints
   - Document presence monitoring behavior
   - Add testing guide
   - Create demo data script

3. Bug fixes & polish
   - Fix any issues discovered in testing
   - Optimize database queries
   - Add proper error handling
   - Improve validation messages

**Definition of Done:**
- Full attendance flow works end-to-end
- All Phase 2 acceptance criteria pass
- Documentation complete
- Ready for frontend integration

---

## Testing Strategy

### Test Scenarios
1. **Happy Path**: Check-in → inside venue → leave → return → check-out
2. **Multiple Leaves**: Check-in → leave → return → leave → return → check-out
3. **No Return**: Check-in → leave → (session ends) → auto-timeout
4. **Early Check-out**: Check-in → immediate check-out
5. **Poor GPS**: Check-in → GPS lost → GPS restored
6. **Boundary Edge Cases**: Right on boundary line, rapid entry/exit

### Test Data
- Create test sessions with different boundary types
- Simulate GPS coordinates inside/outside boundaries
- Test with different grace periods and durations

---

## Current Focus: Milestone 2 Verification

Since Milestone 2 functionality is already implemented, we need to:
1. ✅ Review existing implementation
2. 🎯 Test leave/return detection
3. 🎯 Verify outside duration calculation
4. 🎯 Document behavior
5. ✅ Move to Milestone 3

---

## Dependencies
- FastAPI server running ✅
- PostgreSQL database with migrations ✅
- Test user accounts seeded ✅
- Shapely library for boundary detection ✅

## Next Steps
1. Review presence_service.py implementation
2. Test leave/return workflow via Swagger UI
3. Proceed to Milestone 3: Check-out implementation
