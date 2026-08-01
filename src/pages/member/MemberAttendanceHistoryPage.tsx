import { useMemo } from 'react'
import { AlertCircle } from 'lucide-react'
import { useAttendanceHistory } from '@/hooks/use-attendance'
import { PageHeader } from '@/pages/PageHeader'
import { FullPageSpinner } from '@/components/common/FullPageSpinner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
  getAttendanceStatusLabel,
  getAttendanceStatusColor,
  formatAttendanceTime,
} from '@/lib/attendance-utils'

/**
 * Member attendance history page.
 * Per API_contract.md — GET /attendance/history returns a bare array of
 * { session_id, session_title, check_in_time, final_status }.
 */
export function MemberAttendanceHistoryPage() {
  const historyQuery = useAttendanceHistory()

  const sortedRecords = useMemo(() => {
    if (!historyQuery.data) return []
    return [...historyQuery.data].sort(
      (a, b) => new Date(b.check_in_time).getTime() - new Date(a.check_in_time).getTime(),
    )
  }, [historyQuery.data])

  const stats = useMemo(() => {
    return {
      present: sortedRecords.filter((r) => r.final_status === 'present').length,
      late: sortedRecords.filter((r) => r.final_status === 'late').length,
      pending: sortedRecords.filter((r) => r.final_status === 'pending_verification').length,
      rejected: sortedRecords.filter((r) => r.final_status === 'rejected').length,
      total: sortedRecords.length,
    }
  }, [sortedRecords])

  if (historyQuery.isLoading) {
    return <FullPageSpinner label="Loading attendance history..." />
  }

  if (historyQuery.isError) {
    return (
      <div className="space-y-4">
        <PageHeader title="Attendance History" description="Your check-in records." />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>Failed to load attendance history. Please try again.</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance History" description="Your check-in records for all sessions." />

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {(
          [
            ['Present', stats.present],
            ['Late', stats.late],
            ['Pending', stats.pending],
            ['Rejected', stats.rejected],
          ] as const
        ).map(([label, value]) => (
          <Card key={label}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Records table */}
      <Card>
        <CardHeader>
          <CardTitle>Check-in Records</CardTitle>
          <CardDescription>Total: {stats.total} records</CardDescription>
        </CardHeader>
        <CardContent>
          {sortedRecords.length === 0 ? (
            <p className="text-sm text-muted-foreground">No attendance records yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">Session</th>
                    <th className="px-4 py-2 text-left font-medium">Check-In Time</th>
                    <th className="px-4 py-2 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRecords.map((record) => (
                    <tr key={record.session_id} className="border-b hover:bg-muted/50">
                      <td className="px-4 py-2 font-medium">{record.session_title}</td>
                      <td className="px-4 py-2">{formatAttendanceTime(record.check_in_time)}</td>
                      <td className="px-4 py-2">
                        <Badge className={getAttendanceStatusColor(record.final_status)}>
                          {getAttendanceStatusLabel(record.final_status)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
