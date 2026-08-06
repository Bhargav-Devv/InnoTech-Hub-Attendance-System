# Phase 3 Frontend API Compatibility Analysis

**Date**: January 6, 2027  
**Analysis Type**: Frontend Implementation vs Finalized API Contract  
**Source**: API_contract.md (Phase 3 Activities Module)  
**Status**: ✅ IN PROGRESS

---

## Analysis Methodology

This analysis compares:
1. **Existing Frontend Implementation**: `src/services/activity-management-service.ts` and related files
2. **Finalized API Contract**: The uploaded `API_contract.md` document

**Important**: This is a fresh analysis. Previous reports based on audit documents are **invalid** and should be disregarded.

---

## API Contract Coverage Summary

The API Contract **DOES include comprehensive Activity Management**. The contract defines endpoints for:

### Activity Management (Phase 3)
- ✅ Activity CRUD (Create, Read, Update, Delete, Publish, Cancel, Archive)
- ✅ Assignment Management (Create, List, Update, Cancel, Member operations)
- ✅ Progress Tracking (Start, Update, Get, Submit)
- ✅ Evidence Management (Upload photos/videos, Get, Delete)
- ✅ Review Workflow (Pending, Details, Verify, Request Changes)
- ✅ Activity Templates (CRUD, Apply, Archive)
- ✅ Activity Reports (Generate, Status, Download, Summary)
- ✅ Activity History (Member history, Activity history)

---

## Detailed Endpoint Comparison

### 1. Activity CRUD Operations

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `POST /activities` | `POST /activities` | ✅ Match | Both create activity |
| `GET /activities` | `GET /activities` | 🔄 Check Response | Need to verify response format |
| `GET /activities/{id}` | `GET /activities/{activityId}` | ✅ Match | Get details |
| `PATCH /activities/{id}` | `PATCH /activities/{activityId}` | ✅ Match | Update activity |
| `DELETE /activities/{id}` | ❌ NOT in contract | ❌ Obsolete | Contract doesn't include DELETE |

**Findings**:
- ✅ **CREATE**: Frontend matches contract
- 🔄 **LIST**: Need to verify query parameters and response format
- ✅ **GET**: Frontend matches contract
- ✅ **UPDATE**: Frontend matches contract  
- ❌ **DELETE**: Frontend has `deleteActivity()` but API Contract doesn't define `DELETE /activities/{id}`

**Action Required**:
- Remove `deleteActivity()` method or mark as unsupported
- Verify LIST query parameters match contract (page/pageSize vs skip/limit)
- Verify response formats match contract's standardized response envelope

---

### 2. Activity Lifecycle Transitions

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `POST /activities/{id}/publish` | `POST /activities/{activityId}/publish` | ✅ Match | Publish activity |
| `POST /activities/{id}/cancel` | `POST /activities/{activityId}/cancel` | ✅ Match | Cancel activity |
| `POST /activities/{id}/archive` | `POST /activities/{activityId}/archive` | ✅ Match | Archive activity |

**Findings**:
- ✅ All lifecycle endpoints match
- 🔄 Need to verify request/response formats

---

### 3. Assignment Management

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `GET /activities/{id}/assignments` | `GET /activities/{activityId}/assignments` | ✅ Match | List assignments |
| `POST /activities/{id}/assignments` | `POST /activities/{activityId}/assignments` | ✅ Match | Assign members |
| `PATCH /activities/{id}/assignments/{assignmentId}` | `PATCH /assignments/{assignmentId}` | 🔄 Path Mismatch | Frontend uses nested path, contract uses flat |
| `POST /activities/{id}/assignments/bulk` | ❌ NOT in contract | ❌ Obsolete | Bulk assignment not in contract |
| `POST /assignments/{id}/accept` | ❌ NOT in contract | ❌ Obsolete | Accept not in contract |
| `POST /assignments/{id}/decline` | ❌ NOT in contract | ❌ Obsolete | Decline not in contract |
| `POST /assignments/{id}/cancel` | `POST /assignments/{assignmentId}/cancel` | ✅ Match | Cancel assignment |
| `GET /members/me/assignments` | `GET /members/me/assignments` | ✅ Match | Member's assignments |
| `GET /assignments/{id}` | `GET /assignments/{assignmentId}` | ✅ Match | Assignment details |

**Findings**:
- 🔄 **UPDATE Assignment**: Frontend uses `/activities/{id}/assignments/{assignmentId}` but contract uses `/assignments/{assignmentId}`
- ❌ **Bulk Assignment**: Frontend has `/activities/{id}/assignments/bulk` - NOT in contract
- ❌ **Accept/Decline**: Frontend has accept/decline endpoints - NOT in contract
- ❌ **Eligible Volunteers**: Frontend has `/activities/{id}/eligible-volunteers` - NOT in contract
- ❌ **Check Conflicts**: Frontend has `/activities/{id}/check-conflicts` - NOT in contract

**Action Required**:
- Update assignment update endpoint path
- Remove or mark as unsupported: bulk assignment, accept, decline, eligible volunteers, check conflicts
- Verify member assignment query parameters

---

### 4. Progress Tracking

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `POST /assignments/{id}/start` | `POST /assignments/{assignmentId}/start` | ✅ Match | Start activity |
| `POST /assignments/{id}/progress` | `POST /assignments/{assignmentId}/progress` | ✅ Match | Add progress update |
| `GET /assignments/{id}/progress` | `GET /assignments/{assignmentId}/progress` | ✅ Match | Get progress timeline |
| `GET /activities/{id}/progress` | ❌ NOT in contract | ❌ Obsolete | Progress is per assignment, not activity |
| `PATCH /activities/{id}/progress` | ❌ NOT in contract | ❌ Obsolete | Progress is per assignment, not activity |

**Findings**:
- ✅ **Assignment Progress**: All assignment-based progress endpoints match
- ❌ **Activity Progress**: Frontend has activity-level progress endpoints - NOT in contract (progress is assignment-specific)

**Action Required**:
- Remove activity-level progress methods (`getActivityProgress`, `updateProgress`)
- Keep assignment-level progress methods
- Update any UI that uses activity-level progress

---

### 5. Evidence Management

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `POST /progress/{progressId}/evidence` | `POST /progress/{progressId}/photos` | 🔄 Endpoint Mismatch | Contract has separate photos/videos endpoints |
| `POST /progress/{progressId}/evidence` | `POST /progress/{progressId}/videos` | 🔄 Endpoint Mismatch | Contract has separate photos/videos endpoints |
| `GET /progress/{progressId}/evidence` | `GET /progress/{progressId}/evidence` | ✅ Match | Get all evidence |
| `DELETE /progress/{progressId}/evidence/{evidenceId}` | `DELETE /evidence/{evidenceId}` | 🔄 Path Mismatch | Contract uses flat path |
| `GET /activities/{id}/evidence` | ❌ NOT in contract | ❌ Obsolete | Evidence is progress-specific |
| `POST /activities/{id}/evidence` | ❌ NOT in contract | ❌ Obsolete | Evidence is progress-specific |
| `DELETE /activities/{id}/evidence/{id}` | ❌ NOT in contract | ❌ Obsolete | Evidence is progress-specific |

**Findings**:
- 🔄 **Upload**: Contract has separate `/progress/{progressId}/photos` and `/progress/{progressId}/videos` endpoints
- 🔄 **Delete**: Contract uses `/evidence/{evidenceId}` (flat path) vs frontend `/progress/{progressId}/evidence/{evidenceId}`
- ❌ **Activity Evidence**: Frontend has activity-level evidence endpoints - NOT in contract (evidence is progress-specific)

**Action Required**:
- Split evidence upload into separate photo and video methods
- Update delete evidence path
- Remove activity-level evidence methods

---

### 6. Review Workflow

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `GET /reviews/pending` | `GET /reviews/pending` | ✅ Match | Get pending reviews |
| `GET /reviews/{reviewId}` | `GET /reviews/{reviewId}` | ✅ Match | Get review details |
| `POST /reviews/{reviewId}/verify` | `POST /reviews/{reviewId}/verify` | ✅ Match | Verify submission |
| `POST /reviews/{reviewId}/needs-changes` | `POST /reviews/{reviewId}/needs-changes` | ✅ Match | Request changes |
| `POST /assignments/{id}/submit` | `POST /assignments/{assignmentId}/submit` | ✅ Match | Member submits |
| `GET /admin/submissions` | ❌ NOT in contract | ❌ Obsolete | Use /reviews/pending instead |
| `POST /assignments/{id}/review` | ❌ NOT in contract | ❌ Obsolete | Use /reviews/{reviewId}/verify or needs-changes |
| `POST /assignments/{id}/verify` | ❌ NOT in contract | ❌ Obsolete | Use /reviews/{reviewId}/verify |
| `POST /activities/{id}/reviews` | ❌ NOT in contract | ❌ Obsolete | Legacy endpoint |
| `GET /activities/{id}/reviews` | ❌ NOT in contract | ❌ Obsolete | Reviews are per assignment |
| `GET /assignments/{id}/reviews` | ❌ NOT in contract | ❌ Obsolete | Use review history |

**Findings**:
- ✅ **Core Review Flow**: Main review endpoints match contract
- ❌ **Legacy Endpoints**: Multiple frontend methods don't match contract structure

**Action Required**:
- Remove: `getSubmissionsForReview()`, `reviewSubmission()`, `verifyReview()`, `submitReview()`, `getActivityReviews()`, `getAssignmentReviews()`
- Keep: Review endpoints that match contract structure
- Verify review status enum values match

---

### 7. Activity Templates

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `GET /templates` | `GET /activity-templates` | 🔄 Path Mismatch | Contract uses /activity-templates |
| `GET /templates/{id}` | `GET /activity-templates/{templateId}` | 🔄 Path Mismatch | Contract uses /activity-templates |
| `POST /templates` | `POST /activity-templates` | 🔄 Path Mismatch | Contract uses /activity-templates |
| `PATCH /templates/{id}` | `PATCH /activity-templates/{templateId}` | 🔄 Path Mismatch | Contract uses /activity-templates |
| `DELETE /templates/{id}` | ❌ NOT in contract | ❌ Obsolete | Contract uses archive instead |
| `POST /activities/apply-template` | `POST /activity-templates/{templateId}/apply` | 🔄 Path Mismatch | Different path structure |
| N/A | `POST /activity-templates/{templateId}/archive` | ➕ Missing | Contract has archive endpoint |

**Findings**:
- 🔄 **Path Mismatch**: All template endpoints use `/templates` instead of `/activity-templates`
- ❌ **DELETE**: Frontend has delete but contract uses archive
- ➕ **ARCHIVE**: Contract has archive endpoint, frontend doesn't
- 🔄 **APPLY**: Different path structure for applying templates

**Action Required**:
- Update all template endpoint paths from `/templates` to `/activity-templates`
- Replace delete with archive
- Update apply template endpoint path
- Verify request/response field names match

---

### 8. Activity Reports

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `GET /reports` | ❌ NOT in contract | ❌ Obsolete | Contract uses /activity-reports |
| `POST /reports/generate` | `POST /activity-reports` | 🔄 Path Mismatch | Different path |
| `GET /reports/{id}/status` | `GET /activity-reports/{reportId}` | 🔄 Different Structure | Contract returns full details, not just status |
| `GET /reports/{id}/download` | ❌ NOT in contract | ❌ Obsolete | Report details include download URL |
| `DELETE /reports/{id}` | ❌ NOT in contract | ❌ Obsolete | Contract doesn't define delete |
| N/A | `GET /activity-reports/summary` | ➕ Missing | Contract has summary endpoint |

**Findings**:
- 🔄 **Path Mismatch**: Frontend uses `/reports` but contract uses `/activity-reports`
- 🔄 **Different Flow**: Contract has different report generation and retrieval flow
- ❌ **DELETE**: Frontend has delete - NOT in contract
- ➕ **SUMMARY**: Contract has summary endpoint - NOT in frontend

**Action Required**:
- Update all report paths to `/activity-reports`
- Revise report flow to match contract
- Remove delete report method
- Add summary endpoint

---

### 9. Activity History

| Frontend Endpoint | API Contract Endpoint | Status | Notes |
|-------------------|----------------------|--------|-------|
| `GET /activity/{user_id}` | `GET /members/me/activity-history` | 🔄 Different Paths | Contract has both member and admin paths |
| N/A | `GET /activities/{activityId}/history` | ➕ Missing | Admin activity history |
| N/A | `GET /assignments/{assignmentId}/history` | ➕ Missing | Assignment history |

**Findings**:
- 🔄 **Member History**: Frontend uses `/activity/{user_id}` but contract uses `/members/me/activity-history`
- ➕ **Activity History**: Contract has `/activities/{activityId}/history` - NOT in frontend
- ➕ **Assignment History**: Contract has `/assignments/{assignmentId}/history` - NOT in frontend

**Action Required**:
- Update member history endpoint path
- Add activity history endpoint
- Add assignment history endpoint

---

## Response Format Analysis

### API Contract Standard Response Format

Per the contract, all successful responses use:

```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": {}
}
```

All error responses use:

```json
{
  "error": {
    "code": "ERROR_CODE_CONSTANT",
    "message": "Human readable explanation",
    "details": {}
  }
}
```

**Frontend Current Behavior**:
- Frontend appears to expect direct data responses, not wrapped in standard envelope
- Need to verify if backend actually uses this format or if it's optional

**Action Required**:
- ⚠️ **CRITICAL**: Verify actual backend response format
- If backend uses standard envelope, update all service methods to unwrap `data`
- Update error handling to expect `error` object

---

## Summary of Findings

### ✅ Compatible (Endpoints Match)
- Activity: Create, Get, Update, Publish, Cancel, Archive (6 endpoints)
- Assignment: List, Create, Cancel, Get member assignments, Get details (5 endpoints)
- Progress: Start, Add update, Get timeline (3 endpoints)
- Evidence: Get all (1 endpoint)
- Review: Get pending, Get details, Verify, Request changes, Submit (5 endpoints)

**Total Compatible**: ~20 endpoints

### 🔄 Needs Modification (Path/Structure Mismatch)
- Assignment: Update (path change)
- Evidence: Upload photos/videos (separate endpoints), Delete (path change)
- Templates: All endpoints (path prefix change - 5 endpoints)
- Reports: All endpoints (path change - 3 endpoints)
- Activity History: Member history (path change)

**Total Needs Modification**: ~12 endpoints

### ❌ Obsolete (Not in Contract)
- Activity: Delete activity
- Assignment: Bulk assign, Accept, Decline, Eligible volunteers, Check conflicts
- Progress: Activity-level progress (2 endpoints)
- Evidence: Activity-level evidence (3 endpoints)
- Review: Legacy review endpoints (6 endpoints)
- Templates: Delete template
- Reports: Delete report

**Total Obsolete**: ~17 endpoints

### ➕ Missing (In Contract, Not in Frontend)
- Templates: Archive template
- Reports: Summary endpoint
- Activity History: Activity history, Assignment history (2 endpoints)

**Total Missing**: ~4 endpoints

---

## Priority Assessment

### 🔴 CRITICAL (Blocks Core Functionality)
1. **Response Format Verification**: Must confirm if backend uses standard envelope
2. **Template Path Changes**: All template operations broken
3. **Evidence Upload Split**: Photos and videos need separate endpoints
4. **Report Path Changes**: All report operations broken

### 🟠 HIGH (Core Features Affected)
1. **Assignment Update Path**: Assignment editing broken
2. **Evidence Delete Path**: Can't delete evidence
3. **Activity History Paths**: History viewing broken
4. **Remove Obsolete Endpoints**: Cleanup dead code

### 🟡 MEDIUM (Secondary Features)
1. **Add Missing Endpoints**: Archive template, summary, history endpoints
2. **Pagination Parameters**: Verify page/pageSize vs skip/limit
3. **Field Name Verification**: Ensure all request/response fields match

### 🟢 LOW (Nice to Have)
1. **Code Organization**: Group related endpoints
2. **Documentation Updates**: Update JSDoc comments
3. **Type Improvements**: Align TypeScript types with contract

---

## Estimated Migration Effort

| Category | Endpoints Affected | Estimated Hours |
|----------|-------------------|-----------------|
| Response Format Changes | ALL (~50 endpoints) | 8-12 hours |
| Path Updates | ~12 endpoints | 4-6 hours |
| Remove Obsolete | ~17 endpoints | 2-3 hours |
| Add Missing | ~4 endpoints | 2-3 hours |
| Testing & Verification | ALL | 6-8 hours |
| UI Updates | Multiple pages | 4-6 hours |
| **TOTAL** | | **26-38 hours** |

---

## Next Steps

1. ✅ **Verification Phase**:
   - Confirm backend actually uses standard response envelope
   - Test a few key endpoints to verify actual behavior
   - Document any contract deviations

2. 📋 **Create Detailed Migration Plan**:
   - List all files to modify
   - Define migration order
   - Identify dependencies

3. ⏸️ **Wait for Approval**:
   - Present findings to stakeholders
   - Get approval before making changes
   - Confirm migration approach

4. 🚀 **Execute Migration** (After Approval):
   - Update service methods
   - Update hooks
   - Update UI components
   - Test thoroughly

---

## Questions for Clarification

1. **Response Format**: Does the backend actually use the standard response envelope, or return data directly?
2. **Backward Compatibility**: Can we maintain both old and new endpoints temporarily?
3. **Timeline**: What's the urgency for this migration?
4. **Testing**: Is there a staging environment to test changes?
5. **Obsolete Features**: Should obsolete endpoints be removed or marked deprecated?

---

**Analysis Status**: ✅ COMPLETE  
**Next Action**: Present to stakeholders and await approval

