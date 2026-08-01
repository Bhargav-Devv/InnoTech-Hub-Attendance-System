import { logger } from '@/lib/logger'
/**
 * Template Management Page — Milestone 17 Phase 3
 * 
 * Administrator interface for managing activity templates.
 * Features: list, search, filter, create, edit, delete, apply templates
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  Filter,
  ChevronRight,
  Calendar,
  Flag,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import {
  useActivityTemplatesWithFilters,
  useDeleteTemplate,
} from '@/hooks/use-activity-management'
import {
  getCategoryLabel,
  getPriorityLabel,
  getPriorityColor,
} from '@/lib/activity-utils'
import { PageHeader } from '@/pages/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { ActivityCategory, ActivityPriority } from '@/types/activity'

export function TemplateManagementPage() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | 'all'>('all')
  const [selectedPriority, setSelectedPriority] = useState<ActivityPriority | 'all'>('all')
  const [currentPage, setCurrentPage] = useState(0)
  const itemsPerPage = 20

  // Build filters
  const filters = {
    search: searchQuery || undefined,
    category: selectedCategory !== 'all' ? [selectedCategory] : undefined,
    priority: selectedPriority !== 'all' ? [selectedPriority] : undefined,
    skip: currentPage * itemsPerPage,
    limit: itemsPerPage,
    active_only: true,
  }

  const {
    data: templatesData,
    isLoading,
    error,
    refetch,
  } = useActivityTemplatesWithFilters(filters)

  const deleteTemplateMutation = useDeleteTemplate()

  const templates = templatesData?.items || []
  const total = templatesData?.total || 0

  const handleCreateTemplate = () => {
    navigate('/admin/templates/create')
  }

  const handleTemplateClick = (templateId: string) => {
    navigate(`/admin/templates/${templateId}`)
  }

  const handleApplyTemplate = (templateId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    navigate(`/admin/templates/${templateId}/apply`)
  }

  const handleDeleteTemplate = async (templateId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm('Are you sure you want to delete this template?')) {
      try {
        await deleteTemplateMutation.mutateAsync(templateId)
      } catch (error) {
        logger.error('Failed to delete template:', error)
      }
    }
  }

  const categories: Array<{ value: ActivityCategory | 'all'; label: string }> = [
    { value: 'all', label: 'All Categories' },
    { value: 'training', label: 'Training' },
    { value: 'community_service', label: 'Community Service' },
    { value: 'event_support', label: 'Event Support' },
    { value: 'administrative', label: 'Administrative' },
    { value: 'other', label: 'Other' },
  ]

  const priorities: Array<{ value: ActivityPriority | 'all'; label: string }> = [
    { value: 'all', label: 'All Priorities' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
  ]

  return (
    <div className="space-y-6 py-8">
      <PageHeader
        title="Activity Templates"
        description="Manage reusable activity templates for standardized task creation"
        actions={
          <Button onClick={handleCreateTemplate} className="gap-2">
            <Plus className="h-4 w-4" />
            Create Template
          </Button>
        }
      />

      {/* Search and Filter Bar */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Search & Filter</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search templates by name or description..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(0)
                  }}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Category Filter */}
            <Select
              value={selectedCategory}
              onValueChange={(value) => {
                setSelectedCategory(value as ActivityCategory | 'all')
                setCurrentPage(0)
              }}
            >
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Priority Filter */}
            <Select
              value={selectedPriority}
              onValueChange={(value) => {
                setSelectedPriority(value as ActivityPriority | 'all')
                setCurrentPage(0)
              }}
            >
              <SelectTrigger className="w-full md:w-48">
                <Flag className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                {priorities.map((pri) => (
                  <SelectItem key={pri.value} value={pri.value}>
                    {pri.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-32 pt-6" />
            </Card>
          ))}
        </div>
      )}

      {/* Error State */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load templates. Please try refreshing.
            <Button onClick={() => refetch()} variant="ghost" size="sm" className="ml-2">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Empty State */}
      {!isLoading && !error && templates.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-12 w-12 text-gray-300 mb-4" />
            <p className="text-center text-lg font-medium text-gray-600 mb-2">
              {searchQuery || selectedCategory !== 'all' || selectedPriority !== 'all'
                ? 'No templates match your filters'
                : 'No templates yet'}
            </p>
            <p className="text-center text-sm text-gray-500 mb-4">
              {searchQuery || selectedCategory !== 'all' || selectedPriority !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Create your first template to get started'}
            </p>
            {!(searchQuery || selectedCategory !== 'all' || selectedPriority !== 'all') && (
              <Button onClick={handleCreateTemplate} className="gap-2">
                <Plus className="h-4 w-4" />
                Create Template
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Templates List */}
      {!isLoading && !error && templates.length > 0 && (
        <div className="space-y-3">
          {templates.map((template) => (
            <Card
              key={template.id}
              onClick={() => handleTemplateClick(template.id)}
              className="cursor-pointer transition-all hover:shadow-md"
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    {/* Title */}
                    <h3 className="font-semibold text-lg">{template.name}</h3>

                    {/* Description */}
                    {template.description && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {template.description}
                      </p>
                    )}

                    {/* Meta Info */}
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      {/* Category */}
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        <span>{getCategoryLabel(template.category)}</span>
                      </div>

                      {/* Priority */}
                      <div className="flex items-center gap-1">
                        <Flag
                          className={`h-4 w-4 ${getPriorityColor(template.priority)}`}
                        />
                        <span>{getPriorityLabel(template.priority)}</span>
                      </div>

                      {/* Estimated Hours */}
                      {template.estimated_hours && (
                        <span>{template.estimated_hours}h estimated</span>
                      )}

                      {/* Created Date */}
                      <span>
                        Created {new Date(template.created_date).toLocaleDateString()}
                      </span>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={(e) => handleApplyTemplate(template.id, e)}
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                      >
                        Apply Template
                      </Button>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/admin/templates/${template.id}/edit`)
                        }}
                        size="sm"
                        variant="outline"
                      >
                        Edit
                      </Button>
                      <Button
                        onClick={(e) => handleDeleteTemplate(template.id, e)}
                        size="sm"
                        variant="outline"
                        disabled={deleteTemplateMutation.isPending}
                      >
                        {deleteTemplateMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Delete'
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Arrow */}
                  <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && !error && total > itemsPerPage && (
        <div className="flex items-center justify-between pt-4">
          <Button
            onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
            disabled={currentPage === 0}
            variant="outline"
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {currentPage + 1} of {Math.ceil(total / itemsPerPage)}
          </span>
          <Button
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={(currentPage + 1) * itemsPerPage >= total}
            variant="outline"
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
