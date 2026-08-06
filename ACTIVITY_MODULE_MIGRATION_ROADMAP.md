# Activity Management Module - Modular Migration Roadmap

**Date**: January 6, 2027  
**Source of Truth**: Finalized API Contract (API_contract.md)  
**Status**: 📋 AWAITING APPROVAL  
**Approach**: Modular, Independent, Contract-Driven

---

## Executive Summary

This roadmap breaks the Activity Management migration into **9 independent modules** that can be implemented and tested separately. Each module is self-contained with its own implementation prompt.

**Total Modules**: 9  
**Source of Truth**: API Contract only (no backend testing required)  
**Implementation Strategy**: One module at a time, with approval between modules

---

## Migration Principles

1. ✅ **API Contract is the only source of truth** - Frontend implements contract exactly
2. ✅ **No backend verification required** - Contract defines expected behavior
3. ✅ **Modular implementation** - Each module is independently completable
4. ✅ **No speculative assumptions** - Only report impacts provable from code inspection
5. ✅ **No code generation yet** - Roadmap approval required first

---

## Module Overview

| # | Module Name | Endpoints | Files | Priority | Estimated Hours |
|---|-------------|-----------|-------|----------|-----------------|
| 1 | Activity CRUD | 4 | 7 | 🔴 HIGH | 3-4 |
| 2 | Activity Lifecycle | 3 | 5 | 🟡 MEDIUM | 2-3 |
| 3 | Assignment Management | 5 | 8 | 🔴 HIGH | 4-5 |
| 4 | Progress Tracking | 3 | 6 | 🟡 MEDIUM | 3-4 |
| 5 | Evidence Management | 4 | 7 | 🔴 HIGH | 4-5 |
| 6 | Review Workflow | 5 | 6 | 🟡 MEDIUM | 3-4 |
| 7 | Activity Templates | 6 | 9 | 🔴 HIGH | 5-6 |
| 8 | Activity Reports | 4 | 4 | 🟡 MEDIUM | 3-4 |
| 9 | Activity History | 3 | 4 | 🟢 LOW | 2-3 |
| **TOTAL** | | **37** | **56** | | **29-38 hours** |

---

## Module 1: Activity CRUD Operations

### Objective
Align basic Activity CRUD operations with the API Contract. Remove unsupported delete operation.

### API Contract Endpoints
1. `POST /activities` - Create activity ✅ Already Compatible
2. `GET /activities` - List activities with filters ✅ Already Compatible  
3. `GET /activities/{activityId}` - Get single activity ✅ Already Compatible
4. `PATCH /activities/{activityId}` - Update activity ✅ Already Compatible
5. ~~`DELETE /activities/{id}`~~ - **NOT in contract** ❌ Remove

### Changes Required

**Service Layer**:
- Remove `deleteActivity()` method (not in contract)
- Verify request/response types match contract structure

**Hook Layer**:
- Remove `useDeleteActivity` hook (if exists)
- Update mutation cache invalidation

**Type Layer**:
- Verify `Activity`, `CreateActivityRequest`, `UpdateActivityRequest` interfaces match contract
- Ensure `ActivityListResponse` structure matches contract

### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Remove `deleteActivity()` method

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Remove delete hook, verify query hooks

**Types** (1 file):
- `src/types/activity.ts` - Verify Activity, CreateActivityRequest, UpdateActivityRequest

**Admin Pages** (4 files):
- `src/pages/admin/AdminActivityPage.tsx` - Remove delete button/action (if exists)
- `src/pages/admin/AdminActivityDetailPage.tsx` - Remove delete button/action (if exists)
- `src/pages/admin/AdminActivityEditPage.tsx` - Verify update form
- `src/pages/admin/AdminActivityCreatePage.tsx` - Verify create form


### Validation Changes
- Remove any UI that allows activity deletion
- Ensure activity create/update forms send correct payload structure per contract

### Acceptance Criteria
- [ ] `deleteActivity()` method removed from service
- [ ] Delete hooks removed from hook layer
- [ ] No delete buttons/actions in admin UI
- [ ] Activity create request matches contract `CreateActivityRequest`
- [ ] Activity update request matches contract `UpdateActivityRequest`
- [ ] Activity list response matches contract `ActivityListResponse`
- [ ] TypeScript compiles without errors
- [ ] No references to deleted methods remain

### Potential Impacts
- **If delete functionality exists in UI**: Users will no longer see delete option
- **If code calls deleteActivity()**: TypeScript errors will surface locations

---

## Module 2: Activity Lifecycle Transitions

### Objective
Ensure lifecycle transition endpoints (publish, cancel, archive) match API Contract structure.

### API Contract Endpoints
1. `POST /activities/{activityId}/publish` - Publish activity ✅ Already Compatible
2. `POST /activities/{activityId}/cancel` - Cancel activity ✅ Already Compatible
3. `POST /activities/{activityId}/archive` - Archive activity ✅ Already Compatible

### Changes Required

**Service Layer**:
- Verify `publishActivity()`, `cancelActivity()`, `archiveActivity()` match contract
- Ensure request payloads match contract structure
- Verify response handling

**Type Layer**:
- Verify `PublishActivityRequest`, `CancelActivityRequest`, `ArchiveActivityRequest` match contract


### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Verify lifecycle methods

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Verify lifecycle mutation hooks

**Types** (1 file):
- `src/types/activity.ts` - Verify PublishActivityRequest, CancelActivityRequest, ArchiveActivityRequest

**Admin Pages** (2 files):
- `src/pages/admin/AdminActivityDetailPage.tsx` - Verify lifecycle action buttons
- `src/pages/admin/AdminActivityPage.tsx` - Verify bulk lifecycle actions (if exists)

### Validation Changes
- Ensure publish/cancel/archive buttons send correct payloads
- Verify status transitions work as expected

### Acceptance Criteria
- [ ] `publishActivity()` request matches contract
- [ ] `cancelActivity()` request matches contract with required `reason`
- [ ] `archiveActivity()` request matches contract
- [ ] Lifecycle hooks properly invalidate cache
- [ ] TypeScript compiles without errors
- [ ] UI shows appropriate lifecycle actions based on activity status

---

## Module 3: Assignment Management

### Objective
Update assignment management endpoints to match API Contract. Remove obsolete bulk operations and accept/decline flows.

### API Contract Endpoints
1. `GET /activities/{activityId}/assignments` - List assignments ✅ Already Compatible
2. `POST /activities/{activityId}/assignments` - Create assignment ✅ Already Compatible
3. `PATCH /assignments/{assignmentId}` - Update assignment 🔄 **Path Change Required**
4. `POST /assignments/{assignmentId}/cancel` - Cancel assignment ✅ Already Compatible
5. `GET /assignments/{assignmentId}` - Get assignment details ✅ Already Compatible
6. `GET /members/me/assignments` - Get member's assignments ✅ Already Compatible

**NOT in Contract** (Remove):
- ~~`POST /activities/{id}/assignments/bulk`~~ - Bulk assignment ❌
- ~~`POST /assignments/{id}/accept`~~ - Accept assignment ❌
- ~~`POST /assignments/{id}/decline`~~ - Decline assignment ❌
- ~~`GET /activities/{id}/eligible-volunteers`~~ - Eligible volunteers ❌
- ~~`GET /activities/{id}/check-conflicts`~~ - Check conflicts ❌


### Changes Required

**Service Layer**:
- Update `updateAssignment()` path from `/activities/{activityId}/assignments/{assignmentId}` to `/assignments/{assignmentId}`
- Remove `assignMultipleVolunteers()` method
- Remove `memberAcceptAssignment()` method
- Remove `memberDeclineAssignment()` method
- Remove `getEligibleVolunteers()` method
- Remove `getAssignmentConflicts()` method

**Hook Layer**:
- Update assignment update hook to use new path
- Remove bulk assignment hooks
- Remove accept/decline hooks
- Remove eligible volunteers hooks
- Remove conflict check hooks

**Type Layer**:
- Remove or mark deprecated: `BulkAssignmentRequest`, `BulkAssignmentResult`, `AssignmentConflict`
- Verify `Assignment` interface matches contract

### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Update paths, remove methods

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Update hooks, remove obsolete hooks

**Types** (1 file):
- `src/types/activity.ts` - Remove/deprecate obsolete types

**Components** (1 file):
- `src/components/BulkAssignmentDialog.tsx` - Remove or disable if used

**Admin Pages** (2 files):
- `src/pages/admin/AdminActivityDetailPage.tsx` - Remove bulk assignment UI (if exists)
- `src/pages/admin/AdminActivityPage.tsx` - Remove bulk assignment actions (if exists)

**Member Pages** (2 files):
- `src/pages/member/MemberActivityDashboardPage.tsx` - Remove accept/decline buttons (if exists)
- `src/pages/member/MemberAssignmentDetailPage.tsx` - Remove accept/decline actions (if exists)


### Validation Changes
- Remove bulk assignment functionality
- Remove accept/decline assignment flows
- Remove eligible volunteer selection
- Remove conflict checking

### Acceptance Criteria
- [ ] `updateAssignment()` uses `/assignments/{assignmentId}` path
- [ ] Bulk assignment methods removed from service
- [ ] Accept/decline methods removed from service
- [ ] Eligible volunteers method removed
- [ ] Conflict check method removed
- [ ] Related hooks removed
- [ ] Obsolete types removed or deprecated
- [ ] BulkAssignmentDialog component removed or disabled
- [ ] UI no longer shows bulk assignment, accept/decline, or conflict features
- [ ] TypeScript compiles without errors

### Potential Impacts
- **If bulk assignment UI exists**: Admin users will assign members one at a time
- **If accept/decline exists**: Members will see assignments without accept/decline actions
- **If conflict checking exists**: No pre-assignment conflict validation in UI

---

## Module 4: Progress Tracking

### Objective
Align progress tracking with API Contract. Remove activity-level progress endpoints (progress is assignment-specific).

### API Contract Endpoints
1. `POST /assignments/{assignmentId}/start` - Start assignment ✅ Already Compatible
2. `POST /assignments/{assignmentId}/progress` - Add progress update ✅ Already Compatible
3. `GET /assignments/{assignmentId}/progress` - Get progress timeline ✅ Already Compatible

**NOT in Contract** (Remove):
- ~~`GET /activities/{id}/progress`~~ - Activity progress ❌
- ~~`PATCH /activities/{id}/progress`~~ - Update activity progress ❌
- ~~`POST /activities/{id}/progress`~~ - Submit activity progress ❌


### Changes Required

**Service Layer**:
- Remove `getActivityProgress()` method
- Remove `updateProgress()` method (activity-level)
- Remove `submitProgressUpdate()` method (activity-level)
- Verify `startActivity()` uses correct path
- Ensure assignment-level progress methods are correct

**Hook Layer**:
- Remove activity-level progress hooks
- Keep assignment-level progress hooks

**Type Layer**:
- Verify `Progress`, `ProgressUpdatePayload` interfaces match contract

### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Remove activity-level progress methods

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Remove activity-level progress hooks

**Types** (1 file):
- `src/types/activity.ts` - Verify Progress, ProgressUpdatePayload

**Components** (2 files):
- `src/components/activities/ActivityProgressTimeline.tsx` - Ensure uses assignment-level data
- `src/components/activities/ProgressUpdateForm.tsx` - Ensure submits to assignment endpoint

**Member Pages** (1 file):
- `src/pages/member/MemberAssignmentDetailPage.tsx` - Verify progress tracking uses assignment ID

### Validation Changes
- Ensure progress tracking always references assignment, not activity
- Remove any activity-level progress displays


### Acceptance Criteria
- [ ] Activity-level progress methods removed from service
- [ ] Activity-level progress hooks removed
- [ ] All progress tracking uses assignment ID, not activity ID
- [ ] `startActivity()` correctly uses `/assignments/{assignmentId}/start`
- [ ] Progress components use assignment-based endpoints
- [ ] TypeScript compiles without errors

### Potential Impacts
- **If activity-level progress exists**: Progress must be tracked per assignment instead

---

## Module 5: Evidence Management

### Objective
Update evidence management to match API Contract. Split photo/video uploads into separate endpoints. Use progress-based paths.

### API Contract Endpoints
1. `POST /progress/{progressId}/photos` - Upload photos 🔄 **New Endpoint**
2. `POST /progress/{progressId}/videos` - Upload videos 🔄 **New Endpoint**
3. `GET /progress/{progressId}/evidence` - Get evidence ✅ Already Compatible
4. `DELETE /evidence/{evidenceId}` - Delete evidence 🔄 **Path Change Required**

**NOT in Contract** (Remove):
- ~~`GET /activities/{id}/evidence`~~ - Activity evidence ❌
- ~~`POST /activities/{id}/evidence`~~ - Upload activity evidence ❌
- ~~`DELETE /activities/{id}/evidence/{evidenceId}`~~ - Delete activity evidence ❌

### Changes Required

**Service Layer**:
- Replace `submitEvidence(activityId, formData)` with:
  - `submitPhotos(progressId, formData)`
  - `submitVideos(progressId, formData)`
- Update `deleteEvidence()` path from `/activities/{activityId}/evidence/{evidenceId}` to `/evidence/{evidenceId}`
- Remove `getActivityEvidence()` method


**Hook Layer**:
- Update evidence hooks to use new photo/video methods
- Update delete evidence hook to use new path
- Remove activity-level evidence hooks

**Type Layer**:
- Verify `Evidence` interface matches contract

### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Split evidence upload, update paths

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Update evidence hooks

**Types** (1 file):
- `src/types/activity.ts` - Verify Evidence interface

**Components** (2 files):
- `src/components/activities/EvidenceDisplay.tsx` - Update to use progress-based data
- `src/components/activities/ProgressUpdateForm.tsx` - Update evidence submission

**Member Pages** (2 files):
- `src/pages/member/evidence/EvidenceCapture.tsx` - Split photo/video upload logic
- `src/pages/member/MemberAssignmentDetailPage.tsx` - Update evidence display

### Validation Changes
- Split file upload into separate photo and video handlers
- Update evidence delete to use flat path
- Remove activity-level evidence features

### Acceptance Criteria
- [ ] `submitPhotos()` method created using `/progress/{progressId}/photos`
- [ ] `submitVideos()` method created using `/progress/{progressId}/videos`
- [ ] `deleteEvidence()` updated to use `/evidence/{evidenceId}`
- [ ] Activity-level evidence methods removed
- [ ] Evidence hooks use new methods
- [ ] Evidence capture UI separates photo/video uploads
- [ ] Evidence display uses progress-based data
- [ ] TypeScript compiles without errors


### Potential Impacts
- **If unified evidence upload exists**: UI must distinguish between photos and videos
- **If activity-level evidence exists**: Evidence must be associated with progress records

---

## Module 6: Review Workflow

### Objective
Align review workflow with API Contract structure. Remove legacy and activity-level review endpoints.

### API Contract Endpoints
1. `GET /reviews/pending` - Get pending reviews ✅ Already Compatible
2. `GET /reviews/{reviewId}` - Get review details ✅ Already Compatible
3. `POST /reviews/{reviewId}/verify` - Verify submission ✅ Already Compatible
4. `POST /reviews/{reviewId}/needs-changes` - Request changes ✅ Already Compatible
5. `POST /assignments/{assignmentId}/submit` - Member submits ✅ Already Compatible

**NOT in Contract** (Remove):
- ~~`GET /admin/submissions`~~ - Admin submissions ❌
- ~~`POST /assignments/{id}/review`~~ - Review assignment ❌
- ~~`POST /assignments/{id}/verify`~~ - Verify assignment ❌
- ~~`POST /activities/{id}/reviews`~~ - Submit activity review ❌
- ~~`GET /activities/{id}/reviews`~~ - Get activity reviews ❌
- ~~`GET /assignments/{id}/reviews`~~ - Get assignment reviews ❌

### Changes Required

**Service Layer**:
- Remove `getSubmissionsForReview()` method (use `/reviews/pending` instead)
- Remove `reviewSubmission()` method (use `/reviews/{reviewId}/verify` or `needs-changes`)
- Remove `verifyReview()` method (use `/reviews/{reviewId}/verify`)
- Remove `submitReview()` method (activity-level)
- Remove `getActivityReviews()` method (activity-level)
- Remove `getAssignmentReviews()` method


**Hook Layer**:
- Remove obsolete review hooks
- Keep: pending reviews, review details, verify, needs-changes, submit hooks

**Type Layer**:
- Verify `Review`, `ReviewStatus` types match contract

### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Remove obsolete review methods

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Remove obsolete review hooks

**Types** (1 file):
- `src/types/activity.ts` - Verify Review, ReviewStatus

**Admin Pages** (2 files):
- `src/pages/admin/AdminReviewQueuePage.tsx` - Use `/reviews/pending` endpoint
- `src/pages/admin/AdminActivityReviewPage.tsx` - Use contract review endpoints

**Member Pages** (1 file):
- `src/pages/member/MemberActivitySubmitPage.tsx` - Verify submit endpoint

### Validation Changes
- Update review queue to use `/reviews/pending`
- Update review actions to use `/reviews/{reviewId}/verify` or `needs-changes`
- Remove legacy review flows

### Acceptance Criteria
- [ ] Obsolete review methods removed from service
- [ ] Review hooks use contract endpoints
- [ ] Admin review queue uses `/reviews/pending`
- [ ] Review verification uses `/reviews/{reviewId}/verify`
- [ ] Request changes uses `/reviews/{reviewId}/needs-changes`
- [ ] Member submission uses `/assignments/{assignmentId}/submit`
- [ ] TypeScript compiles without errors

### Potential Impacts
- **If legacy review UI exists**: Review workflow simplified to contract structure


---

## Module 7: Activity Templates

### Objective
Update all template endpoints to use `/activity-templates` path prefix. Replace delete with archive. Update apply template path.

### API Contract Endpoints
1. `GET /activity-templates` - List templates 🔄 **Path Change Required**
2. `GET /activity-templates/{templateId}` - Get template 🔄 **Path Change Required**
3. `POST /activity-templates` - Create template 🔄 **Path Change Required**
4. `PATCH /activity-templates/{templateId}` - Update template 🔄 **Path Change Required**
5. `POST /activity-templates/{templateId}/apply` - Apply template 🔄 **Path Change Required**
6. `POST /activity-templates/{templateId}/archive` - Archive template 🔄 **New Endpoint**

**NOT in Contract** (Remove):
- ~~`DELETE /templates/{id}`~~ - Delete template ❌

### Changes Required

**Service Layer**:
- Update `listTemplates()` path from `/templates` to `/activity-templates`
- Update `getTemplate()` path from `/templates/{id}` to `/activity-templates/{templateId}`
- Update `createTemplate()` path from `/templates` to `/activity-templates`
- Update `updateTemplate()` path from `/templates/{id}` to `/activity-templates/{templateId}`
- Update `applyTemplate()` path from `/activities/apply-template` to `/activity-templates/{templateId}/apply`
- Replace `deleteTemplate()` with `archiveTemplate()` using `/activity-templates/{templateId}/archive`

**Hook Layer**:
- Update all template hooks to use new paths
- Replace delete hook with archive hook


**Type Layer**:
- Verify `ActivityTemplate` interface matches contract
- Verify `CreateTemplateRequest`, `UpdateTemplateRequest`, `ApplyTemplateRequest` match contract
- Verify `TemplateFilters` matches contract

### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Update all template paths, replace delete with archive

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Update template hooks

**Types** (1 file):
- `src/types/activity.ts` - Verify template types

**Admin Pages** (6 files):
- `src/pages/admin/TemplateManagementPage.tsx` - Update list endpoint
- `src/pages/admin/TemplateDetailPage.tsx` - Update detail endpoint, replace delete with archive
- `src/pages/admin/TemplateCreatePage.tsx` - Update create endpoint
- `src/pages/admin/TemplateEditPage.tsx` - Update edit endpoint
- `src/pages/admin/ApplyTemplatePage.tsx` - Update apply endpoint path
- `src/pages/admin/AdminActivityCreatePage.tsx` - Update template application (if used)

### Validation Changes
- All template endpoints use `/activity-templates` prefix
- Template delete replaced with archive
- Apply template uses new path structure

### Acceptance Criteria
- [ ] `listTemplates()` uses `/activity-templates`
- [ ] `getTemplate()` uses `/activity-templates/{templateId}`
- [ ] `createTemplate()` uses `/activity-templates`
- [ ] `updateTemplate()` uses `/activity-templates/{templateId}`
- [ ] `applyTemplate()` uses `/activity-templates/{templateId}/apply`
- [ ] `archiveTemplate()` created using `/activity-templates/{templateId}/archive`
- [ ] `deleteTemplate()` removed
- [ ] Template hooks use new paths
- [ ] Template pages use new endpoints
- [ ] Delete buttons replaced with archive buttons
- [ ] TypeScript compiles without errors


### Potential Impacts
- **If template URLs are bookmarked**: URL paths change from `/templates/*` to `/activity-templates/*`
- **If delete UI exists**: Users will archive templates instead of deleting

---

## Module 8: Activity Reports

### Objective
Update all report endpoints to use `/activity-reports` path prefix. Update report generation and retrieval flow. Add summary endpoint.

### API Contract Endpoints
1. `POST /activity-reports` - Generate report 🔄 **Path Change Required**
2. `GET /activity-reports/{reportId}` - Get report details 🔄 **Path Change & Structure Change**
3. `GET /activity-reports/summary` - Get report summary 🔄 **New Endpoint**

**NOT in Contract** (Remove):
- ~~`GET /reports`~~ - List reports ❌ (contract doesn't define list endpoint)
- ~~`GET /reports/{id}/status`~~ - Get status ❌ (merged into get details)
- ~~`GET /reports/{id}/download`~~ - Download ❌ (download URL in details)
- ~~`DELETE /reports/{id}`~~ - Delete report ❌

### Changes Required

**Service Layer**:
- Update `generateReport()` path from `/reports/generate` to `/activity-reports`
- Replace `getReportStatus()` with updated `getReportDetails()` using `/activity-reports/{reportId}`
- Add `getReportSummary()` using `/activity-reports/summary`
- Remove `listReports()` method (not in contract)
- Remove `downloadReport()` method (use URL from report details)
- Remove `deleteReport()` method


**Hook Layer**:
- Update report generation hook to use new path
- Update report details hook to use new path
- Add report summary hook
- Remove list, download, delete hooks

**Type Layer**:
- Verify `Report`, `GenerateReportRequest`, `ReportListResponse` match contract

### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Update report methods, add summary

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Update report hooks

**Types** (1 file):
- `src/types/activity.ts` - Verify report types

**Admin Pages** (1 file):
- `src/pages/admin/ActivityReportsPage.tsx` - Update to use new endpoints and structure

### Validation Changes
- Report generation uses `/activity-reports`
- Report details retrieved from `/activity-reports/{reportId}`
- Summary endpoint added
- Download uses URL from report details response
- Remove list, status-only, and delete functionality

### Acceptance Criteria
- [ ] `generateReport()` uses `/activity-reports`
- [ ] `getReportDetails()` uses `/activity-reports/{reportId}`
- [ ] `getReportSummary()` created using `/activity-reports/summary`
- [ ] `listReports()` removed
- [ ] `downloadReport()` removed (use URL from details)
- [ ] `deleteReport()` removed
- [ ] Report hooks use new endpoints
- [ ] Reports page uses new report flow
- [ ] TypeScript compiles without errors


### Potential Impacts
- **If report list exists**: Report management UI structure changes
- **If direct download exists**: Download flow uses URL from report details

---

## Module 9: Activity History

### Objective
Update activity history endpoints to match API Contract paths and structure. Add missing history endpoints.

### API Contract Endpoints
1. `GET /members/me/activity-history` - Member's activity history 🔄 **Path Change Required**
2. `GET /activities/{activityId}/history` - Activity history 🔄 **New Endpoint**
3. `GET /assignments/{assignmentId}/history` - Assignment history 🔄 **New Endpoint**

### Changes Required

**Service Layer**:
- Update `getActivityHistory(userId)` to `getMemberActivityHistory()` using `/members/me/activity-history`
- Add `getActivityHistory(activityId)` using `/activities/{activityId}/history` (admin)
- Add `getAssignmentHistory(assignmentId)` using `/assignments/{assignmentId}/history`

**Hook Layer**:
- Update member activity history hook to use new path
- Add activity history hook for admin
- Add assignment history hook

**Type Layer**:
- Verify activity history types match contract

### Files to Modify

**Services** (1 file):
- `src/services/activity-management-service.ts` - Update history methods, add new endpoints

**Hooks** (1 file):
- `src/hooks/use-activity-management.ts` - Update/add history hooks

**Types** (1 file):
- `src/types/activity.ts` - Verify ActivityHistoryItem, ActivityHistoryFilters


**Member Pages** (1 file):
- `src/pages/member/MemberActivityHistoryPage.tsx` - Update to use new member history endpoint

### Validation Changes
- Member history uses `/members/me/activity-history` endpoint
- Admin can view activity history per activity
- Admin can view assignment history per assignment

### Acceptance Criteria
- [ ] `getMemberActivityHistory()` uses `/members/me/activity-history`
- [ ] `getActivityHistory()` uses `/activities/{activityId}/history`
- [ ] `getAssignmentHistory()` uses `/assignments/{assignmentId}/history`
- [ ] History hooks use new endpoints
- [ ] Member history page uses new endpoint
- [ ] TypeScript compiles without errors

### Potential Impacts
- **If member history exists**: Endpoint path changes but functionality same

---

## Implementation Order Recommendations

### Phase 1: High Priority Modules (Core Functionality)
Implement modules that affect core workflows first:

1. **Module 7: Activity Templates** (🔴 HIGH) - All paths need updating
2. **Module 5: Evidence Management** (🔴 HIGH) - Upload flow changes
3. **Module 3: Assignment Management** (🔴 HIGH) - Path changes & removals
4. **Module 1: Activity CRUD** (🔴 HIGH) - Foundation operations

### Phase 2: Medium Priority Modules (Workflows)
Implement workflow-related modules:

5. **Module 4: Progress Tracking** (🟡 MEDIUM) - Remove activity-level
6. **Module 6: Review Workflow** (🟡 MEDIUM) - Simplify to contract structure
7. **Module 2: Activity Lifecycle** (🟡 MEDIUM) - Verify transitions
8. **Module 8: Activity Reports** (🟡 MEDIUM) - Update paths

### Phase 3: Low Priority Modules (Enhancements)
Implement enhancement modules last:

9. **Module 9: Activity History** (🟢 LOW) - Path updates & additions


---

## Module Dependencies

```
Module 1 (Activity CRUD)
  └─→ Module 2 (Lifecycle) - Depends on Activity types
  └─→ Module 3 (Assignments) - Depends on Activity existence

Module 3 (Assignments)
  └─→ Module 4 (Progress) - Depends on Assignment types
  └─→ Module 5 (Evidence) - Depends on Progress from assignments
  └─→ Module 6 (Review) - Depends on Assignment submission

Module 7 (Templates) - Independent, can be done anytime

Module 8 (Reports) - Independent, can be done anytime

Module 9 (History) - Independent, can be done anytime
```

**Note**: While dependencies exist conceptually, each module can be implemented independently because:
- Type definitions already exist
- Modules modify separate endpoint groups
- Changes are isolated to specific methods/hooks

---

## Testing Strategy

### Per-Module Testing

Each module should be tested independently:

1. **Service Layer Tests**
   - Verify correct endpoint paths
   - Verify request payloads match contract
   - Verify response handling

2. **Hook Layer Tests**
   - Verify hooks call correct service methods
   - Verify cache invalidation works
   - Verify loading/error states

3. **Component Tests**
   - Verify UI renders correctly
   - Verify user interactions work
   - Verify data display is correct

4. **TypeScript Compilation**
   - No type errors
   - All imports resolve
   - Unused code removed


### Integration Testing

After all modules complete:

1. **End-to-End Workflows**
   - Create activity → Assign members → Track progress → Submit evidence → Review
   - Create template → Apply template → Manage activity
   - Generate reports → View report details

2. **Cross-Module Testing**
   - Assignment changes affect progress tracking
   - Evidence submission affects review workflow
   - Template application creates activities correctly

---

## Risk Assessment

### Technical Risks

1. **Breaking Changes in Service Layer**
   - **Risk**: Removing methods may break components not yet updated
   - **Mitigation**: TypeScript will surface all references to removed methods

2. **Path Changes**
   - **Risk**: Old paths may be hardcoded in places we don't find
   - **Mitigation**: Search codebase for old path patterns before finalizing

3. **Type Mismatches**
   - **Risk**: Contract types may differ from current types
   - **Mitigation**: Update types first, let TypeScript find issues

### Implementation Risks

1. **Incomplete Module Implementation**
   - **Risk**: Missing a file during module migration
   - **Mitigation**: Each module has complete file list and acceptance criteria

2. **Cache Invalidation Issues**
   - **Risk**: React Query cache may not update correctly
   - **Mitigation**: Review cache keys for all modified hooks

3. **UI Breaking Changes**
   - **Risk**: Removing features may break UI unexpectedly
   - **Mitigation**: Test each module's UI changes thoroughly


---

## Success Metrics

### Per Module
- [ ] All endpoints match API Contract exactly
- [ ] All obsolete endpoints removed
- [ ] All hooks updated or removed
- [ ] All UI components work correctly
- [ ] TypeScript compiles without errors
- [ ] No console errors in development
- [ ] Acceptance criteria met

### Overall Migration
- [ ] All 9 modules complete
- [ ] No API Contract deviations
- [ ] All tests passing
- [ ] Documentation updated
- [ ] Code review completed
- [ ] Stakeholder sign-off obtained

---

## Next Steps

1. **Review This Roadmap**
   - Confirm module breakdown makes sense
   - Verify file lists are complete
   - Approve implementation order

2. **Approve Migration Approach**
   - Confirm contract-only approach
   - Confirm modular implementation strategy
   - Confirm no backend verification needed

3. **Begin Module Implementation**
   - Start with approved module
   - Complete implementation
   - Test thoroughly
   - Get approval before next module

---

## Appendix: Quick Reference

### Endpoints by Status

**✅ Already Compatible** (~20 endpoints):
- Activity: Create, List, Get, Update, Publish, Cancel, Archive
- Assignment: List, Create, Cancel, Get details, Get member assignments
- Progress: Start, Add update, Get timeline
- Evidence: Get all
- Review: Get pending, Get details, Verify, Request changes, Submit


**🔄 Needs Modification** (~12 endpoints):
- Assignment update: Path change to flat structure
- Evidence upload: Split into photos/videos endpoints
- Evidence delete: Path change to flat structure
- Templates: All 5 endpoints need path prefix change
- Reports: 3 endpoints need path change
- Activity history: Path change

**❌ Obsolete - Remove** (~17 endpoints):
- Activity delete
- Bulk assignment
- Accept/decline assignment
- Eligible volunteers
- Check conflicts
- Activity-level progress (2 endpoints)
- Activity-level evidence (3 endpoints)
- Legacy review endpoints (6 endpoints)
- Template delete
- Report list, download, delete

**➕ Missing - Add** (~4 endpoints):
- Archive template
- Report summary
- Activity history (admin)
- Assignment history

---

## Document Status

**Version**: 1.0  
**Status**: 📋 AWAITING APPROVAL  
**Created**: January 6, 2027  
**Source**: API Contract (finalized)  

**Approval Required From**:
- [ ] Development Team Lead
- [ ] Product Owner
- [ ] Technical Architect

**Once Approved**:
- Implementation can begin module by module
- Each module requires completion before moving to next
- Progress tracked against acceptance criteria

---

**END OF ROADMAP**

