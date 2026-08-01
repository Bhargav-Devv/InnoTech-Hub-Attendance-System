import { logger } from '@/lib/logger'
/**
 * Admin Activity Review Page — Milestone 16: Phase 5-7
 *
 * Allows admin to review member submissions.
 * Features:
 * - Display submitted progress and evidence
 * - Previous review history
 * - Review actions: approve, reject, needs_revision, verify
 * - Admin remarks
 * - Revision deadline setting
 * - Review state management
 */

import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, AlertCircle, CheckCircle, MessageSquare } from 'lucide-react'
import { useMemberAssignment } from '@/hooks/use-member-assignments'
import { useActivity } from '@/hooks/use-activity-management'
import { useEvidenceGalleryQuery } from '@/hooks/use-evidence-upload'
import { useAssignmentReviews, useReviewSubmission, useVerifyReview } from '@/hooks/use-activity-management'
import {
  getReviewStatusLabel,
  getReviewStatusColor,
  formatActivityDate,
  formatActivityDateTime,
} from '@/lib/activity-utils'
import { EvidenceGallery } from '@/components/evidence/EvidenceGallery'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'

export function AdminActivityReviewPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>()
  const navigate = useNavigate()
  const [reviewAction, setReviewAction] = useState<'approve' | 'needs_revision' | 'rejected' | null>(null)
  const [remarks, setRemarks] = useState('')
  const [revisionDeadline, setRevisionDeadline] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)

  // Fetch assignment
  const { data: assignment, isLoading: assignmentLoading, error: assignmentError } =
    useMemberAssignment(assignmentId)

  // Fetch activity
  const { data: activity, isLoading: activityLoading } = useActivity(
    assignment?.activity_id,
    { enabled: !!assignment?.activity_id },
  )

  // Fetch evidence
  const { data: evidence, isLoading: evidenceLoading, error: evidenceError } =
    useEvidenceGalleryQuery(assignment?.activity_id, {
      enabled: !!assignment?.activity_id,
    })

  // Fetch review history
  const { data: reviewHistory = [], isLoading: reviewsLoading } = useAssignmentReviews(assignmentId)

  // Review mutations
  const reviewMutation = useReviewSubmission()
  const verifyMutation = useVerifyReview()

  if (!assignmentId) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Assignment ID not found</p>
      </div>
    )
  }

  if (assignmentLoading || activityLoading || evidenceLoading || reviewsLoading) {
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

  if (assignmentError || !assignment) {
    return (
      <div className="space-y-6">
        <Button
          variant="ghost"
          onClick={() => navigate('/admin/review-queue')}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Review Queue
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Failed to load assignment. Please try again.</AlertDescription>
        </Alert>
      </div>
    )
  }

  const handleReview = async () => {
    if (!reviewAction || !remarks.trim()) {
      return
    }

    const payload = {
      status: reviewAction as 'approved' | 'needs_revision' | 'rejected',
      remarks,
      revision_required_by:
        reviewAction === 'needs_revision' && revisionDeadline ? revisionDeadline : undefined,
    }

    try {
      await reviewMutation.mutateAsync({
        assignmentId: assignmentId!,
        payload,
      })
      setShowConfirm(false)
      setReviewAction(null)
      setRemarks('')
      setRevisionDeadline('')
    } catch (error) {
      logger.error('Failed to review:', error)
    }
  }

  const handleVerify = async () => {
    try {
      await verifyMutation.mutateAsync({
        assignmentId: assignmentId!,
        payload: {
          remarks: 'Submission verified and complete',
        },
      })
      navigate('/admin/review-queue')
    } catch (error) {
      logger.error('Failed to verify:', error)
    }
  }

  const isSubmitted = assignment.review_status === 'pending'
  const isVerified = assignment.review_status === 'verified'
  const canVerify = assignment.review_status === 'approved'

  return (
    <div className="space-y-6">
      {/* Header */}
      <Button
        variant="ghost"
        onClick={() => navigate('/admin/review-queue')}
        className="mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Review Queue
      </Button>

      {/* Submission Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">{activity?.title || 'Untitled'}</h1>
              <p className="text-gray-600">
                Submitted by <span className="font-semibold">{assignment.assigned_to_name}</span> on{' '}
                {assignment.submission_date
                  ? formatActivityDateTime(assignment.submission_date)
                  : 'Unknown'}
              </p>
            </div>
            <Badge className={getReviewStatusColor(assignment.review_status || 'pending')}>
              {getReviewStatusLabel(assignment.review_status || 'pending')}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Member & Activity Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Member Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Member Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-700">Member Name</p>
              <p className="text-lg font-semibold text-gray-900">{assignment.assigned_to_name}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">Hours Reported</p>
              <p className="text-lg font-semibold text-gray-900">
                {assignment.hours_completed || 0} / {assignment.hours_estimated || 'N/A'} hours
              </p>
            </div>
            {assignment.due_date && (
              <div>
                <p className="text-sm font-medium text-gray-700">Due Date</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatActivityDate(assignment.due_date)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Activity Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {activity?.category && (
              <div>
                <p className="text-sm font-medium text-gray-700">Category</p>
                <Badge variant="outline" className="capitalize">
                  {activity.category.replace('_', ' ')}
                </Badge>
              </div>
            )}
            {activity?.priority && (
              <div>
                <p className="text-sm font-medium text-gray-700">Priority</p>
                <Badge variant="outline" className="capitalize">
                  {activity.priority}
                </Badge>
              </div>
            )}
            {activity?.estimated_hours && (
              <div>
                <p className="text-sm font-medium text-gray-700">Estimated Hours</p>
                <p className="text-gray-900">{activity.estimated_hours} hours</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Evidence Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Submitted Evidence
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EvidenceGallery
            evidence={evidence}
            isLoading={evidenceLoading}
            error={evidenceError}
          />
        </CardContent>
      </Card>

      {/* Review History */}
      {reviewHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Review History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {reviewHistory.map((review) => (
                <div key={review.id} className="border-t pt-4 first:border-t-0 first:pt-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {getReviewStatusLabel(review.status)} by {review.reviewed_by_name}
                      </p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {formatActivityDateTime(review.reviewed_date)}
                      </p>
                    </div>
                    <Badge className={getReviewStatusColor(review.status)}>
                      {review.status}
                    </Badge>
                  </div>
                  {review.remarks && (
                    <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded border border-gray-200">
                      {review.remarks}
                    </p>
                  )}
                  {review.revision_required_by && (
                    <p className="text-xs text-orange-700 mt-2">
                      Revision required by: {formatActivityDate(review.revision_required_by)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Review Form */}
      {!isVerified && isSubmitted && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Your Review
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Review Decision</p>
              <div className="grid grid-cols-3 gap-2">
                {(['approve', 'needs_revision', 'rejected'] as const).map((action) => (
                  <Button
                    key={action}
                    variant={reviewAction === action ? 'default' : 'outline'}
                    onClick={() => setReviewAction(action)}
                    className="capitalize"
                  >
                    {action === 'approve' && '✓ Approve'}
                    {action === 'needs_revision' && '△ Needs Changes'}
                    {action === 'rejected' && '✗ Reject'}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Remarks / Feedback
              </label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Provide detailed feedback for the member..."
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                rows={4}
              />
            </div>

            {reviewAction === 'needs_revision' && (
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Revision Deadline
                </label>
                <input
                  type="date"
                  value={revisionDeadline}
                  onChange={(e) => setRevisionDeadline(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                />
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setReviewAction(null)
                  setRemarks('')
                }}
                className="flex-1"
              >
                Clear
              </Button>
              <Button
                onClick={() => setShowConfirm(true)}
                disabled={!reviewAction || !remarks.trim()}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                Submit Review
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Verify Button (for approved submissions) */}
      {canVerify && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <p className="font-semibold mb-2">Submission Approved</p>
            <p className="text-sm mb-4">
              Mark this submission as verified to complete the review process.
            </p>
            <Button
              onClick={handleVerify}
              disabled={verifyMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              Mark as Verified
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Verification Success */}
      {isVerified && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <p className="font-semibold mb-2">✓ Verified & Complete</p>
            <p className="text-sm">
              This submission has been reviewed and verified by {assignment.verified_by_name} on{' '}
              {assignment.verified_date ? formatActivityDate(assignment.verified_date) : 'unknown date'}.
            </p>
            {assignment.admin_remarks && (
              <p className="text-sm mt-2">Remarks: {assignment.admin_remarks}</p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>
                {reviewAction === 'approve' && 'Approve Submission?'}
                {reviewAction === 'needs_revision' && 'Request Changes?'}
                {reviewAction === 'rejected' && 'Reject Submission?'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">
                {reviewAction === 'approve' &&
                  'This submission will be marked as approved. The member will be notified.'}
                {reviewAction === 'needs_revision' &&
                  'The member will be asked to make changes and resubmit by the specified deadline.'}
                {reviewAction === 'rejected' &&
                  'This submission will be rejected. The member will be notified of the rejection.'}
              </p>
              <div className="bg-gray-50 p-3 rounded border border-gray-200 max-h-32 overflow-y-auto">
                <p className="text-xs font-semibold text-gray-700 mb-1">Your Remarks:</p>
                <p className="text-sm text-gray-900">{remarks}</p>
              </div>
              <div className="flex gap-2 justify-end pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setShowConfirm(false)}
                >
                  Back
                </Button>
                <Button
                  onClick={handleReview}
                  disabled={reviewMutation.isPending}
                  className={
                    reviewAction === 'approve'
                      ? 'bg-green-600 hover:bg-green-700'
                      : reviewAction === 'needs_revision'
                        ? 'bg-orange-600 hover:bg-orange-700'
                        : 'bg-red-600 hover:bg-red-700'
                  }
                >
                  {reviewMutation.isPending ? 'Submitting...' : 'Confirm Review'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
