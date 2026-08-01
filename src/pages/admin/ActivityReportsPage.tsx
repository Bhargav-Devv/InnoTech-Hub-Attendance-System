import { logger } from '@/lib/logger'
/**
 * Activity Reports Page — Milestone 17 Phase 3
 * 
 * Administrator interface for generating and downloading activity reports.
 * Backend-generated reports only - no local calculations.
 */

import { useState } from 'react'
import { Download, FileText, Loader2, AlertCircle, CheckCircle } from 'lucide-react'
import {
  useReportsList,
  useGenerateReport,
  useDownloadReport,
} from '@/hooks/use-activity-management'
import { PageHeader } from '@/pages/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import type { ReportType, ReportFormat } from '@/types/activity'

export function ActivityReportsPage() {
  // Report generation form state
  const [reportType, setReportType] = useState<ReportType>('completion')
  const [reportFormat, setReportFormat] = useState<ReportFormat>('pdf')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('')

  // Report list
  const {
    data: reportsData,
    isLoading: reportsLoading,
    error: reportsError,
    refetch: refetchReports,
  } = useReportsList({
    skip: 0,
    limit: 20,
  })

  const generateReportMutation = useGenerateReport()
  const downloadReportMutation = useDownloadReport()

  const reports = reportsData?.items || []

  const handleGenerateReport = async () => {
    try {
      await generateReportMutation.mutateAsync({
        type: reportType,
        format: reportFormat,
        options: {
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          category: selectedCategory || undefined,
        },
      })

      // Refresh report list after generation request
      refetchReports()
    } catch (error) {
      logger.error('Failed to generate report:', error)
    }
  }

  const handleDownloadReport = async (reportId: string, format: ReportFormat) => {
    try {
      const blob = await downloadReportMutation.mutateAsync({ reportId, format })
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `activity-report-${reportId}.${format}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      logger.error('Failed to download report:', error)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ready':
        return (
          <Badge className="bg-green-100 text-green-800 gap-1">
            <CheckCircle className="h-3 w-3" />
            Ready
          </Badge>
        )
      case 'generating':
        return (
          <Badge className="bg-blue-100 text-blue-800 gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            Generating
          </Badge>
        )
      case 'failed':
        return (
          <Badge className="bg-red-100 text-red-800 gap-1">
            <AlertCircle className="h-3 w-3" />
            Failed
          </Badge>
        )
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <div className="space-y-6 py-8">
      <PageHeader
        title="Activity Reports"
        description="Generate and download backend-calculated activity reports and statistics"
      />

      {/* Report Generation Form */}
      <Card>
        <CardHeader>
          <CardTitle>Generate New Report</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {generateReportMutation.isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {generateReportMutation.error?.message ||
                  'Failed to generate report. Please try again.'}
              </AlertDescription>
            </Alert>
          )}

          {generateReportMutation.isSuccess && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Report generation requested successfully. Check the report list below for
                status.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Report Type */}
            <div className="space-y-2">
              <Label htmlFor="reportType">Report Type</Label>
              <Select
                value={reportType}
                onValueChange={(value) => setReportType(value as ReportType)}
                disabled={generateReportMutation.isPending}
              >
                <SelectTrigger id="reportType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="completion">Completion Report</SelectItem>
                  <SelectItem value="performance">Performance Report</SelectItem>
                  <SelectItem value="member_summary">Member Summary</SelectItem>
                  <SelectItem value="trend">Trend Analysis</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Report Format */}
            <div className="space-y-2">
              <Label htmlFor="reportFormat">Format</Label>
              <Select
                value={reportFormat}
                onValueChange={(value) => setReportFormat(value as ReportFormat)}
                disabled={generateReportMutation.isPending}
              >
                <SelectTrigger id="reportFormat">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="xlsx">Excel (XLSX)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date From */}
            <div className="space-y-2">
              <Label htmlFor="dateFrom">From Date</Label>
              <Input
                id="dateFrom"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                disabled={generateReportMutation.isPending}
              />
            </div>

            {/* Date To */}
            <div className="space-y-2">
              <Label htmlFor="dateTo">To Date</Label>
              <Input
                id="dateTo"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                disabled={generateReportMutation.isPending}
              />
            </div>

            {/* Category Filter */}
            <div className="space-y-2">
              <Label htmlFor="category">Category (Optional)</Label>
              <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
                disabled={generateReportMutation.isPending}
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  <SelectItem value="training">Training</SelectItem>
                  <SelectItem value="community_service">Community Service</SelectItem>
                  <SelectItem value="event_support">Event Support</SelectItem>
                  <SelectItem value="administrative">Administrative</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            onClick={handleGenerateReport}
            disabled={generateReportMutation.isPending}
            className="gap-2"
          >
            {generateReportMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Generate Report
          </Button>
        </CardContent>
      </Card>

      {/* Reports List */}
      <Card>
        <CardHeader>
          <CardTitle>Generated Reports</CardTitle>
        </CardHeader>
        <CardContent>
          {reportsLoading && (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse h-16 bg-gray-100 rounded" />
              ))}
            </div>
          )}

          {reportsError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Failed to load reports.
                <Button
                  onClick={() => refetchReports()}
                  variant="ghost"
                  size="sm"
                  className="ml-2"
                >
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {!reportsLoading && !reportsError && reports.length === 0 && (
            <div className="text-center py-8 text-gray-600">
              <FileText className="h-12 w-12 mx-auto mb-2 text-gray-300" />
              <p>No reports generated yet</p>
            </div>
          )}

          {!reportsLoading && !reportsError && reports.length > 0 && (
            <div className="space-y-2">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <p className="font-medium capitalize">
                        {report.type.replace('_', ' ')}
                      </p>
                      {getStatusBadge(report.status)}
                    </div>
                    <p className="text-sm text-gray-600">
                      Generated: {new Date(report.generated_date).toLocaleString()}
                    </p>
                    {report.error_message && (
                      <p className="text-sm text-red-600 mt-1">{report.error_message}</p>
                    )}
                  </div>

                  {report.status === 'ready' && report.formats_available.length > 0 && (
                    <div className="flex gap-2">
                      {report.formats_available.map((format) => (
                        <Button
                          key={format}
                          onClick={() => handleDownloadReport(report.id, format as ReportFormat)}
                          size="sm"
                          variant="outline"
                          disabled={downloadReportMutation.isPending}
                          className="gap-2"
                        >
                          {downloadReportMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          {format.toUpperCase()}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
