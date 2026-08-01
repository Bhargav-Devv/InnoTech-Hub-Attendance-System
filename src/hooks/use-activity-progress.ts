/**
 * React Query hook for fetching activity progress.
 * Milestone 14 — Phase 1: Service Layer & Hooks
 */

import { useQuery, UseQueryResult } from '@tanstack/react-query'
import { activityManagementService } from '@/services/activity-management-service'
import type { Progress } from '@/types/activity'

/**
 * Hook to fetch progress tracking record for an activity.
 *
 * @param activityId - Activity ID
 * @returns React Query result with progress data
 */
export function useActivityProgress(activityId: string): UseQueryResult<Progress, Error> {
  return useQuery({
    queryKey: ['activity-progress', activityId],
    queryFn: () => activityManagementService.getActivityProgress(activityId),
    staleTime: 30_000, // 30 seconds
    gcTime: 5 * 60_000, // 5 minutes
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30_000),
    enabled: !!activityId, // Only run if activityId exists
  })
}
