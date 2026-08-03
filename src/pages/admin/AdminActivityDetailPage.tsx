import { logger } from '@/lib/logger'
/**
 * Admin Activity Detail Page — Phase 3 Milestone 12
 *
 * Displays full activity details, assignments, progress, evidence, and reviews.
 * Supports editing, lifecycle transitions, and administrative actions.
 */

import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { AlertCircle, Edit2, Archive, Trash2, CheckCircle, XCircle, Loader2, Users } from 'lucide-react'
import {
  useActivity,
  useDeleteActivity,
  usePublishActivity,
  useCancelActivity,
  useArchiveActivity,
} from '@/hooks/use-activity-management'
import {
  getActivityStatusLabel,
  getActivityStatusColor,
  getPriorityLabel,
  getPriorityColor,
  getCategoryLabel,
  getActivityStats,
  canEdit,
  canPublish,
  canCancel,
  canArchive,
} from '@/lib/activity-utils'
import { isApiError } from '@/lib/api'
import { BulkAssignmentDialog } from '@/components/BulkAssignmentDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'

export function AdminActivityDetailPage() {
  const { id: activityId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'cancel' | 'archive' | 'delete' | null>(null)
  const [showBulkAssignment, setShowBulkAssignment] = useState(false)

  // All hooks must be called unconditionally at the top
  const { data: activity, isLoading, error, refetch } = useActivity(activityId)
  const deleteMutation = useDeleteActivity()
  const publishMutation = usePublishActivity(activityId || '')
  const cancelMutation = useCancelActivity(activityId || '')
  const archiveMutation = useArchiveActivity(activityId || '')

  if (!activityId) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Activity ID not found</p>
      </div>
    )
  }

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

  if (error || !activity) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load activity. Please try again.
        </AlertDescription>
      </Alert>
    )
  }

  const stats = getActivityStats(activity)
  const isEditable = canEdit(activity)

  const handleEdit = () => {
    navigate(`/admin/activities/${activityId}/edit`)
  }

  const handlePublishClick = async () => {
    try {
      await publishMutation.mutateAsync({})
    } catch (error) {
      logger.error('Failed to publish:', error)
    }
  }

  const handleCancelClick = () => {
    setConfirmAction('cancel')
    setShowConfirmDialog(true)
  }

  const handleArchiveClick = () => {
    setConfirmAction('archive')
    setShowConfirmDialog(true)
  }

  const handleDeleteClick = () => {
    setConfirmAction('delete')
    setShowConfirmDialog(true)
  }

  const handleConfirmAction = async () => {
    try {
      switch (confirmAction) {
        case 'cancel':
          await cancelMutation.mutateAsync({ reason: '' })
          break
        case 'archive':
          await archiveMutation.mutateAsync({})
          break
        case 'delete':
          await deleteMutation.mutateAsync(activityId)
          navigate('/admin/activities')
          break
      }
      setShowConfirmDialog(false)
    } catch (error) {
      logger.error('Action failed:', error)
    }
  }

  // A lifecycle action the backend rejected — e.g. an invalid state transition
  // (409). Previously these were only logged, so the button appeared to do
  // nothing; now the reason is shown to the administrator.
  const lifecycleError =
    (publishMutation.isError && publishMutation.error) ||
    (cancelMutation.isError && cancelMutation.error) ||
    (archiveMutation.isError && archiveMutation.error) ||
    (deleteMutation.isError && deleteMutation.error) ||
    null

  return (
    <div className="space-y-6">
      {lifecycleError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>
            {isApiError(lifecycleError)
              ? lifecycleError.message
              : 'That action could not be completed. Please try again.'}
          </AlertDescription>
        </Alert>
      )}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{activity.title}</h1>
          <div className="flex flex-wrap gap-2 mt-3">
            <Badge className={getActivityStatusColor(activity.status)}>
              {getActivityStatusLabel(activity.status)}
            </Badge>
            <Badge className={getPriorityColor(activity.priority)}>
              {getPriorityLabel(activity.priority)}
            </Badge>
            <Badge variant="outline">
              {getCategoryLabel(activity.category)}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {isEditable && (
            <Button onClick={handleEdit} variant="outline" className="gap-2">
              <Edit2 className="h-4 w-4" />
              Edit
            </Button>
          )}
          {canPublish(activity) && (
            <Button
              onClick={handlePublishClick}
              className="gap-2"
              disabled={publishMutation.isPending}
            >
              {publishMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Publish
            </Button>
          )}
          <Button
            onClick={() => setShowBulkAssignment(true)}
            variant="outline"
            className="gap-2"
          >
            <Users className="h-4 w-4" />
            Assign Members
          </Button>
        </div>
      </div>

      {/* Activity Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-700">Description</p>
            <p className="mt-1 text-gray-900">{activity.description}</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-700">Created by</p>
              <p className="mt-1 text-gray-900">{activity.created_by_name}</p>
            </div>
            {activity.event_title && (
              <div>
                <p className="text-sm font-medium text-gray-700">Event</p>
                <p className="mt-1 text-gray-900">{activity.event_title}</p>
              </div>
            )}
            {activity.estimated_hours && (
              <div>
                <p className="text-sm font-medium text-gray-700">Estimated Hours</p>
                <p className="mt-1 text-gray-900">{activity.estimated_hours}</p>
              </div>
            )}
            {activity.due_date && (
              <div>
                <p className="text-sm font-medium text-gray-700">Due Date</p>
                <p className="mt-1 text-gray-900">
                  {new Date(activity.due_date).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>

          {activity.instructions && (
            <div>
              <p className="text-sm font-medium text-gray-700">Instructions</p>
              <p className="mt-1 text-gray-900 whitespace-pre-line">
                {activity.instructions}
              </p>
            </div>
          )}

          {activity.success_criteria && activity.success_criteria.length > 0 && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Success Criteria</p>
              <ul className="list-disc list-inside space-y-1 text-gray-900">
                {activity.success_criteria.map((criterion, i) => (
                  <li key={i}>{criterion}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{stats.totalAssignments}</div>
              <p className="text-sm text-gray-600 mt-1">
                {stats.totalAssignments === 1 ? 'Assignment' : 'Assignments'}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {stats.completedAssignments}
              </div>
              <p className="text-sm text-gray-600 mt-1">Completed</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.evidenceCount}</div>
              <p className="text-sm text-gray-600 mt-1">
                {stats.evidenceCount === 1 ? 'Evidence' : 'Evidences'}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {stats.approvedReviews}
              </div>
              <p className="text-sm text-gray-600 mt-1">Approved</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assignments Section */}
      {activity.assignments && activity.assignments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Assignments ({activity.assignments.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activity.assignments.map((assignment) => (
                <div key={assignment.id} className="border-t pt-4 first:border-t-0 first:pt-0">
                  <p className="font-medium">{assignment.assigned_to_name}</p>
                  <p className="text-sm text-gray-600">
                    Status: <Badge variant="outline">{assignment.status}</Badge>
                  </p>
                  {assignment.hours_completed && (
                    <p className="text-sm text-gray-600">
                      Hours: {assignment.hours_completed} / {assignment.hours_estimated || 'N/A'}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Progress Section */}
      {activity.progress && (
        <Card>
          <CardHeader>
            <CardTitle>Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-medium">Overall Progress</p>
                  <p className="text-sm font-bold">
                    {Math.round(activity.progress.percent_complete)}%
                  </p>
                </div>
                <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${activity.progress.percent_complete}%` }}
                  />
                </div>
              </div>
              {activity.progress.milestone_completions &&
                activity.progress.milestone_completions.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">Milestones</p>
                    <div className="space-y-2">
                      {activity.progress.milestone_completions.map((milestone, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span>{milestone.milestone_name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        {canCancel(activity) && (
          <Button
            variant="outline"
            onClick={handleCancelClick}
            className="text-red-600 hover:text-red-700"
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <XCircle className="h-4 w-4 mr-2" />
            )}
            Cancel Activity
          </Button>
        )}
        {canArchive(activity) && (
          <Button
            variant="outline"
            onClick={handleArchiveClick}
            className="text-purple-600 hover:text-purple-700"
            disabled={archiveMutation.isPending}
          >
            {archiveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Archive className="h-4 w-4 mr-2" />
            )}
            Archive
          </Button>
        )}
        {isEditable && (
          <Button
            variant="outline"
            onClick={handleDeleteClick}
            className="text-red-600 hover:text-red-700 ml-auto"
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Trash2 className="h-4 w-4 mr-2" />
            )}
            Delete
          </Button>
        )}
      </div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>
                {confirmAction === 'cancel' && 'Cancel Activity?'}
                {confirmAction === 'archive' && 'Archive Activity?'}
                {confirmAction === 'delete' && 'Delete Activity?'}
              </CardTitle>
              <p className="text-sm text-gray-600 mt-2">
                {confirmAction === 'cancel' &&
                  'This will cancel the activity and mark all active assignments as cancelled.'}
                {confirmAction === 'archive' &&
                  'This will move the activity to archive status.'}
                {confirmAction === 'delete' &&
                  'This action cannot be undone. The activity will be permanently deleted.'}
              </p>
            </CardHeader>
            <CardContent className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowConfirmDialog(false)}
              >
                Keep Activity
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700"
                onClick={handleConfirmAction}
              >
                {confirmAction === 'delete' ? 'Delete' : 'Confirm'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bulk Assignment Dialog */}
      {showBulkAssignment && activity && (
        <BulkAssignmentDialog
          activityId={activityId || ''}
          activityTitle={activity.title}
          existingAssignments={activity.assignments}
          availableMembers={[
            // Mock data - in real implementation, fetch from API
            { id: 'user-1', name: 'Alice Johnson', email: 'alice@example.com' },
            { id: 'user-2', name: 'Bob Smith', email: 'bob@example.com' },
            { id: 'user-3', name: 'Charlie Davis', email: 'charlie@example.com' },
            { id: 'user-4', name: 'Diana Wilson', email: 'diana@example.com' },
            { id: 'user-5', name: 'Eve Martinez', email: 'eve@example.com' },
          ]}
          onClose={() => setShowBulkAssignment(false)}
          onSuccess={() => {
            setShowBulkAssignment(false)
            refetch()
          }}
        />
      )}
    </div>
  )
}
