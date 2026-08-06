/**
 * Activity Progress Timeline Component — Phase 3: Reusable Components
 * Milestone 14 — Display progress updates in chronological order
 */

import { Clock, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EvidenceDisplay } from './EvidenceDisplay'

/**
 * A single progress update entry rendered on the timeline. Evidence is optional
 * and only shown when the backend associates evidence with the update.
 */
export interface ProgressTimelineUpdate {
  id: string
  timestamp: string
  description: string
  status?: string
  created_by_name?: string
  evidence?: Array<{
    id: string
    filename: string
    file_type: string
    file_size?: number
    upload_date?: string
    url?: string
  }>
}

interface ActivityProgressTimelineProps {
  updates?: ProgressTimelineUpdate[]
  isLoading?: boolean
  error?: Error | null
  onRefresh?: () => void
}

export function ActivityProgressTimeline({
  updates = [],
  isLoading = false,
  error,
  onRefresh,
}: ActivityProgressTimelineProps) {
  // Sort chronologically (newest first)
  const sortedUpdates = [...updates].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  )

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Progress Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2 animate-pulse">
                <div className="h-4 w-32 bg-gray-200 rounded" />
                <div className="h-20 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="text-lg">Progress Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-900">
                Failed to load progress updates
              </p>
              <p className="text-sm text-red-700">Please try refreshing the page.</p>
            </div>
            {onRefresh && (
              <Button
                onClick={onRefresh}
                variant="outline"
                size="sm"
                className="flex-shrink-0"
              >
                Retry
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (sortedUpdates.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Progress Timeline</CardTitle>
          <CardDescription>
            No progress updates yet. Start working on this activity to add updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <Clock className="h-12 w-12" />
            <p className="mt-2 text-sm">No progress updates recorded</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Progress Timeline</CardTitle>
        <CardDescription>
          {sortedUpdates.length} update{sortedUpdates.length !== 1 ? 's' : ''}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sortedUpdates.map((update, index) => (
            <div key={update.id} className="flex gap-4">
              {/* Timeline connector */}
              <div className="flex flex-col items-center">
                <div className="h-3 w-3 rounded-full bg-blue-500" />
                {index !== sortedUpdates.length - 1 && (
                  <div className="h-8 w-px bg-gray-200 mt-1" />
                )}
              </div>

              {/* Update content */}
              <div className="flex-1 pb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {update.created_by_name || 'You'}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(update.timestamp).toLocaleString()}
                    </p>
                  </div>
                  {update.status && (
                    <span className="inline-block rounded px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700">
                      {update.status}
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                  {update.description}
                </p>

                {/* Associated evidence (only when the backend provides it) */}
                {update.evidence && update.evidence.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-gray-500 mb-2">
                      Evidence ({update.evidence.length})
                    </p>
                    <EvidenceDisplay evidence={update.evidence} inline />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
