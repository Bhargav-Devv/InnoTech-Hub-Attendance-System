/**
 * Member Activities Page — Phase 2: Pages & Workflows
 * Milestone 14 — Browse assigned activities with status filtering and pagination
 */

import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ChevronRight,
  Calendar,
  Flag,
  Clock,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useMemberActivities } from '@/hooks/use-member-activities'
import {
  getActivityStatusLabel,
  getActivityStatusColor,
  getPriorityLabel,
  getPriorityColor,
} from '@/lib/activity-utils'
import { PageHeader } from '@/pages/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { AssignmentStatus } from '@/types/activity'

export function MemberActivitiesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [selectedStatus, setSelectedStatus] = useState<AssignmentStatus | 'all'>('all')
  const [currentPage, setCurrentPage] = useState(0)
  const itemsPerPage = 10

  // Fetch member's activities
  const {
    data: activities = [],
    isLoading,
    error,
    refetch,
  } = useMemberActivities(user?.id || '', {
    skip: currentPage * itemsPerPage,
    limit: itemsPerPage,
  })

  // Filter by status if selected
  const filteredActivities = useMemo(() => {
    if (selectedStatus === 'all') return activities
    return activities.filter((a) => a.status === selectedStatus)
  }, [activities, selectedStatus])

  const handleActivityClick = (_activityId: string, assignmentId: string) => {
    navigate(`/member/activities/${assignmentId}`)
  }

  const statuses: Array<{ value: AssignmentStatus | 'all'; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'accepted', label: 'Accepted' },
    { value: 'completed', label: 'Completed' },
    { value: 'declined', label: 'Declined' },
  ]

  return (
    <div className="space-y-6 py-8">
      <PageHeader
        title="My Activities"
        description="Browse your assigned activities and track progress"
      />

      {/* Status Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filter by Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {statuses.map((status) => (
              <Button
                key={status.value}
                onClick={() => {
                  setSelectedStatus(status.value)
                  setCurrentPage(0)
                }}
                variant={selectedStatus === status.value ? 'default' : 'outline'}
                size="sm"
              >
                {status.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-32 pt-6" />
            </Card>
          ))}
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="flex items-center gap-3 pt-6">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <div>
              <p className="text-sm font-medium text-red-900">Failed to load activities</p>
              <p className="text-sm text-red-700">Please try refreshing the page.</p>
            </div>
            <Button
              onClick={() => refetch()}
              variant="ghost"
              size="sm"
              className="ml-auto"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredActivities.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Clock className="h-12 w-12 text-gray-300" />
            <p className="mt-4 text-center text-lg font-medium text-gray-600">
              No activities assigned yet
            </p>
            <p className="text-center text-sm text-gray-500">
              When an admin assigns you an activity, it will appear here.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Activities List */}
      {!isLoading && !error && filteredActivities.length > 0 && (
        <div className="space-y-3">
          {filteredActivities.map((activity) => (
            <Card
              key={activity.id}
              onClick={() => handleActivityClick(activity.activity_id, activity.id)}
              className="cursor-pointer transition-all hover:shadow-md"
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    {/* Title */}
                    <h3 className="font-semibold">{activity.activity_title}</h3>

                    {/* Meta Info */}
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      {/* Event (if any) */}
                      {activity.activity_category && (
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          <span>{activity.activity_category}</span>
                        </div>
                      )}

                      {/* Priority */}
                      {activity.activity_priority && (
                        <div className="flex items-center gap-1">
                          <Flag className={`h-4 w-4 ${getPriorityColor(activity.activity_priority)}`} />
                          <span>{getPriorityLabel(activity.activity_priority)}</span>
                        </div>
                      )}
                    </div>

                    {/* Status & Update */}
                    <div className="flex items-center justify-between pt-2">
                      <span
                        className={`inline-block rounded px-2 py-1 text-xs font-medium ${getActivityStatusColor(activity.status)} text-white`}
                      >
                        {getActivityStatusLabel(activity.status)}
                      </span>
                      {activity.start_date && (
                        <span className="text-xs text-gray-500">
                          Started {new Date(activity.start_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Arrow */}
                  <ChevronRight className="h-5 w-5 text-gray-400" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && !error && filteredActivities.length >= itemsPerPage && (
        <div className="flex items-center justify-between pt-4">
          <Button
            onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
            disabled={currentPage === 0}
            variant="outline"
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {currentPage + 1}
          </span>
          <Button
            onClick={() => setCurrentPage(currentPage + 1)}
            variant="outline"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
