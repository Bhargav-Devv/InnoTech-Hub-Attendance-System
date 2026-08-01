# Milestone 14 — Quick Start Guide

**Status**: ✅ COMPLETE  
**Build**: ✅ SUCCESS (0 errors)  
**Tests**: ✅ 210/210 PASSING  

---

## What's New

**Milestone 14** adds member-facing features for tracking activity progress and history:

- ✅ My Activities page — Browse assigned activities with filtering/pagination
- ✅ Activity Details page — View progress with timeline
- ✅ Activity Start workflow — Begin assigned work with backend confirmation
- ✅ Progress Updates — Submit progress with validation
- ✅ Activity History page — Complete audit trail
- ✅ Progress Timeline component — Reusable chronological display

---

## Quick Navigation

### New Pages
```
/member/my-activities    → MemberActivitiesPage (Browse activities)
/member/activities/:id   → MemberActivityDetailPage (View details + progress)
/member/history          → MemberActivityHistoryPage (Activity audit trail)
```

### New Components
```
ActivityProgressTimeline  → src/components/activities/ActivityProgressTimeline.tsx
ProgressUpdateForm        → src/components/activities/ProgressUpdateForm.tsx
```

### New Hooks
```
useMemberActivities()     → src/hooks/use-member-activities.ts
useActivityProgress()     → src/hooks/use-activity-progress.ts
useActivityHistory()      → src/hooks/use-activity-history.ts
useStartActivity()        → src/hooks/use-start-activity.ts
useSubmitProgressUpdate() → src/hooks/use-submit-progress-update.ts
```

### Service Extensions
```
activityManagementService.getActivityProgress()
activityManagementService.submitProgressUpdate()
activityManagementService.startActivity()
activityManagementService.getActivityHistory()
```

---

## Feature Overview

### 1. My Activities Page
**Path**: `/member/my-activities`

Browse all assigned activities with:
- Status filtering (pending, accepted, in_progress, completed, declined)
- Pagination (10 items per page)
- Shows: title, category, priority, status, latest update
- Loading/empty/error states

**Component**: `MemberActivitiesPage`

### 2. Activity Details Page
**Path**: `/member/activities/:id`

View full activity details with:
- Activity information and requirements
- Progress timeline (all updates chronologically)
- Evidence submitted
- Review feedback
- Status-based action buttons (Start/Accept/Decline)

**Component**: `MemberActivityDetailPage`

### 3. Activity Start Workflow

Start an assigned activity:
1. Click "Start Activity" button
2. Confirm in dialog
3. Backend validates and transitions status
4. Success message shown
5. UI updates with new permitted actions
6. Unsupported actions (abandon/self-switch) hidden

**Hook**: `useStartActivity()`

### 4. Progress Updates

Submit progress on assigned work:
1. Click "Add Progress Update"
2. Fill form (description, status, hours, notes)
3. Validation checks required fields
4. Submit (duplicate prevention: 5-second throttle)
5. Timeline refreshes with new update
6. Success confirmation shown

**Component**: `ProgressUpdateForm`  
**Hook**: `useSubmitProgressUpdate()`

### 5. Activity History Page
**Path**: `/member/history`

View complete audit trail of activities:
- All member's activities chronologically
- Filter by category and date range
- Pagination (20 items per page)
- Shows: category, type, title, description, timestamp, metadata
- Read-only view

**Component**: `MemberActivityHistoryPage`

### 6. Progress Timeline Component

Reusable component for displaying progress:
- Chronological updates (newest first)
- Timeline visualization with connectors
- Shows: timestamp, description, status, creator
- Evidence display inline
- Loading/empty/error states

**Component**: `ActivityProgressTimeline`

---

## Code Examples

### Using Member Activities Hook
```typescript
import { useMemberActivities } from '@/hooks/use-member-activities'

function MyComponent() {
  const { data: activities, isLoading, error } = useMemberActivities(userId, {
    skip: 0,
    limit: 10,
  })
  
  if (isLoading) return <div>Loading...</div>
  if (error) return <div>Error: {error.message}</div>
  
  return (
    <div>
      {activities.map(activity => (
        <div key={activity.id}>{activity.activity_title}</div>
      ))}
    </div>
  )
}
```

### Using Progress Timeline Component
```typescript
import { ActivityProgressTimeline } from '@/components/activities/ActivityProgressTimeline'

function ActivityDetail() {
  const { data: progress } = useActivityProgress(activityId)
  
  return (
    <ActivityProgressTimeline
      updates={progress?.updates}
      isLoading={isLoading}
      error={error}
      onRefresh={() => refetch()}
    />
  )
}
```

### Starting an Activity
```typescript
import { useStartActivity } from '@/hooks/use-start-activity'

function ActivityActions() {
  const mutation = useStartActivity(assignmentId)
  
  const handleStart = () => {
    mutation.mutate(undefined, {
      onSuccess: () => {
        alert('Activity started successfully!')
      },
      onError: (error) => {
        alert(`Failed: ${error.message}`)
      },
    })
  }
  
  return (
    <button onClick={handleStart} disabled={mutation.isPending}>
      {mutation.isPending ? 'Starting...' : 'Start Activity'}
    </button>
  )
}
```

### Submitting Progress
```typescript
import { useSubmitProgressUpdate } from '@/hooks/use-submit-progress-update'

function ProgressForm() {
  const mutation = useSubmitProgressUpdate(activityId)
  
  const handleSubmit = (payload) => {
    mutation.mutate(payload, {
      onSuccess: () => {
        alert('Progress updated!')
      },
    })
  }
  
  return <ProgressUpdateForm onSuccess={handleSubmit} />
}
```

---

## Testing

### Run All Tests
```bash
npm run test -- --run
```

### Expected Results
```
Test Files  15 passed (15)
Tests       210 passed (210)
```

### Type Checking
```bash
npm run build  # TypeScript check + Vite build
```

### Linting
```bash
npm run lint
```

---

## Architecture Decisions

1. **Extend M13 Patterns** — Reuse service, hook, and component structure
2. **Backend-Driven State** — No client-side prediction; always wait for backend
3. **React Query Caching** — 30s stale time, 5m GC, 2 retries
4. **Type Safety** — Strict mode, no `any` types
5. **Error Handling** — Normalize API errors, show friendly messages
6. **Responsive Design** — Mobile-first, 320px+

---

## API Contract

### Endpoints Used
```
GET    /member/assignments              → List member's activities
GET    /assignments/:id                 → Get assignment details
POST   /assignments/:id/start           → Start an activity
GET    /activities/:id/progress         → Get progress history
POST   /activities/:id/progress         → Submit progress update
GET    /activity/:user_id               → Get activity history
```

### Data Models
```typescript
// Progress update payload
interface ProgressUpdatePayload {
  status: 'in_progress' | 'completed' | 'needs_revision'
  description: string
  evidence_ids?: string[]
  hours_spent?: number
  notes?: string
}

// Activity history item
interface ActivityHistoryItem {
  id: string
  activity_id: string
  activity_title: string
  category: string
  activity_type: string
  title: string
  description: string
  timestamp: string
  metadata?: Record<string, unknown>
}
```

---

## Verification Checklist

✅ Build succeeds (0 TypeScript errors)  
✅ All tests pass (210/210)  
✅ ESLint passes (0 errors)  
✅ No regressions from M13  
✅ Type-safe (no `any` types)  
✅ Loading states work  
✅ Empty states work  
✅ Error states work  
✅ Mobile responsive  
✅ Duplicate submission prevention  
✅ Backend-driven state transitions  
✅ Follows API contract  

---

## Files & Locations

### Pages
- `src/pages/member/MemberActivitiesPage.tsx`
- `src/pages/member/MemberActivityDetailPage.tsx` (extended)
- `src/pages/member/MemberActivityHistoryPage.tsx`

### Components
- `src/components/activities/ActivityProgressTimeline.tsx`
- `src/components/activities/ProgressUpdateForm.tsx`

### Hooks
- `src/hooks/use-member-activities.ts`
- `src/hooks/use-activity-progress.ts`
- `src/hooks/use-activity-history.ts`
- `src/hooks/use-start-activity.ts`
- `src/hooks/use-submit-progress-update.ts`

### Services
- `src/services/activity-management-service.ts` (extended)

### Routes
- `src/routes/AppRoutes.tsx`

---

## Troubleshooting

### Build Fails
```bash
npm run build
# Check error output — should show TypeScript or Vite errors
# Review the error and fix the issue
```

### Tests Fail
```bash
npm run test -- --run
# Check test output for specific failures
# Review test file and implementation
```

### Type Errors
```bash
npm run build  # TypeScript check is part of build
# Check error locations and fix types
```

### Feature Not Working
1. Check browser console for errors
2. Check network tab for API errors
3. Verify backend endpoint is available
4. Check hook data structure matches API response

---

## Performance Notes

- **Stale Time**: 30 seconds (data considered fresh)
- **GC Time**: 5 minutes (data kept in cache)
- **Retries**: 2 automatic retries with exponential backoff
- **Pagination**: 10 items (activities), 20 items (history)
- **Bundle Size**: 554 KB uncompressed, 159 KB gzipped

---

## Support

For more details:
- See `MILESTONE_14_IMPLEMENTATION_COMPLETE.md` for full verification
- See `.kiro/specs/milestone-14-member-activities-progress/` for specification
- See `MILESTONE_13_FINAL_VERIFICATION_SUMMARY.md` for M13 status

---

**Status**: ✅ PRODUCTION READY  
**Last Updated**: August 2, 2026
