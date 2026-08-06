# Activity Management Module - Migration Plan

**Date**: January 6, 2027  
**Module**: Activity Management  
**Status**: ⚠️ AWAITING APPROVAL  
**Scope**: Complete migration to align with finalized API Contract

---

## Executive Summary

The Activity Management module was developed **before the API Contract was finalized**. It implements a full-featured task management system with **45+ custom API endpoints** that **do not exist** in the finalized API Contract.

### The Fundamental Problem

**What Frontend Implements**: A complete Activity Management CRUD system with lifecycle management, assignments, progress tracking, evidence submission, templates, and reporting.

**What API Contract Provides**: Only 3 read-only audit endpoints:
- `GET /activity/me` - Member's activity history (audit log)
- `GET /activity/{user_id}` - Volunteer activity history (admin view)
- `GET /activity/attendance/{attendanceId}` - Activity for one attendance

**Verdict**: The Activity Management module must be **completely removed** or **completely rewritten** based on backend availability.

---

## Decision Point: Choose Migration Path

### Option A: Complete Removal (Recommended if backend doesn't exist)

If the backend does NOT implement Activity Management endpoints, we must:
1. Remove all Activity Management CRUD operations
2. Remove all assignment management features
3. Keep ONLY the 3 read-only audit endpoints
4. Update UI to show activity history instead of task management

**Impact**: Loss of all Activity Management functionality

### Option B: Retain and Wait for Backend (If backend is being developed)

If the backend IS being developed with Activity Management support:
1. Document all required backend endpoints
2. Keep frontend code as-is
3. Update API Contract documentation to match implementation
4. Wait for backend to be ready before testing

**Impact**: Frontend works once backend is ready

### Option C: Hybrid Approach (Most Complex)

Keep read-only activity history (compliant) + stub out management features:
1. Implement the 3 compliant audit endpoints
2. Add placeholders for management features with "Coming Soon" messages
3. Disable all mutation operations
4. Progressive enhancement as backend becomes available

---

## This Plan Assumes: Option A (Complete Removal)

**Rationale**: The API Contract is the source of truth. If Activity Management endpoints aren't documented, they don't exist. We must align the frontend to the contract.

---

## Files Affected (Complete Inventory)

### 1. Services Layer (1 file)
```
✅ KEEP (but rewrite):
- src/services/activity-service.ts (Already compliant - read-only audit)

❌ DELETE:
- src/services/activity-management-service.ts (876 lines, 45+ endpoints)
```

### 2. Hooks Layer (2 files)
```
✅ KEEP (but rewrite):
- src/hooks/use-activity.ts (Already compliant - 3 hooks for audit)

❌ DELETE:
- src/hooks/use-activity-management.ts (1020 lines, 19+ React Query hooks)
```

### 3. Types Layer (1 file)
```
✅ KEEP (but clean):
- src/types/activity.ts (Keep ActivityHistoryItem, ActivityAction, ActivityHistoryResponse)

❌ DELETE from activity.ts:
- All Activity Management types (Activity, Assignment, Progress, Evidence, Review, etc.)
- Keep only types for the 3 audit endpoints
```

### 4. Admin Pages (11 files - ALL DELETE)
```
❌ DELETE:
- src/pages/admin/AdminActivityPage.tsx (Activity list page)
- src/pages/admin/AdminActivityDetailPage.tsx (Activity detail page)
- src/pages/admin/AdminActivityEditPage.tsx (Activity edit page)
- src/pages/admin/AdminActivityCreatePage.tsx (Activity create page)
- src/pages/admin/AdminReviewQueuePage.tsx (Review queue page)
- src/pages/admin/AdminActivityReviewPage.tsx (Review detail page)
- src/pages/admin/TemplateManagementPage.tsx (Template list page)
- src/pages/admin/TemplateDetailPage.tsx (Template detail page)
- src/pages/admin/TemplateCreatePage.tsx (Template create page)
- src/pages/admin/TemplateEditPage.tsx (Template edit page)
- src/pages/admin/ApplyTemplatePage.tsx (Apply template page)
- src/pages/admin/ActivityReportsPage.tsx (Activity reports page)
```

### 5. Member Pages (8 files)
```
✅ KEEP (already compliant):
- src/pages/member/MemberActivityHistoryPage.tsx (Uses audit endpoints)

❌ DELETE:
- src/pages/member/MemberActivityPage.tsx (Activity management page)
- src/pages/member/MemberActivityDetailPage.tsx (Activity detail page)
- src/pages/member/MemberActivityDashboardPage.tsx (Activity dashboard)
- src/pages/member/MemberAssignmentDetailPage.tsx (Assignment detail)
- src/pages/member/MemberActivitySubmitPage.tsx (Submit activity)
- src/pages/member/evidence/EvidenceCapture.tsx (Evidence capture)
- src/pages/member/evidence/EvidenceReview.tsx (Evidence review)
```

### 6. Components (9 files)
```
❌ DELETE:
- src/components/activities/ActivityForm.tsx (Activity CRUD form)
- src/components/activities/ActivityForm.test.tsx (Form tests)
- src/components/activities/ActivityHistoryList.tsx (History list - conflicts with audit)
- src/components/activities/ActivityProgressTimeline.tsx (Progress timeline)
- src/components/activities/ActivityProgressTimeline.test.tsx (Timeline tests)
- src/components/activities/EvidenceDisplay.tsx (Evidence display)
- src/components/activities/ProgressHistoryDisplay.tsx (Progress history)
- src/components/activities/ProgressUpdateForm.tsx (Progress form)
- src/components/activities/index.ts (Barrel export)
```

### 7. Utilities (Potentially affected)
```
⚠️ REVIEW:
- src/lib/activity-utils.ts (May contain helper functions)
- src/lib/evidence/file-validation.ts (Evidence validation - may still be needed)
```

### 8. Routes (1 file - modify)
```
✅ MODIFY:
- src/routes/AppRoutes.tsx (Remove all Activity Management routes)
```

### 9. Navigation (1 file - modify)
```
✅ MODIFY:
- src/components/layout/DashboardShell.tsx (Remove Activity nav items)
```

### 10. Dashboard (2 files - modify)
```
✅ MODIFY:
- src/pages/admin/AdminDashboard.tsx (Remove Activity Management widgets)
- src/pages/member/MemberDashboard.tsx (Remove Activity Management widgets)
```

### 11. Tests (3 files)
```
❌ DELETE:
- src/services/activity-management-service.test.ts (If exists)
- src/hooks/use-activity-management.test.ts (If exists)
- src/components/activities/*.test.tsx (Component tests)
```

---

## Detailed Incompatibilities

### Category 1: CRUD Operations (NOT IN CONTRACT ❌)

**Frontend Implementation**:
```typescript
// ALL THESE ENDPOINTS DO NOT EXIST IN API CONTRACT
POST   /activities                      // Create activity
GET    /activities                      // List activities
GET    /activities/{id}                 // Get activity
PATCH  /activities/{id}                 // Update activity
DELETE /activities/{id}                 // Delete activity
```

**API Contract**: None of these endpoints exist

**Required Changes**:
1. Delete `createActivity()`, `updateActivity()`, `deleteActivity()`, `listActivities()`, `getActivity()` from service
2. Delete `useCreateActivity()`, `useUpdateActivity()`, `useDeleteActivity()`, `useActivityList()`, `useActivity()` from hooks
3. Delete all admin pages that use these endpoints
4. Remove all routes to these pages
5. Remove navigation menu items

**UI Impact**: Admin loses ability to create, edit, delete, or list activities

---

### Category 2: Lifecycle Management (NOT IN CONTRACT ❌)

**Frontend Implementation**:
```typescript
POST   /activities/{id}/publish         // Publish activity
POST   /activities/{id}/cancel          // Cancel activity
POST   /activities/{id}/archive         // Archive activity
```

**API Contract**: None of these endpoints exist

**Required Changes**:
1. Delete `publishActivity()`, `cancelActivity()`, `archiveActivity()` from service
2. Delete `usePublishActivity()`, `useCancelActivity()`, `useArchiveActivity()` from hooks
3. Remove lifecycle transition UI components
4. Remove status badges and transition buttons

**UI Impact**: Admin loses ability to manage activity lifecycle

---

### Category 3: Assignment Management (NOT IN CONTRACT ❌)

**Frontend Implementation**:
```typescript
GET    /activities/{id}/assignments     // List assignments
POST   /activities/{id}/assignments     // Assign volunteer
PATCH  /activities/{id}/assignments/{id} // Update assignment
POST   /activities/{id}/assignments/bulk // Bulk assign
GET    /activities/{id}/eligible-volunteers // Get eligible volunteers
GET    /activities/{id}/check-conflicts // Check conflicts
POST   /assignments/{id}/accept         // Member accepts
POST   /assignments/{id}/decline        // Member declines
POST   /assignments/{id}/start          // Member starts
POST   /assignments/{id}/submit         // Member submits
```

**API Contract**: None of these endpoints exist

**Required Changes**:
1. Delete entire assignment management section from service (10+ methods)
2. Delete 10+ assignment hooks
3. Delete `Assignment` type and related types
4. Delete member assignment pages (4 pages)
5. Delete admin assignment management UI
6. Delete bulk assignment dialog component
7. Delete assignment conflict checker

**UI Impact**: 
- Admin loses ability to assign activities to members
- Members lose ability to accept/decline/start/submit activities
- No assignment workflow exists

---

### Category 4: Progress Tracking (NOT IN CONTRACT ❌)

**Frontend Implementation**:
```typescript
GET    /activities/{id}/progress        // Get progress
PATCH  /activities/{id}/progress        // Update progress
POST   /activities/{id}/progress        // Submit progress
```

**API Contract**: None of these endpoints exist

**Required Changes**:
1. Delete progress tracking methods from service
2. Delete progress hooks
3. Delete `Progress` type
4. Delete progress timeline component
5. Delete progress update form
6. Delete progress history display

**UI Impact**: No progress tracking capability

---

### Category 5: Evidence Management (NOT IN CONTRACT ❌)

**Frontend Implementation**:
```typescript
GET    /activities/{id}/evidence        // Get evidence
POST   /activities/{id}/evidence        // Submit evidence
DELETE /activities/{id}/evidence/{id}   // Delete evidence
```

**API Contract**: None of these endpoints exist

**Required Changes**:
1. Delete evidence management methods from service
2. Delete evidence hooks
3. Delete `Evidence` type
4. Delete evidence display component
5. Delete evidence capture page
6. Delete file validation utilities (or keep for future use)

**UI Impact**: No evidence submission capability

---

### Category 6: Review System (NOT IN CONTRACT ❌)

**Frontend Implementation**:
```typescript
GET    /activities/{id}/reviews         // Get reviews
POST   /activities/{id}/reviews         // Submit review
POST   /assignments/{id}/review         // Review submission
POST   /assignments/{id}/verify         // Verify review
GET    /assignments/{id}/reviews        // Get review history
GET    /admin/submissions               // Get pending submissions
```

**API Contract**: None of these endpoints exist

**Required Changes**:
1. Delete review management section from service
2. Delete review hooks
3. Delete `Review`, `ReviewStatus` types
4. Delete review queue page
5. Delete review detail page
6. Delete submission approval workflow

**UI Impact**: No activity review/approval workflow

---

### Category 7: Templates System (NOT IN CONTRACT ❌)

**Frontend Implementation**:
```typescript
GET    /templates                       // List templates
GET    /templates/{id}                  // Get template
POST   /templates                       // Create template
PATCH  /templates/{id}                  // Update template
DELETE /templates/{id}                  // Delete template
POST   /activities/apply-template       // Apply template
```

**API Contract**: None of these endpoints exist

**Required Changes**:
1. Delete template management section from service
2. Delete template hooks
3. Delete `ActivityTemplate`, `EvidenceRequirement` types
4. Delete template management pages (5 pages)
5. Delete apply template functionality

**UI Impact**: No template system

---

### Category 8: Reporting (NOT IN CONTRACT ❌)

**Frontend Implementation**:
```typescript
GET    /reports                         // List reports
POST   /reports/generate                // Generate report
GET    /reports/{id}/status             // Get report status
GET    /reports/{id}/download           // Download report
DELETE /reports/{id}                    // Delete report
```

**API Contract**: None of these endpoints exist

**Required Changes**:
1. Delete reporting section from service
2. Delete reporting hooks
3. Delete `Report`, `ReportType`, `ReportStatus` types
4. Delete activity reports page
5. Remove report generation UI

**UI Impact**: No activity-specific reporting

---

## Migration Order (Step-by-Step)

### Phase 1: Preparation (No Code Changes)
1. ✅ Create this migration plan
2. ⏳ Get stakeholder approval
3. ⏳ Backup current codebase
4. ⏳ Create migration branch

### Phase 2: Remove Services & Hooks (Core)
1. Delete `src/services/activity-management-service.ts`
2. Delete `src/hooks/use-activity-management.ts`
3. Clean `src/types/activity.ts` (keep only audit types)
4. Run TypeScript compiler to identify broken imports

### Phase 3: Remove Admin Pages
1. Delete all 11 admin Activity Management pages
2. Remove routes from `src/routes/AppRoutes.tsx`
3. Remove nav items from admin navigation
4. Update admin dashboard to remove Activity widgets

### Phase 4: Remove Member Pages
1. Keep `MemberActivityHistoryPage.tsx` (compliant)
2. Delete 7 other member Activity Management pages
3. Remove routes from `src/routes/AppRoutes.tsx`
4. Remove nav items from member navigation
5. Update member dashboard to remove Activity widgets

### Phase 5: Remove Components
1. Delete `src/components/activities/` directory (9 files)
2. Delete bulk assignment dialog
3. Remove any activity-related shared components

### Phase 6: Clean Utilities
1. Review and delete `src/lib/activity-utils.ts` if exists
2. Keep `src/lib/evidence/file-validation.ts` for future use (or delete)

### Phase 7: Update Navigation & Layout
1. Update `DashboardShell.tsx` to remove Activity menu items
2. Update admin/member navigation components
3. Update breadcrumbs and page titles

### Phase 8: Testing & Verification
1. Run TypeScript compiler - should have 0 errors
2. Run ESLint - should have 0 errors
3. Run test suite - all tests should pass
4. Build production bundle - should succeed
5. Manual smoke test of remaining features

### Phase 9: Documentation
1. Update `README.md` to remove Activity Management references
2. Update `PROJECT_OVERVIEW.md` to reflect changes
3. Create `ACTIVITY_MANAGEMENT_REMOVED.md` with rationale
4. Update `PHASE_3_API_COMPATIBILITY_REPORT.md` to mark as resolved

---

## Risks & Dependencies

### Risk 1: User Confusion ⚠️
**Description**: Users may expect Activity Management features that no longer exist  
**Mitigation**: Clear messaging in UI, updated documentation, release notes

### Risk 2: Backend Mismatch ⚠️
**Description**: Backend may actually implement Activity Management but it's not documented  
**Mitigation**: Confirm with backend team before removal, keep code in git history for recovery

### Risk 3: Extensive Code Changes ⚠️
**Description**: Removing 45+ endpoints and 30+ files is high-risk  
**Mitigation**: Careful step-by-step execution, extensive testing, git branching

### Risk 4: Member Workflow Impact 🔴
**Description**: Members lose all activity assignment, progress, and submission capabilities  
**Mitigation**: Communicate impact to stakeholders, plan alternative workflows

### Risk 5: Admin Workflow Impact 🔴
**Description**: Admins lose all activity creation, assignment, and review capabilities  
**Mitigation**: Communicate impact to stakeholders, confirm this is intended

---

## Breaking Changes

### For Admins:
- ❌ Can no longer create activities
- ❌ Can no longer assign activities to members
- ❌ Can no longer track activity progress
- ❌ Can no longer review activity submissions
- ❌ Can no longer manage activity templates
- ❌ Can no longer generate activity reports
- ✅ Can still view member activity history (audit log)

### For Members:
- ❌ Can no longer see assigned activities
- ❌ Can no longer accept/decline assignments
- ❌ Can no longer track activity progress
- ❌ Can no longer submit evidence
- ❌ Can no longer submit activities for review
- ❌ Can no longer view activity dashboard
- ✅ Can still view own activity history (audit log)

---

## Alternative: Keep Activity Management (Option B)

If stakeholders decide Activity Management IS required:

### Required Actions:
1. **Do NOT proceed with this migration plan**
2. Update API Contract documentation to include all 45+ Activity Management endpoints
3. Coordinate with backend team to implement these endpoints
4. Document the complete Activity Management API specification
5. Update `BACKEND_REQUIREMENTS.md` to include Activity Management as required
6. Keep all frontend code as-is
7. Test integration once backend is ready

### Backend Must Implement:
- Activity CRUD (5 endpoints)
- Lifecycle management (3 endpoints)
- Assignment management (10 endpoints)
- Progress tracking (3 endpoints)
- Evidence management (3 endpoints)
- Review system (6 endpoints)
- Templates (6 endpoints)
- Reporting (5 endpoints)

**Total**: 41+ endpoints to implement

---

## Recommendation

**I recommend confirming with stakeholders and backend team BEFORE proceeding:**

### Questions to Answer:
1. Is Activity Management a required feature for this project?
2. Does the backend implement or plan to implement Activity Management endpoints?
3. Is the API Contract incomplete, or is Activity Management truly out of scope?
4. Should we keep the frontend code and update the API Contract to match?
5. Or should we remove the frontend code to match the API Contract?

### If Answer is "Activity Management is NOT needed":
✅ Proceed with Option A (Complete Removal) - this migration plan

### If Answer is "Activity Management IS needed":
⏸️ STOP - Do not proceed with removal
📝 Update API Contract instead
🤝 Coordinate with backend team
⏳ Wait for backend implementation

---

## Approval Required

**This migration plan requires explicit approval before execution.**

- [ ] Product Owner approval
- [ ] Backend team confirmation
- [ ] Technical Lead approval
- [ ] Stakeholder sign-off

**DO NOT MODIFY ANY CODE UNTIL ALL APPROVALS ARE OBTAINED.**

---

## Summary

The Activity Management module represents **876 lines of service code**, **1020 lines of hooks**, **30+ pages**, and **45+ API endpoints** that do not exist in the finalized API Contract.

This is not a minor incompatibility - it's a fundamental architectural mismatch between what was built and what the backend supports.

The decision to keep or remove this module is a **business decision**, not a technical one. The frontend is ready to support Activity Management if the backend is built to match. If not, we must remove it to achieve API Contract compliance.

**Awaiting approval to proceed.**
