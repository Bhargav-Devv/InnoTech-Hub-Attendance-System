import { logger } from '@/lib/logger'
/**
 * Apply Template Page — Milestone 17 Phase 3
 * 
 * Administrator workflow for applying a template to create a new activity.
 * Shows template preview and generated activity information before confirmation.
 */

import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Calendar, Flag, Clock, AlertCircle, Loader2, CheckCircle } from 'lucide-react'
import { useTemplateDetail, useApplyTemplate } from '@/hooks/use-activity-management'
import {
  getCategoryLabel,
  getPriorityLabel,
  getPriorityColor,
} from '@/lib/activity-utils'
import { PageHeader } from '@/pages/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import type { ApplyTemplateRequest } from '@/types/activity'

export function ApplyTemplatePage() {
  const { templateId } = useParams<{ templateId: string }>()
  const navigate = useNavigate()

  const {
    data: template,
    isLoading: templateLoading,
    error: templateError,
  } = useTemplateDetail(templateId)

  const applyTemplateMutation = useApplyTemplate()

  // Customization form state
  const [customTitle, setCustomTitle] = useState('')
  const [customDescription, setCustomDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')

  // Success state
  const [createdActivityId, setCreatedActivityId] = useState<string | null>(null)

  const handleApply = async () => {
    if (!templateId) return

    const payload: ApplyTemplateRequest = {
      template_id: templateId,
    }

    // Add customizations if provided
    const customizations: ApplyTemplateRequest['customizations'] = {}
    if (customTitle.trim()) customizations.title = customTitle.trim()
    if (customDescription.trim()) customizations.description = customDescription.trim()
    if (startDate) customizations.start_date = startDate
    if (dueDate) customizations.due_date = dueDate

    if (Object.keys(customizations).length > 0) {
      payload.customizations = customizations
    }

    try {
      const createdActivity = await applyTemplateMutation.mutateAsync(payload)
      setCreatedActivityId(createdActivity.id)
    } catch (error) {
      logger.error('Failed to apply template:', error)
    }
  }

  if (templateLoading) {
    return (
      <div className="space-y-6 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-gray-200 rounded" />
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </div>
    )
  }

  if (templateError || !template) {
    return (
      <div className="space-y-6 py-8">
        <Button variant="ghost" onClick={() => navigate('/admin/templates')} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Templates
        </Button>

        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load template. Please try again.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  // Success state - show created activity
  if (createdActivityId) {
    return (
      <div className="space-y-6 py-8">
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-green-900">Activity Created Successfully!</h2>
                <p className="text-sm text-green-700">Template has been applied and a new activity has been created.</p>
              </div>
            </div>

            <div className="space-y-2 mb-6 p-4 bg-white rounded-lg">
              <div>
                <label className="text-sm font-medium text-gray-600">Activity ID</label>
                <p className="font-mono text-sm">{createdActivityId}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Template Used</label>
                <p className="text-sm">{template.name}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button onClick={() => navigate(`/admin/activities/${createdActivityId}`)}>
                View Activity
              </Button>
              <Button variant="outline" onClick={() => navigate('/admin/activities')}>
                Go to Activities List
              </Button>
              <Button variant="outline" onClick={() => navigate('/admin/templates')}>
                Back to Templates
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 py-8">
      <Button variant="ghost" onClick={() => navigate(`/admin/templates/${templateId}`)} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Template
      </Button>

      <PageHeader
        title="Apply Template"
        description="Review template details and customize the new activity"
      />

      {/* Error Display */}
      {applyTemplateMutation.isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {applyTemplateMutation.error?.message ||
              'Failed to apply template. Please try again.'}
          </AlertDescription>
        </Alert>
      )}

      {/* Template Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Template Preview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Template Name */}
          <div>
            <label className="text-sm font-medium text-gray-600">Template Name</label>
            <p className="text-lg font-semibold">{template.name}</p>
          </div>

          {/* Description */}
          {template.description && (
            <div>
              <label className="text-sm font-medium text-gray-600">Description</label>
              <p className="text-base text-gray-700">{template.description}</p>
            </div>
          )}

          {/* Meta Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {/* Category */}
            <div>
              <label className="text-sm font-medium text-gray-600 flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                Category
              </label>
              <Badge variant="secondary" className="mt-1">
                {getCategoryLabel(template.category)}
              </Badge>
            </div>

            {/* Priority */}
            <div>
              <label className="text-sm font-medium text-gray-600 flex items-center gap-1">
                <Flag className="h-4 w-4" />
                Priority
              </label>
              <Badge className={`mt-1 ${getPriorityColor(template.priority)}`}>
                {getPriorityLabel(template.priority)}
              </Badge>
            </div>

            {/* Estimated Hours */}
            {template.estimated_hours && (
              <div>
                <label className="text-sm font-medium text-gray-600 flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Estimated Hours
                </label>
                <p className="text-base mt-1">{template.estimated_hours}h</p>
              </div>
            )}
          </div>

          {/* Suggested Guidance */}
          {template.instructions && (
            <div>
              <label className="text-sm font-medium text-gray-600">Instructions</label>
              <div className="mt-2 p-3 bg-gray-50 rounded-lg text-sm whitespace-pre-wrap">
                {template.instructions}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Customization Form */}
      <Card>
        <CardHeader>
          <CardTitle>Customize Activity (Optional)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            You can customize the activity title, description, and dates. Leave fields empty to use template defaults.
          </p>

          {/* Custom Title */}
          <div className="space-y-2">
            <Label htmlFor="customTitle">Custom Activity Title</Label>
            <Input
              id="customTitle"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={`Default: ${template.name}`}
              disabled={applyTemplateMutation.isPending}
            />
          </div>

          {/* Custom Description */}
          <div className="space-y-2">
            <Label htmlFor="customDescription">Custom Description</Label>
            <Textarea
              id="customDescription"
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              placeholder={template.description || 'Add a custom description...'}
              rows={3}
              disabled={applyTemplateMutation.isPending}
            />
          </div>

          {/* Start Date */}
          <div className="space-y-2">
            <Label htmlFor="startDate">Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              disabled={applyTemplateMutation.isPending}
            />
          </div>

          {/* Due Date */}
          <div className="space-y-2">
            <Label htmlFor="dueDate">Due Date</Label>
            <Input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              min={startDate || undefined}
              disabled={applyTemplateMutation.isPending}
            />
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Applying this template will create a new draft activity that you can further edit before publishing.
              </AlertDescription>
            </Alert>

            <div className="flex gap-3">
              <Button
                onClick={handleApply}
                disabled={applyTemplateMutation.isPending}
                className="gap-2"
              >
                {applyTemplateMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Activity...
                  </>
                ) : (
                  'Apply Template'
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate(`/admin/templates/${templateId}`)}
                disabled={applyTemplateMutation.isPending}
              >
                Cancel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
