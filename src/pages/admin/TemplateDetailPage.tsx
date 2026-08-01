/**
 * Template Detail Page — Milestone 17 Phase 3
 * 
 * Administrator page for viewing full template details.
 * Shows all template information with edit and apply actions.
 */

import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit, Calendar, Flag, Clock, AlertCircle } from 'lucide-react'
import { useTemplateDetail } from '@/hooks/use-activity-management'
import {
  getCategoryLabel,
  getPriorityLabel,
  getPriorityColor,
} from '@/lib/activity-utils'
import { PageHeader } from '@/pages/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'

export function TemplateDetailPage() {
  const { templateId } = useParams<{ templateId: string }>()
  const navigate = useNavigate()

  const {
    data: template,
    isLoading,
    error,
    refetch,
  } = useTemplateDetail(templateId)

  if (isLoading) {
    return (
      <div className="space-y-6 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-gray-200 rounded" />
          <div className="h-32 bg-gray-200 rounded" />
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </div>
    )
  }

  if (error || !template) {
    return (
      <div className="space-y-6 py-8">
        <Button variant="ghost" onClick={() => navigate('/admin/templates')} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Templates
        </Button>

        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load template details. Please try again.
            <Button onClick={() => refetch()} variant="ghost" size="sm" className="ml-2">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const handleEdit = () => {
    navigate(`/admin/templates/${templateId}/edit`)
  }

  const handleApply = () => {
    navigate(`/admin/templates/${templateId}/apply`)
  }

  return (
    <div className="space-y-6 py-8">
      <Button variant="ghost" onClick={() => navigate('/admin/templates')} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Templates
      </Button>

      <PageHeader
        title={template.name}
        description="Template Details"
        actions={
          <div className="flex gap-2">
            <Button onClick={handleApply} className="bg-green-600 hover:bg-green-700 gap-2">
              Apply Template
            </Button>
            <Button onClick={handleEdit} variant="outline" className="gap-2">
              <Edit className="h-4 w-4" />
              Edit Template
            </Button>
          </div>
        }
      />

      {/* Template Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Name */}
          <div>
            <label className="text-sm font-medium text-gray-600">Template Name</label>
            <p className="text-base">{template.name}</p>
          </div>

          {/* Description */}
          {template.description && (
            <div>
              <label className="text-sm font-medium text-gray-600">Description</label>
              <p className="text-base">{template.description}</p>
            </div>
          )}

          {/* Meta Info Row */}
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

          {/* Status */}
          <div>
            <label className="text-sm font-medium text-gray-600">Status</label>
            <Badge variant={template.active ? 'default' : 'secondary'} className="mt-1">
              {template.active ? 'Active' : 'Inactive'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Guidance & Requirements */}
      {template.instructions && (
        <Card>
          <CardHeader>
            <CardTitle>Instructions & Guidance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Instructions */}
            <div>
              <label className="text-sm font-medium text-gray-600">Instructions</label>
              <div className="mt-2 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm whitespace-pre-wrap">{template.instructions}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Metadata */}
      <Card>
        <CardHeader>
          <CardTitle>Metadata</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-600">Template ID</label>
              <p className="text-sm font-mono text-gray-500">{template.id}</p>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600">Created Date</label>
              <p className="text-sm">{new Date(template.created_date).toLocaleString()}</p>
            </div>

            {template.updated_date && (
              <div>
                <label className="text-sm font-medium text-gray-600">Last Updated</label>
                <p className="text-sm">{new Date(template.updated_date).toLocaleString()}</p>
              </div>
            )}

            {template.created_by_user_id && (
              <div>
                <label className="text-sm font-medium text-gray-600">Created By</label>
                <p className="text-sm font-mono text-gray-500">{template.created_by_user_id}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
