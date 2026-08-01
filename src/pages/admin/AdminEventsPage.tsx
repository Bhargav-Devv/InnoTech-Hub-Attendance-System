import { useCallback, useMemo, useState } from 'react'
import { Plus, AlertCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useEvents } from '@/hooks/use-events'
import { useCloseEvent } from '@/hooks/use-event-mutation'
import { PageHeader } from '@/pages/PageHeader'
import { EventCard } from '@/components/common/EventCard'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { EventStatus, EventSummary } from '@/types/event'

const STATUS_FILTERS: { label: string; value: EventStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Scheduled', value: 'scheduled' },
  { label: 'Open', value: 'open' },
  { label: 'Closed', value: 'closed' },
]

/**
 * Administrator session list. Lists sessions from GET /sessions and supports
 * viewing detail and closing an open session (the only operations the contract
 * exposes — there is no edit/delete/stats).
 */
export function AdminEventsPage() {
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState<EventStatus | 'all'>('all')

  const eventsQuery = useEvents()
  const closeEventMutation = useCloseEvent()

  const handleView = useCallback(
    (event: EventSummary) => navigate(`/admin/events/${event.id}`),
    [navigate],
  )

  const handleClose = useCallback(
    (event: EventSummary) => {
      if (window.confirm(`Close "${event.title}"? Members will no longer be able to check in.`)) {
        closeEventMutation.mutate(event.id)
      }
    },
    [closeEventMutation],
  )

  const filtered = useMemo(() => {
    const all = eventsQuery.data ?? []
    return statusFilter === 'all' ? all : all.filter((e) => e.status === statusFilter)
  }, [eventsQuery.data, statusFilter])

  return (
    <div className="space-y-8">
      <PageHeader title="Sessions" description="Create, view, and close attendance sessions." />

      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <Button
              key={f.value}
              variant={statusFilter === f.value ? 'default' : 'outline'}
              onClick={() => setStatusFilter(f.value)}
            >
              {f.label}
            </Button>
          ))}
        </div>

        <Button onClick={() => navigate('/admin/events/new')}>
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
          Create session
        </Button>
      </div>

      {/* Error */}
      {eventsQuery.isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>Failed to load sessions. Please try again.</AlertDescription>
        </Alert>
      )}

      {closeEventMutation.isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{closeEventMutation.error.message}</AlertDescription>
        </Alert>
      )}

      {/* Loading */}
      {eventsQuery.isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-lg border bg-muted" />
          ))}
        </div>
      )}

      {/* List */}
      {!eventsQuery.isLoading && eventsQuery.data && (
        <>
          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed p-12 text-center">
              <p className="text-muted-foreground">
                {statusFilter === 'all'
                  ? 'No sessions yet. Create your first session to get started.'
                  : `No ${statusFilter} sessions.`}
              </p>
              {statusFilter === 'all' && (
                <Button onClick={() => navigate('/admin/events/new')} className="mt-4">
                  <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                  Create session
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onView={handleView}
                  onClose={handleClose}
                  showActions
                  isClosing={closeEventMutation.isPending}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
