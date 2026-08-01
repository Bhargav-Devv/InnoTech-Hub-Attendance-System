/**
 * Admin Activity Creation Page — Phase 3 Milestone 12
 *
 * Form for creating new activities. Only accessible to administrators.
 * Includes validation, error handling, and progress indication.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useCreateActivity, useActivityTemplates } from '@/hooks/use-activity-management'
import { validateActivityCreation } from '@/lib/activity-utils'
import type { CreateActivityRequest, ActivityCategory, ActivityPriority } from '@/types/activity'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export function AdminActivityCreatePage() {
  const navigate = useNavigate()
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<CreateActivityRequest>({
    defaultValues: {
      title: '',
      description: '',
      category: 'other',
      priority: 'medium',
    },
  })

  const { data: templates, isLoading: templatesLoading } = useActivityTemplates()
  const createMutation = useCreateActivity()

  const watchedData = watch()

  const handleCreateClick = async () => {
    // Client-side validation
    const validation = validateActivityCreation(watchedData)
    if (!validation.valid) {
      setValidationErrors(validation.errors)
      return
    }

    setValidationErrors([])

    try {
      const activity = await createMutation.mutateAsync(watchedData)
      // Navigate to detail page to continue editing or viewing
      navigate(`/admin/activities/${activity.id}`)
    } catch (error: unknown) {
      let message = 'Failed to create activity'
      if (error && typeof error === 'object') {
        const err = error as Record<string, unknown>
        if (err.response && typeof err.response === 'object') {
          const response = err.response as Record<string, unknown>
          if (response.data && typeof response.data === 'object') {
            const data = response.data as Record<string, unknown>
            if (typeof data.details === 'string') {
              message = data.details
            }
          }
        } else if (err.message && typeof err.message === 'string') {
          message = err.message
        }
      }
      setValidationErrors([message])
    }
  }

  const handleCancel = () => {
    navigate('/admin/activities')
  }

  const handleUseTemplate = async () => {
    if (!selectedTemplate) return

    const template = templates?.find((t) => t.id === selectedTemplate)
    if (!template) return

    // Pre-populate form with template data
    reset({
      title: template.name,
      description: template.description,
      category: template.category as ActivityCategory,
      priority: template.priority as ActivityPriority,
      estimated_hours: template.estimated_hours,
      instructions: template.instructions,
      success_criteria: template.success_criteria,
    })
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Activity</h1>
        <p className="text-gray-600 mt-1">Define a new activity for volunteers</p>
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1">
              {validationErrors.map((error, i) => (
                <li key={i}>{error}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* API Errors */}
      {createMutation.error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {createMutation.error instanceof Error
              ? createMutation.error.message
              : 'Failed to create activity'}
          </AlertDescription>
        </Alert>
      )}

      {/* Use Template Section */}
      <Card>
        <CardHeader>
          <CardTitle>Use Template (Optional)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Start with a template to quickly populate common fields
            </p>
            <div className="flex gap-4">
              <div className="flex-1">
                <select
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  disabled={templatesLoading}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">Select a template...</option>
                  {templates?.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                onClick={handleUseTemplate}
                variant="outline"
                disabled={!selectedTemplate || templatesLoading}
              >
                Load Template
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activity Form */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(handleCreateClick)} className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Title *
              </label>
              <Input
                {...register('title', {
                  required: 'Title is required',
                  maxLength: {
                    value: 200,
                    message: 'Title must be 200 characters or less',
                  },
                })}
                placeholder="Enter activity title"
                className={errors.title ? 'border-red-500' : ''}
              />
              {errors.title && (
                <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <Textarea
                {...register('description', {
                  required: 'Description is required',
                  maxLength: {
                    value: 2000,
                    message: 'Description must be 2000 characters or less',
                  },
                })}
                placeholder="Enter activity description"
                rows={4}
                className={errors.description ? 'border-red-500' : ''}
              />
              {errors.description && (
                <p className="text-red-600 text-sm mt-1">{errors.description.message}</p>
              )}
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category *
              </label>
              <select
                {...register('category')}
                defaultValue="other"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="training">Training</option>
                <option value="community_service">Community Service</option>
                <option value="event_support">Event Support</option>
                <option value="administrative">Administrative</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priority *
              </label>
              <select
                {...register('priority')}
                defaultValue="medium"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            {/* Estimated Hours */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Estimated Hours (Optional)
              </label>
              <Input
                {...register('estimated_hours', {
                  valueAsNumber: true,
                })}
                type="number"
                placeholder="0"
                min="0"
              />
            </div>

            {/* Instructions */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Instructions (Optional)
              </label>
              <Textarea
                {...register('instructions')}
                placeholder="Detailed instructions for completing this activity"
                rows={4}
              />
            </div>

            {/* Success Criteria */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Success Criteria (Optional)
              </label>
              <p className="text-sm text-gray-600 mb-2">
                Enter one criterion per line
              </p>
              <Textarea
                placeholder="First success criterion&#10;Second success criterion&#10;Third success criterion"
                rows={4}
                onChange={(e) => {
                  const criteria = e.target.value.split('\n').filter(Boolean)
                  register('success_criteria').onChange({
                    target: { value: criteria },
                  })
                }}
              />
            </div>

            {/* Form Actions */}
            <div className="flex gap-4 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={createMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="gap-2"
              >
                {createMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {createMutation.isPending ? 'Creating...' : 'Create Activity'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
