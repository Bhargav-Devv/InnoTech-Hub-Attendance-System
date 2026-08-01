/**
 * Member Assignment Hooks — Phase 3 Milestone 13
 *
 * TanStack Query hooks for member-specific assignment operations.
 * Re-exports from use-activity-management and provides member-specific mutations.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  useMemberAssignments as useActivityMemberAssignments,
  useMemberAssignment as useActivityMemberAssignment,
} from './use-activity-management'
import { useAuth } from './use-auth'
import { activityManagementService } from '@/services/activity-management-service'
import { normalizeApiError } from '@/lib/api'
import { logger } from '@/lib/logger'

// Re-export member assignment query hooks
export { useCheckAssignmentConflicts } from './use-activity-management'

// Query key factory for member assignments
const memberKeys = {
  all: ['member-assignments'] as const,
  detail: (assignmentId: string) => [...memberKeys.all, 'detail', assignmentId] as const,
  evidence: (assignmentId: string) => [...memberKeys.all, 'evidence', assignmentId] as const,
}

// ============================================================================
// WRAPPED QUERY HOOKS (with default current user)
// ============================================================================

/**
 * Fetch current member's assignments.
 * Uses current authenticated user ID automatically.
 */
export function useMemberAssignments(
  filters?: { status?: string[]; skip?: number; limit?: number },
  options?: { enabled?: boolean },
) {
  // Get current user from auth context
  const auth = useAuth()
  const userId = auth.user?.id

  return useActivityMemberAssignments(userId, filters, options)
}

/**
 * Fetch a single assignment detail from member perspective.
 */
export function useMemberAssignment(
  assignmentId: string | undefined,
  options?: { enabled?: boolean },
) {
  return useActivityMemberAssignment(assignmentId, options)
}

/**
 * Member accepts an assignment (no ID parameter needed).
 */
export function useAcceptAssignment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (assignmentId: string) =>
      activityManagementService.memberAcceptAssignment(assignmentId),
    onSuccess: (updatedAssignment, assignmentId) => {
      queryClient.setQueryData(memberKeys.detail(assignmentId), updatedAssignment)
      queryClient.invalidateQueries({ queryKey: memberKeys.all })
    },
    onError: (error) => {
      logger.error('Failed to accept assignment:', normalizeApiError(error))
    },
  })
}

/**
 * Member declines an assignment (no ID parameter needed).
 */
export function useDeclineAssignment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (assignmentId: string) =>
      activityManagementService.memberDeclineAssignment(assignmentId),
    onSuccess: (updatedAssignment, assignmentId) => {
      queryClient.setQueryData(memberKeys.detail(assignmentId), updatedAssignment)
      queryClient.invalidateQueries({ queryKey: memberKeys.all })
    },
    onError: (error) => {
      logger.error('Failed to decline assignment:', normalizeApiError(error))
    },
  })
}

// ============================================================================
// MEMBER-SPECIFIC MUTATIONS
// ============================================================================

/**
 * Submit evidence for an assignment.
 * Allows members to upload files proving work completion.
 */
export function useSubmitEvidence() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      assignmentId,
      evidence,
    }: {
      assignmentId: string
      evidence: FormData
    }) => {
      // Extract activity_id from assignment to use submitEvidence
      // In real implementation, this would require fetching the assignment first
      // For now, we'll use a placeholder - the actual implementation should be
      // in the service layer or we need getAssignment first
      return activityManagementService.submitEvidence(assignmentId, evidence)
    },
    onSuccess: (_result, { assignmentId }) => {
      // Invalidate assignment detail to refetch with updated evidence
      queryClient.invalidateQueries({
        queryKey: memberKeys.detail(assignmentId),
      })
      // Invalidate evidence list for the assignment
      queryClient.invalidateQueries({
        queryKey: memberKeys.evidence(assignmentId),
      })
    },
    onError: (error) => {
      logger.error('Failed to submit evidence:', normalizeApiError(error))
    },
  })
}

