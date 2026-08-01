import { useState } from 'react'
import { AlertCircle, Download } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { reportingService } from '@/services/reporting-service'
import { generateReportFilename } from '@/lib/reporting-utils'
import type { ReportFormat } from '@/types/reporting'

interface ExportDialogProps {
  onClose?: () => void
  open?: boolean
}

/**
 * Export dialog — per API_contract.md → GET /reports/export
 * (report=ATTENDANCE, format=CSV|XLSX). Synchronous file download only —
 * no async/polling, no PDF/JSON, no per-field include options (not in contract).
 */
export function ExportDialog({ onClose, open = true }: ExportDialogProps) {
  const [format, setFormat] = useState<ReportFormat>('CSV')

  const exportMutation = useMutation({
    mutationFn: (fmt: ReportFormat) => reportingService.export('ATTENDANCE', fmt),
    onSuccess: (blob, fmt) => {
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = generateReportFilename('attendance-report', fmt.toLowerCase() as 'csv' | 'xlsx')
      document.body.appendChild(link)
      link.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(link)
      onClose?.()
    },
  })

  if (!open) return null

  const formats: { value: ReportFormat; label: string; description: string }[] = [
    { value: 'CSV', label: 'CSV', description: 'Spreadsheet format — opens in Excel or Google Sheets' },
    { value: 'XLSX', label: 'Excel (XLSX)', description: 'Modern Excel workbook format' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border bg-card text-card-foreground shadow-lg">
        <div className="border-b p-6">
          <h2 className="text-lg font-semibold">Export attendance report</h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose a format and download.</p>
        </div>

        <div className="space-y-4 p-6">
          <div className="space-y-3">
            {formats.map((f) => (
              <label
                key={f.value}
                className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition hover:bg-muted"
              >
                <input
                  type="radio"
                  name="format"
                  value={f.value}
                  checked={format === f.value}
                  onChange={() => setFormat(f.value)}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-medium">{f.label}</p>
                  <p className="text-xs text-muted-foreground">{f.description}</p>
                </div>
              </label>
            ))}
          </div>

          {exportMutation.isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertDescription>
                {(exportMutation.error as { message?: string })?.message || 'Export failed. Please try again.'}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t p-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => exportMutation.mutate(format)} disabled={exportMutation.isPending}>
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            {exportMutation.isPending ? 'Exporting…' : 'Export'}
          </Button>
        </div>
      </div>
    </div>
  )
}
