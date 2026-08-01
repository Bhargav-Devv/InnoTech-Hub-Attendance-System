/**
 * React Query hook for fetching member's assigned activities.
 * Milestone 14 — Phase 1: Service Layer & Hooks
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query'
import { activityManagementService } from '@/services/activity-management-service'
import type { Assignment } from '@/types/activity'

/**
 * Hook to fetch member's assigned activities with optional filtering.
 *
 * @param userId - User ID of the member
 * @param filters - Optional filters (status, pagination, etc.)
 * @returns React Query result with activities array
 */
export function useMemberActivities(
  userId: string,
  filters?: {
    status?: string[]
    skip?: number
    limit?: number
  },
): UseQueryResult<Assignment[], Error> {
  return useQuery({
    queryKey: ['member-activities', userId, filters],
    queryFn: () => activityManagementService.getMemberAssignments(userId, filters),
    staleTime: 30_000, // 30 seconds
    gcTime: 5 * 60_000, // 5 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30_000),
    enabled: !!userId, // Only run if userId exists
  })
}
