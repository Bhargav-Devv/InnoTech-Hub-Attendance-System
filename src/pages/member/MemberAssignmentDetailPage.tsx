import { logger } from '@/lib/logger'
/**
 * Member Assignment Detail Page — Phase 3 Milestone 13
 *
 * Displays detailed view of a single assignment with:
 * - Assignment information (assigned date, due date, hours)
 * - Activity title and link
 * - Accept/Decline buttons (if pending status)
 * - Evidence submission section
 * - Progress tracking
 * - Admin notes
 */

import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle,
  Clock,
  AlertTriangle,
  Upload,
  Loader2,
} from 'lucide-react'
import { useMemberAssignment, useSubmitEvidence } from '@/hooks/use-member-assignments'
import { useAcceptAssignment, useDeclineAssignment } from '@/hooks/use-member-assignments'
import {
  getAssignmentStatusLabel,
  getAssignmentStatusColor,
  formatActivityDate,
  formatActivityDateTime,
  isAssignmentOverdue,
  isAssignmentDueSoon,
} from '@/lib/activity-utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'

export function MemberAssignmentDetailPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>()
  const navigate = useNavigate()
  const [declineConfirm, setDeclineConfirm] = useState(false)
  const [fileInput, setFileInput] = useState<File | null>(null)
  const [uploadInProgress, setUploadInProgress] = useState(false)

  // Query hooks
  const { data: assignment, isLoading, error, refetch } = useMemberAssignment(assignmentId)

  // Mutation hooks
  const acceptMutation = useAcceptAssignment()
  const declineMutation = useDeclineAssignment()
  const submitEvidenceMutation = useSubmitEvidence()

  if (isLoading) {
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

  if (error || !assignment) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>Failed to load assignment. Please try again.</AlertDescription>
      </Alert>
    )
  }

  const handleAccept = async () => {
    try {
      await acceptMutation.mutateAsync(assignment.id)
      await refetch()
    } catch (err) {
      logger.error('Failed to accept assignment:', err)
    }
  }

  const handleDecline = async () => {
    try {
      await declineMutation.mutateAsync(assignment.id)
      setDeclineConfirm(false)
      await refetch()
    } catch (err) {
      logger.error('Failed to decline assignment:', err)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.currentTarget.files
    if (files && files.length > 0) {
      setFileInput(files[0])
    }
  }

  const handleSubmitEvidence = async () => {
    if (!fileInput) return

    setUploadInProgress(true)
    try {
      const formData = new FormData()
      formData.append('file', fileInput)
      formData.append(
        'title',
        `Evidence - ${formatActivityDateTime(new Date().toISOString())}`,
      )

      await submitEvidenceMutation.mutateAsync({
        assignmentId: assignment.id,
        evidence: formData,
      })

      setFileInput(null)
      await refetch()
    } catch (err) {
      logger.error('Failed to submit evidence:', err)
    } finally {
      setUploadInProgress(false)
    }
  }

  const canAccept = assignment.status === 'pending'
  const canDecline = assignment.status === 'pending'
  const progressPercent = assignment.hours_estimated
    ? Math.round(
        ((assignment.hours_completed || 0) / assignment.hours_estimated) * 100,
      )
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <h1 className="text-3xl font-bold tracking-tight">Assignment Details</h1>
            <p className="text-gray-600 mt-1">{assignment.activity_title}</p>
          </div>
          <Badge className={getAssignmentStatusColor(assignment.status)}>
            {getAssignmentStatusLabel(assignment.status)}
          </Badge>
        </div>
      </div>

      {/* Activity Link */}
      <Button
        variant="outline"
        onClick={() => navigate(`/member/activities/${assignment.activity_id}`)}
        className="text-blue-600 hover:text-blue-700"
      >
        View Full Activity
      </Button>

      {/* Assignment Information */}
      <Card>
        <CardHeader>
          <CardTitle>Assignment Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Assigned Date</p>
              <p className="text-base text-gray-900 mt-1">
                {formatActivityDate(assignment.assigned_date)}
              </p>
            </div>

            {assignment.start_date && (
              <div>
                <p className="text-sm font-medium text-gray-600">Start Date</p>
                <p className="text-base text-gray-900 mt-1">
                  {formatActivityDate(assignment.start_date)}
                </p>
              </div>
            )}

            {assignment.due_date && (
              <div>
                <p className="text-sm font-medium text-gray-600">Due Date</p>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className={
                      isAssignmentOverdue(assignment)
                        ? 'text-red-600 font-semibold'
                        : 'text-gray-900'
                    }
                  >
                    {formatActivityDate(assignment.due_date)}
                  </span>
                  {isAssignmentOverdue(assignment) && (
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                  )}
                  {isAssignmentDueSoon(assignment) && !isAssignmentOverdue(assignment) && (
                    <Clock className="h-4 w-4 text-yellow-600" />
                  )}
                </div>
              </div>
            )}

            {assignment.hours_estimated && (
              <div>
                <p className="text-sm font-medium text-gray-600">Hours</p>
                <p className="text-base text-gray-900 mt-1">
                  {assignment.hours_completed || 0} / {assignment.hours_estimated}
                </p>
              </div>
            )}
          </div>

          {/* Activity Category and Priority */}
          <div className="flex flex-wrap gap-2">
            {assignment.activity_category && (
              <Badge variant="outline" className="capitalize">
                {assignment.activity_category.replace('_', ' ')}
              </Badge>
            )}
            {assignment.activity_priority && (
              <Badge variant="outline" className="capitalize">
                {assignment.activity_priority}
              </Badge>
            )}
          </div>

          {/* Warnings */}
          {isAssignmentOverdue(assignment) && assignment.status !== 'completed' && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                This assignment is overdue. Please complete it as soon as possible.
              </AlertDescription>
            </Alert>
          )}

          {isAssignmentDueSoon(assignment) &&
            !isAssignmentOverdue(assignment) &&
            assignment.status !== 'completed' && (
              <Alert>
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  This assignment is due soon. Please plan to complete it.
                </AlertDescription>
              </Alert>
            )}
        </CardContent>
      </Card>

      {/* Progress Tracking */}
      {assignment.hours_estimated && assignment.hours_estimated > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm font-medium text-gray-700">Completion</p>
              <p className="text-sm font-semibold text-gray-900">{progressPercent}%</p>
            </div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Admin Notes */}
      {assignment.admin_notes && (
        <Card>
          <CardHeader>
            <CardTitle>Admin Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 p-4 rounded border border-gray-200">
              <p className="text-sm text-gray-900">{assignment.admin_notes}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      {assignment.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 p-4 rounded border border-gray-200">
              <p className="text-sm text-gray-900">{assignment.notes}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Evidence Submission Section */}
      {assignment.status === 'accepted' && (
        <Card>
          <CardHeader>
            <CardTitle>Submit Evidence</CardTitle>
            <p className="text-sm text-gray-600 mt-2">
              Upload files to prove completion of the assignment
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <input
                type="file"
                onChange={handleFileSelect}
                className="flex-1"
                disabled={uploadInProgress}
              />
              <Button
                onClick={handleSubmitEvidence}
                disabled={!fileInput || uploadInProgress}
                className="gap-2"
              >
                {uploadInProgress ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Upload
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      {(canAccept || canDecline) && (
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-2">
            {canAccept && (
              <Button
                onClick={handleAccept}
                disabled={acceptMutation.isPending}
                className="flex-1 gap-2"
              >
                {acceptMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                <CheckCircle className="h-4 w-4" />
                Accept Assignment
              </Button>
            )}
            {canDecline && (
              <Button
                variant="outline"
                onClick={() => setDeclineConfirm(true)}
                disabled={declineMutation.isPending}
                className="flex-1 gap-2 text-red-600 hover:text-red-700"
              >
                {declineMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Decline Assignment
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {assignment.status === 'accepted' && (
        <Alert>
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">
            ✓ You have accepted this assignment
          </AlertDescription>
        </Alert>
      )}

      {/* Decline Confirmation Dialog */}
      {declineConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Decline Assignment?</CardTitle>
              <p className="text-sm text-gray-600 mt-2">
                Are you sure you want to decline this assignment? This action cannot be undone.
              </p>
            </CardHeader>
            <CardContent className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDeclineConfirm(false)}>
                Keep Assignment
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700"
                onClick={handleDecline}
                disabled={declineMutation.isPending}
              >
                {declineMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                )}
                Decline
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

