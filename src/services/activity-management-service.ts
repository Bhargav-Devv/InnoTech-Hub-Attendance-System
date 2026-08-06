/**
 * Activity Management Service — Phase 3 Milestone 12
 *
 * Provides API integration for activity lifecycle management including:
 * - Activity CRUD operations
 * - Assignment management
 * - Progress tracking
 * - Evidence submission and review
 * - Activity templates
 * - Lifecycle transitions (publish, cancel, archive)
 *
 * Note: Backend must provide these endpoints and enforce authorization.
 * Frontend will never determine transitions independently.
 */

import { api } from '@/lib/api'
import { logger } from '@/lib/logger'
import type {
  Activity,
  CreateActivityRequest,
  UpdateActivityRequest,
  PublishActivityRequest,
  ArchiveActivityRequest,
  CancelActivityRequest,
  ProgressUpdatePayload,
  ActivityFilters,
  Assignment,
  Progress,
  Evidence,
  Review,
  ReviewStatus,
  ActivityTemplate,
  ActivityListResponse,
} from '@/types/activity'

export const activityManagementService = {
  // ========================================================================
  // ACTIVITY CRUD OPERATIONS
  // ========================================================================

  /**
   * GET /activities
   * List all activities with optional filtering and pagination.
   * Filtered by user role: admins see all, members see assigned activities.
   *
   * @param filters - Query filters and pagination
   * @returns Paginated list of activities
   */
  async listActivities(filters?: ActivityFilters): Promise<ActivityListResponse> {
    const { data } = await api.get<ActivityListResponse>('/activities', { params: filters })
    return data
  },

  /**
   * GET /activities/{id}
   * Retrieve a single activity with all related data.
   *
   * @param activityId - Activity ID
   * @returns Full activity record
   */
  async getActivity(activityId: string): Promise<Activity> {
    const { data } = await api.get<Activity>(`/activities/${activityId}`)
    return data
  },

  /**
   * POST /activities
   * Create a new activity (admin only).
   *
   * @param request - Activity creation payload
   * @returns Created activity record
   */
  async createActivity(request: CreateActivityRequest): Promise<Activity> {
    const { data } = await api.post<Activity>('/activities', request)
    return data
  },

  /**
   * PATCH /activities/{id}
   * Update an existing activity (admin only).
   *
   * @param activityId - Activity ID
   * @param request - Update payload
   * @returns Updated activity record
   */
  async updateActivity(activityId: string, request: UpdateActivityRequest): Promise<Activity> {
    const { data } = await api.patch<Activity>(`/activities/${activityId}`, request)
    return data
  },

  /**
   * DELETE /activities/{id}
   * Delete an activity (admin only, usually only draft activities).
   *
   * @deprecated This endpoint is NOT in the API Contract and will be removed.
   * The API Contract does not support deleting activities.
   * Use archive or cancel functionality instead.
   *
   * @param activityId - Activity ID
   */
  async deleteActivity(activityId: string): Promise<void> {
    logger.warn('deleteActivity is deprecated - not in API Contract. Use archive or cancel instead.')
    await api.delete(`/activities/${activityId}`)
  },

  // ========================================================================
  // ACTIVITY LIFECYCLE TRANSITIONS
  // ========================================================================

  /**
   * POST /activities/{id}/publish
   * Publish activity from draft to published status.
   * Backend validates the activity is in draft status.
   *
   * @param activityId - Activity ID
   * @param request - Publish payload (optional publish_date)
   * @returns Updated activity with published status
   */
  async publishActivity(
    activityId: string,
    request?: PublishActivityRequest,
  ): Promise<Activity> {
    const { data } = await api.post<Activity>(`/activities/${activityId}/publish`, request || {})
    return data
  },

  /**
   * POST /activities/{id}/cancel
   * Cancel an activity. Backend determines if cancellation is allowed
   * based on current status and running assignments.
   *
   * @param activityId - Activity ID
   * @param request - Cancellation request with reason
   * @returns Updated activity with cancelled status
   */
  async cancelActivity(activityId: string, request: CancelActivityRequest): Promise<Activity> {
    const { data } = await api.post<Activity>(`/activities/${activityId}/cancel`, request)
    return data
  },

  /**
   * POST /activities/{id}/archive
   * Archive a completed or cancelled activity.
   *
   * @param activityId - Activity ID
   * @param request - Archive request with optional reason
   * @returns Updated activity with archived status
   */
  async archiveActivity(activityId: string, request?: ArchiveActivityRequest): Promise<Activity> {
    const { data } = await api.post<Activity>(`/activities/${activityId}/archive`, request || {})
    return data
  },

  // ========================================================================
  // ASSIGNMENT MANAGEMENT
  // ========================================================================

  /**
   * GET /activities/{id}/assignments
   * List all assignments for an activity.
   *
   * @param activityId - Activity ID
   * @returns Array of assignments
   */
  async getActivityAssignments(activityId: string): Promise<Assignment[]> {
    const { data } = await api.get<Assignment[]>(`/activities/${activityId}/assignments`)
    return data
  },

  /**
   * GET /activities/{id}/eligible-volunteers
   * Members the backend considers assignable to this activity. The backend
   * decides eligibility (role, availability, block status) — the client only
   * displays the list and never invents members. Tolerates either a bare array
   * or a { data } envelope.
   * 
   * @deprecated This endpoint is NOT in the API Contract and will be removed.
   * The API Contract does not support GET /activities/{id}/eligible-volunteers.
   */
  async getEligibleVolunteers(
    activityId: string,
  ): Promise<Array<{ id: string; name: string; email: string }>> {
    logger.warn('getEligibleVolunteers is deprecated - not in API Contract')
    const { data } = await api.get<unknown>(`/activities/${activityId}/eligible-volunteers`)
    const list = Array.isArray(data)
      ? data
      : ((data as { data?: unknown })?.data ?? [])
    return (Array.isArray(list) ? list : []) as Array<{ id: string; name: string; email: string }>
  },

  /**
   * POST /activities/{id}/assignments
   * Assign a volunteer to an activity (admin only).
   *
   * @param activityId - Activity ID
   * @param payload - Assignment request with user_id
   * @returns Created assignment
   */
  async assignVolunteer(
    activityId: string,
    payload: {
      user_id: string
      start_date?: string
      notes?: string
      hours_estimated?: number
    },
  ): Promise<Assignment> {
    const { data } = await api.post<Assignment>(
      `/activities/${activityId}/assignments`,
      payload,
    )
    return data
  },

  /**
   * PATCH /assignments/{assignmentId}
   * Update an assignment (e.g., change status, hours).
   *
   * @param assignmentId - Assignment ID
   * @param payload - Update payload
   * @returns Updated assignment
   */
  async updateAssignment(
    assignmentId: string,
    payload: {
      status?: string
      hours_completed?: number
      notes?: string
    },
  ): Promise<Assignment> {
    const { data } = await api.patch<Assignment>(
      `/assignments/${assignmentId}`,
      payload,
    )
    return data
  },

  // ========================================================================
  // PROGRESS TRACKING
  // ========================================================================

  /**
   * GET /activities/{id}/progress
   * Get progress tracking record for an activity.
   *
   * @param activityId - Activity ID
   * @returns Progress record
   */
  async getActivityProgress(activityId: string): Promise<Progress> {
    const { data } = await api.get<Progress>(`/activities/${activityId}/progress`)
    return data
  },

  /**
   * PATCH /activities/{id}/progress
   * Update progress tracking.
   *
   * @param activityId - Activity ID
   * @param payload - Progress update
   * @returns Updated progress record
   */
  async updateProgress(
    activityId: string,
    payload: {
      status?: string
      percent_complete?: number
      notes?: string
      milestone_completions?: Array<{
        milestone_name: string
        notes?: string
      }>
    },
  ): Promise<Progress> {
    const { data } = await api.patch<Progress>(`/activities/${activityId}/progress`, payload)
    return data
  },

  // ========================================================================
  // EVIDENCE MANAGEMENT
  // ========================================================================

  /**
   * GET /activities/{id}/evidence
   * Get all evidence submissions for an activity.
   *
   * @param activityId - Activity ID
   * @returns Array of evidence records
   */
  async getActivityEvidence(activityId: string): Promise<Evidence[]> {
    const { data } = await api.get<Evidence[]>(`/activities/${activityId}/evidence`)
    return data
  },

  /**
   * POST /activities/{id}/evidence
   * Submit evidence for an activity (file, photo, document, etc.).
   *
   * @param activityId - Activity ID
   * @param formData - FormData with file and metadata
   * @returns Created evidence record
   */
  async submitEvidence(activityId: string, formData: FormData): Promise<Evidence> {
    const { data } = await api.post<Evidence>(`/activities/${activityId}/evidence`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  /**
   * DELETE /activities/{id}/evidence/{evidenceId}
   * Delete an evidence submission (usually only before review).
   *
   * @param activityId - Activity ID
   * @param evidenceId - Evidence ID
   */
  async deleteEvidence(activityId: string, evidenceId: string): Promise<void> {
    await api.delete(`/activities/${activityId}/evidence/${evidenceId}`)
  },

  // ========================================================================
  // REVIEW MANAGEMENT
  // ========================================================================

  /**
   * GET /activities/{id}/reviews
   * Get all reviews for an activity.
   *
   * @param activityId - Activity ID
   * @returns Array of review records
   */
  async getActivityReviews(activityId: string): Promise<Review[]> {
    const { data } = await api.get<Review[]>(`/activities/${activityId}/reviews`)
    return data
  },

  // ========================================================================
  // ACTIVITY SUBMISSION (Milestone 16 — Phase 1)
  // ========================================================================

  /**
   * POST /assignments/{id}/submit
   * Member submits completed activity for review (member only).
   *
   * @param assignmentId - Assignment ID
   * @param payload - Submission details
   * @returns Updated assignment with submission_date and review_status
   */
  async submitActivity(
    assignmentId: string,
    payload: {
      notes?: string
      hours_completed?: number
    },
  ): Promise<Assignment> {
    const { data } = await api.post<Assignment>(
      `/assignments/${assignmentId}/submit`,
      payload,
    )
    return data
  },

  /**
   * GET /admin/submissions
   * Get all pending submissions for admin review (admin only).
   *
   * @param filters - Filters and pagination
   * @returns Paginated list of pending submissions
   */
  async getSubmissionsForReview(filters?: {
    skip?: number
    limit?: number
    status?: ReviewStatus[]
    sort_by?: 'submission_date' | 'due_date'
    sort_order?: 'asc' | 'desc'
  }): Promise<{
    items: Array<Assignment & { activity: Activity }>
    total: number
    skip: number
    limit: number
  }> {
    const { data } = await api.get('/admin/submissions', { params: filters })
    return data
  },

  /**
   * POST /assignments/{id}/review
   * Admin reviews submitted activity (admin only).
   * Can approve, reject, or request revision.
   *
   * @param assignmentId - Assignment ID
   * @param payload - Review details
   * @returns Created review record
   */
  async reviewSubmission(
    assignmentId: string,
    payload: {
      status: 'approved' | 'needs_revision' | 'rejected'
      remarks: string
      revision_required_by?: string // ISO 8601, if needs_revision
    },
  ): Promise<Review> {
    const { data } = await api.post<Review>(
      `/assignments/${assignmentId}/review`,
      payload,
    )
    return data
  },

  /**
   * POST /activities/{id}/reviews (Legacy endpoint for backward compatibility)
   * Submit a review (approve/reject evidence or activity) - admin only.
   *
   * @param activityId - Activity ID
   * @param payload - Review request
   * @returns Created review record
   */
  async submitReview(
    activityId: string,
    payload: {
      status: 'approved' | 'rejected' | 'needs_revision'
      evidence_id?: string
      comments?: string
      revision_required_by?: string
    },
  ): Promise<Review> {
    const { data } = await api.post<Review>(`/activities/${activityId}/reviews`, payload)
    return data
  },

  /**
   * GET /assignments/{id}/reviews
   * Get all reviews for an assignment (review history).
   *
   * @param assignmentId - Assignment ID
   * @returns Array of review records in chronological order
   */
  async getAssignmentReviews(assignmentId: string): Promise<Review[]> {
    const { data } = await api.get<{ reviews: Review[] }>(
      `/assignments/${assignmentId}/reviews`,
    )
    return data.reviews
  },

  /**
   * POST /assignments/{id}/verify
   * Admin marks review as verified/complete (admin only).
   *
   * @param assignmentId - Assignment ID
   * @param payload - Verification details
   * @returns Updated assignment with verified status
   */
  async verifyReview(
    assignmentId: string,
    payload: {
      remarks?: string
    },
  ): Promise<Assignment> {
    const { data } = await api.post<Assignment>(
      `/assignments/${assignmentId}/verify`,
      payload,
    )
    return data
  },

  // ========================================================================
  // ACTIVITY TEMPLATES (Milestone 17 — Phase 3)
  // ========================================================================

  /**
   * GET /templates
   * List all activity templates with optional filters.
   * Supports search, filtering by category/priority, pagination, and sorting.
   *
   * @param filters - Query filters and pagination
   * @returns Paginated list of templates
   */
  async listTemplates(filters?: {
    search?: string
    category?: string[]
    priority?: string[]
    skip?: number
    limit?: number
    sort_by?: 'name' | 'created_date' | 'updated_date'
    sort_order?: 'asc' | 'desc'
    active_only?: boolean
  }): Promise<{
    items: ActivityTemplate[]
    total: number
    skip: number
    limit: number
  }> {
    const { data } = await api.get('/templates', { params: filters })
    return data
  },

  /**
   * GET /templates/{id}
   * Get a single template with full details.
   *
   * @param templateId - Template ID
   * @returns Template record
   */
  async getTemplate(templateId: string): Promise<ActivityTemplate> {
    const { data } = await api.get<ActivityTemplate>(`/templates/${templateId}`)
    return data
  },

  /**
   * POST /templates
   * Create a new activity template (admin only).
   *
   * @param payload - Template creation data
   * @returns Created template
   */
  async createTemplate(payload: {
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
  }): Promise<ActivityTemplate> {
    const { data } = await api.post<ActivityTemplate>('/templates', payload)
    return data
  },

  /**
   * PATCH /templates/{id}
   * Update an activity template (admin only).
   *
   * @param templateId - Template ID
   * @param payload - Update data
   * @returns Updated template
   */
  async updateTemplate(
    templateId: string,
    payload: Partial<{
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
    }>,
  ): Promise<ActivityTemplate> {
    const { data } = await api.patch<ActivityTemplate>(`/templates/${templateId}`, payload)
    return data
  },

  /**
   * DELETE /templates/{id}
   * Delete an activity template (admin only).
   *
   * @param templateId - Template ID
   */
  async deleteTemplate(templateId: string): Promise<void> {
    await api.delete(`/templates/${templateId}`)
  },

  /**
   * POST /activities/apply-template
   * Apply a template to create a new activity (admin only).
   * Generates a new activity from the template definition.
   *
   * @param payload - Template application request
   * @returns Created activity from template
   */
  async applyTemplate(payload: {
    template_id: string
    assignment_id?: string
    customizations?: {
      title?: string
      description?: string
      start_date?: string
      due_date?: string
    }
  }): Promise<Activity> {
    const { data } = await api.post<Activity>('/activities/apply-template', payload)
    return data
  },

  // ========================================================================
  // MEMBER ASSIGNMENT OPERATIONS (Phase 3 — Milestone 13)
  // ========================================================================

  /**
   * POST /activities/{id}/assignments/bulk
   * Assign multiple volunteers to an activity in bulk (admin only).
   * Each member gets an individual assignment record.
   * 
   * @deprecated This endpoint is NOT in the API Contract and will be removed.
   * The API Contract does not support POST /activities/{id}/assignments/bulk.
   * Assign members one at a time using POST /activities/{activityId}/assignments.
   *
   * @param activityId - Activity ID
   * @param userIds - Array of user IDs to assign
   * @param options - Optional assignment options
   * @returns Result with created, failed, and errors
   */
  async assignMultipleVolunteers(
    activityId: string,
    userIds: string[],
    options?: {
      start_date?: string
      notes?: string
      hours_estimated?: number
    },
  ): Promise<{
    created: Assignment[]
    failed: string[]
    errors: Array<{ user_id: string; reason: string }>
  }> {
    logger.warn('assignMultipleVolunteers is deprecated - not in API Contract. Assign individually.')
    const { data } = await api.post(
      `/activities/${activityId}/assignments/bulk`,
      {
        user_ids: userIds,
        ...options,
      },
    )
    return data
  },

  /**
   * POST /assignments/{id}/accept
   * Member accepts an assignment (member only).
   * Status transitions from 'pending' to 'accepted'.
   * 
   * @deprecated This endpoint is NOT in the API Contract and will be removed.
   * The API Contract does not support POST /assignments/{id}/accept.
   *
   * @param assignmentId - Assignment ID
   * @returns Updated assignment
   */
  async memberAcceptAssignment(assignmentId: string): Promise<Assignment> {
    logger.warn('memberAcceptAssignment is deprecated - not in API Contract')
    const { data } = await api.post<Assignment>(`/assignments/${assignmentId}/accept`, {})
    return data
  },

  /**
   * POST /assignments/{id}/decline
   * Member declines an assignment (member only).
   * Status transitions from 'pending' to 'declined'.
   * 
   * @deprecated This endpoint is NOT in the API Contract and will be removed.
   * The API Contract does not support POST /assignments/{id}/decline.
   *
   * @param assignmentId - Assignment ID
   * @returns Updated assignment
   */
  async memberDeclineAssignment(assignmentId: string): Promise<Assignment> {
    logger.warn('memberDeclineAssignment is deprecated - not in API Contract')
    const { data } = await api.post<Assignment>(`/assignments/${assignmentId}/decline`, {})
    return data
  },

  /**
   * GET /activities/{id}/check-conflicts?user_id={userId}
   * Check for conflicts before assigning a member to an activity.
   * Detects: duplicate assignment, time conflicts, status conflicts.
   * 
   * @deprecated This endpoint is NOT in the API Contract and will be removed.
   * The API Contract does not support GET /activities/{id}/check-conflicts.
   *
   * @param activityId - Activity ID
   * @param userId - User ID to check
   * @returns Conflict information
   */
  async getAssignmentConflicts(
    activityId: string,
    userId: string,
  ): Promise<{
    has_conflict: boolean
    reason?: string
    details?: {
      assignment_id?: string
      existing_status?: string
      conflicting_dates?: string[]
      current_status?: string
      [key: string]: unknown
    }
  }> {
    logger.warn('getAssignmentConflicts is deprecated - not in API Contract')
    const { data} = await api.get(`/activities/${activityId}/check-conflicts`, {
      params: { user_id: userId },
    })
    return data
  },

  /**
   * GET /member/assignments?user_id={userId}
   * Get member's assignments with optional filters.
   *
   * @param userId - User ID
   * @param filters - Optional filters
   * @returns Array of member assignments
   */
  async getMemberAssignments(
    userId: string,
    filters?: {
      status?: string[]
      skip?: number
      limit?: number
    },
  ): Promise<Assignment[]> {
    const { data } = await api.get<Assignment[]>('/member/assignments', {
      params: { user_id: userId, ...filters },
    })
    // API returns Assignment records with activity_title and related fields populated
    return data
  },

  /**
   * GET /assignments/{id}
   * Get single assignment detail (member or admin).
   *
   * @param assignmentId - Assignment ID
   * @returns Assignment record
   */
  async getAssignmentDetail(assignmentId: string): Promise<Assignment> {
    const { data } = await api.get<Assignment>(`/assignments/${assignmentId}`)
    return data
  },

  // ========================================================================
  // PROGRESS TRACKING & ACTIVITY HISTORY (Phase 4 — Milestone 14)
  // ========================================================================

  /**
   * POST /assignments/{id}/start
   * Member starts an assigned activity (member only).
   * Status transitions from 'pending' or 'accepted' to 'in_progress'.
   *
   * @param assignmentId - Assignment ID
   * @returns Updated assignment with confirmed status
   */
  async startActivity(assignmentId: string): Promise<Assignment> {
    const { data } = await api.post<Assignment>(`/assignments/${assignmentId}/start`, {})
    return data
  },

  /**
   * POST /activities/{id}/progress
   * Submit a new progress update for an activity (member only).
   * Uses existing updateProgress but with member-specific payload.
   *
   * @param activityId - Activity ID
   * @param payload - Progress update payload
   * @returns Created progress record
   */
  async submitProgressUpdate(
    activityId: string,
    payload: ProgressUpdatePayload,
  ): Promise<Progress> {
    const { data } = await api.post<Progress>(`/activities/${activityId}/progress`, payload)
    return data
  },

  /**
   * GET /activity/{user_id}
   * Get member's complete activity history (audit trail).
   * Returns chronological list of all activities/events for member.
   *
   * @param userId - User ID
   * @param filters - Optional pagination and filtering
   * @returns Activity history response
   */
  async getActivityHistory(
    userId: string,
    filters?: {
      skip?: number
      limit?: number
      category?: string
      start_date?: string
      end_date?: string
    },
  ): Promise<{
    items: Array<{
      id: string
      activity_id: string
      activity_title: string
      category: string
      activity_type: string
      title: string
      description: string
      timestamp: string
      metadata?: Record<string, unknown>
    }>
    total: number
    skip: number
    limit: number
  }> {
    const { data } = await api.get(`/activity/${userId}`, { params: filters })
    return data
  },

  // ========================================================================
  // ACTIVITY REPORTING (Milestone 17 — Phase 3)
  // ========================================================================

  /**
   * GET /reports
   * List all generated reports with pagination.
   *
   * @param filters - Query filters
   * @returns Paginated list of reports
   */
  async listReports(filters?: {
    type?: string[]
    status?: string[]
    skip?: number
    limit?: number
  }): Promise<{
    items: Array<{
      id: string
      type: string
      generated_date: string
      generated_by_user_id: string
      status: string
      error_message?: string
      formats_available: string[]
      metadata?: Record<string, unknown>
    }>
    total: number
    skip: number
    limit: number
  }> {
    const { data } = await api.get('/reports', { params: filters })
    return data
  },

  /**
   * POST /reports/generate
   * Request generation of an activity report (admin only).
   * Can be async if backend supports; use getReportStatus to poll.
   *
   * @param payload - Report generation request
   * @returns Report metadata with status
   */
  async generateReport(payload: {
    type: 'completion' | 'performance' | 'member_summary' | 'trend'
    format?: 'pdf' | 'csv' | 'xlsx'
    options?: {
      date_from?: string // ISO 8601
      date_to?: string // ISO 8601
      category?: string
      priority?: string
      [key: string]: unknown
    }
  }): Promise<{
    id: string
    type: string
    status: 'generating' | 'ready' | 'failed'
    generated_date: string
    formats_available: string[]
  }> {
    const { data } = await api.post('/reports/generate', payload)
    return data
  },

  /**
   * GET /reports/{id}/status
   * Get the status of a report generation request.
   * Use for polling if report generation is async.
   *
   * @param reportId - Report ID
   * @returns Report status
   */
  async getReportStatus(reportId: string): Promise<{
    id: string
    status: 'generating' | 'ready' | 'failed'
    error_message?: string
    formats_available: string[]
  }> {
    const { data } = await api.get(`/reports/${reportId}/status`)
    return data
  },

  /**
   * GET /reports/{id}/download
   * Download a generated report in the specified format.
   *
   * @param reportId - Report ID
   * @param format - Download format (pdf, csv, xlsx)
   * @returns Blob of the report file
   */
  async downloadReport(reportId: string, format: 'pdf' | 'csv' | 'xlsx'): Promise<Blob> {
    const { data } = await api.get(`/reports/${reportId}/download`, {
      params: { format },
      responseType: 'blob',
    })
    return data
  },

  /**
   * DELETE /reports/{id}
   * Delete a generated report (admin only).
   *
   * @param reportId - Report ID
   */
  async deleteReport(reportId: string): Promise<void> {
    await api.delete(`/reports/${reportId}`)
  },
}
