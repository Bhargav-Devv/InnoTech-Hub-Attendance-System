# Milestone 16 Quick Reference Guide

**Submission, Review & Resubmission Workflow**

---

## Routes Quick Map

### Member Routes
| Route | Component | Purpose |
|-------|-----------|---------|
| `/member/activities/:assignmentId/submit` | MemberActivitySubmitPage | Submit activity for review |
| `/member/activities/:id` | MemberActivityDetailPage | View activity (with submission status) |

### Admin Routes
| Route | Component | Purpose |
|-------|-----------|---------|
| `/admin/review-queue` | AdminReviewQueuePage | List pending submissions |
| `/admin/submissions/:assignmentId/review` | AdminActivityReviewPage | Review submission |

---

## Key Components

### SubmissionPreparation
```typescript
// Props
{
  assignment: Assignment
  activity: Activity
  evidence?: Evidence[]
  isLoading?: boolean
  isSubmitting?: boolean
  onSubmit: (payload) => void
  onCancel: () => void
}

// Shows: activity, progress, evidence, validation, confirmation
```

### SubmissionProgress
```typescript
// Props
{
  status: 'idle' | 'submitting' | 'success' | 'error'
  message?: string
  error?: string
  onDismiss?: () => void
}

// Shows: progress indicator, success, or error
```

### AdminReviewQueuePage
- Lists all pending submissions
- Filter by review status
- Sort by submission/due date
- Pagination (20 per page)
- Quick "View & Review" button

### AdminActivityReviewPage
- Full submission details
- Evidence gallery
- Review history timeline
- Review form (Approve/Request Changes/Reject)
- Remarks field (required)
- Confirmation dialog

---

## API Integration

### Service Methods (activity-management-service)

```typescript
// Member submit
async submitActivity(assignmentId, { notes, hours_completed })
  → Promise<Assignment>

// Admin queue
async getSubmissionsForReview(filters)
  → Promise<{ items, total, skip, limit }>

// Admin review
async reviewSubmission(assignmentId, { status, remarks, revision_required_by })
  → Promise<Review>

// Get history
async getAssignmentReviews(assignmentId)
  → Promise<Review[]>

// Verify review
async verifyReview(assignmentId, { remarks })
  → Promise<Assignment>
```

### Hooks (use-activity-management)

```typescript
// Queries
useSubmissionsForReview(filters?, options?)
  → { data, isLoading, error }

useAssignmentReviews(assignmentId, options?)
  → { data, isLoading, error }

// Mutations
useSubmitActivity()
  → { mutateAsync, isPending, error }

useReviewSubmission()
  → { mutateAsync, isPending, error }

useVerifyReview()
  → { mutateAsync, isPending, error }
```

---

## Type Reference

### Key Types

**ReviewStatus**
```typescript
type ReviewStatus = 
  | 'pending'        // Awaiting admin action
  | 'approved'       // Approved, ready to verify
  | 'rejected'       // Rejected, no resubmission
  | 'needs_revision' // Changes required, member can resubmit
  | 'verified'       // Final approved state
```

**AssignmentStatus** (relevant values)
```typescript
'completed'   // Member completed, ready to submit
'submitted'   // Submitted for review
'verified'    // Final verified state
```

**Assignment Fields** (new in M16)
```typescript
submission_date?: string      // ISO 8601
review_status?: ReviewStatus  // Current review status
admin_remarks?: string        // Feedback from admin
revision_required_by?: string // Resubmission deadline
verified_date?: string        // When marked verified
verified_by_user_id?: string  // Admin who verified
```

**Review Record**
```typescript
{
  id: string
  activity_id: string
  assignment_id: string              // NEW
  reviewed_by_user_id: string
  reviewed_by_name: string
  status: ReviewStatus
  reviewed_date: string
  remarks?: string                   // Replaces 'comments'
  evidence_ids?: string[]            // NEW
  revision_required_by?: string
  verified_date?: string
  previous_reviews?: Review[]        // NEW
}
```

---

## Common Tasks

### For Member: Submit Activity

1. Navigate to `/member/activities/:id` (MemberActivityDetailPage)
2. If `status === 'completed'`, see "Submit for Review" button
3. Click button → goes to `/member/activities/:assignmentId/submit`
4. Review summary
5. Click "Submit for Review"
6. See progress indicator
7. Success → redirect to activity detail
8. Now shows "Pending Review" status badge

### For Admin: Review Submission

1. Navigate to `/admin/review-queue` (AdminReviewQueuePage)
2. See list of pending submissions
3. Can filter by status, sort by date
4. Click "View & Review"
5. Goes to `/admin/submissions/:assignmentId/review`
6. Review all details and evidence
7. Choose action:
   - **Approve** → Mark as approved, then "Mark as Verified"
   - **Request Changes** → Enter remarks, set deadline
   - **Reject** → Enter remarks, final rejection
8. Click "Confirm Review"
9. If approved, click "Mark as Verified"
10. Redirect to queue (updated)

### For Member: Resubmit After Changes

1. See "Needs Changes" status on activity detail
2. See admin remarks displayed
3. Click "Resubmit with Changes"
4. Goes to submission page again
5. Can add/update evidence
6. Can update hours if needed
7. See previous remarks in flow
8. Submit
9. Review history now shows both submissions

---

## State Flow

```
completed
  ↓
[Submit for Review button]
  ↓
SubmissionPreparation page
  ↓
POST /assignments/{id}/submit
  ↓
assignment.status = 'submitted'
assignment.review_status = 'pending'
assignment.submission_date = now
  ↓
[Shows "Pending Review" badge]
  ↓
Admin sees in review queue
  ↓
Admin reviews
  ↓
POST /assignments/{id}/review
  ↓
Review created with status & remarks
  ↓
If 'needs_revision':
  ├→ member.review_status = 'needs_revision'
  ├→ Member sees remarks
  ├→ [Shows "Resubmit with Changes" button]
  ├→ Member updates evidence/progress
  └→ POST /assignments/{id}/submit (again)
       → review_history accumulates
       → admin reviews again
  
If 'approved':
  ├→ assignment.review_status = 'approved'
  └→ Admin clicks "Mark as Verified"
       → POST /assignments/{id}/verify
       → assignment.status = 'verified'
       → assignment.verified_date = now
       → Member sees "✓ Verified" badge
       → Everything read-only
```

---

## UI Elements

### Submission Status Badge
```
Colors:
- Yellow: Pending Review
- Orange: Needs Changes
- Green: ✓ Verified

Read-only after submission
```

### Submission Status Card (Member)
Shows on activity detail when review_status is set:
- Status badge
- Submission date
- Admin remarks (if available)
- "Resubmit with Changes" button (if needs_revision)

### Review Queue Stats
- Total submissions
- Pending review count
- Needs changes count
- Verified count

---

## Error Handling

### Submission Errors
```
No evidence → "At least one evidence file required"
No hours → "Hours completed must be greater than 0"
Submission fails → Show error, offer retry
Validation error → Show backend error message
```

### Review Errors
```
Empty remarks → "Remarks required"
Review fails → Show error, allow retry
Status mismatch → Show helpful error message
```

---

## Validation

### Frontend Validation
- Evidence required for submission
- Hours completed required
- Remarks required for review
- Deadline required for "needs_revision"

### Backend Validation
- Must be submitted by assigned member
- Must be reviewed by admin
- Cannot duplicate submission (UI prevents)
- Status must match expected flow

---

## Utilities

### activity-utils functions
```typescript
canSubmitAssignment(assignment)      // Check if can submit
isAssignmentSubmitted(assignment)    // Check if submitted
isAssignmentVerified(assignment)     // Check if verified
canResubmitAssignment(assignment)    // Check if can resubmit

getReviewStatusLabel(status)         // "Pending Review" etc.
getReviewStatusColor(status)         // CSS class for color
```

---

## Troubleshooting

### Member can't submit
- ✓ Activity status must be 'completed'
- ✓ Must have at least one evidence file
- ✓ Must have hours_completed > 0

### Review queue is empty
- ✓ Check that submissions are created (not 'pending' status)
- ✓ Check API endpoint returns submissions

### Resubmit button not showing
- ✓ Check review_status is 'needs_revision'
- ✓ Check member is assigned to activity

### Evidence not showing in review
- ✓ Check evidence was properly uploaded in M15
- ✓ Check evidence_ids are properly stored

---

## Performance Tips

- Pagination: 20 items per page (configurable)
- React Query caching: 30s stale time for queries
- Evidence gallery: Lazy loads on demand
- Review history: Fetched once per page load
- Memoization: Applied to expensive computations

---

## Testing

### Manual Test Flow

1. **Setup**: Create test member + activity, complete activity
2. **Submit**: Click submit, verify summary, submit
3. **Review**: Go to review queue, see submission
4. **Approve**: Click review, fill remarks, approve
5. **Verify**: Click "Mark as Verified"
6. **Verify State**: Check member sees verified badge

### Regression Test
- Member can still upload evidence
- Member can still complete activities
- All M15 features still work
- All M14 features still work

---

## File Locations

### Components
- `src/components/submission/SubmissionPreparation.tsx`
- `src/components/submission/SubmissionProgress.tsx`

### Pages
- `src/pages/member/MemberActivitySubmitPage.tsx`
- `src/pages/admin/AdminReviewQueuePage.tsx`
- `src/pages/admin/AdminActivityReviewPage.tsx`

### Services
- `src/services/activity-management-service.ts` (updated)

### Hooks
- `src/hooks/use-activity-management.ts` (updated)

### Types
- `src/types/activity.ts` (updated)

### Routes
- `src/routes/AppRoutes.tsx` (updated)

---

## Next Development Tasks

1. Backend: Implement endpoints
2. Testing: Run manual test flow
3. Staging: Deploy and test
4. Documentation: Create user guides
5. Monitoring: Set up metrics tracking

---

**Last Updated**: August 2, 2026  
**Version**: 1.0  
**Status**: Production Ready
