/**
 * Activity History types — per API_contract.md → Activity History.
 *
 * Activity is a READ-ONLY audit log of volunteer actions.
 * This is NOT task management; it's historical tracking.
 *
 * Action types include: CHECK_IN, CHECK_OUT, LEFT, RETURNED,
 * EMERGENCY_TICKET_CREATED, ACTIVITY_ASSIGNED, ACTIVITY_COMPLETED, etc.
 */

/**
 * Activity action types (per contract activity history).
 * Represents what action a volunteer took or what event occurred.
 */
export type ActivityAction =
  | 'CHECK_IN'
  | 'CHECK_OUT'
  | 'LEFT'
  | 'RETURNED'
  | 'EMERGENCY_TICKET_CREATED'
  | 'EMERGENCY_TICKET_APPROVED'
  | 'EMERGENCY_TICKET_REJECTED'
  | 'ACTIVITY_ASSIGNED'
  | 'ACTIVITY_COMPLETED'
  | 'LOCATION_UPDATE'
  | 'PRESENCE_UPDATE'
  | 'UNKNOWN'

/**
 * Single activity history record.
 * Represents one action or event in a volunteer's history.
 *
 * Per API_contract.md, activity items contain:
 * - id: unique identifier
 * - timestamp: when the action occurred (ISO 8601)
 * - action: what happened
 * - session_id: associated event/session
 * - session_title: human-readable session name
 * - details: additional context (optional)
 */
export interface ActivityHistoryItem {
  id: string
  timestamp: string // ISO 8601
  action: ActivityAction | string // Allow unknown actions
  session_id?: string
  session_title?: string
  user_id?: string
  attendance_id?: string

  // Context-specific fields (may be present depending on action type)
  details?: {
    reason?: string // For emergency tickets
    location?: {
      latitude: number
      longitude: number
      accuracy_meters?: number
    }
    presence_status?: string // For presence updates
    duration_minutes?: number // For CHECK_OUT
    distance_meters?: number // For CHECK_IN
    approved_at?: string // For approvals
    approved_by?: string
    rejected_at?: string // For rejections
    rejected_by?: string
    rejection_reason?: string
    [key: string]: unknown // Allow extensibility
  }
}

/**
 * Activity history response (array of records).
 * GET /activity/me, GET /activity/{user_id}, GET /activity/attendance/{attendanceId}
 * all return this type.
 */
export type ActivityHistoryResponse = ActivityHistoryItem[]

/**
 * Activity history filters for querying.
 */
export interface ActivityHistoryFilters {
  skip?: number
  limit?: number
  filter_action?: string
  filter_date_from?: string
  filter_date_to?: string
  sort_by?: 'timestamp' | 'action'
  sort_order?: 'asc' | 'desc'
}

// ============================================================================
// ACTIVITY MANAGEMENT TYPES (Phase 3 — Milestone 12)
// ============================================================================

/**
 * Activity lifecycle status.
 * Defines the state an activity can be in through its lifecycle.
 */
export type ActivityStatus = 'draft' | 'published' | 'in_progress' | 'completed' | 'cancelled' | 'archived'

/**
 * Activity priority level.
 */
export type ActivityPriority = 'low' | 'medium' | 'high' | 'urgent'

/**
 * Activity category classification.
 */
export type ActivityCategory =
  | 'training'
  | 'community_service'
  | 'event_support'
  | 'administrative'
  | 'other'

/**
 * Assignment status for a volunteer assigned to an activity.
 */
export type AssignmentStatus = 'pending' | 'accepted' | 'in_progress' | 'declined' | 'completed' | 'cancelled' | 'submitted' | 'verified'

/**
 * Progress status for activity completion tracking.
 */
export type ProgressStatus = 'not_started' | 'in_progress' | 'blocked' | 'completed'

/**
 * Evidence type classifications.
 */
export type EvidenceType = 'document' | 'photo' | 'video' | 'attendance' | 'certification'

/**
 * Review status for activity submissions.
 */
export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'needs_revision' | 'verified'

/**
 * Submission status for activity assignments.
 */
export type SubmissionStatus = 'not_submitted' | 'submitted' | 'verified'

/**
 * Activity assignment record.
 * Links a volunteer to an activity with status and timeline.
 */
export interface Assignment {
  id: string
  activity_id: string
  assigned_to_user_id: string
  assigned_to_name: string
  assigned_by_user_id: string
  assigned_by_name: string
  status: AssignmentStatus
  assigned_date: string // ISO 8601
  start_date?: string // ISO 8601
  due_date?: string // ISO 8601 - from activity
  completion_date?: string // ISO 8601
  notes?: string
  admin_notes?: string // Notes from admin to member
  hours_estimated?: number
  hours_completed?: number
  // Submission & Review fields (Milestone 16)
  submission_date?: string // ISO 8601, when member submitted
  review_status?: ReviewStatus // 'pending' | 'approved' | 'rejected' | 'needs_revision' | 'verified'
  admin_remarks?: string // Admin feedback on submission/review
  revision_required_by?: string // ISO 8601, deadline to resubmit if needs_revision
  verified_date?: string // ISO 8601, when marked as verified
  verified_by_user_id?: string // Admin who verified
  verified_by_name?: string // Admin name
  // Member view fields (optional, populated from activity)
  activity_title?: string
  activity_category?: ActivityCategory
  activity_priority?: ActivityPriority
}

/**
 * Activity progress tracking record.
 * Tracks the progress of an activity toward completion.
 */
export interface Progress {
  id: string
  activity_id: string
  status: ProgressStatus
  percent_complete: number
  last_updated: string // ISO 8601
  updated_by_user_id: string
  updated_by_name: string
  notes?: string
  milestone_completions?: {
    milestone_name: string
    completed_date: string // ISO 8601
    notes?: string
  }[]
}

/**
 * Evidence submission for activity completion.
 * Proves that work was done or requirements met.
 */
export interface Evidence {
  id: string
  activity_id: string
  type: EvidenceType
  title: string
  description?: string
  url?: string // File/document URL
  file_name?: string
  submitted_by_user_id: string
  submitted_by_name: string
  submitted_date: string // ISO 8601
  metadata?: {
    file_size_bytes?: number
    mime_type?: string
    [key: string]: unknown
  }
}

/**
 * Review record for submitted evidence or activity.
 * Approval/rejection of activity submissions (Milestone 16).
 */
export interface Review {
  id: string
  activity_id: string
  assignment_id: string // Which member's submission
  reviewed_by_user_id: string
  reviewed_by_name: string
  status: ReviewStatus // 'pending' | 'approved' | 'rejected' | 'needs_revision' | 'verified'
  reviewed_date: string // ISO 8601
  remarks?: string // Detailed admin feedback
  evidence_ids?: string[] // Evidence being reviewed
  revision_required_by?: string // ISO 8601 deadline for resubmission
  verified_date?: string // ISO 8601, when verified
  previous_reviews?: Review[] // Review history for resubmissions
}

/**
 * Activity template for reusable activity definitions.
 * Templates can be used to quickly create new activities.
 */
export interface ActivityTemplate {
  id: string
  name: string
  description: string
  category: ActivityCategory
  priority: ActivityPriority
  estimated_hours?: number
  required_assignments?: number
  instructions?: string
  success_criteria?: string[]
  created_by_user_id: string
  created_by_name: string
  created_date: string // ISO 8601
  updated_date: string // ISO 8601
  active: boolean
}

/**
 * Full Activity record with all related data.
 * Main entity for activity management.
 */
export interface Activity {
  id: string
  title: string
  description: string
  category: ActivityCategory
  priority: ActivityPriority
  status: ActivityStatus
  event_id?: string // Associated event (optional)
  event_title?: string
  template_id?: string // From which template (if any)
  created_by_user_id: string
  created_by_name: string
  created_date: string // ISO 8601
  published_date?: string // ISO 8601
  start_date?: string // ISO 8601
  due_date?: string // ISO 8601
  completed_date?: string // ISO 8601
  estimated_hours?: number
  actual_hours?: number
  instructions?: string
  success_criteria?: string[]
  assignments?: Assignment[]
  progress?: Progress
  evidence?: Evidence[]
  reviews?: Review[]
  metadata?: {
    [key: string]: unknown
  }
}

/**
 * Activity list item (lighter version for list display).
 */
export interface ActivityListItem {
  id: string
  title: string
  category: ActivityCategory
  priority: ActivityPriority
  status: ActivityStatus
  event_id?: string
  event_title?: string
  created_by_name: string
  created_date: string
  due_date?: string
  assignment_count: number
  progress_percent?: number
}

/**
 * Create activity request payload.
 */
export interface CreateActivityRequest {
  title: string
  description: string
  category: ActivityCategory
  priority: ActivityPriority
  event_id?: string
  template_id?: string
  start_date?: string
  due_date?: string
  estimated_hours?: number
  instructions?: string
  success_criteria?: string[]
}

/**
 * Update activity request payload.
 */
export interface UpdateActivityRequest {
  title?: string
  description?: string
  category?: ActivityCategory
  priority?: ActivityPriority
  event_id?: string
  start_date?: string
  due_date?: string
  estimated_hours?: number
  instructions?: string
  success_criteria?: string[]
}

/**
 * Publish activity request (move from draft to published).
 */
export interface PublishActivityRequest {
  publish_date?: string // ISO 8601, defaults to now
}

/**
 * Archive activity request (move to archived status).
 */
export interface ArchiveActivityRequest {
  reason?: string
}

/**
 * Cancel activity request.
 */
export interface CancelActivityRequest {
  reason: string
}

/**
 * Progress update payload for member progress submissions.
 * Submitted by members to track their work on an activity.
 */
export interface ProgressUpdatePayload {
  status: 'in_progress' | 'completed' | 'needs_revision'
  description: string
  evidence_ids?: string[]
  hours_spent?: number
  notes?: string
}

/**
 * Activity list response with pagination.
 */
export interface ActivityListResponse {
  items: ActivityListItem[]
  total: number
  skip: number
  limit: number
}

/**
 * Activity filters for list queries.
 */
export interface ActivityFilters {
  skip?: number
  limit?: number
  status?: ActivityStatus[]
  priority?: ActivityPriority[]
  category?: ActivityCategory[]
  event_id?: string
  created_by?: string
  search?: string // Search in title/description
  sort_by?: 'created_date' | 'due_date' | 'title'
  sort_order?: 'asc' | 'desc'
}

// ============================================================================
// MEMBER ASSIGNMENT TYPES (Phase 3 — Milestone 13)
// ============================================================================

/**
 * Member's view of an assignment (simplified).
 * Returned to member to show their assignments.
 */
export interface MemberAssignmentView {
  id: string
  activity_id: string
  activity_title?: string // May be populated from API activity relationship
  activity_category?: ActivityCategory
  activity_priority?: ActivityPriority
  status: AssignmentStatus
  assigned_date: string // ISO 8601
  start_date?: string // ISO 8601
  due_date?: string // ISO 8601 (from activity)
  hours_estimated?: number
  hours_completed?: number
  notes?: string
  admin_notes?: string
}

/**
 * Assignment conflict information.
 * Returned when checking if a member can be assigned.
 * 
 * @deprecated This type is for an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support GET /activities/{id}/check-conflicts.
 */
export interface AssignmentConflict {
  has_conflict: boolean
  reason?: string // Human-readable conflict reason
  details?: {
    assignment_id?: string
    existing_status?: string
    conflicting_activity?: string
    conflicting_dates?: string[]
    current_activity_status?: string
    [key: string]: unknown
  }
}

/**
 * Bulk assignment request payload.
 * 
 * @deprecated This type is for an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support POST /activities/{id}/assignments/bulk.
 * Assign members one at a time using POST /activities/{activityId}/assignments.
 */
export interface BulkAssignmentRequest {
  user_ids: string[]
  start_date?: string
  notes?: string
  hours_estimated?: number
}

/**
 * Bulk assignment result.
 * 
 * @deprecated This type is for an endpoint NOT in the API Contract and will be removed.
 * The API Contract does not support POST /activities/{id}/assignments/bulk.
 */
export interface BulkAssignmentResult {
  created: Assignment[]
  failed: string[]
  errors: Array<{
    user_id: string
    reason: string
  }>
}

/**
 * Assignment filters for member queries.
 */
export interface AssignmentFilters {
  status?: AssignmentStatus[]
  skip?: number
  limit?: number
  sort_by?: 'assigned_date' | 'due_date' | 'title'
  sort_order?: 'asc' | 'desc'
}

// ============================================================================
// TEMPLATE MANAGEMENT TYPES (Phase 3 — Milestone 17)
// ============================================================================

/**
 * Evidence requirement for templates.
 */
export interface EvidenceRequirement {
  type: EvidenceType
  required: boolean
  description?: string
}

/**
 * Enhanced template with full metadata for management.
 */
export interface TemplateManagement {
  id: string
  name: string
  description: string
  category: ActivityCategory
  priority: ActivityPriority
  estimated_hours?: number
  required_assignments?: number
  instructions?: string
  success_criteria?: string[]
  created_by_user_id: string
  created_by_name?: string
  created_date: string // ISO 8601
  updated_date: string // ISO 8601
  active: boolean
  evidence_requirements?: EvidenceRequirement[]
  suggested_guidance?: string
  updated_by_user_id?: string
  updated_by_name?: string
}

/**
 * Create template request payload.
 */
export interface CreateTemplateRequest {
  name: string
  description: string
  category: ActivityCategory
  priority?: ActivityPriority
  activity_type?: string
  hours_estimate?: number
  evidence_requirements?: EvidenceRequirement[]
  suggested_guidance?: string
}

/**
 * Update template request payload.
 */
export interface UpdateTemplateRequest {
  name?: string
  description?: string
  category?: ActivityCategory
  priority?: ActivityPriority
  activity_type?: string
  hours_estimate?: number
  evidence_requirements?: EvidenceRequirement[]
  suggested_guidance?: string
  active?: boolean
  instructions?: string
  success_criteria?: string[]
}

/**
 * Template filters for list queries.
 */
export interface TemplateFilters {
  search?: string
  category?: ActivityCategory[]
  priority?: ActivityPriority[]
  skip?: number
  limit?: number
  sort_by?: 'name' | 'created_date' | 'updated_date'
  sort_order?: 'asc' | 'desc'
  active_only?: boolean
}

/**
 * Apply template request payload (Milestone 17).
 * Used when applying a template to create a new activity.
 */
export interface ApplyTemplateRequest {
  template_id: string
  customizations?: {
    title?: string
    description?: string
    start_date?: string // ISO 8601
    due_date?: string // ISO 8601
    estimated_hours?: number
    instructions?: string
    [key: string]: unknown
  }
}

// ============================================================================
// REPORTING TYPES (Phase 3 — Milestone 17)
// ============================================================================

/**
 * Report type enumeration.
 */
export type ReportType = 'completion' | 'performance' | 'member_summary' | 'trend'

/**
 * Report status.
 */
export type ReportStatus = 'generating' | 'ready' | 'failed'

/**
 * Report format.
 */
export type ReportFormat = 'pdf' | 'csv' | 'xlsx'

/**
 * Report metadata and availability.
 */
export interface Report {
  id: string
  type: ReportType
  generated_date: string // ISO 8601
  generated_by_user_id: string
  generated_by_name?: string
  status: ReportStatus
  error_message?: string
  formats_available: ReportFormat[]
  expires_at?: string // ISO 8601
  metadata?: {
    activity_count?: number
    completion_rate?: number
    [key: string]: unknown
  }
}

/**
 * Report generation request.
 */
export interface GenerateReportRequest {
  type: ReportType
  format?: ReportFormat
  options?: {
    date_from?: string // ISO 8601
    date_to?: string // ISO 8601
    category?: ActivityCategory
    priority?: ActivityPriority
    [key: string]: unknown
  }
}

/**
 * Report list response with pagination.
 */
export interface ReportListResponse {
  items: Report[]
  total: number
  skip: number
  limit: number
}

