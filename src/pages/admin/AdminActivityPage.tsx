/**
 * Admin Activity Management Page — Phase 3 Milestone 12
 *
 * Displays list of activities with filtering, searching, and pagination.
 * Allows admins to view, create, and manage activities.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Filter, AlertCircle } from 'lucide-react'
import { useActivityList } from '@/hooks/use-activity-management'
import { getActivityStatusLabel, getActivityStatusColor, getPriorityLabel, getPriorityColor, getCategoryLabel } from '@/lib/activity-utils'
import type { ActivityFilters, ActivityStatus, ActivityPriority, ActivityCategory } from '@/types/activity'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'

export function AdminActivityPage() {
  const navigate = useNavigate()
  const [currentPage, setCurrentPage] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [priorityFilter, setPriorityFilter] = useState<string>('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')

  const pageSize = 10

  // Build filters
  const filters: ActivityFilters = {
    skip: currentPage * pageSize,
    limit: pageSize,
    search: searchTerm || undefined,
    status: statusFilter ? [statusFilter as ActivityStatus] : undefined,
    priority: priorityFilter ? [priorityFilter as ActivityPriority] : undefined,
    category: categoryFilter ? [categoryFilter as ActivityCategory] : undefined,
  }

  const { data, isLoading, error } = useActivityList(filters)

  // Calculate pagination
  const totalPages = data ? Math.ceil(data.total / pageSize) : 0

  const handleCreateActivity = () => {
    navigate('/admin/activities/new')
  }

  const handleActivityClick = (activityId: string) => {
    navigate(`/admin/activities/${activityId}`)
  }

  const handleResetFilters = () => {
    setSearchTerm('')
    setStatusFilter('')
    setPriorityFilter('')
    setCategoryFilter('')
    setCurrentPage(0)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Activities</h1>
          <p className="text-gray-600 mt-1">Manage volunteer activities and assignments</p>
        </div>
        <Button onClick={handleCreateActivity} className="gap-2">
          <Plus className="h-4 w-4" />
          New Activity
        </Button>
      </div>

      {/* Error State */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load activities. Please try again.
          </AlertDescription>
        </Alert>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search activities..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value)
                  setCurrentPage(0)
                }}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setCurrentPage(0)
              }}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="">All Status</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="archived">Archived</option>
            </select>

            {/* Priority Filter */}
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value)
                setCurrentPage(0)
              }}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>

            {/* Category Filter */}
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setCurrentPage(0)
              }}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="">All Categories</option>
              <option value="training">Training</option>
              <option value="community_service">Community Service</option>
              <option value="event_support">Event Support</option>
              <option value="administrative">Administrative</option>
              <option value="other">Other</option>
            </select>

            {/* Reset Button */}
            <Button
              variant="outline"
              onClick={handleResetFilters}
              className="w-full"
            >
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-24" />
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && (!data?.items || data.items.length === 0) && (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500 mb-4">No activities found.</p>
            <p className="text-sm text-gray-400 mb-6">
              Try adjusting your filters or create a new activity.
            </p>
            <Button onClick={handleCreateActivity} className="gap-2">
              <Plus className="h-4 w-4" />
              Create First Activity
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Activity List */}
      {!isLoading && data?.items && data.items.length > 0 && (
        <>
          <div className="space-y-4">
            {data.items.map((activity) => (
              <Card
                key={activity.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => handleActivityClick(activity.id)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">{activity.title}</h3>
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
                      <div className="text-sm text-gray-600 mt-3 space-y-1">
                        <p>Created by: {activity.created_by_name}</p>
                        {activity.event_title && (
                          <p>Event: {activity.event_title}</p>
                        )}
                        {activity.due_date && (
                          <p>Due: {new Date(activity.due_date).toLocaleDateString()}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-gray-900">
                        {activity.assignment_count}
                      </div>
                      <p className="text-sm text-gray-600">
                        {activity.assignment_count === 1 ? 'assignment' : 'assignments'}
                      </p>
                      {activity.progress_percent !== undefined && (
                        <div className="mt-3">
                          <div className="text-sm font-semibold text-gray-700">
                            {Math.round(activity.progress_percent)}%
                          </div>
                          <div className="w-16 h-2 bg-gray-200 rounded-full mt-1">
                            <div
                              className="h-full bg-blue-600 rounded-full"
                              style={{
                                width: `${Math.min(activity.progress_percent || 0, 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Showing {currentPage * pageSize + 1} to{' '}
                {Math.min((currentPage + 1) * pageSize, data.total)} of {data.total} activities
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                  disabled={currentPage === 0}
                >
                  Previous
                </Button>
                {[...Array(totalPages)].map((_, page) => (
                  <Button
                    key={page}
                    variant={page === currentPage ? 'default' : 'outline'}
                    onClick={() => setCurrentPage(page)}
                    size="sm"
                  >
                    {page + 1}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                  disabled={currentPage === totalPages - 1}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
