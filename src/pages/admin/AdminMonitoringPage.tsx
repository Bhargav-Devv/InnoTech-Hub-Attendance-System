import { useParams } from 'react-router-dom'
import { useState } from 'react'
import { AlertCircle, RefreshCw, CheckCircle, Clock, AlertTriangle } from 'lucide-react'
import { useEventMonitoring, useMonitoringSummary } from '@/hooks/use-monitoring'
import { PageHeader } from '@/pages/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { FullPageSpinner } from '@/components/common/FullPageSpinner'
import { ParticipantPresenceCard } from '@/components/monitoring/ParticipantPresenceCard'
import { PresenceTimeline } from '@/components/monitoring/PresenceTimeline'
import { useMonitoringTimeline } from '@/hooks/use-monitoring'
import { formatPresenceDuration } from '@/lib/monitoring-utils'

/**
 * Administrator presence monitoring page.
 * Displays real-time participant presence during active events.
 */
export function AdminMonitoringPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [activeTab, setActiveTab] = useState<'overview' | 'timeline' | 'details'>('overview')

  const monitoringQuery = useEventMonitoring(eventId ?? null, true)
  const summaryQuery = useMonitoringSummary(eventId ?? null)
  const timelineQuery = useMonitoringTimeline(eventId ?? null)

  const isLoading = monitoringQuery.isLoading || summaryQuery.isLoading
  const isError = monitoringQuery.isError || summaryQuery.isError

  if (isLoading) {
    return <FullPageSpinner label="Loading monitoring data..." />
  }

  if (isError || !eventId) {
    return (
      <div className="space-y-4">
        <PageHeader title="Monitoring" description="Unable to load monitoring data." />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Failed to load monitoring information. Please try again.</AlertDescription>
        </Alert>
      </div>
    )
  }

  if (!monitoringQuery.data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Monitoring" description="Event not found." />
      </div>
    )
  }

  const monitoring = monitoringQuery.data
  const summary = summaryQuery.data
  // TODO: Backend should provide health status and event progress
  // For now, using placeholder calculations until backend is ready
  const health: 'healthy' | 'warning' | 'critical' = 'healthy'

  const progressPercent = monitoring.expected_duration_seconds
    ? Math.min((monitoring.elapsed_seconds / monitoring.expected_duration_seconds) * 100, 100)
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <PageHeader title={`Monitoring: ${monitoring.event_name}`} description={`Event ID: ${monitoring.event_id}`} />
        <Button
          variant="outline"
          size="sm"
          onClick={() => monitoringQuery.manualRefresh()}
          disabled={monitoringQuery.isLoading}
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Alerts */}
      {monitoring.monitoring_alerts && monitoring.monitoring_alerts.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {monitoring.monitoring_alerts.map((alert, i) => (
                <p key={i}>{alert}</p>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Event Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Event Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Elapsed Time</span>
              <span className="font-medium">{formatPresenceDuration(monitoring.elapsed_seconds)}</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
              <div
                className="bg-primary h-full transition-all"
                style={{ width: `${Math.min(progressPercent, 100)}%` }}
              />
            </div>
            {monitoring.expected_duration_seconds && (
              <p className="text-xs text-muted-foreground">
                {progressPercent.toFixed(0)}% of estimated duration
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Total</div>
          <div className="text-2xl font-bold">{monitoring.total_participants}</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Present</div>
          <div className="text-2xl font-bold text-green-600">{monitoring.present_count}</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Absent</div>
          <div className="text-2xl font-bold text-red-600">{monitoring.absent_count}</div>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium text-muted-foreground">Completed</div>
          <div className="text-2xl font-bold text-blue-600">{monitoring.completed_count}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        {(['overview', 'timeline', 'details'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab
                ? 'text-primary border-b-2 border-primary -mb-[2px]'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && summary && (
        <div className="grid gap-6 md:grid-cols-2">
          {/* Present */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Present ({summary.present.length})
            </h3>
            <div className="grid gap-2">
              {summary.present.length === 0 ? (
                <p className="text-sm text-muted-foreground">No participants currently present.</p>
              ) : (
                summary.present.map((p) => (
                  <ParticipantPresenceCard
                    key={p.user_id}
                    presence={p}
                    showAction={false}
                  />
                ))
              )}
            </div>
          </div>

          {/* Temporarily Absent */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              Temporarily Absent ({summary.temporarily_absent.length})
            </h3>
            <div className="grid gap-2">
              {summary.temporarily_absent.length === 0 ? (
                <p className="text-sm text-muted-foreground">No temporarily absent participants.</p>
              ) : (
                summary.temporarily_absent.map((p) => (
                  <ParticipantPresenceCard
                    key={p.user_id}
                    presence={p}
                    showAction={false}
                  />
                ))
              )}
            </div>
          </div>

          {/* Awaiting Action */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Awaiting Action ({summary.awaiting_action.length})
            </h3>
            <div className="grid gap-2">
              {summary.awaiting_action.length === 0 ? (
                <p className="text-sm text-muted-foreground">No participants awaiting action.</p>
              ) : (
                summary.awaiting_action.map((p) => (
                  <ParticipantPresenceCard
                    key={p.user_id}
                    presence={p}
                    showAction={false}
                  />
                ))
              )}
            </div>
          </div>

          {/* Completed */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-blue-600" />
              Completed ({summary.completed.length})
            </h3>
            <div className="grid gap-2">
              {summary.completed.length === 0 ? (
                <p className="text-sm text-muted-foreground">No completed participants.</p>
              ) : (
                summary.completed.slice(0, 5).map((p) => (
                  <ParticipantPresenceCard
                    key={p.user_id}
                    presence={p}
                    showAction={false}
                  />
                ))
              )}
              {summary.completed.length > 5 && (
                <p className="text-xs text-muted-foreground p-2">
                  +{summary.completed.length - 5} more...
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Timeline Tab */}
      {activeTab === 'timeline' && timelineQuery.data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Presence Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <PresenceTimeline
              events={timelineQuery.data.data}
              maxItems={15}
              isLoading={timelineQuery.isLoading}
            />
          </CardContent>
        </Card>
      )}

      {/* Details Tab */}
      {activeTab === 'details' && (
        <div className="grid gap-4 text-sm">
          <div className="rounded-lg border bg-card p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Event ID</span>
              <span className="font-mono">{monitoring.event_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge variant="outline">{monitoring.status}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Health</span>
              <Badge
                className={
                  health === 'healthy'
                    ? 'bg-green-100 text-green-800'
                    : health === 'warning'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                }
              >
                {health.charAt(0).toUpperCase() + health.slice(1)}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Last Sync</span>
              <span>{new Date(monitoring.last_sync_time).toLocaleTimeString()}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
