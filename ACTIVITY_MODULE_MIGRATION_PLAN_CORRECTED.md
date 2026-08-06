# Activity Management Module - Migration Plan (Corrected)

**Date**: January 6, 2027  
**Based On**: Finalized API Contract (API_contract.md)  
**Status**: 📋 AWAITING APPROVAL  

---

## Executive Summary

This migration plan aligns the Phase 3 Activity Management frontend with the finalized API Contract. The analysis revealed:

- ✅ **~20 endpoints already compatible** with minor verification needed
- 🔄 **~12 endpoints need path/structure changes**
- ❌ **~17 obsolete endpoints** to remove or deprecate
- ➕ **~4 missing endpoints** to add

**Estimated Effort**: 26-38 hours

**Key Finding**: The Activity Management module is **mostly compatible** with the API Contract. The main issues are path mismatches, not missing functionality.

---

## Critical Questions (Must Answer First)

### 1. Response Format Verification 🔴 CRITICAL

**Question**: Does the backend actually use the standard response envelope?

**API Contract Says**:
```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": {}
}
```

**Frontend Currently Expects**:
```typescript
const { data } = await api.get('/activities')
// Directly accesses response data
```

**Impact**: If backend uses envelope, ALL ~50 endpoints need updating

**Action**: Test a few endpoints to verify actual backend behavior before proceeding

---

### 2. Backward Compatibility Strategy

**Question**: Can we support both old and new paths temporarily during migration?

**Options**:
- **A**: Hard cutover (update all at once)
- **B**: Gradual migration (support both paths temporarily)
- **C**: Feature flags (toggle between old and new)

**Recommendation**: Depends on deployment strategy and user impact

---

### 3. Obsolete Endpoint Strategy

**Question**: Should obsolete endpoints be removed or deprecated?

**Obsolete Endpoints** (~17 total):
- Bulk assignment
- Accept/Decline assignment
- Activity-level progress
- Activity-level evidence
- Legacy review endpoints
- Delete operations

**Options**:
- **Remove**: Clean code, may break things
- **Deprecate**: Add warnings, keep functionality
- **Feature Flag**: Disable but keep code

**Recommendation**: Deprecate first, remove in next major version

---

## Migration Order

### Phase 1: Verification & Preparation (4 hours)

**No code changes yet - just verify**

1. ✅ Test backend response format
   - Call `/activities` endpoint
   - Check if response is wrapped in envelope
   - Document actual format

2. ✅ Test template endpoints
   - Try `/templates` vs `/activity-templates`
   - Confirm which path works
   - Document actual paths

3. ✅ Test evidence endpoints
   - Try photo/video upload
   - Check if separate endpoints exist
   - Document actual behavior

4. ✅ Review pagination
   - Check if backend uses page/pageSize or skip/limit
   - Document actual parameters

5. ✅ Create test checklist
   - List all changed endpoints
   - Create verification script
   - Document expected vs actual

**Deliverable**: Verification report confirming actual backend behavior

---

### Phase 2: Critical Path Fixes (8-10 hours)

**Fix blocking issues that prevent core functionality**

#### 2.1 Response Format Updates (If Needed)

**IF backend uses standard envelope:**

```typescript
// BEFORE
async listActivities(filters?: ActivityFilters): Promise<ActivityListResponse> {
  const { data } = await api.get('/activities', { params: filters })
  return data // Assumes direct data
}

// AFTER
async listActivities(filters?: ActivityFilters): Promise<ActivityListResponse> {
  const { data } = await api.get('/activities', { params: filters })
  return data.data // Unwrap from envelope
}
```

**Files to Update**:
- `src/services/activity-management-service.ts` - ALL methods (~50 updates)
- `src/lib/api.ts` - Consider adding auto-unwrap interceptor

**Priority**: 🔴 CRITICAL if envelope is used

---

#### 2.2 Template Path Updates (Required)

```typescript
// BEFORE
async listTemplates(filters?) {
  const { data } = await api.get('/templates', { params: filters })
  return data
}

// AFTER
async listTemplates(filters?) {
  const { data } = await api.get('/activity-templates', { params: filters })
  return data
}
```

**Endpoints to Update**:
- `GET /templates` → `GET /activity-templates`
- `GET /templates/{id}` → `GET /activity-templates/{templateId}`
- `POST /templates` → `POST /activity-templates`
- `PATCH /templates/{id}` → `PATCH /activity-templates/{templateId}`
- `POST /activities/apply-template` → `POST /activity-templates/{templateId}/apply`

**Files to Update**:
- `src/services/activity-management-service.ts` - 5 methods
- `src/hooks/use-activity-management.ts` - Template hooks
- All template pages (5+ files)

**Priority**: 🔴 CRITICAL - Template features broken

---

#### 2.3 Evidence Upload Split (Required)

```typescript
// BEFORE
async submitEvidence(activityId: string, formData: FormData): Promise<Evidence> {
  const { data } = await api.post(`/activities/${activityId}/evidence`, formData)
  return data
}

// AFTER - Split into two methods
async submitPhotos(progressId: string, formData: FormData): Promise<Evidence> {
  const { data } = await api.post(`/progress/${progressId}/photos`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

async submitVideos(progressId: string, formData: FormData): Promise<Evidence> {
  const { data } = await api.post(`/progress/${progressId}/videos`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}
```

**Files to Update**:
- `src/services/activity-management-service.ts` - Evidence methods
- `src/hooks/use-activity-management.ts` - Evidence hooks  
- Evidence upload components (2+ files)

**Priority**: 🔴 CRITICAL - Evidence upload broken

---

#### 2.4 Report Path Updates (Required)

```typescript
// BEFORE
async listReports(filters?) {
  const { data } = await api.get('/reports', { params: filters })
  return data
}

// AFTER
async listReports(filters?) {
  const { data } = await api.get('/activity-reports', { params: filters })
  return data
}
```

**Endpoints to Update**:
- `POST /reports/generate` → `POST /activity-reports`
- `GET /reports/{id}/status` → `GET /activity-reports/{reportId}`

**Files to Update**:
- `src/services/activity-management-service.ts` - Report methods
- Report pages (2+ files)

**Priority**: 🔴 CRITICAL - Reports broken

---

### Phase 3: High Priority Fixes (6-8 hours)

#### 3.1 Assignment Update Path Fix

```typescript
// BEFORE
async updateAssignment(activityId: string, assignmentId: string, payload) {
  const { data } = await api.patch(
    `/activities/${activityId}/assignments/${assignmentId}`,
    payload
  )
  return data
}

// AFTER
async updateAssignment(assignmentId: string, payload) {
  const { data } = await api.patch(
    `/assignments/${assignmentId}`,
    payload
  )
  return data
}
```

**Files to Update**:
- `src/services/activity-management-service.ts`
- `src/hooks/use-activity-management.ts`
- Assignment edit components

**Priority**: 🟠 HIGH

---

#### 3.2 Evidence Delete Path Fix

```typescript
// BEFORE
async deleteEvidence(activityId: string, evidenceId: string) {
  await api.delete(`/activities/${activityId}/evidence/${evidenceId}`)
}

// AFTER  
async deleteEvidence(progressId: string, evidenceId: string) {
  await api.delete(`/evidence/${evidenceId}`)
}
```

**Files to Update**:
- `src/services/activity-management-service.ts`
- Evidence display components

**Priority**: 🟠 HIGH

---

#### 3.3 Activity History Path Updates

```typescript
// BEFORE
async getActivityHistory(userId: string, filters?) {
  const { data } = await api.get(`/activity/${userId}`, { params: filters })
  return data
}

// AFTER
async getMemberActivityHistory(filters?) {
  const { data } = await api.get('/members/me/activity-history', { params: filters })
  return data
}

async getActivityHistory(activityId: string, filters?) {
  const { data } = await api.get(`/activities/${activityId}/history`, { params: filters })
  return data
}
```

**Files to Update**:
- `src/services/activity-management-service.ts`
- History pages (2+ files)

**Priority**: 🟠 HIGH

---

#### 3.4 Remove/Deprecate Obsolete Endpoints (4-6 hours)

**Strategy**: Deprecate first, remove later

```typescript
// Mark as deprecated
/**
 * @deprecated Use standard assignment flow instead
 * This endpoint will be removed in next major version
 */
async assignMultipleVolunteers(...) {
  logger.warn('Bulk assignment is deprecated')
  // Keep functionality for now
}
```

**Endpoints to Deprecate**:
1. `DELETE /activities/{id}` - No delete in contract
2. `POST /activities/{id}/assignments/bulk` - No bulk assign
3. `POST /assignments/{id}/accept` - No accept/decline
4. `POST /assignments/{id}/decline`
5. `GET /activities/{id}/eligible-volunteers`
6. `GET /activities/{id}/check-conflicts`
7. `GET /activities/{id}/progress` - Progress is per assignment
8. `PATCH /activities/{id}/progress`
9. `GET /activities/{id}/evidence` - Evidence is per progress
10. `POST /activities/{id}/evidence`
11. `DELETE /activities/{id}/evidence/{id}`
12. `GET /admin/submissions` - Use /reviews/pending
13. `POST /assignments/{id}/review` - Use /reviews endpoints
14. `POST /assignments/{id}/verify`
15. `POST /activities/{id}/reviews`
16. `GET /activities/{id}/reviews`
17. `GET /assignments/{id}/reviews`

**Action**:
- Add `@deprecated` JSDoc tags
- Add console warnings when called
- Update UI to stop using these endpoints
- Document migration path

**Priority**: 🟠 HIGH

---

### Phase 4: Add Missing Features (3-4 hours)

#### 4.1 Add Archive Template

```typescript
async archiveTemplate(templateId: string): Promise<void> {
  await api.post(`/activity-templates/${templateId}/archive`)
}
```

**Files to Update**:
- `src/services/activity-management-service.ts`
- `src/hooks/use-activity-management.ts`
- Template management page

**Priority**: 🟡 MEDIUM

---

#### 4.2 Add Report Summary

```typescript
async getReportSummary(filters?) {
  const { data } = await api.get('/activity-reports/summary', { params: filters })
  return data
}
```

**Files to Update**:
- `src/services/activity-management-service.ts`
- Reports dashboard

**Priority**: 🟡 MEDIUM

---

#### 4.3 Add Assignment History

```typescript
async getAssignmentHistory(assignmentId: string, filters?) {
  const { data } = await api.get(`/assignments/${assignmentId}/history`, { params: filters })
  return data
}
```

**Files to Update**:
- `src/services/activity-management-service.ts`
- Assignment detail page

**Priority**: 🟡 MEDIUM

---

### Phase 5: Testing & Verification (6-8 hours)

**Comprehensive testing of all changes**

#### 5.1 Service Layer Tests
- Test all updated endpoints
- Verify request/response formats
- Check error handling

#### 5.2 Hook Layer Tests
- Test React Query integration
- Verify cache invalidation
- Check loading states

#### 5.3 Component Tests
- Test all affected UI components
- Verify user workflows
- Check error displays

#### 5.4 Integration Tests
- End-to-end activity creation
- Assignment workflow
- Evidence upload flow
- Review workflow

#### 5.5 Regression Tests
- Verify existing features still work
- Check non-activity modules
- Test edge cases

**Priority**: 🟢 LOW (but essential)

---

## File Inventory

### Service Layer (2 files)
- ✅ `src/services/activity-management-service.ts` - ALL methods need review
- ✅ `src/services/activity-service.ts` - Activity history (audit) - Keep as-is

### Hook Layer (2 files)
- ✅ `src/hooks/use-activity-management.ts` - Update all affected hooks
- ✅ `src/hooks/use-activity.ts` - Activity history (audit) - Keep as-is

### Type Layer (1 file)
- ✅ `src/types/activity.ts` - Update types to match contract

### Admin Pages (11 files)
- 🔄 `src/pages/admin/AdminActivityPage.tsx`
- 🔄 `src/pages/admin/AdminActivityDetailPage.tsx`
- 🔄 `src/pages/admin/AdminActivityEditPage.tsx`
- 🔄 `src/pages/admin/AdminActivityCreatePage.tsx`
- 🔄 `src/pages/admin/AdminReviewQueuePage.tsx`
- 🔄 `src/pages/admin/AdminActivityReviewPage.tsx`
- 🔄 `src/pages/admin/TemplateManagementPage.tsx`
- 🔄 `src/pages/admin/TemplateDetailPage.tsx`
- 🔄 `src/pages/admin/TemplateCreatePage.tsx`
- 🔄 `src/pages/admin/TemplateEditPage.tsx`
- 🔄 `src/pages/admin/ApplyTemplatePage.tsx`
- 🔄 `src/pages/admin/ActivityReportsPage.tsx`

### Member Pages (7 files)
- ✅ `src/pages/member/MemberActivityHistoryPage.tsx` - Keep (audit)
- 🔄 `src/pages/member/MemberActivityPage.tsx`
- 🔄 `src/pages/member/MemberActivityDetailPage.tsx`
- 🔄 `src/pages/member/MemberActivityDashboardPage.tsx`
- 🔄 `src/pages/member/MemberAssignmentDetailPage.tsx`
- 🔄 `src/pages/member/MemberActivitySubmitPage.tsx`
- 🔄 `src/pages/member/evidence/EvidenceCapture.tsx`

### Components (9 files)
- 🔄 `src/components/activities/ActivityForm.tsx`
- 🔄 `src/components/activities/ActivityProgressTimeline.tsx`
- 🔄 `src/components/activities/EvidenceDisplay.tsx`
- 🔄 `src/components/activities/ProgressUpdateForm.tsx`
- 🔄 `src/components/BulkAssignmentDialog.tsx`
- And more...

**Total Files**: ~30-35 files need updates

---

## Risk Assessment

### 🔴 HIGH RISK
1. **Response Format Changes**: If backend uses envelope, ALL endpoints break
2. **Breaking UI Workflows**: Users may experience disruptions
3. **Data Loss**: Evidence upload changes could lose in-flight uploads

**Mitigation**:
- Verify backend format FIRST before changes
- Use feature flags for gradual rollout
- Communicate changes to users
- Test thoroughly before deployment

### 🟠 MEDIUM RISK
1. **Deprecated Features**: Users may rely on obsolete endpoints
2. **Cache Issues**: React Query cache keys may need updates
3. **Type Mismatches**: TypeScript errors may surface

**Mitigation**:
- Deprecate gradually, don't remove immediately
- Update cache keys carefully
- Run TypeScript compiler frequently

### 🟢 LOW RISK
1. **Documentation Updates**: JSDoc comments need fixing
2. **Code Style**: May need formatting updates
3. **Test Updates**: Unit tests need updates

**Mitigation**:
- Update docs as you go
- Run linter after changes
- Update tests per module

---

## Breaking Changes

### For Administrators
- ⚠️ Template URLs change (bookmarks break)
- ⚠️ Report URLs change
- ⚠️ Bulk assignment may be removed
- ⚠️ Some review workflows may change

### For Members
- ⚠️ Evidence upload UI changes (separate photo/video)
- ⚠️ Assignment accept/decline may be removed
- ⚠️ History page URLs may change

### For Developers
- 🔴 Service method signatures change
- 🔴 Hook parameters change
- 🔴 Component props may change
- 🔴 Type definitions change

---

## Success Criteria

✅ **All compatible endpoints verified working**  
✅ **All path mismatches corrected**  
✅ **All obsolete endpoints deprecated/removed**  
✅ **All missing endpoints added**  
✅ **Zero TypeScript errors**  
✅ **Zero ESLint errors**  
✅ **All tests passing**  
✅ **No breaking changes to working features**  
✅ **Documentation updated**  
✅ **Stakeholder approval obtained**

---

## Rollback Plan

**If migration fails**:

1. **Git Revert**: Revert all changes to previous commit
2. **Feature Flag**: Disable new code, re-enable old code
3. **Database**: No database changes expected
4. **Notifications**: Inform users of rollback

**Rollback triggers**:
- >10% error rate increase
- Critical functionality broken
- User complaints spike
- Data integrity issues

---

## Timeline Estimate

| Phase | Duration | Dependencies |
|-------|----------|--------------|
| 1. Verification | 4 hours | None |
| 2. Critical Fixes | 8-10 hours | Phase 1 complete |
| 3. High Priority | 6-8 hours | Phase 2 complete |
| 4. Missing Features | 3-4 hours | Phase 3 complete |
| 5. Testing | 6-8 hours | Phase 4 complete |
| **TOTAL** | **27-34 hours** | ~4-5 days |

**Contingency**: +20% buffer = **32-41 hours** (~5-6 days)

---

## Approval Checklist

Before proceeding with migration:

- [ ] Backend team confirms API Contract is accurate
- [ ] Response format verified (envelope vs direct)
- [ ] Stakeholders approve breaking changes
- [ ] Timeline approved
- [ ] Rollback plan approved
- [ ] Test environment available
- [ ] Backup plan in place

**DO NOT PROCEED UNTIL ALL BOXES ARE CHECKED**

---

## Next Actions

1. **Present this plan** to stakeholders
2. **Answer critical questions** (response format, strategy)
3. **Get approvals** from all parties
4. **Execute Phase 1** (Verification)
5. **Report findings** before proceeding to Phase 2

---

**Migration Plan Status**: 📋 AWAITING APPROVAL  
**Last Updated**: January 6, 2027  
**Next Review**: After stakeholder feedback
