/**
 * Admin Review Queue Page — Milestone 16: Phase 3-4
 *
 * Displays all submissions awaiting admin review.
 * Features:
 * - List of pending submissions
 * - Member and activity information
 * - Submission timestamps
 * - Filtering and sorting
 * - Pagination
 * - Quick actions (View, Review)
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, CheckCircle } from 'lucide-react'
import { useSubmissionsForReview } from '@/hooks/use-activity-management'
import {
  getReviewStatusLabel,
  getReviewStatusColor,
  formatActivityDate,
  formatActivityDateTime,
} from '@/lib/activity-utils'
import type { ReviewStatus } from '@/types/activity'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'

type FilterStatus = 'all' | ReviewStatus

export function AdminReviewQueuePage() {
  const navigate = useNavigate()
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [sortBy, setSortBy] = useState<'submission_date' | 'due_date'>('submission_date')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(0)

  const pageSize = 20

  // Fetch submissions
  const { data: submissionsData, isLoading, error } = useSubmissionsForReview({
    skip: page * pageSize,
    limit: pageSize,
    status: filterStatus === 'all' ? undefined : [filterStatus],
    sort_by: sortBy,
    sort_order: sortOrder,
  })

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load submissions. Please try again.
        </AlertDescription>
      </Alert>
    )
  }

  const submissions = submissionsData?.items || []
  const total = submissionsData?.total || 0

  // Count by status
  const stats = {
    pending: submissions.filter((s) => s.review_status === 'pending').length,
    needs_revision: submissions.filter((s) => s.review_status === 'needs_revision').length,
    verified: submissions.filter((s) => s.review_status === 'verified').length,
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Review Queue</h1>
        <p className="text-gray-600 mt-1">Submissions awaiting your review</p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{total}</div>
              <p className="text-sm text-gray-600 mt-1">Total Submissions</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <p className="text-sm text-gray-600 mt-1">Pending Review</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{stats.needs_revision}</div>
              <p className="text-sm text-gray-600 mt-1">Needs Revision</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.verified}</div>
              <p className="text-sm text-gray-600 mt-1">Verified</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Filter by Status</p>
              <div className="flex flex-wrap gap-2">
                {(['all', 'pending', 'needs_revision', 'verified'] as const).map((status) => (
                  <Button
                    key={status}
                    variant={filterStatus === status ? 'default' : 'outline'}
                    onClick={() => {
                      setFilterStatus(status)
                      setPage(0)
                    }}
                    className="capitalize"
                  >
                    {status === 'all' ? 'All' : getReviewStatusLabel(status as ReviewStatus)}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Sort by</p>
              <div className="flex gap-2">
                <select
                  aria-label="Sort submissions by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'submission_date' | 'due_date')}
                  className="px-3 py-2 border border-gray-300 rounded text-sm"
                >
                  <option value="submission_date">Submission Date</option>
                  <option value="due_date">Due Date</option>
                </select>
                <Button
                  variant="outline"
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="text-sm"
                >
                  {sortOrder === 'asc' ? '↑ Ascending' : '↓ Descending'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Submissions List */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-24" />
            </Card>
          ))}
        </div>
      ) : submissions.length === 0 ? (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
            <p className="text-gray-600 font-medium mb-1">All caught up!</p>
            <p className="text-gray-500 text-sm">
              {filterStatus === 'all'
                ? 'No submissions awaiting review at this time.'
                : `No ${getReviewStatusLabel(filterStatus as ReviewStatus).toLowerCase()} submissions.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {submissions.map((submission) => (
            <Card key={submission.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {/* Header with title and status */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-gray-900 break-words">
                        {submission.activity_title || 'Untitled Activity'}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Submitted by <span className="font-medium">{submission.assigned_to_name}</span>
                      </p>
                    </div>
                    <Badge className={getReviewStatusColor(submission.review_status || 'pending')}>
                      {getReviewStatusLabel(submission.review_status || 'pending')}
                    </Badge>
                  </div>

                  {/* Details grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600 font-medium">Submitted</p>
                      {submission.submission_date ? (
                        <p className="text-gray-900 mt-1">
                          {formatActivityDateTime(submission.submission_date)}
                        </p>
                      ) : (
                        <p className="text-gray-500 mt-1">Not submitted</p>
                      )}
                    </div>
                    {submission.due_date && (
                      <div>
                        <p className="text-gray-600 font-medium">Due Date</p>
                        <p className="text-gray-900 mt-1">{formatActivityDate(submission.due_date)}</p>
                      </div>
                    )}
                    {submission.hours_completed && (
                      <div>
                        <p className="text-gray-600 font-medium">Hours Reported</p>
                        <p className="text-gray-900 mt-1">{submission.hours_completed} hrs</p>
                      </div>
                    )}
                    {submission.revision_required_by && submission.review_status === 'needs_revision' && (
                      <div>
                        <p className="text-gray-600 font-medium">Revision Deadline</p>
                        <p className="text-orange-700 mt-1">
                          {formatActivityDate(submission.revision_required_by)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Admin remarks if needs revision */}
                  {submission.review_status === 'needs_revision' && submission.admin_remarks && (
                    <div className="bg-orange-50 border border-orange-200 rounded p-3">
                      <p className="text-xs font-semibold text-orange-900 mb-1">
                        Changes Required:
                      </p>
                      <p className="text-sm text-orange-800">{submission.admin_remarks}</p>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex gap-2 pt-2 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate(
                          `/admin/submissions/${submission.id}/review`,
                        )
                      }
                      className="flex-1 gap-2"
                    >
                      <Eye className="h-4 w-4" />
                      View & Review
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {page + 1} of {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
            disabled={page === totalPages - 1}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
