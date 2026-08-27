/**
 * Member Activity List Page — Phase 3 Milestone 13
 *
 * Displays published activities available for members to view and apply for.
 * Supports filtering, searching, and pagination.
 * When accessed with ?session={id} query param, shows activities for that session only.
 */

import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import {
  Search,
  Filter,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Check,
} from 'lucide-react'
import { useActivityList, useSessionActivities, useChooseActivity } from '@/hooks/use-activity-management'
import { useMemberAssignments } from '@/hooks/use-member-assignments'
import { useEvent } from '@/hooks/use-events'
import {
  getActivityStatusColor,
  getPriorityColor,
  getCategoryLabel,
  getPriorityLabel,
  formatActivityDate,
} from '@/lib/activity-utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import type { ActivityPriority, ActivityCategory, ActivityStatus } from '@/types/activity'

const ITEMS_PER_PAGE = 10

export function MemberActivityPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session')
  
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<ActivityCategory | ''>('')
  const [priority, setPriority] = useState<ActivityPriority | ''>('')
  const [currentPage, setCurrentPage] = useState(0)

  // Fetch session details if sessionId is provided
  const { data: session } = useEvent(sessionId)

  // Fetch member's assignments to check if already assigned
  const { data: myAssignments } = useMemberAssignments()

  // Use session-scoped query if sessionId exists, otherwise use general activity list
  const sessionActivitiesQuery = useSessionActivities(sessionId ?? undefined, {
    enabled: !!sessionId,
  })

  // Calculate filters for general activity list
  const filters = {
    skip: currentPage * ITEMS_PER_PAGE,
    limit: ITEMS_PER_PAGE,
    status: ['PUBLISHED'] as ActivityStatus[],
    ...(category && { category: [category] }),
    ...(priority && { priority: [priority] }),
    ...(search && { search }),
  }

  const generalActivitiesQuery = useActivityList(filters, { enabled: !sessionId })
  
  // Choose activity mutation
  const chooseActivityMutation = useChooseActivity()

  // Determine which query result to use
  const isLoading = sessionId ? sessionActivitiesQuery.isLoading : generalActivitiesQuery.isLoading
  const error = sessionId ? sessionActivitiesQuery.error : generalActivitiesQuery.error
  
  // Transform session activities to match the expected format
  const activities = sessionId
    ? (sessionActivitiesQuery.data ?? []).map((activity) => ({
        id: activity.id,
        title: activity.title,
        category: activity.category,
        priority: activity.priority,
        status: activity.status,
        event_id: activity.event_id,
        event_title: activity.event_title,
        created_by_name: activity.created_by_name,
        created_date: activity.created_date,
        due_date: activity.due_date,
        assignment_count: activity.assignments?.length ?? 0,
        progress_percent: undefined,
      }))
    : (generalActivitiesQuery.data?.items ?? [])

  const total = sessionId ? activities.length : (generalActivitiesQuery.data?.total ?? 0)

  async function handleChooseActivity(activityId: string) {
    try {
      await chooseActivityMutation.mutateAsync(activityId)
      // Mutation hook handles cache invalidation
    } catch (err) {
      // Error is handled by the mutation hook
    }
  }

  // Check if activity is already assigned to current member
  const isAlreadyAssigned = (activityId: string): boolean => {
    if (!myAssignments) return false
    return myAssignments.some((assignment) => assignment.activity_id === activityId)
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">
            {sessionId ? 'Session Activities' : 'Activities'}
          </h1>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load activities. Please try again later.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const totalPages = total ? Math.ceil(total / ITEMS_PER_PAGE) : 0
  const hasNextPage = currentPage < totalPages - 1
  const hasPrevPage = currentPage > 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          {sessionId && (
            <Link
              to="/member/events"
              className="inline-flex items-center text-sm text-blue-600 hover:underline mb-2"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Sessions
            </Link>
          )}
          <h1 className="text-3xl font-bold">
            {sessionId ? (session?.title ?? 'Session Activities') : 'Activities'}
          </h1>
          <p className="text-gray-600 mt-1">
            {sessionId
              ? 'Choose an activity to participate in this session'
              : 'Browse and apply for volunteer activities'}
          </p>
        </div>
      </div>

      {/* Filters - only show for general activity list, not for session-specific */}
      {!sessionId && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Search */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by title or description..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      setCurrentPage(0)
                    }}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium mb-2">Category</label>
                <select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(e) => {
                    setCategory((e.target.value as ActivityCategory) || '')
                    setCurrentPage(0)
                  }}
                  className="flex h-10 w-full items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">All categories</option>
                  <option value="training">Training</option>
                  <option value="community_service">Community Service</option>
                  <option value="event_support">Event Support</option>
                  <option value="administrative">Administrative</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-sm font-medium mb-2">Priority</label>
                <select
                  aria-label="Filter by priority"
                  value={priority}
                  onChange={(e) => {
                    setPriority((e.target.value as ActivityPriority) || '')
                    setCurrentPage(0)
                  }}
                  className="flex h-10 w-full items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">All priorities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Activities List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : !activities || activities.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <Filter className="h-12 w-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-600">
              {sessionId
                ? 'No published activities available for this session yet'
                : 'No activities found matching your criteria'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {activities.map((activity) => (
            <Card
              key={activity.id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardContent className="pt-6">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-2">
                      {activity.title}
                    </h3>
                    <div className="flex gap-2 mb-3">
                      <Badge className={getCategoryLabel(activity.category)}>
                        {getCategoryLabel(activity.category)}
                      </Badge>
                      <Badge className={getPriorityColor(activity.priority)}>
                        {getPriorityLabel(activity.priority)}
                      </Badge>
                      <Badge className={getActivityStatusColor(activity.status)}>
                        Published
                      </Badge>
                    </div>
                    <p className="text-gray-600 text-sm mb-3">
                      Created by {activity.created_by_name}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    {activity.due_date && (
                      <p className="text-sm font-medium text-gray-700">
                        Due: {formatActivityDate(activity.due_date)}
                      </p>
                    )}
                    {activity.assignment_count > 0 && (
                      <p className="text-sm text-gray-600">
                        {activity.assignment_count} assigned
                      </p>
                    )}
                    {sessionId ? (
                      isAlreadyAssigned(activity.id) ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled
                          className="gap-2 bg-green-50 text-green-700 border-green-300"
                        >
                          <Check className="h-4 w-4" />
                          Already Assigned
                        </Button>
                      ) : (
                        <Button
                          onClick={() => handleChooseActivity(activity.id)}
                          disabled={chooseActivityMutation.isPending}
                          loading={chooseActivityMutation.isPending}
                          size="sm"
                        >
                          Choose Activity
                        </Button>
                      )
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          // ISSUE #1 FIX: Navigate using assignment_id, not activity_id
                          // Find assignment for this activity
                          const assignment = myAssignments?.find(a => a.activity_id === activity.id)
                          if (assignment) {
                            navigate(`/member/activities/${assignment.assignment_id}`)
                          } else {
                            // No assignment exists yet, just view activity info
                            // For now, show error since activity-only view isn't implemented
                            console.warn('No assignment found for activity:', activity.id)
                          }
                        }}
                        disabled={!isAlreadyAssigned(activity.id)}
                      >
                        View Details
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination - only for general activity list */}
      {!sessionId && totalPages > 1 && (
        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-600">
            Page {currentPage + 1} of {totalPages} ({total || 0} total)
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
              disabled={!hasPrevPage}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={!hasNextPage}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
