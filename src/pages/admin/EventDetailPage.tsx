import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, CalendarDays, MapPin, Timer, AlertCircle } from 'lucide-react'
import { useEvent } from '@/hooks/use-events'
import { useCloseEvent } from '@/hooks/use-event-mutation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { FullPageSpinner } from '@/components/common/FullPageSpinner'
import { PageHeader } from '@/pages/PageHeader'
import {
  formatEventDate,
  formatEventDateTime,
  formatEventTime,
  getEventStatusLabel,
  getEventStatusColor,
} from '@/lib/event-utils'
import type { AttendanceFinalStatus } from '@/types/event'

const FINAL_STATUS_COLOR: Record<AttendanceFinalStatus, string> = {
  present: 'bg-green-100 text-green-800',
  late: 'bg-amber-100 text-amber-800',
  pending_verification: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
}

/** Admin session detail — full config plus every check-in (GET /sessions/{id}). */
export function EventDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const eventQuery = useEvent(id ?? null)
  const closeEventMutation = useCloseEvent()

  function handleClose() {
    if (id && window.confirm('Close this session? Members will no longer be able to check in.')) {
      closeEventMutation.mutate(id)
    }
  }

  if (eventQuery.isLoading) {
    return <FullPageSpinner label="Loading session…" />
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <div className="space-y-4">
        <BackBar onBack={() => navigate('/admin/events')} />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>
            {eventQuery.isError ? 'Failed to load session. Please try again.' : 'Session not found.'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const event = eventQuery.data
  const records = event.attendance_records ?? []

  return (
    <div className="space-y-6">
      {/* Nav + close */}
      <div className="flex items-center justify-between border-b pb-4">
        <BackBar onBack={() => navigate('/admin/events')} />
        {event.status === 'open' && (
          <Button
            variant="destructive"
            size="sm"
            onClick={handleClose}
            disabled={closeEventMutation.isPending}
            loading={closeEventMutation.isPending}
          >
            Close session
          </Button>
        )}
      </div>

      {closeEventMutation.isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{closeEventMutation.error.message}</AlertDescription>
        </Alert>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <PageHeader title={event.title} description={event.purpose ?? 'No purpose provided.'} />
        <Badge className={getEventStatusColor(event.status)}>{getEventStatusLabel(event.status)}</Badge>
      </div>

      {/* Config grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
              Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Date" value={formatEventDate(event.date)} />
            <Row label="Start" value={formatEventTime(event.start_time)} />
            <Row label="End" value={formatEventTime(event.end_time)} />
            <Row label="Grace period" value={`${event.grace_period_minutes} min`} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-5 w-5" aria-hidden="true" />
              Boundary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Type" value={event.boundary_type} />
            <p className="text-xs text-muted-foreground">
              Attendance is validated against the stored boundary polygon.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Timer className="h-5 w-5" aria-hidden="true" />
              Monitoring
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="GPS interval" value={`${event.gps_update_interval}s`} />
            <Row label="Outside grace" value={`${event.outside_grace_period}s`} />
            <Row label="Auto timeout" value={`${event.auto_timeout_minutes} min`} />
          </CardContent>
        </Card>
      </div>

      {/* Check-ins */}
      <Card>
        <CardHeader>
          <CardTitle>Check-ins ({records.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <p className="text-sm text-muted-foreground">No check-ins yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Member</th>
                    <th className="py-2 pr-4 font-medium">Check-in time</th>
                    <th className="py-2 pr-4 font-medium">Distance</th>
                    <th className="py-2 pr-4 font-medium">GPS accuracy</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id} className="border-b last:border-0">
                      <td className="py-2 pr-4">{r.member_name}</td>
                      <td className="py-2 pr-4">{formatEventDateTime(r.check_in_time)}</td>
                      <td className="py-2 pr-4">{Math.round(r.distance_meters)} m</td>
                      <td className="py-2 pr-4">{Math.round(r.gps_accuracy_meters)} m</td>
                      <td className="py-2">
                        <Badge className={FINAL_STATUS_COLOR[r.final_status]}>{r.final_status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Metadata */}
      <Card>
        <CardHeader>
          <CardTitle>Metadata</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {event.created_at && <Row label="Created" value={formatEventDate(event.created_at)} />}
          {event.created_by && <Row label="Created by" value={event.created_by} mono />}
          <Row label="Session ID" value={event.id} mono />
        </CardContent>
      </Card>
    </div>
  )
}

function BackBar({ onBack }: { onBack: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onBack} className="gap-2">
      <ArrowLeft className="h-4 w-4" />
      Back
    </Button>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={mono ? 'font-mono text-xs' : 'font-medium'}>{value}</span>
    </div>
  )
}
