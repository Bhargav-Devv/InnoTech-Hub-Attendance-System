import { logger } from '@/lib/logger'
/**
 * Admin Reports Page
 * 
 * Milestone 17 — Activity Reports
 * 
 * Displays and manages activity reports for administrators.
 * Features:
 * - Generate various types of reports
 * - View report status
 * - Download completed reports
 * - Delete old reports
 */

import { useState } from 'react'
import { AlertCircle, Loader2, RotateCw, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  useReportsList,
  useGenerateReport,
  useDownloadReport,
  useDeleteReport,
} from '@/hooks/use-activity-management'
import { ReportGenerationForm } from '@/components/reporting/ReportGenerationForm'
import { ReportListItem } from '@/components/reporting/ReportListItem'

/**
 * Admin Reports Page
 */
export function AdminReportsPage() {
  const [showForm, setShowForm] = useState(false)

  // Fetch reports list
  const { data, isLoading, error, refetch } = useReportsList(
    { skip: 0, limit: 20 },
    { enabled: true },
  )

  // Mutations
  const generateReport = useGenerateReport()
  const downloadReport = useDownloadReport()
  const deleteReport = useDeleteReport()

  const reports = data?.items || []
  const total = data?.total || 0

  const handleGenerateReport = async (payload: {
    type: 'completion' | 'performance' | 'member_summary' | 'trend'
    format?: 'pdf' | 'csv' | 'xlsx'
    options?: Record<string, unknown>
  }) => {
    await generateReport.mutateAsync(payload)
    setShowForm(false)
    // Refetch after generation
    setTimeout(() => refetch(), 2000)
  }

  const handleDownload = async (reportId: string, format: 'pdf' | 'csv' | 'xlsx') => {
    try {
      const blob = await downloadReport.mutateAsync({ reportId, format })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `report-${reportId}.${format}`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      logger.error('Failed to download report:', err)
    }
  }

  const handleDelete = async (reportId: string) => {
    if (window.confirm('Are you sure you want to delete this report?')) {
      await deleteReport.mutateAsync(reportId)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Activity Reports</h1>
          <p className="text-muted-foreground mt-1">
            Generate and manage activity completion and performance reports
          </p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          size="lg"
        >
          <FileText className="mr-2 h-4 w-4" />
          Generate Report
        </Button>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load reports: {error instanceof Error ? error.message : 'Unknown error'}
          </AlertDescription>
        </Alert>
      )}

      {/* Generation Error */}
      {generateReport.error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to generate report:{' '}
            {generateReport.error instanceof Error
              ? generateReport.error.message
              : 'Unknown error'}
          </AlertDescription>
        </Alert>
      )}

      {/* Generation Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Generate New Report</CardTitle>
            <CardDescription>Select report type and options</CardDescription>
          </CardHeader>
          <CardContent>
            <ReportGenerationForm
              onSubmit={handleGenerateReport}
              isLoading={generateReport.isPending}
              onCancel={() => setShowForm(false)}
            />
          </CardContent>
        </Card>
      )}

      {/* Reports List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Generated Reports</CardTitle>
            <CardDescription>Total: {total} reports</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RotateCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No reports generated yet</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowForm(true)}
                className="mt-4"
              >
                Generate your first report
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => (
                <ReportListItem
                  key={report.id}
                  report={report}
                  onDownload={handleDownload}
                  onDelete={handleDelete}
                  isDownloading={
                    downloadReport.isPending &&
                    downloadReport.variables?.reportId === report.id
                  }
                  isDeleting={
                    deleteReport.isPending &&
                    deleteReport.variables === report.id
                  }
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
