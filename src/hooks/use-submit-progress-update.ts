/**
 * React Query mutation hook for submitting progress updates.
 * Milestone 14 — Phase 1: Service Layer & Hooks
 */

import { useMutation, useQueryClient, UseMutationResult } from '@tanstack/react-query'
import { activityManagementService } from '@/services/activity-management-service'
import { logger } from '@/lib/logger'
import type { Progress } from '@/types/activity'

export interface ProgressUpdatePayload {
  status: 'in_progress' | 'completed' | 'needs_revision'
  description: string
  evidence_ids?: string[]
  hours_spent?: number
  notes?: string
}

/**
 * Hook to submit a progress update on an assigned activity.
 *
 * @param activityId - Activity ID
 * @returns React Query mutation result
 */
export function useSubmitProgressUpdate(
  activityId: string,
): UseMutationResult<Progress, Error, ProgressUpdatePayload, unknown> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: ProgressUpdatePayload) =>
      activityManagementService.submitProgressUpdate(activityId, payload),
    onSuccess: () => {
      // Invalidate progress query to refetch with new update
      queryClient.invalidateQueries({
        queryKey: ['activity-progress', activityId],
      })
      // Also invalidate member activities (latest update field)
      queryClient.invalidateQueries({
        queryKey: ['member-activities'],
      })
    },
    onError: (error) => {
      // Error handling - component will show error message
      logger.error('Failed to submit progress update:', error)
    },
  })
}

