/**
 * Activity Management Hooks — Phase 3 Milestone 12
 *
 * TanStack Query hooks for activity management endpoints.
 * Provides query and mutation hooks for all activity operations.
 *
 * Query hooks: useActivityList, useActivity, useActivityAssignments, etc.
 * Mutation hooks: useCreateActivity, useUpdateActivity, usePublishActivity, etc.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { activityManagementService } from '@/services/activity-management-service'
import type {
  CreateActivityRequest,
  UpdateActivityRequest,
  PublishActivityRequest,
  ArchiveActivityRequest,
  CancelActivityRequest,
  ActivityFilters,
  ReviewStatus,
} from '@/types/activity'
import { normalizeApiError } from '@/lib/api'
import { logger } from '@/lib/logger'

// ============================================================================
// QUERY KEY FACTORY (for cache management)
// ============================================================================

const activityKeys = {
  all: ['activities'] as const,
  lists: () => [...activityKeys.all, 'list'] as const,
  list: (filters?: ActivityFilters) => [...activityKeys.lists(), filters] as const,
  details: () => [...activityKeys.all, 'detail'] as const,
  detail: (id: string) => [...activityKeys.details(), id] as const,
  assignments: () => [...activityKeys.all, 'assignments'] as const,
  assignment: (activityId: string) => [...activityKeys.assignments(), activityId] as const,
  progress: () => [...activityKeys.all, 'progress'] as const,
  progressDetail: (activityId: string) => [...activityKeys.progress(), activityId] as const,
  evidence: () => [...activityKeys.all, 'evidence'] as const,
  evidenceDetail: (activityId: string) => [...activityKeys.evidence(), activityId] as const,
  reviews: () => [...activityKeys.all, 'reviews'] as const,
  reviewsDetail: (activityId: string) => [...activityKeys.reviews(), activityId] as const,
  templates: ['activity-templates'] as const,
  templatesList: () => [...activityKeys.templates, 'list'] as const,
  templatesDetail: () => [...activityKeys.templates, 'detail'] as const,
  template: (id: string) => [...activityKeys.templatesDetail(), id] as const,
}

// ============================================================================
// QUERY HOOK FACTORY (for member assignment queries - Milestone 13)
// ============================================================================

const memberKeys = {
  all: ['member-assignments'] as const,
  lists: () => [...memberKeys.all, 'list'] as const,
  list: (userId: string, filters?: { status?: string[]; skip?: number; limit?: number }) =>
    [...memberKeys.lists(), userId, filters] as const,
  details: () => [...memberKeys.all, 'detail'] as const,
  detail: (assignmentId: string) => [...memberKeys.details(), assignmentId] as const,
  conflicts: () => [...memberKeys.all, 'conflicts'] as const,
  conflict: (activityId: string, userId: string) =>
    [...memberKeys.conflicts(), activityId, userId] as const,
}

// ============================================================================
// QUERY HOOKS (Read operations) — Milestone 13
// ============================================================================

/**
 * Fetch a member's assignments with optional filters.
 */
export function useMemberAssignments(
  userId: string | undefined,
  filters?: { status?: string[]; skip?: number; limit?: number },
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: memberKeys.list(userId || '', filters),
    queryFn: () => activityManagementService.getMemberAssignments(userId!, filters),
    enabled: !!userId && (options?.enabled !== false),
    staleTime: 30000,
    gcTime: 300000,
  })
}

/**
 * Fetch a single assignment detail (member perspective).
 */
export function useMemberAssignment(
  assignmentId: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: memberKeys.detail(assignmentId || ''),
    queryFn: () => activityManagementService.getAssignmentDetail(assignmentId!),
    enabled: !!assignmentId && (options?.enabled !== false),
    staleTime: 30000,
    gcTime: 300000,
  })
}

/**
 * Check for conflicts before assigning a member to an activity.
 * 
 * @deprecated This hook uses an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support GET /activities/{activityId}/conflicts.
 * Assignment validation should be handled by the backend when creating assignments.
 */
export function useCheckAssignmentConflicts(
  activityId: string | undefined,
  userId: string | undefined,
  options?: { enabled?: boolean },
) {
  logger.warn('useCheckAssignmentConflicts is deprecated - not in API Contract. Backend handles conflict validation.')
  return useQuery({
    queryKey: memberKeys.conflict(activityId || '', userId || ''),
    queryFn: () =>
      activityManagementService.getAssignmentConflicts(activityId!, userId!),
    enabled: !!activityId && !!userId && (options?.enabled !== false),
    staleTime: 10000,
    gcTime: 60000,
  })
}


/**
 * Fetch paginated list of activities with optional filtering.
 */
export function useActivityList(
  filters?: ActivityFilters,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: activityKeys.list(filters),
    queryFn: () => activityManagementService.listActivities(filters),
    staleTime: 30000, // 30 seconds
    gcTime: 300000, // 5 minutes
    ...options,
  })
}

/**
 * Fetch a single activity with all related data.
 */
export function useActivity(
  activityId: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: activityKeys.detail(activityId || ''),
    queryFn: () => activityManagementService.getActivity(activityId!),
    enabled: !!activityId && (options?.enabled !== false),
    staleTime: 30000,
    gcTime: 300000,
  })
}

/**
 * Fetch assignments for a specific activity.
 */
export function useActivityAssignments(activityId: string | undefined) {
  return useQuery({
    queryKey: activityKeys.assignment(activityId || ''),
    queryFn: () => activityManagementService.getActivityAssignments(activityId!),
    enabled: !!activityId,
    staleTime: 30000,
    gcTime: 300000,
  })
}

/**
 * Members the backend deems eligible to assign to an activity.
 * Fetched on demand (e.g. only when the assignment dialog opens).
 * 
 * @deprecated This hook uses an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support GET /activities/{activityId}/eligible-volunteers.
 * Use member list queries with frontend filtering for assignment candidate selection.
 */
export function useEligibleVolunteers(activityId: string | undefined, enabled = true) {
  logger.warn('useEligibleVolunteers is deprecated - not in API Contract. Use member list queries instead.')
  return useQuery({
    queryKey: ['activities', 'eligible-volunteers', activityId],
    queryFn: () => activityManagementService.getEligibleVolunteers(activityId!),
    enabled: !!activityId && enabled,
    staleTime: 30000,
  })
}

/**
 * Fetch progress tracking for an activity.
 */
export function useActivityProgress(activityId: string | undefined) {
  return useQuery({
    queryKey: activityKeys.progressDetail(activityId || ''),
    queryFn: () => activityManagementService.getActivityProgress(activityId!),
    enabled: !!activityId,
    staleTime: 30000,
    gcTime: 300000,
  })
}

/**
 * Fetch evidence submissions for an activity.
 */
export function useActivityEvidence(activityId: string | undefined) {
  return useQuery({
    queryKey: activityKeys.evidenceDetail(activityId || ''),
    queryFn: () => activityManagementService.getActivityEvidence(activityId!),
    enabled: !!activityId,
    staleTime: 30000,
    gcTime: 300000,
  })
}

/**
 * Fetch all pending submissions for admin review.
 */
export function useSubmissionsForReview(
  filters?: {
    skip?: number
    limit?: number
    status?: ReviewStatus[]
    sort_by?: 'submission_date' | 'due_date'
    sort_order?: 'asc' | 'desc'
  },
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['admin-submissions', filters],
    queryFn: () => activityManagementService.getSubmissionsForReview(filters),
    enabled: options?.enabled !== false,
    staleTime: 30000,
    gcTime: 300000,
  })
}

/**
 * Fetch review history for an assignment.
 */
export function useAssignmentReviews(
  assignmentId: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['assignment-reviews', assignmentId],
    queryFn: () => activityManagementService.getAssignmentReviews(assignmentId!),
    enabled: !!assignmentId && (options?.enabled !== false),
    staleTime: 30000,
    gcTime: 300000,
  })
}

/**
 * Fetch all activity templates.
 * Returns items array for backward compatibility.
 */
export function useActivityTemplates(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: activityKeys.templatesList(),
    queryFn: async () => {
      const response = await activityManagementService.listTemplates()
      return response.items // Extract items for backward compatibility
    },
    staleTime: 300000, // 5 minutes
    gcTime: 600000, // 10 minutes
    ...options,
  })
}

/**
 * Fetch a single activity template.
 */
export function useActivityTemplate(
  templateId: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: activityKeys.template(templateId || ''),
    queryFn: () => activityManagementService.getTemplate(templateId!),
    enabled: !!templateId && (options?.enabled !== false),
    staleTime: 300000,
    gcTime: 600000,
    ...options,
  })
}

// ============================================================================
// MUTATION HOOKS (Write operations)
// ============================================================================

/**
 * Create a new activity.
 */
export function useCreateActivity() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CreateActivityRequest) => activityManagementService.createActivity(request),
    onSuccess: (newActivity) => {
      // Invalidate lists to refetch
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() })
      // Add to cache
      queryClient.setQueryData(activityKeys.detail(newActivity.id), newActivity)
    },
    onError: (error) => {
      logger.error('Failed to create activity:', normalizeApiError(error))
    },
  })
}

/**
 * Update an existing activity.
 */
export function useUpdateActivity(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: UpdateActivityRequest) =>
      activityManagementService.updateActivity(activityId, request),
    onSuccess: (updatedActivity) => {
      // Update cache
      queryClient.setQueryData(activityKeys.detail(activityId), updatedActivity)
      // Invalidate lists
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to update activity:', normalizeApiError(error))
    },
  })
}

/**
 * Delete an activity.
 * 
 * @deprecated This hook uses an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support DELETE /activities/{id}.
 * Use archive (useArchiveActivity) or cancel (useCancelActivity) functionality instead.
 */
export function useDeleteActivity() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (activityId: string) => {
      logger.warn('useDeleteActivity is deprecated - not in API Contract. Use useArchiveActivity or useCancelActivity instead.')
      return activityManagementService.deleteActivity(activityId)
    },
    onSuccess: () => {
      // Invalidate lists to refetch
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to delete activity:', normalizeApiError(error))
    },
  })
}

/**
 * Publish an activity (draft → published).
 */
export function usePublishActivity(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request?: PublishActivityRequest | undefined) =>
      activityManagementService.publishActivity(activityId, request),
    onSuccess: (updatedActivity) => {
      queryClient.setQueryData(activityKeys.detail(activityId), updatedActivity)
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to publish activity:', normalizeApiError(error))
    },
  })
}

/**
 * Cancel an activity.
 */
export function useCancelActivity(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CancelActivityRequest) =>
      activityManagementService.cancelActivity(activityId, request),
    onSuccess: (updatedActivity) => {
      queryClient.setQueryData(activityKeys.detail(activityId), updatedActivity)
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to cancel activity:', normalizeApiError(error))
    },
  })
}

/**
 * Archive an activity.
 */
export function useArchiveActivity(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request?: ArchiveActivityRequest | undefined) =>
      activityManagementService.archiveActivity(activityId, request),
    onSuccess: (updatedActivity) => {
      queryClient.setQueryData(activityKeys.detail(activityId), updatedActivity)
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to archive activity:', normalizeApiError(error))
    },
  })
}

/**
 * Assign a volunteer to an activity.
 */
export function useAssignVolunteer(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: {
      user_id: string
      start_date?: string
      notes?: string
      hours_estimated?: number
    }) => activityManagementService.assignVolunteer(activityId, payload),
    onSuccess: () => {
      // Refetch assignments and activity detail
      queryClient.invalidateQueries({ queryKey: activityKeys.assignment(activityId) })
      queryClient.invalidateQueries({ queryKey: activityKeys.detail(activityId) })
    },
    onError: (error) => {
      logger.error('Failed to assign volunteer:', normalizeApiError(error))
    },
  })
}

/**
 * Update an assignment.
 * Note: Service method updated to use flat path /assignments/{assignmentId} per API Contract.
 */
export function useUpdateAssignment(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      assignmentId,
      payload,
    }: {
      assignmentId: string
      payload: {
        status?: string
        hours_completed?: number
        notes?: string
      }
    }) => activityManagementService.updateAssignment(assignmentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.assignment(activityId) })
    },
    onError: (error) => {
      logger.error('Failed to update assignment:', normalizeApiError(error))
    },
  })
}

/**
 * Update activity progress.
 */
export function useUpdateProgress(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: {
      status?: string
      percent_complete?: number
      notes?: string
      milestone_completions?: Array<{
        milestone_name: string
        notes?: string
      }>
    }) => activityManagementService.updateProgress(activityId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.progressDetail(activityId) })
      queryClient.invalidateQueries({ queryKey: activityKeys.detail(activityId) })
    },
    onError: (error) => {
      logger.error('Failed to update progress:', normalizeApiError(error))
    },
  })
}

/**
 * Submit evidence for an activity.
 */
export function useSubmitEvidence(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (formData: FormData) => activityManagementService.submitEvidence(activityId, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.evidenceDetail(activityId) })
      queryClient.invalidateQueries({ queryKey: activityKeys.detail(activityId) })
    },
    onError: (error) => {
      logger.error('Failed to submit evidence:', normalizeApiError(error))
    },
  })
}

/**
 * Delete evidence.
 */
export function useDeleteEvidence(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (evidenceId: string) =>
      activityManagementService.deleteEvidence(activityId, evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.evidenceDetail(activityId) })
    },
    onError: (error) => {
      logger.error('Failed to delete evidence:', normalizeApiError(error))
    },
  })
}

/**
 * Submit a review (approve/reject evidence or activity).
 */
export function useSubmitReview(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: {
      status: 'approved' | 'rejected' | 'needs_revision'
      evidence_id?: string
      comments?: string
      revision_required_by?: string
    }) => activityManagementService.submitReview(activityId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.reviewsDetail(activityId) })
      queryClient.invalidateQueries({ queryKey: activityKeys.detail(activityId) })
    },
    onError: (error) => {
      logger.error('Failed to submit review:', normalizeApiError(error))
    },
  })
}

// ============================================================================
// SUBMISSION MUTATIONS (Milestone 16)
// ============================================================================

/**
 * Member submits completed activity for review.
 */
export function useSubmitActivity() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      assignmentId,
      payload,
    }: {
      assignmentId: string
      payload: {
        notes?: string
        hours_completed?: number
      }
    }) => activityManagementService.submitActivity(assignmentId, payload),
    onSuccess: (updatedAssignment) => {
      // Invalidate member assignments
      queryClient.invalidateQueries({ queryKey: memberKeys.all })
      // Invalidate assignment detail
      queryClient.invalidateQueries({
        queryKey: memberKeys.detail(updatedAssignment.id),
      })
    },
    onError: (error) => {
      logger.error('Failed to submit activity:', normalizeApiError(error))
    },
  })
}

/**
 * Admin reviews member submission.
 */
export function useReviewSubmission() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      assignmentId,
      payload,
    }: {
      assignmentId: string
      // Only 'needs_revision' is a valid review outcome from the frontend.
      // There is deliberately no REJECTED workflow (see Milestone 16), and
      // verification is a separate action (useVerifyReview).
      payload: {
        status: 'needs_revision'
        remarks: string
        revision_required_by?: string
      }
    }) => activityManagementService.reviewSubmission(assignmentId, payload),
    onSuccess: () => {
      // Invalidate submissions list
      queryClient.invalidateQueries({ queryKey: ['admin-submissions'] })
      // Invalidate assignment reviews
      queryClient.invalidateQueries({ queryKey: ['assignment-reviews'] })
      // Refresh the assignment record the review page is showing (its
      // review_status/admin_remarks just changed).
      queryClient.invalidateQueries({ queryKey: memberKeys.all })
    },
    onError: (error) => {
      logger.error('Failed to review submission:', normalizeApiError(error))
    },
  })
}

/**
 * Admin verifies/completes a review.
 */
export function useVerifyReview() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      assignmentId,
      payload,
    }: {
      assignmentId: string
      payload: {
        remarks?: string
      }
    }) => activityManagementService.verifyReview(assignmentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-submissions'] })
      queryClient.invalidateQueries({ queryKey: ['assignment-reviews'] })
      queryClient.invalidateQueries({ queryKey: memberKeys.all })
    },
    onError: (error) => {
      logger.error('Failed to verify review:', normalizeApiError(error))
    },
  })
}

/**
 * Create an activity template.
 */
export function useCreateActivityTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: {
      name: string
      description: string
      category: string
      priority: string
      estimated_hours?: number
      required_assignments?: number
      instructions?: string
      success_criteria?: string[]
    }) => activityManagementService.createTemplate(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.templatesList() })
    },
    onError: (error) => {
      logger.error('Failed to create template:', normalizeApiError(error))
    },
  })
}

/**
 * Update an activity template.
 */
export function useUpdateActivityTemplate(templateId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: Partial<{
      name: string
      description: string
      category: string
      priority: string
      estimated_hours: number
      required_assignments: number
      instructions: string
      success_criteria: string[]
      active: boolean
    }>) => activityManagementService.updateTemplate(templateId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.template(templateId) })
      queryClient.invalidateQueries({ queryKey: activityKeys.templatesList() })
    },
    onError: (error) => {
      logger.error('Failed to update template:', normalizeApiError(error))
    },
  })
}

/**
 * Delete an activity template.
 */
export function useDeleteActivityTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (templateId: string) => activityManagementService.deleteTemplate(templateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.templatesList() })
    },
    onError: (error) => {
      logger.error('Failed to delete template:', normalizeApiError(error))
    },
  })
}

// ============================================================================
// MUTATION HOOKS (Member Assignment Operations — Milestone 13)
// ============================================================================

/**
 * Bulk assign multiple members to an activity.
 * 
 * @deprecated This hook uses an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support POST /activities/{activityId}/bulk-assign.
 * Use useAssignVolunteer() in a loop or sequence for multiple assignments.
 */
export function useAssignMultiple(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: {
      user_ids: string[]
      start_date?: string
      notes?: string
      hours_estimated?: number
    }) => {
      logger.warn('useAssignMultiple is deprecated - not in API Contract. Use useAssignVolunteer() sequentially instead.')
      return activityManagementService.assignMultipleVolunteers(activityId, payload.user_ids, payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.assignment(activityId) })
      queryClient.invalidateQueries({ queryKey: activityKeys.detail(activityId) })
    },
    onError: (error) => {
      logger.error('Failed to assign members:', normalizeApiError(error))
    },
  })
}

/**
 * Member accepts an assignment.
 * 
 * @deprecated This hook uses an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support POST /assignments/{assignmentId}/accept.
 * Assignment acceptance workflow is not required - assignments are auto-accepted.
 */
export function useAcceptAssignment(assignmentId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => {
      logger.warn('useAcceptAssignment is deprecated - not in API Contract. Assignments are auto-accepted.')
      return activityManagementService.memberAcceptAssignment(assignmentId)
    },
    onSuccess: (updatedAssignment) => {
      queryClient.setQueryData(memberKeys.detail(assignmentId), updatedAssignment)
      queryClient.invalidateQueries({ queryKey: memberKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to accept assignment:', normalizeApiError(error))
    },
  })
}

/**
 * Member declines an assignment.
 * 
 * @deprecated This hook uses an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support POST /assignments/{assignmentId}/decline.
 * Use cancel assignment functionality (POST /assignments/{assignmentId}/cancel) instead.
 */
export function useDeclineAssignment(assignmentId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => {
      logger.warn('useDeclineAssignment is deprecated - not in API Contract. Use cancel assignment instead.')
      return activityManagementService.memberDeclineAssignment(assignmentId)
    },
    onSuccess: (updatedAssignment) => {
      queryClient.setQueryData(memberKeys.detail(assignmentId), updatedAssignment)
      queryClient.invalidateQueries({ queryKey: memberKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to decline assignment:', normalizeApiError(error))
    },
  })
}

// ============================================================================
// TEMPLATE MANAGEMENT HOOKS (Milestone 17)
// ============================================================================

const templateKeys = {
  all: ['templates'] as const,
  lists: () => [...templateKeys.all, 'list'] as const,
  list: (filters?: { search?: string; category?: string[]; skip?: number; limit?: number }) =>
    [...templateKeys.lists(), filters] as const,
  details: () => [...templateKeys.all, 'detail'] as const,
  detail: (id: string) => [...templateKeys.details(), id] as const,
}

/**
 * Fetch activity templates with optional filters.
 */
export function useActivityTemplatesWithFilters(
  filters?: { search?: string; category?: string[]; skip?: number; limit?: number },
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: templateKeys.list(filters),
    queryFn: () => activityManagementService.listTemplates(filters),
    staleTime: 300000, // 5 minutes
    gcTime: 600000, // 10 minutes
    ...options,
  })
}

/**
 * Fetch a single template detail.
 */
export function useTemplateDetail(
  templateId: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: templateKeys.detail(templateId || ''),
    queryFn: () => activityManagementService.getTemplate(templateId!),
    enabled: !!templateId && (options?.enabled !== false),
    staleTime: 300000,
    gcTime: 600000,
  })
}

/**
 * Create a new activity template.
 */
export function useCreateTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: {
      name: string
      description: string
      category: string
      priority?: string
      activity_type?: string
      hours_estimate?: number
      evidence_requirements?: Array<{
        type: string
        required: boolean
        description?: string
      }>
      suggested_guidance?: string
    }) => activityManagementService.createTemplate(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templateKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to create template:', normalizeApiError(error))
    },
  })
}

/**
 * Update an activity template.
 */
export function useUpdateTemplate(templateId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: Partial<{
      name: string
      description: string
      category: string
      priority: string
      activity_type: string
      hours_estimate: number
      evidence_requirements: Array<{
        type: string
        required: boolean
        description?: string
      }>
      suggested_guidance: string
      active: boolean
    }>) => activityManagementService.updateTemplate(templateId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templateKeys.detail(templateId) })
      queryClient.invalidateQueries({ queryKey: templateKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to update template:', normalizeApiError(error))
    },
  })
}

/**
 * Delete an activity template.
 */
export function useDeleteTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (templateId: string) => activityManagementService.deleteTemplate(templateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templateKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to delete template:', normalizeApiError(error))
    },
  })
}

/**
 * Apply a template to create an activity.
 */
export function useApplyTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: {
      template_id: string
      assignment_id?: string
      customizations?: {
        title?: string
        description?: string
        start_date?: string
        due_date?: string
      }
    }) => activityManagementService.applyTemplate(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: activityKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to apply template:', normalizeApiError(error))
    },
  })
}

// ============================================================================
// ACTIVITY REPORTING HOOKS (Milestone 17)
// ============================================================================

const reportKeys = {
  all: ['reports'] as const,
  lists: () => [...reportKeys.all, 'list'] as const,
  list: (filters?: { type?: string[]; status?: string[]; skip?: number; limit?: number }) =>
    [...reportKeys.lists(), filters] as const,
  details: () => [...reportKeys.all, 'detail'] as const,
  detail: (id: string) => [...reportKeys.details(), id] as const,
  status: (id: string) => [...reportKeys.details(), id, 'status'] as const,
}

/**
 * Fetch list of generated reports.
 */
export function useReportsList(
  filters?: { type?: string[]; status?: string[]; skip?: number; limit?: number },
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: reportKeys.list(filters),
    queryFn: () => activityManagementService.listReports(filters),
    staleTime: 30000,
    gcTime: 300000,
    ...options,
  })
}

/**
 * Poll for report generation status.
 */
export function useReportStatus(
  reportId: string | undefined,
  options?: { enabled?: boolean; refetchInterval?: number },
) {
  return useQuery({
    queryKey: reportKeys.status(reportId || ''),
    queryFn: () => activityManagementService.getReportStatus(reportId!),
    enabled: !!reportId && (options?.enabled !== false),
    refetchInterval: options?.refetchInterval || 5000, // Poll every 5s while generating
    staleTime: 0,
    gcTime: 300000,
  })
}

/**
 * Generate a new activity report.
 */
export function useGenerateReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: {
      type: 'completion' | 'performance' | 'member_summary' | 'trend'
      format?: 'pdf' | 'csv' | 'xlsx'
      options?: {
        date_from?: string
        date_to?: string
        category?: string
        priority?: string
        [key: string]: unknown
      }
    }) => activityManagementService.generateReport(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to generate report:', normalizeApiError(error))
    },
  })
}

/**
 * Download a generated report.
 */
export function useDownloadReport() {
  return useMutation({
    mutationFn: (payload: { reportId: string; format: 'pdf' | 'csv' | 'xlsx' }) =>
      activityManagementService.downloadReport(payload.reportId, payload.format),
    onError: (error) => {
      logger.error('Failed to download report:', normalizeApiError(error))
    },
  })
}

/**
 * Delete a report.
 */
export function useDeleteReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (reportId: string) => activityManagementService.deleteReport(reportId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.lists() })
    },
    onError: (error) => {
      logger.error('Failed to delete report:', normalizeApiError(error))
    },
  })
}


