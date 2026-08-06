import { logger } from '@/lib/logger'
/**
 * Member Activity Detail Page — Phase 3 Milestone 13 & 14
 *
 * Displays full activity details with member's assignment status.
 * Supports:
 * - Activity information and requirements
 * - Assignment accept/decline
 * - Progress tracking and timeline
 * - Start activity workflow
 * - Progress update form
 * - Evidence gallery
 */

import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Loader2,
  Plus,
  Play,
  MessageSquare,
} from 'lucide-react'
import { useActivity } from '@/hooks/use-activity-management'
import { useMemberAssignments } from '@/hooks/use-activity-management'
import {
  useAcceptAssignment,
  useDeclineAssignment,
} from '@/hooks/use-activity-management'
import { useAuth } from '@/hooks/use-auth'
import { useEvidenceGalleryQuery } from '@/hooks/use-evidence-upload'
import { useActivityProgress, useStartActivity, useSubmitProgressUpdate } from '@/hooks'
import { useToast } from '@/components/ui/toast'
import { EvidenceGallery } from '@/components/evidence/EvidenceGallery'
import { EvidenceSyncStatus } from '@/components/evidence/EvidenceSyncStatus'
import {
  ActivityProgressTimeline,
  type ProgressTimelineUpdate,
} from '@/components/activities'
import {
  getActivityStatusLabel,
  getActivityStatusColor,
  getPriorityColor,
  getPriorityLabel,
  getCategoryLabel,
  getAssignmentStatusLabel,
  getAssignmentStatusColor,
  formatActivityDate,
  formatActivityDateTime,
  formatHours,
  isAssignmentOverdue,
  isAssignmentDueSoon,
} from '@/lib/activity-utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'

export function MemberActivityDetailPage() {
  const { id: activityId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()
  const [showConfirm, setShowConfirm] = useState<'accept' | 'decline' | null>(
    null,
  )
  const [showStartConfirm, setShowStartConfirm] = useState(false)
  const [showProgressForm, setShowProgressForm] = useState(false)
  const [progressDescription, setProgressDescription] = useState('')
  const [progressStatus, setProgressStatus] = useState<'in_progress' | 'completed' | 'needs_revision'>('in_progress')

  // Fetch activity details
  const { data: activity, isLoading: activityLoading, error: activityError } =
    useActivity(activityId)

  // Fetch member's assignments to find if they're assigned to this activity
  const { data: assignments } = useMemberAssignments(user?.id, {
    skip: 0,
    limit: 100,
  })

  // Find the member's assignment to this activity (if any)
  const memberAssignment = assignments?.find(
    (a) => a.activity_id === activityId,
  )

  // Mutations
  const acceptMutation = useAcceptAssignment(memberAssignment?.id || '')
  const declineMutation = useDeclineAssignment(memberAssignment?.id || '')
  const startActivityMutation = useStartActivity(memberAssignment?.id || '')
  const submitProgressMutation = useSubmitProgressUpdate(activityId || '')

  // Progress hooks
  const { data: progress, isLoading: progressLoading } = useActivityProgress(activityId || '')

  // Evidence hooks
  const { data: evidence, isLoading: evidenceLoading, error: evidenceError } =
    useEvidenceGalleryQuery(activityId)

  // Derive read-only progress timeline entries from the backend Progress record.
  // Historical entries stay read-only; the frontend never invents progress data.
  const timelineUpdates = useMemo<ProgressTimelineUpdate[]>(() => {
    if (!progress) return []

    const milestones = progress.milestone_completions ?? []
    if (milestones.length > 0) {
      return milestones.map((milestone, index) => ({
        id: `${progress.id}-milestone-${index}`,
        timestamp: milestone.completed_date,
        description: milestone.notes
          ? `${milestone.milestone_name} — ${milestone.notes}`
          : milestone.milestone_name,
        status: 'completed',
        created_by_name: progress.updated_by_name,
      }))
    }

    // No discrete milestones: surface the single progress record as one entry.
    if (progress.notes || progress.status) {
      return [
        {
          id: progress.id,
          timestamp: progress.last_updated,
          description: progress.notes ?? '',
          status: progress.status,
          created_by_name: progress.updated_by_name,
        },
      ]
    }

    return []
  }, [progress])

  if (!activityId) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Activity ID not found</p>
      </div>
    )
  }

  if (activityLoading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="h-32" />
          </Card>
        ))}
      </div>
    )
  }

  if (activityError || !activity) {
    return (
      <div className="space-y-6">
        <Button
          variant="ghost"
          onClick={() => navigate('/member/activities')}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Activities
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load activity. Please try again.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const handleAccept = async () => {
    if (!memberAssignment) return
    try {
      await acceptMutation.mutateAsync()
      setShowConfirm(null)
      toast({
        title: 'Success',
        description: 'Assignment accepted. You can now start the activity.',
        variant: 'success',
      })
    } catch (error) {
      logger.error('Failed to accept:', error)
      toast({
        title: 'Error',
        description: 'Failed to accept assignment. Please try again.',
        variant: 'destructive',
      })
    }
  }

  const handleDecline = async () => {
    if (!memberAssignment) return
    try {
      await declineMutation.mutateAsync()
      setShowConfirm(null)
      toast({
        title: 'Success',
        description: 'Assignment declined. You can view other activities.',
        variant: 'success',
      })
    } catch (error) {
      logger.error('Failed to decline:', error)
      toast({
        title: 'Error',
        description: 'Failed to decline assignment. Please try again.',
        variant: 'destructive',
      })
    }
  }

  const handleStartActivity = async () => {
    if (!memberAssignment) return
    try {
      await startActivityMutation.mutateAsync()
      setShowStartConfirm(false)
      toast({
        title: 'Success',
        description: 'Activity started successfully. You can now submit progress updates.',
        variant: 'success',
      })
    } catch (error) {
      logger.error('Failed to start activity:', error)
      toast({
        title: 'Error',
        description: 'Failed to start activity. Please try again.',
        variant: 'destructive',
      })
    }
  }

  const handleSubmitProgress = async () => {
    if (!activityId || !progressDescription.trim()) return
    try {
      await submitProgressMutation.mutateAsync({
        status: progressStatus,
        description: progressDescription,
        evidence_ids: [],
        notes: '',
      })
      setProgressDescription('')
      setProgressStatus('in_progress')
      setShowProgressForm(false)
      toast({
        title: 'Success',
        description: 'Progress update submitted successfully.',
        variant: 'success',
      })
    } catch (error) {
      logger.error('Failed to submit progress:', error)
      toast({
        title: 'Error',
        description: 'Failed to submit progress. Please try again.',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <Button
        variant="ghost"
        onClick={() => navigate('/member/activities')}
        className="mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Activities
      </Button>

      {/* Activity Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-3">{activity.title}</h1>
              <div className="flex gap-2 mb-4 flex-wrap">
                <Badge className={getCategoryLabel(activity.category)}>
                  {getCategoryLabel(activity.category)}
                </Badge>
                <Badge className={getPriorityColor(activity.priority)}>
                  {getPriorityLabel(activity.priority)}
                </Badge>
                <Badge className={getActivityStatusColor(activity.status)}>
                  {getActivityStatusLabel(activity.status)}
                </Badge>
              </div>
              <p className="text-gray-600">
                Created by {activity.created_by_name} on{' '}
                {formatActivityDate(activity.created_date)}
              </p>
            </div>
            {activity.due_date && (
              <div className="text-right">
                <p className="text-sm text-gray-600 mb-1">Due Date</p>
                <p className="text-lg font-semibold">
                  {formatActivityDate(activity.due_date)}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Activity Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Description</h3>
            <p className="text-gray-700 whitespace-pre-wrap">
              {activity.description}
            </p>
          </div>

          {activity.instructions && (
            <div>
              <h3 className="font-semibold mb-2">Instructions</h3>
              <p className="text-gray-700 whitespace-pre-wrap">
                {activity.instructions}
              </p>
            </div>
          )}

          {activity.estimated_hours && (
            <div>
              <h3 className="font-semibold mb-2">Estimated Time</h3>
              <p className="text-gray-700">{formatHours(activity.estimated_hours)}</p>
            </div>
          )}

          {activity.success_criteria && activity.success_criteria.length > 0 && (
            <div>
              <h3 className="font-semibold mb-2">Success Criteria</h3>
              <ul className="space-y-1">
                {activity.success_criteria.map((criterion, idx) => (
                  <li key={idx} className="text-gray-700 flex items-start">
                    <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-green-600" />
                    {criterion}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assignment Status */}
      {memberAssignment ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Your Assignment Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-1">Status</p>
              <Badge className={getAssignmentStatusColor(memberAssignment.status)}>
                {getAssignmentStatusLabel(memberAssignment.status)}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Assigned Date</p>
                <p className="font-semibold">
                  {formatActivityDateTime(memberAssignment.assigned_date)}
                </p>
              </div>
              {memberAssignment.due_date && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Due Date</p>
                  <p className="font-semibold">
                    {formatActivityDate(memberAssignment.due_date)}
                  </p>
                </div>
              )}
              {memberAssignment.hours_estimated && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Estimated Hours</p>
                  <p className="font-semibold">
                    {formatHours(memberAssignment.hours_estimated)}
                  </p>
                </div>
              )}
            </div>

            {memberAssignment.notes && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Notes</p>
                <p className="text-gray-700 whitespace-pre-wrap">
                  {memberAssignment.notes}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            {memberAssignment.status === 'pending' && (
              <div className="flex gap-3 pt-4 border-t">
                {showConfirm === null ? (
                  <>
                    <Button
                      onClick={() => setShowConfirm('accept')}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Accept Assignment
                    </Button>
                    <Button
                      onClick={() => setShowConfirm('decline')}
                      variant="outline"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Decline Assignment
                    </Button>
                  </>
                ) : showConfirm === 'accept' ? (
                  <>
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        Are you sure you want to accept this assignment? You
                        will be committing to complete it by the due date.
                      </AlertDescription>
                    </Alert>
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={handleAccept}
                        disabled={acceptMutation.isPending}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {acceptMutation.isPending && (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        )}
                        Confirm Accept
                      </Button>
                      <Button
                        onClick={() => setShowConfirm(null)}
                        variant="outline"
                      >
                        Cancel
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        Are you sure you want to decline this assignment? The
                        slot may be offered to another member.
                      </AlertDescription>
                    </Alert>
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={handleDecline}
                        disabled={declineMutation.isPending}
                        variant="destructive"
                      >
                        {declineMutation.isPending && (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        )}
                        Confirm Decline
                      </Button>
                      <Button
                        onClick={() => setShowConfirm(null)}
                        variant="outline"
                      >
                        Cancel
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Start Activity Button for pending or accepted status */}
            {(memberAssignment.status === 'accepted' || memberAssignment.status === 'pending') && (
              <div className="flex gap-3 pt-4 border-t">
                {showStartConfirm ? (
                  <>
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        Are you sure you want to start this activity? You will begin
                        tracking your progress and will not be able to abandon it.
                      </AlertDescription>
                    </Alert>
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={handleStartActivity}
                        disabled={startActivityMutation.isPending}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {startActivityMutation.isPending && (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        )}
                        Start Activity
                      </Button>
                      <Button
                        onClick={() => setShowStartConfirm(false)}
                        variant="outline"
                      >
                        Cancel
                      </Button>
                    </div>
                  </>
                ) : (
                  <Button
                    onClick={() => setShowStartConfirm(true)}
                    className="bg-blue-600 hover:bg-blue-700 gap-2"
                  >
                    <Play className="h-4 w-4" />
                    Start Activity
                  </Button>
                )}
              </div>
            )}

            {/* Add Progress Update Button for in_progress status */}
            {memberAssignment.status === 'in_progress' && (
              <div className="flex gap-3 pt-4 border-t">
                {showProgressForm ? (
                  <div className="w-full space-y-3">
                    <textarea
                      placeholder="Describe your progress..."
                      value={progressDescription}
                      onChange={(e) => setProgressDescription(e.target.value)}
                      className="w-full p-2 border rounded-md text-sm"
                      rows={3}
                      disabled={submitProgressMutation.isPending}
                    />
                    <div className="flex gap-2">
                      <select
                        aria-label="Progress status"
                        value={progressStatus}
                        onChange={(e) =>
                          setProgressStatus(
                            e.target.value as 'in_progress' | 'completed' | 'needs_revision',
                          )
                        }
                        className="p-2 border rounded-md text-sm"
                        disabled={submitProgressMutation.isPending}
                      >
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="needs_revision">Needs Revision</option>
                      </select>
                      <Button
                        onClick={handleSubmitProgress}
                        disabled={!progressDescription.trim() || submitProgressMutation.isPending}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {submitProgressMutation.isPending && (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        )}
                        Submit
                      </Button>
                      <Button
                        onClick={() => setShowProgressForm(false)}
                        variant="outline"
                        disabled={submitProgressMutation.isPending}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    onClick={() => setShowProgressForm(true)}
                    className="bg-green-600 hover:bg-green-700 gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Progress Update
                  </Button>
                )}
              </div>
            )}

            {/* Due date warnings */}
            {memberAssignment.status !== 'declined' &&
              memberAssignment.status !== 'completed' && (
                <>
                  {isAssignmentOverdue(memberAssignment) && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        This assignment is overdue. Please complete and submit
                        your evidence as soon as possible.
                      </AlertDescription>
                    </Alert>
                  )}
                  {isAssignmentDueSoon(memberAssignment) && (
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        This assignment is due soon. Make sure to complete and
                        submit your evidence before the deadline.
                      </AlertDescription>
                    </Alert>
                  )}
                </>
              )}
          </CardContent>
        </Card>
      ) : (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You are not currently assigned to this activity. Contact an
            administrator if you would like to be assigned.
          </AlertDescription>
        </Alert>
      )}

      {/* Evidence Section */}
      {memberAssignment && (
        <>
          {/* Progress Timeline — reusable, read-only chronological view */}
          {memberAssignment.status !== 'pending' && memberAssignment.status !== 'declined' && (
            <div className="mt-6">
              <ActivityProgressTimeline
                updates={timelineUpdates}
                isLoading={progressLoading}
              />
            </div>
          )}

          {/* Review Feedback Section (Placeholder) */}
          {memberAssignment.admin_remarks && (
            <Card className="mt-6 border-blue-200 bg-blue-50">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Review Feedback
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-white p-3 rounded border border-blue-200">
                  <p className="text-sm text-gray-900">{memberAssignment.admin_remarks}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Offline / pending-evidence synchronization. Renders only when
              there is something to report (offline, pending, syncing, lost). */}
          <EvidenceSyncStatus
            activityId={activityId}
            onRecapture={() => navigate(`/member/activities/${activityId}/evidence`)}
            className="mt-6"
          />

          {/* Evidence Gallery */}
          <Card className="mt-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Evidence</CardTitle>
              <div className="flex gap-2">
                {memberAssignment.status === 'completed' && !memberAssignment.submission_date && (
                  <Button
                    onClick={() => navigate(`/member/activities/${memberAssignment.id}/submit`)}
                    size="sm"
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Submit for Review
                  </Button>
                )}
                {/* Editing evidence is allowed while working (accepted) or after
                    the admin requested changes (needs_revision). A submission
                    awaiting review, or a verified one, stays read-only. */}
                {(memberAssignment.status === 'accepted' ||
                  memberAssignment.review_status === 'needs_revision') && (
                  <Button
                    onClick={() => navigate(`/member/activities/${activityId}/evidence`)}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Evidence
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <EvidenceGallery
                evidence={evidence}
                isLoading={evidenceLoading}
                error={evidenceError}
              />
            </CardContent>
          </Card>

          {/* Submission Status */}
          {memberAssignment.review_status && (
            <Card className="mt-6 border-blue-200 bg-blue-50">
              <CardHeader>
                <CardTitle className="text-base">Submission Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Review Status</p>
                  <Badge
                    className={memberAssignment.review_status === 'pending' ? 'bg-yellow-100 text-yellow-800' : memberAssignment.review_status === 'verified' ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}
                  >
                    {memberAssignment.review_status === 'pending'
                      ? 'Pending Review'
                      : memberAssignment.review_status === 'verified'
                        ? 'Verified'
                        : 'Needs Changes'}
                  </Badge>
                </div>
                {memberAssignment.submission_date && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">Submitted</p>
                    <p className="text-sm text-gray-900">
                      {formatActivityDateTime(memberAssignment.submission_date)}
                    </p>
                  </div>
                )}
                {memberAssignment.admin_remarks && (
                  <div className="bg-white p-3 rounded border border-blue-200">
                    <p className="text-xs font-semibold text-gray-700 mb-1">Admin Feedback:</p>
                    <p className="text-sm text-gray-900">{memberAssignment.admin_remarks}</p>
                  </div>
                )}
                {memberAssignment.review_status === 'needs_revision' && (
                  <Button
                    onClick={() => navigate(`/member/activities/${memberAssignment.id}/submit`)}
                    className="w-full bg-orange-600 hover:bg-orange-700"
                  >
                    Resubmit with Changes
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
