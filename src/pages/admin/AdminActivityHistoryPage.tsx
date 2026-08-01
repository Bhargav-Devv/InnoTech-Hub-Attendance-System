/**
 * Admin Activity History Page
 *
 * Display any volunteer's activity history for audit and compliance.
 * Uses contract-compliant GET /activity/{user_id} endpoint.
 */

import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useVolunteerActivityHistory } from '@/hooks/use-activity'
import { ActivityHistoryList } from '@/components/activities/ActivityHistoryList'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function AdminActivityHistoryPage() {
  const navigate = useNavigate()
  const { userId: paramUserId } = useParams<{ userId?: string }>()

  const [userId, setUserId] = useState(paramUserId || '')
  const [searchInput, setSearchInput] = useState(paramUserId || '')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [limit, setLimit] = useState(50)

  const { data: activities, isLoading, error } = useVolunteerActivityHistory(
    userId || null,
    {
      skip: 0,
      limit,
      sort_order: sortOrder,
      sort_by: 'timestamp',
    },
    {
      enabled: userId.length > 0,
    },
  )

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchInput.trim()) {
      setUserId(searchInput.trim())
      navigate(`/admin/activity/${searchInput.trim()}`)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Volunteer Activity History</h1>
          <p className="mt-2 text-gray-600">
            Search and view any volunteer's complete activity history for audit and compliance.
          </p>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Search Volunteer</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex gap-2">
              <Input
                type="text"
                placeholder="Enter volunteer user ID or email"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="flex-1"
              />
              <Button type="submit">Search</Button>
            </form>
          </CardContent>
        </Card>

        {/* Filters (shown only when search is active) */}
        {userId && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Filters</CardTitle>
              <CardDescription>Viewing activity for: {userId}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 flex-wrap items-end">
                <div className="flex-1 min-w-48">
                  <label className="text-sm font-medium text-gray-700 block mb-2">
                    Sort Order
                  </label>
                  <div className="flex gap-2">
                    <Button
                      variant={sortOrder === 'desc' ? 'default' : 'outline'}
                      onClick={() => setSortOrder('desc')}
                      className="flex-1"
                    >
                      Newest First
                    </Button>
                    <Button
                      variant={sortOrder === 'asc' ? 'default' : 'outline'}
                      onClick={() => setSortOrder('asc')}
                      className="flex-1"
                    >
                      Oldest First
                    </Button>
                  </div>
                </div>

                <div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setUserId('')
                      setSearchInput('')
                      setSortOrder('desc')
                      setLimit(50)
                    }}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Activity History */}
        {userId && (
          <ActivityHistoryList activities={activities || []} isLoading={isLoading} error={error} />
        )}

        {/* Initial state */}
        {!userId && (
          <Card className="text-center py-12">
            <CardContent>
              <p className="text-gray-500 mb-4">Enter a volunteer's user ID to view their activity.</p>
              <p className="text-sm text-gray-400">
                You can search by user ID or email address to access their complete audit history.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
