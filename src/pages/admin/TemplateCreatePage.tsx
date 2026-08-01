import { logger } from '@/lib/logger'
/**
 * Template Create Page — Milestone 17 Phase 3
 * 
 * Administrator form for creating new activity templates.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Plus, X } from 'lucide-react'
import { useCreateTemplate } from '@/hooks/use-activity-management'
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
import type { ActivityCategory, ActivityPriority } from '@/types/activity'

export function TemplateCreatePage() {
  const navigate = useNavigate()
  const createTemplateMutation = useCreateTemplate()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<ActivityCategory>('community_service')
  const [priority, setPriority] = useState<ActivityPriority>('medium')
  const [estimatedHours, setEstimatedHours] = useState('')
  const [successCriteria, setSuccessCriteria] = useState<string[]>([])
  const [newCriterion, setNewCriterion] = useState('')

  // Duplicate prevention
  const [lastSubmitTime, setLastSubmitTime] = useState(0)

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

    // Duplicate prevention: 5-second throttle
    const now = Date.now()
    if (now - lastSubmitTime < 5000) {
      return
    }

    // Validation
    if (!name.trim()) {
      alert('Template name is required')
      return
    }

    setLastSubmitTime(now)

    try {
      await createTemplateMutation.mutateAsync({
        name: name.trim(),
        description: description.trim() || '',
        category,
        priority,
        hours_estimate: estimatedHours ? parseInt(estimatedHours) : undefined,
        suggested_guidance: successCriteria.length > 0 ? successCriteria.join('\n') : undefined,
      })

      // Navigate back to template list on success
      navigate('/admin/templates')
    } catch (error) {
      logger.error('Failed to create template:', error)
      // Error will be displayed by mutation error state
    }
  }

  const isFormValid = name.trim().length > 0

  return (
    <div className="space-y-6 py-8">
      <Button variant="ghost" onClick={() => navigate('/admin/templates')} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Templates
      </Button>

      <PageHeader
        title="Create Template"
        description="Create a reusable activity template for standardized task creation"
      />

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Template Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Error Display */}
            {createTemplateMutation.isError && (
              <Alert variant="destructive">
                <AlertDescription>
                  {createTemplateMutation.error?.message ||
                    'Failed to create template. Please try again.'}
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
                disabled={createTemplateMutation.isPending}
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
                disabled={createTemplateMutation.isPending}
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
                disabled={createTemplateMutation.isPending}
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
                disabled={createTemplateMutation.isPending}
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
                disabled={createTemplateMutation.isPending}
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
                      disabled={createTemplateMutation.isPending}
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
                    disabled={createTemplateMutation.isPending}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddCriterion}
                    disabled={!newCriterion.trim() || createTemplateMutation.isPending}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex gap-3 pt-4 border-t">
              <Button
                type="submit"
                disabled={!isFormValid || createTemplateMutation.isPending}
                className="gap-2"
              >
                {createTemplateMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Create Template
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/admin/templates')}
                disabled={createTemplateMutation.isPending}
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
