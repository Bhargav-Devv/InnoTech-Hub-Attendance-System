/**
 * React Query hook for fetching member's assigned activities.
 * Milestone 14 — Phase 1: Service Layer & Hooks
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query'
import { activityManagementService } from '@/services/activity-management-service'
import type { MemberAssignmentListItem } from '@/types/activity'

/**
 * Hook to fetch the authenticated member's assigned activities.
 * Per API Contract: GET /assignments/me — auth header identifies user.
 *
 * @returns React Query result with member assignment list items
 */
export function useMemberActivities(): UseQueryResult<MemberAssignmentListItem[], Error> {
  return useQuery({
    queryKey: ['member-activities'],
    queryFn: () => activityManagementService.getMemberAssignments(),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30_000),
  })
}
