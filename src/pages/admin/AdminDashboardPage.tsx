import { Link } from 'react-router-dom'
import { Activity, ArrowRight, ClipboardCheck, MapPin, Plus } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useEvents } from '@/hooks/use-events'
import { PageHeader } from '@/pages/PageHeader'
import { FeaturePlaceholderCard } from '@/pages/FeaturePlaceholderCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { formatEventDate, getEventStatusColor, getEventStatusLabel } from '@/lib/event-utils'

/**
 * Administrator dashboard. Overview data comes from the one contract-backed
 * source available today — GET /sessions. Live monitoring, pending approvals,
 * and recent activity depend on slices that are not yet contract-ready
 * (presence = Phase 2, emergency tickets = unimplemented, activity = Phase 3),
 * so those are shown as placeholders rather than fabricated.
 */
export function AdminDashboardPage() {
  const { user } = useAuth()
  const firstName = user?.full_name?.split(' ')[0] ?? 'Admin'
  const eventsQuery = useEvents()
  const events = eventsQuery.data ?? []

  const counts = {
    total: events.length,
    open: events.filter((e) => e.status === 'open').length,
    scheduled: events.filter((e) => e.status === 'scheduled').length,
    closed: events.filter((e) => e.status === 'closed').length,
  }
  const activeEvents = events
    .filter((e) => e.status === 'open' || e.status === 'scheduled')
    .slice(0, 5)

  // Most recently finished first, so the list is useful for follow-up work
  // (reviewing check-ins, exporting a report) rather than arbitrary order.
  const completedEvents = events
    .filter((e) => e.status === 'closed')
    .sort((a, b) => (b.date ?? b.start_time).localeCompare(a.date ?? a.start_time))
    .slice(0, 5)

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="Administrator dashboard — manage sessions, review check-ins, and export reports."
      />

      {/* Summary cards (GET /sessions) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total sessions" value={counts.total} loading={eventsQuery.isLoading} />
        <StatCard label="Open" value={counts.open} loading={eventsQuery.isLoading} accent="text-green-600" />
        <StatCard label="Scheduled" value={counts.scheduled} loading={eventsQuery.isLoading} accent="text-amber-600" />
        <StatCard label="Closed" value={counts.closed} loading={eventsQuery.isLoading} accent="text-slate-600" />
      </div>

      {/* Active & upcoming sessions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Active &amp; upcoming sessions</CardTitle>
          <Link
            to="/admin/events"
            className="inline-flex items-center text-sm font-medium text-primary hover:underline"
          >
            View all
            <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {eventsQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading sessions…</p>
          ) : eventsQuery.isError ? (
            <p className="text-sm text-destructive">Failed to load sessions.</p>
          ) : activeEvents.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">No active or upcoming sessions.</p>
              <Link
                to="/admin/events/new"
                className="mt-4 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Create session
              </Link>
            </div>
          ) : (
            <ul className="divide-y">
              {activeEvents.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <Link to={`/admin/events/${e.id}`} className="font-medium hover:underline">
                      {e.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatEventDate(e.date ?? e.start_time)}
                    </p>
                  </div>
                  <Badge className={getEventStatusColor(e.status)}>{getEventStatusLabel(e.status)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Completed sessions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Recently completed sessions</CardTitle>
          <Link
            to="/admin/events"
            className="inline-flex items-center text-sm font-medium text-primary hover:underline"
          >
            View all
            <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {eventsQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading sessions…</p>
          ) : eventsQuery.isError ? (
            <p className="text-sm text-destructive">Failed to load sessions.</p>
          ) : completedEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No completed sessions yet.</p>
          ) : (
            <ul className="divide-y">
              {completedEvents.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <Link to={`/admin/events/${e.id}`} className="font-medium hover:underline">
                      {e.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatEventDate(e.date ?? e.start_time)}
                    </p>
                  </div>
                  <Badge className={getEventStatusColor(e.status)}>
                    {getEventStatusLabel(e.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Blocked by not-yet-contract-ready slices */}
      <div>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Coming with later slices
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FeaturePlaceholderCard
            icon={MapPin}
            title="Live monitoring"
            description="Real-time presence within the boundary (Phase 2 — /presence)."
          />
          <FeaturePlaceholderCard
            icon={ClipboardCheck}
            title="Pending approvals"
            description="Emergency-ticket review (contract /tickets — not yet implemented)."
          />
          <FeaturePlaceholderCard
            icon={Activity}
            title="Recent activity"
            description="Activity-history timeline (Phase 3 — /activity)."
          />
        </div>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  loading,
  accent,
}: {
  label: string
  value: number
  loading?: boolean
  accent?: string
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className={cn('text-2xl font-bold', accent)}>{loading ? '—' : value}</p>
      </CardContent>
    </Card>
  )
}
