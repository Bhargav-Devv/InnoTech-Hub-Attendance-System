import { logger } from '@/lib/logger'
/**
 * Template Edit Page — Milestone 17 Phase 3
 * 
 * Administrator form for editing existing activity templates.
 * Pre-populates form with current template data.
 */

import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Plus, X, AlertCircle } from 'lucide-react'
import { useTemplateDetail, useUpdateTemplate } from '@/hooks/use-activity-management'
import { PageHeader } from '@/pages/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { ActivityCategory, ActivityPriority, UpdateTemplateRequest } from '@/types/activity'

export function TemplateEditPage() {
  const { templateId } = useParams<{ templateId: string }>()
  const navigate = useNavigate()

  const {
    data: template,
    isLoading: templateLoading,
    error: templateError,
  } = useTemplateDetail(templateId)

  const updateTemplateMutation = useUpdateTemplate(templateId || '')

  // Form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<ActivityCategory>('community_service')
  const [priority, setPriority] = useState<ActivityPriority>('medium')
  const [estimatedHours, setEstimatedHours] = useState('')
  const [instructions, setInstructions] = useState('')
  const [active, setActive] = useState(true)
  const [successCriteria, setSuccessCriteria] = useState<string[]>([])
  const [newCriterion, setNewCriterion] = useState('')

  // Pre-populate form when template loads
  useEffect(() => {
    if (template) {
      setName(template.name || '')
      setDescription(template.description || '')
      setCategory(template.category as ActivityCategory)
      setPriority((template.priority as ActivityPriority) || 'medium')
      setEstimatedHours(template.estimated_hours ? String(template.estimated_hours) : '')
      setInstructions(template.instructions || '')
      setActive(template.active !== false)
      
      // Parse success criteria from success_criteria if available
      if (template.success_criteria && template.success_criteria.length > 0) {
        setSuccessCriteria(template.success_criteria)
      }
    }
  }, [template])

  const handleAddCriterion = () => {
    if (newCriterion.trim()) {
      setSuccessCriteria([...successCriteria, newCriterion.trim()])
      setNewCriterion('')
    }
  }

  const handleRemoveCriterion = (index: number) => {
    setSuccessCriteria(successCriteria.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!name.trim()) {
      alert('Template name is required')
      return
    }

    const payload: UpdateTemplateRequest = {
      name: name.trim(),
      description: description.trim() || '',
      category,
      priority,
      active,
    }

    if (estimatedHours) {
      payload.hours_estimate = parseInt(estimatedHours)
    }

    if (instructions.trim()) {
      payload.instructions = instructions.trim()
    }

    if (successCriteria.length > 0) {
      payload.success_criteria = successCriteria
    }

    try {
      await updateTemplateMutation.mutateAsync(payload)
      // Navigate back to detail page on success
      navigate(`/admin/templates/${templateId}`)
    } catch (error) {
      logger.error('Failed to update template:', error)
      // Error will be displayed by mutation error state
    }
  }

  if (templateLoading) {
    return (
      <div className="space-y-6 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-gray-200 rounded" />
          <div className="h-96 bg-gray-200 rounded" />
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

  const isFormValid = name.trim().length > 0

  return (
    <div className="space-y-6 py-8">
      <Button variant="ghost" onClick={() => navigate(`/admin/templates/${templateId}`)} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Template
      </Button>

      <PageHeader
        title="Edit Template"
        description={`Editing: ${template.name}`}
      />

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Template Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Error Display */}
            {updateTemplateMutation.isError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {updateTemplateMutation.error?.message ||
                    'Failed to update template. Please try again.'}
                </AlertDescription>
              </Alert>
            )}

            {/* Name (Required) */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Template Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Community Cleanup Event"
                required
                disabled={updateTemplateMutation.isPending}
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide a detailed description of this template..."
                rows={4}
                disabled={updateTemplateMutation.isPending}
              />
            </div>

            {/* Category (Required) */}
            <div className="space-y-2">
              <Label htmlFor="category">
                Category <span className="text-red-500">*</span>
              </Label>
              <Select
                value={category}
                onValueChange={(value) => setCategory(value as ActivityCategory)}
                disabled={updateTemplateMutation.isPending}
              >
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="training">Training</SelectItem>
                  <SelectItem value="community_service">Community Service</SelectItem>
                  <SelectItem value="event_support">Event Support</SelectItem>
                  <SelectItem value="administrative">Administrative</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) => setPriority(value as ActivityPriority)}
                disabled={updateTemplateMutation.isPending}
              >
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Estimated Hours */}
            <div className="space-y-2">
              <Label htmlFor="estimatedHours">Estimated Hours</Label>
              <Input
                id="estimatedHours"
                type="number"
                min="0"
                step="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="e.g., 4"
                disabled={updateTemplateMutation.isPending}
              />
            </div>

            {/* Instructions */}
            <div className="space-y-2">
              <Label htmlFor="instructions">Instructions</Label>
              <Textarea
                id="instructions"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Provide detailed instructions for this template..."
                rows={4}
                disabled={updateTemplateMutation.isPending}
              />
            </div>

            {/* Success Criteria */}
            <div className="space-y-2">
              <Label>Success Criteria</Label>
              <div className="space-y-2">
                {successCriteria.map((criterion, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="flex-1 p-2 bg-gray-50 rounded border text-sm">
                      {criterion}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveCriterion(index)}
                      disabled={updateTemplateMutation.isPending}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input
                    value={newCriterion}
                    onChange={(e) => setNewCriterion(e.target.value)}
                    placeholder="Add a success criterion..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddCriterion()
                      }
                    }}
                    disabled={updateTemplateMutation.isPending}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddCriterion}
                    disabled={!newCriterion.trim() || updateTemplateMutation.isPending}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Active Status */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-0.5">
                <Label htmlFor="active">Active Status</Label>
                <p className="text-sm text-gray-600">
                  Inactive templates are hidden from the template list
                </p>
              </div>
              <input
                type="checkbox"
                id="active"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                disabled={updateTemplateMutation.isPending}
                className="h-5 w-5"
              />
            </div>

            {/* Form Actions */}
            <div className="flex gap-3 pt-4 border-t">
              <Button
                type="submit"
                disabled={!isFormValid || updateTemplateMutation.isPending}
                className="gap-2"
              >
                {updateTemplateMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Save Changes
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/admin/templates/${templateId}`)}
                disabled={updateTemplateMutation.isPending}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
