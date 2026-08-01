# Exact Deletions - Functions to Remove

**Total**: 7 calculation/business logic functions to delete

---

## File 1: `src/lib/reporting-utils.ts`

### DELETE #1: `calculateAttendanceDuration()`

**Lines to delete** (approximately 7 lines):
```typescript
/**
 * MILESTONE 10: Calculate attendance duration in minutes.
 * Returns minutes between check-in and check-out (or session end if no check-out).
 */
export function calculateAttendanceDuration(checkInTime: string, checkOutTime?: string, sessionEndTime?: string): number {
  const checkIn = new Date(checkInTime).getTime()
  const endTime = checkOutTime ? new Date(checkOutTime).getTime() : (sessionEndTime ? new Date(sessionEndTime).getTime() : new Date().getTime())
  const durationMs = endTime - checkIn
  return Math.round(durationMs / (1000 * 60)) // Convert to minutes
}
```

---

### DELETE #2: `calculateAttendanceRate()`

**Lines to delete** (approximately 6 lines):
```typescript
/**
 * Calculate average attendance rate from participants.
 */
export function calculateAttendanceRate(checked_in: number, total: number): number {
  if (total === 0) return 0
  return checked_in / total
}
```

---

### DELETE #3: `calculateEarlyCheckoutApprovalRate()`

**Lines to delete** (approximately 6 lines):
```typescript
/**
 * MILESTONE 10: Calculate early checkout approval rate.
 */
export function calculateEarlyCheckoutApprovalRate(approved: number, total: number): number {
  if (total === 0) return 0
  return approved / total
}
```

---

## File 2: `src/lib/monitoring-utils.ts`

### DELETE #4: `calculateEventProgress()`

**Lines to delete** (approximately 8 lines):
```typescript
/**
 * Calculate event progress percentage based on elapsed/expected time.
 */
export function calculateEventProgress(
  elapsed: number,
  expected?: number
): number {
  if (!expected || expected === 0) return 0
  return Math.min((elapsed / expected) * 100, 100)
}
```

---

### DELETE #5: `needsImmediateAction()`

**Lines to delete** (approximately 10 lines):
```typescript
/**
 * Check if participant needs immediate action.
 */
export function needsImmediateAction(presence: ParticipantPresence & { warning_level?: string; status?: string }): boolean {
  return (
    presence.warning_level === 'extended_absence' ||
    presence.status === 'left' ||
    presence.warning_level === 'away_warning'
  )
}
```

---

### DELETE #6: `getMonitoringHealthStatus()`

**Lines to delete** (approximately 12 lines):
```typescript
/**
 * Get monitoring health status.
 */
export function getMonitoringHealthStatus(
  monitoring: EventMonitoring & { monitoring_alerts?: string[]; absent_count?: number }
): 'healthy' | 'warning' | 'critical' {
  if (monitoring.monitoring_alerts && monitoring.monitoring_alerts.length > 0) {
    return 'critical'
  }
  if (monitoring.absent_count && monitoring.absent_count > monitoring.total_participants * 0.3) {
    return 'warning'
  }
  return 'healthy'
}
```

---

## File 3: `src/lib/attendance-utils.ts`

### DELETE #7: `isEarlyCheckout()`

**Lines to delete** (approximately 6 lines):
```typescript
/**
 * MILESTONE 10: Check if member checked out early.
 * Returns true if checkout_time is before session_end_time
 */
export function isEarlyCheckout(checkOutTime: string, sessionEndTime: string): boolean {
  return new Date(checkOutTime).getTime() < new Date(sessionEndTime).getTime()
}
```

---

## File 4: `src/lib/reporting-utils.test.ts`

### DELETE: MILESTONE 10 Tests (3 tests)

**Remove test suite** (approximately 15 lines):
```typescript
  describe('MILESTONE 10: Attendance duration', () => {
    it('should calculate attendance duration in minutes', () => {
      const checkIn = '2026-07-28T14:00:00Z'
      const checkOut = '2026-07-28T15:30:00Z'
      const duration = calculateAttendanceDuration(checkIn, checkOut)
      expect(duration).toBe(90)
    })

    it('should use session end time if no check-out', () => {
      const checkIn = '2026-07-28T14:00:00Z'
      const sessionEnd = '2026-07-28T16:00:00Z'
      const duration = calculateAttendanceDuration(checkIn, undefined, sessionEnd)
      expect(duration).toBe(120)
    })

    it('should format attendance duration', () => {
      expect(formatAttendanceDuration(30)).toBe('30m')
      expect(formatAttendanceDuration(90)).toBe('1h 30m')
      expect(formatAttendanceDuration(120)).toBe('2h')
    })
  })
```

### DELETE: MILESTONE 10 Early Checkout Tests (4 tests)

**Remove test suite** (approximately 20 lines):
```typescript
  describe('MILESTONE 10: Early checkout', () => {
    it('should detect early checkout', () => {
      const checkOut = '2026-07-28T15:30:00Z'
      const sessionEnd = '2026-07-28T16:00:00Z'
      expect(isEarlyCheckout(checkOut, sessionEnd)).toBe(true)
    })

    it('should detect non-early checkout', () => {
      const checkOut = '2026-07-28T16:00:00Z'
      const sessionEnd = '2026-07-28T16:00:00Z'
      expect(isEarlyCheckout(checkOut, sessionEnd)).toBe(false)
    })

    it('should get early checkout status label', () => {
      expect(getEarlyCheckoutStatusLabel('pending')).toBe('Awaiting Approval')
      expect(getEarlyCheckoutStatusLabel('approved')).toBe('Approved')
      expect(getEarlyCheckoutStatusLabel('rejected')).toBe('Rejected')
      expect(getEarlyCheckoutStatusLabel()).toBe('N/A')
    })

    it('should calculate early checkout approval rate', () => {
      expect(calculateEarlyCheckoutApprovalRate(8, 10)).toBe(0.8)
      expect(calculateEarlyCheckoutApprovalRate(0, 10)).toBe(0)
      expect(calculateEarlyCheckoutApprovalRate(5, 0)).toBe(0)
    })
  })
```

---

## File 5: `src/lib/monitoring-utils.test.ts`

### DELETE: Tests for removed functions

**These tests reference deleted functions**:
- Remove any test calling `calculateEventProgress()`
- Remove any test calling `needsImmediateAction()`
- Remove any test calling `getMonitoringHealthStatus()`

**Estimated**: 10-15 tests to remove

---

## Also Need to Remove: Imports

### From `src/lib/monitoring-utils.ts` imports:

**Remove these imports** (if added for deleted functions):
```typescript
import type {
  ParticipantPresence,
  EventMonitoring,
} from '@/types/monitoring'
```

**Keep other imports like**:
```typescript
import type { PresenceState, TimelineEventType, PresenceHistory } from '@/types/monitoring'
```

---

## Summary of Deletions

| Category | Count | Lines |
|----------|-------|-------|
| Functions to delete | 7 | ~55 |
| Tests to delete | 18 | ~85 |
| Comments to delete | 7 | ~15 |
| **Total lines removed** | | **~155** |

---

## Verification After Deletion

**Run these commands** to verify the revert worked:

```bash
# Check build
npm run build

# Check linting
npm run lint

# Check tests
npm test -- --run
```

**Expected results**:
- ✅ Build: Success
- ✅ Lint: 0 errors
- ✅ Tests: 269 passing (down from 287)

---

## Can This Be Undone?

✅ **Yes** - Git keeps history
- All deleted code is in git history
- Can restore with `git checkout` if needed
- Consider committing before deletion for easy rollback

---

**Ready to delete these 7 functions and 18 tests?**

Say: "Proceed with deletion" and I'll make all changes.

