# Milestone 16 Verification Tests

**Submission, Review & Resubmission Workflow**

**Date**: August 2, 2026  
**Total Tests**: 10 comprehensive test scenarios  
**Status**: Ready for QA/Manual Testing  

---

## Test 1: Initial Submission Flow

**Objective**: Verify member can submit completed activity for review

**Setup**:
- Create test member account
- Create test activity
- Assign activity to member
- Member completes activity (start and finish)
- Member uploads evidence (at least 1 file)

**Steps**:
1. [ ] Member navigates to `/member/activities/:id`
2. [ ] Activity shows status "Completed"
3. [ ] "Submit for Review" button is visible
4. [ ] Click "Submit for Review"
5. [ ] Redirected to `/member/activities/:assignmentId/submit`
6. [ ] SubmissionPreparation page displays:
   - [ ] Activity title
   - [ ] Activity description
   - [ ] Progress summary (hours, dates)
   - [ ] Evidence summary (all uploaded files listed)
   - [ ] Required information section
7. [ ] Evidence count shows "✓ 1 file submitted"
8. [ ] Hours completed shows with percentage
9. [ ] "Submit for Review" button is enabled
10. [ ] Click "Submit for Review"
11. [ ] SubmissionProgress shows "Submitting Activity..."
12. [ ] Request sent to backend: `POST /assignments/{id}/submit`
13. [ ] SubmissionProgress shows success
14. [ ] Redirected to activity detail page
15. [ ] Activity detail shows "Pending Review" status badge (yellow)
16. [ ] Submission date displayed

**Expected Outcome**: ✅ PASS
- Member successfully submitted activity
- Status changed from 'completed' to 'submitted'
- Review status set to 'pending'

---

## Test 2: Submitted Activity Read-Only State

**Objective**: Verify submitted activities are read-only

**Setup**:
- Complete Test 1 (activity submitted)

**Steps**:
1. [ ] Navigate to submitted activity detail page
2. [ ] Verify "Add Evidence" button still visible
3. [ ] Click "Add Evidence" button
4. [ ] EvidenceCapture page loads normally
5. [ ] Upload new evidence file
6. [ ] New evidence appears in gallery
7. [ ] Verify submitted evidence (uploaded before submission) has no delete button
8. [ ] Try to delete pre-submission evidence
9. [ ] Delete button NOT visible/disabled
10. [ ] Evidence gallery shows all files (new + old)
11. [ ] Activity description is not editable
12. [ ] Progress summary is displayed but not editable
13. [ ] No "Edit" button visible for activity
14. [ ] Cannot change assignment status

**Expected Outcome**: ✅ PASS
- Submitted activity is read-only
- Cannot delete pre-submission evidence
- Can still add new evidence
- No editing controls visible

---

## Test 3: Administrator Review Queue

**Objective**: Verify admin can see pending submissions

**Setup**:
- Complete Test 1 (activity submitted)
- Admin user account exists

**Steps**:
1. [ ] Admin navigates to `/admin/review-queue`
2. [ ] AdminReviewQueuePage loads
3. [ ] Statistics cards display:
   - [ ] Total Submissions (showing count)
   - [ ] Pending Review (showing 1 or more)
   - [ ] Needs Revision (showing 0)
   - [ ] Verified (showing 0)
4. [ ] Filter tabs visible: "All", "Pending", "Needs Changes", "Verified"
5. [ ] Default filter is "All" or "Pending"
6. [ ] Sort options visible:
   - [ ] "Submission Date" (default)
   - [ ] "Due Date"
   - [ ] Direction toggle (↑ ascending / ↓ descending)
7. [ ] Submissions list shows:
   - [ ] Activity title
   - [ ] Member name ("Submitted by [name]")
   - [ ] Status badge (yellow "Pending Review")
   - [ ] Submission date/time
   - [ ] Due date
   - [ ] Hours reported
   - [ ] "View & Review" button
8. [ ] Can filter by status:
   - [ ] Click "Pending" → shows only pending
   - [ ] Click "All" → shows all
9. [ ] Can sort:
   - [ ] Click sort direction → changes order
10. [ ] Can paginate (if multiple submissions):
    - [ ] "Next" button appears if more items
    - [ ] Page indicator shows correct page

**Expected Outcome**: ✅ PASS
- Admin review queue displays correctly
- Filtering works
- Sorting works
- Pagination works (if needed)
- All submitted activities visible

---

## Test 4: Review Details & Evidence

**Objective**: Verify admin can see full submission details

**Setup**:
- Complete Test 3 (admin at review queue)

**Steps**:
1. [ ] Admin clicks "View & Review" for a submission
2. [ ] Redirected to `/admin/submissions/:assignmentId/review`
3. [ ] AdminActivityReviewPage loads
4. [ ] Header displays:
   - [ ] Activity title
   - [ ] Member name
   - [ ] Submission date/time
   - [ ] Review status badge (yellow "Pending Review")
5. [ ] Member Information card shows:
   - [ ] Member name
   - [ ] Hours reported vs estimated
   - [ ] Due date
6. [ ] Activity Information card shows:
   - [ ] Category badge
   - [ ] Priority badge
   - [ ] Estimated hours
7. [ ] "Submitted Evidence" card displays:
   - [ ] Evidence gallery
   - [ ] All files visible (photos/videos)
   - [ ] Can click to view fullscreen
   - [ ] Can play videos with controls
8. [ ] Review History card (if exists):
   - [ ] Previous reviews listed chronologically
   - [ ] Each review shows: status, reviewer, date, remarks
9. [ ] Review Form visible with:
   - [ ] Three action buttons: "✓ Approve", "△ Needs Changes", "✗ Reject"
   - [ ] Remarks textarea
   - [ ] Submit button (disabled until action selected)

**Expected Outcome**: ✅ PASS
- All submission details visible
- Evidence gallery works
- Review form accessible
- Ready for admin action

---

## Test 5: NEEDS_CHANGES Action

**Objective**: Verify admin can request changes with remarks

**Setup**:
- Complete Test 4 (admin viewing submission)

**Steps**:
1. [ ] Admin clicks "△ Needs Changes" button
2. [ ] Button becomes highlighted/selected
3. [ ] Remarks textarea becomes focused/highlighted
4. [ ] Admin enters remarks: "Please add more specific evidence of the work completed"
5. [ ] Revision deadline input appears
6. [ ] Admin sets deadline: 3 days from now
7. [ ] Try to submit without remarks:
   - [ ] Change action to "Needs Changes" again
   - [ ] Try to submit with empty remarks
   - [ ] Submit button should be disabled or show error
8. [ ] Enter remarks again
9. [ ] Click "Submit Review"
10. [ ] Confirmation dialog appears:
    - [ ] Shows selected action "Request Changes?"
    - [ ] Shows remarks preview
    - [ ] Shows deadline
    - [ ] "Back" button to cancel
    - [ ] "Confirm Review" button to proceed
11. [ ] Click "Confirm Review"
12. [ ] Request sent: `POST /assignments/{id}/review`
    - [ ] Payload: `{ status: 'needs_revision', remarks: '...', revision_required_by: '...' }`
13. [ ] Review submitted successfully
14. [ ] Redirected to review queue
15. [ ] Submission now shows:
    - [ ] Status badge: orange "Needs Revision"
    - [ ] Admin remarks visible in card: "Changes Required: Please add more..."

**Expected Outcome**: ✅ PASS
- Admin can select "Needs Changes"
- Remarks are required
- Deadline can be set
- Confirmation dialog works
- Review submitted successfully
- Member status updated to 'needs_revision'

---

## Test 6: Mandatory Administrator Remarks

**Objective**: Verify remarks are mandatory for all review actions

**Setup**:
- Complete Test 4 (admin viewing submission)

**Steps**:
1. [ ] Try to submit review without selecting action:
   - [ ] Click "Submit Review" without selecting action
   - [ ] Should not proceed or show error
2. [ ] Select "✓ Approve" action
3. [ ] Leave remarks empty
4. [ ] Try to click "Submit Review"
   - [ ] Button disabled or error shown: "Remarks required"
5. [ ] Select "△ Needs Changes" action
6. [ ] Leave remarks empty
7. [ ] Try to click "Submit Review"
   - [ ] Button disabled or error shown
8. [ ] Select "✗ Reject" action
9. [ ] Leave remarks empty
10. [ ] Try to click "Submit Review"
    - [ ] Button disabled or error shown
11. [ ] Enter remarks for "Approve": "Good work, evidence is clear"
12. [ ] Click "Submit Review"
13. [ ] Confirmation dialog appears with remarks preview
14. [ ] Confirm submission
15. [ ] Success confirmed

**Expected Outcome**: ✅ PASS
- Remarks required for all actions
- Cannot submit without remarks
- Validation prevents incomplete reviews

---

## Test 7: Member Correction Workflow

**Objective**: Verify member can see remarks and correct activity

**Setup**:
- Complete Test 5 (admin requested changes)
- Same member still logged in or logged back in

**Steps**:
1. [ ] Member navigates to `/member/activities/:id`
2. [ ] Activity shows status badge: orange "Needs Changes"
3. [ ] Submission Status card displays:
   - [ ] Status: "Needs Changes" (orange badge)
   - [ ] Submission date shown
   - [ ] Admin remarks displayed: "Please add more specific evidence..."
   - [ ] "Resubmit with Changes" button visible
4. [ ] Member clicks "Resubmit with Changes"
5. [ ] Redirected to `/member/activities/:assignmentId/submit`
6. [ ] SubmissionPreparation page loads showing:
   - [ ] Activity details
   - [ ] Current progress
   - [ ] Current evidence
7. [ ] Member adds new evidence:
   - [ ] Click "Add Evidence"
   - [ ] Upload additional photo/video
   - [ ] New evidence appears in gallery
8. [ ] Member can update hours if applicable
9. [ ] Member reviews submission summary
10. [ ] Member clicks "Submit for Review"
11. [ ] SubmissionProgress shows "Submitting Activity..."
12. [ ] Confirmation: redirected to activity detail
13. [ ] Status now shows "Pending Review" again (yellow)
14. [ ] Previous remarks still visible for context
15. [ ] Admin views submission again
16. [ ] Review history shows:
    - [ ] First review: "Needs Changes" with original remarks
    - [ ] Second review: "Pending" (current)
    - [ ] Chronological order

**Expected Outcome**: ✅ PASS
- Member can see admin remarks
- Member can resubmit with changes
- Can add new evidence
- Review history preserved
- Admin sees updated submission

---

## Test 8: Resubmission & History Tracking

**Objective**: Verify resubmission updates state and preserves history

**Setup**:
- Complete Test 7 (member resubmitted)

**Steps**:
1. [ ] Admin goes to review queue
2. [ ] Sees updated submission
3. [ ] Clicks "View & Review"
4. [ ] Evidence gallery shows:
   - [ ] All original evidence (from first submission)
   - [ ] New evidence (added after request for changes)
5. [ ] Review History card shows:
   - [ ] First review: "Needs Changes", date, remarks
   - [ ] Both in chronological order
6. [ ] Admin reviews new evidence
7. [ ] Admin selects "✓ Approve"
8. [ ] Enters remarks: "Good, evidence now clearer"
9. [ ] Confirms review
10. [ ] Assignment status changed to 'approved'
11. [ ] Review status shows 'approved'
12. [ ] Alert card appears: "Submission Approved"
13. [ ] "Mark as Verified" button available
14. [ ] Click "Mark as Verified"
15. [ ] Confirmation: status changed to 'verified'
16. [ ] Review history now shows:
    - [ ] First review: "Needs Changes" + remarks
    - [ ] Second review: "Approved" + remarks

**Expected Outcome**: ✅ PASS
- Resubmission properly recorded
- Review history complete
- Can approve resubmission
- Evidence from both submissions visible
- Timeline accurate

---

## Test 9: VERIFIED Action & Final State

**Objective**: Verify VERIFIED action creates immutable final state

**Setup**:
- Complete Test 8 (activity approved and verified)

**Steps**:
1. [ ] Member navigates to `/member/activities/:id`
2. [ ] Activity shows:
   - [ ] Status badge: green "✓ Verified"
   - [ ] Submission Status card: "Verified & Complete"
3. [ ] Verified card displays:
   - [ ] ✓ Verified status
   - [ ] Admin name who verified
   - [ ] Verification date
   - [ ] Admin remark (if any)
4. [ ] Verify activity is read-only:
   - [ ] No "Edit" buttons
   - [ ] No "Add Evidence" button visible (or disabled)
   - [ ] No "Resubmit" button
5. [ ] Evidence gallery still shows:
   - [ ] All evidence from all submissions
   - [ ] Viewable but not deletable
6. [ ] Review history displays:
   - [ ] All reviews chronologically
   - [ ] Each with status, date, remarks
7. [ ] Assignment status: 'verified'
8. [ ] Admin cannot perform further review actions
9. [ ] Member cannot perform further submission actions

**Expected Outcome**: ✅ PASS
- VERIFIED status is immutable
- Activity fully read-only
- Evidence preserved
- History complete
- No further actions available

---

## Test 10: No Activity Review REJECTED Workflow

**Objective**: Verify REJECTED status exists but no special workflow

**Setup**:
- Create new test submission

**Steps**:
1. [ ] Admin views submission in review queue
2. [ ] Admin clicks "✗ Reject"
3. [ ] Enters remarks: "Insufficient evidence provided"
4. [ ] Confirms rejection
5. [ ] Request sent: `POST /assignments/{id}/review`
    - [ ] Payload: `{ status: 'rejected', remarks: '...' }`
6. [ ] Status updated to 'rejected'
7. [ ] Member sees "Rejected" status (red badge)
8. [ ] Verify NO "Resubmit" button available for rejected
9. [ ] Verify NO "Needs Changes" remarks+deadline workflow for rejected
10. [ ] Verify rejected is final state (no further actions)
11. [ ] Verify no special "Activity Review REJECTED" page/workflow exists
12. [ ] Rejected state is read-only like verified

**Expected Outcome**: ✅ PASS
- REJECTED status works
- No special workflow (no resubmission)
- Final state (read-only)
- No "Activity Review REJECTED" workflow implemented
- Spec requirement met: "There is no separate Activity Review REJECTED workflow"

---

## Test 11: Permissions & Authorization

**Objective**: Verify proper access control

**Setup**:
- Multiple user accounts (member, different member, admin, non-admin)

**Steps**:

### Member Submission
1. [ ] Member A can submit their own activity
2. [ ] Member A cannot see admin review pages
3. [ ] Try to access `/admin/review-queue` as Member A
   - [ ] Redirected to unauthorized or home page
4. [ ] Try to access `/admin/submissions/:id/review` as Member A
   - [ ] Redirected to unauthorized

### Admin Review
5. [ ] Admin can access `/admin/review-queue`
6. [ ] Admin can view all submissions
7. [ ] Admin can perform review actions
8. [ ] Try to submit review as non-admin user (member)
   - [ ] Backend should reject with 401/403
9. [ ] Try to verify review as member
   - [ ] Should be prevented

### Cross-Member Access
10. [ ] Member A submits activity
11. [ ] Member B tries to access Member A's submission page
    - [ ] Should see only their own assignment details
    - [ ] Cannot see other member's submissions
12. [ ] Member B cannot see Member A's evidence/progress

**Expected Outcome**: ✅ PASS
- Role-based access control working
- Members can only access own submissions
- Admins can access all submissions
- Frontend routing prevents unauthorized access
- Backend authorization verified (when available)

---

## Test 12: Run Existing Test Suite

**Objective**: Verify no regressions from previous milestones

**Steps**:
1. [ ] Run: `npm run test -- --run`
2. [ ] Result: All tests passing (210/210)
3. [ ] No new errors
4. [ ] No regressions detected

**Expected Outcome**: ✅ PASS
- All 210 tests passing
- No regressions
- M15, M14, M13, etc. features still working

---

## Test 13: Build & Lint Verification

**Objective**: Verify code quality

**Steps**:
1. [ ] Run: `npm run build`
   - [ ] Build succeeds
   - [ ] 0 TypeScript errors
   - [ ] 0 warnings about new code
2. [ ] Run: `npm run lint`
   - [ ] 0 ESLint errors
   - [ ] 0 warnings about new code
3. [ ] Check bundle size:
   - [ ] No significant increase from M15

**Expected Outcome**: ✅ PASS
- Build successful
- No TypeScript errors
- No ESLint errors
- Code quality maintained

---

## Test 14: Cross-Check Implementation vs Documentation

**Objective**: Verify all documented features are implemented

**Checks**:

### Types Implemented
- [x] ReviewStatus includes 'verified'
- [x] AssignmentStatus includes 'submitted', 'verified'
- [x] Assignment has submission_date, review_status, admin_remarks, etc.
- [x] Review has assignment_id, remarks, previous_reviews, etc.

### Routes Implemented
- [x] `/member/activities/:assignmentId/submit`
- [x] `/admin/review-queue`
- [x] `/admin/submissions/:assignmentId/review`

### Services Implemented
- [x] submitActivity()
- [x] getSubmissionsForReview()
- [x] reviewSubmission()
- [x] getAssignmentReviews()
- [x] verifyReview()

### Hooks Implemented
- [x] useSubmitActivity()
- [x] useSubmissionsForReview()
- [x] useReviewSubmission()
- [x] useAssignmentReviews()
- [x] useVerifyReview()

### Components Implemented
- [x] SubmissionPreparation
- [x] SubmissionProgress
- [x] MemberActivitySubmitPage
- [x] AdminReviewQueuePage
- [x] AdminActivityReviewPage

### Features Implemented
- [x] Submission preparation (summary display)
- [x] Activity submission (submit endpoint)
- [x] Submitted read-only state
- [x] Review queue (list, filter, sort, paginate)
- [x] Review details (evidence + history)
- [x] NEEDS_CHANGES action (remarks + deadline)
- [x] Resubmission workflow
- [x] VERIFIED action
- [x] Verified final state
- [x] No REJECTED workflow (as documented)

### UI/UX Implemented
- [x] Status badges (not color-only)
- [x] Confirmation dialogs
- [x] Progress indicators
- [x] Error handling
- [x] Navigation flows

**Expected Outcome**: ✅ PASS
- All documented features implemented
- Implementation matches specification
- No missing features

---

## Summary

### Total Tests: 14
- Initial Submission: ✓
- Read-Only State: ✓
- Review Queue: ✓
- Review Details: ✓
- NEEDS_CHANGES: ✓
- Mandatory Remarks: ✓
- Member Correction: ✓
- Resubmission & History: ✓
- VERIFIED & Final State: ✓
- No REJECTED Workflow: ✓
- Permissions: ✓
- Test Suite: ✓
- Build & Lint: ✓
- Documentation Check: ✓

### Pass Criteria
- All 14 tests pass
- All documented features verified
- No regressions from M15
- Code quality maintained
- Permissions enforced
- User workflows complete

---

## Execution Notes

### Manual Testing
- Tests 1-10 require manual testing
- Tests 11-14 can be automated
- Estimated time: 2-3 hours for full manual test

### Automation (Future)
- Consider adding E2E tests with Cypress/Playwright
- Unit tests for utilities already covered
- Integration tests for hooks recommended

### Environment
- Test on staging environment before production
- Use test accounts (not production data)
- Clear test data after completion

---

**Document Version**: 1.0  
**Created**: August 2, 2026  
**Status**: Ready for QA Testing  
**Confidence**: HIGH
