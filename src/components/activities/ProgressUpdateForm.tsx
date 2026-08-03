/**
 * Progress Update Form Component — Phase 2: Pages & Workflows
 * Milestone 14 — Submit progress updates on assigned activities
 */

import { useState } from 'react'
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react'
import { useSubmitProgressUpdate, type ProgressUpdatePayload } from '@/hooks/use-submit-progress-update'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'

interface ProgressUpdateFormProps {
  activityId: string
  onSuccess?: () => void
}

export function ProgressUpdateForm({
  activityId,
  onSuccess,
}: ProgressUpdateFormProps) {
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<'in_progress' | 'completed' | 'needs_revision'>('in_progress')
  const [hours, setHours] = useState('')
  const [notes, setNotes] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [lastSubmitTime, setLastSubmitTime] = useState(0)

  const mutation = useSubmitProgressUpdate(activityId)

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!description.trim()) {
      newErrors.description = 'Description is required'
    } else if (description.trim().length < 5) {
      newErrors.description = 'Description must be at least 5 characters'
    }

    if (!status) {
      newErrors.status = 'Status is required'
    }

    if (hours && isNaN(Number(hours))) {
      newErrors.hours = 'Hours must be a number'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Duplicate submission prevention (5 second throttle)
    if (Date.now() - lastSubmitTime < 5000) {
      setErrors({ submit: 'Please wait a few seconds before submitting again' })
      return
    }

    if (!validateForm()) {
      return
    }

    setLastSubmitTime(Date.now())

    const payload: ProgressUpdatePayload = {
      status,
      description: description.trim(),
      hours_spent: hours ? Number(hours) : undefined,
      notes: notes || undefined,
    }

    mutation.mutate(payload, {
      onSuccess: () => {
        // Reset form and show success
        setDescription('')
        setStatus('in_progress')
        setHours('')
        setNotes('')
        setErrors({})
        setShowSuccess(true)
        setTimeout(() => setShowSuccess(false), 3000)
        onSuccess?.()
      },
      onError: (error) => {
        setErrors({
          submit: error.message || 'Failed to submit progress update. Please try again.',
        })
      },
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Add Progress Update</CardTitle>
        <CardDescription>
          Share your progress on this activity
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Success Message */}
          {showSuccess && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 ml-2">
                Progress update submitted successfully!
              </AlertDescription>
            </Alert>
          )}

          {/* Error Message */}
          {errors.submit && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {errors.submit}
              </AlertDescription>
            </Alert>
          )}

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description <span className="text-red-600">*</span>
            </label>
            <Textarea
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: '' }))
                }
              }}
              placeholder="What have you accomplished? What challenges did you face?"
              className={errors.description ? 'border-red-500' : ''}
              rows={4}
              disabled={mutation.isPending}
            />
            {errors.description && (
              <p className="text-xs text-red-600 mt-1">{errors.description}</p>
            )}
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status <span className="text-red-600">*</span>
            </label>
            <select
              aria-label="Progress status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as typeof status)
                if (errors.status) {
                  setErrors((prev) => ({ ...prev, status: '' }))
                }
              }}
              className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.status ? 'border-red-500' : 'border-gray-300'} disabled:cursor-not-allowed disabled:opacity-50`}
              disabled={mutation.isPending}
            >
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="needs_revision">Needs Revision</option>
            </select>
            {errors.status && (
              <p className="text-xs text-red-600 mt-1">{errors.status}</p>
            )}
          </div>

          {/* Hours Spent */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Hours Spent (optional)
            </label>
            <Input
              type="number"
              value={hours}
              onChange={(e) => {
                setHours(e.target.value)
                if (errors.hours) {
                  setErrors((prev) => ({ ...prev, hours: '' }))
                }
              }}
              placeholder="e.g., 2.5"
              step="0.5"
              min="0"
              className={errors.hours ? 'border-red-500' : ''}
              disabled={mutation.isPending}
            />
            {errors.hours && (
              <p className="text-xs text-red-600 mt-1">{errors.hours}</p>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Additional Notes (optional)
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional context or comments..."
              rows={3}
              disabled={mutation.isPending}
            />
          </div>

          {/* Submit Button */}
          <div className="flex gap-2 pt-2">
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1"
            >
              {mutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {mutation.isPending ? 'Submitting...' : 'Submit Update'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
