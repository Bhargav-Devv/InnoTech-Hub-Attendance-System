/**
 * Member Activity List Page — Phase 3 Milestone 13
 *
 * Displays published activities available for members to view and apply for.
 * Supports filtering, searching, and pagination.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Filter,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useActivityList } from '@/hooks/use-activity-management'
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
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<ActivityCategory | ''>('')
  const [priority, setPriority] = useState<ActivityPriority | ''>('')
  const [currentPage, setCurrentPage] = useState(0)

  // Calculate filters
  const filters = {
    skip: currentPage * ITEMS_PER_PAGE,
    limit: ITEMS_PER_PAGE,
    status: ['published'] as unknown as ActivityStatus[],
    ...(category && { category: [category] }),
    ...(priority && { priority: [priority] }),
    ...(search && { search }),
  }

  const { data: response, isLoading, error } = useActivityList(filters)

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Activities</h1>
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

  const totalPages = response ? Math.ceil(response.total / ITEMS_PER_PAGE) : 0
  const hasNextPage = currentPage < totalPages - 1
  const hasPrevPage = currentPage > 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Activities</h1>
          <p className="text-gray-600 mt-1">
            Browse and apply for volunteer activities
          </p>
        </div>
      </div>

      {/* Filters */}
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

      {/* Activities List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : !response?.items || response.items.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <Filter className="h-12 w-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-600">
              No activities found matching your criteria
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {response.items.map((activity) => (
            <Card
              key={activity.id}
              className="hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => navigate(`/member/activities/${activity.id}`)}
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
                  <div className="text-right">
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
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-600">
            Page {currentPage + 1} of {totalPages} ({response?.total || 0} total)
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
