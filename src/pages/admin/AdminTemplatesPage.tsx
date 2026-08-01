/**
 * Admin Templates Management Page
 * 
 * Milestone 17 — Activity Templates
 * 
 * Displays and manages activity templates for administrators.
 * Features:
 * - List all templates
 * - Search and filter
 * - Create new templates
 * - Edit existing templates (where permitted)
 * - View template details
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useActivityTemplatesWithFilters } from '@/hooks/use-activity-management'
import { TemplateCard } from '@/components/templates/TemplateCard'
import { TemplateFilterBar } from '@/components/templates/TemplateFilterBar'

/**
 * Admin Templates Management Page
 */
export function AdminTemplatesPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string[]>([])
  const [skip, setSkip] = useState(0)
  const itemsPerPage = 12

  // Fetch templates with filters
  const { data, isLoading, error } = useActivityTemplatesWithFilters({
    search: search || undefined,
    category: category.length > 0 ? category : undefined,
    skip,
    limit: itemsPerPage,
  })

  const templates = data?.items || []
  const total = data?.total || 0
  const hasMore = skip + itemsPerPage < total

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Activity Templates</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage reusable activity templates for quick activity creation
          </p>
        </div>
        <Button onClick={() => navigate('/admin/templates/new')} size="lg">
          <Plus className="mr-2 h-4 w-4" />
          Create Template
        </Button>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load templates: {error instanceof Error ? error.message : 'Unknown error'}
          </AlertDescription>
        </Alert>
      )}

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Search & Filter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search templates by name or description..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setSkip(0) // Reset pagination
              }}
              className="pl-10"
            />
          </div>

          {/* Category Filter */}
          <TemplateFilterBar
            selectedCategories={category}
            onCategoryChange={(newCategories) => {
              setCategory(newCategories)
              setSkip(0) // Reset pagination
            }}
          />
        </CardContent>
      </Card>

      {/* Templates Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground mb-4">No templates found</p>
            <Button onClick={() => navigate('/admin/templates/new')}>
              <Plus className="mr-2 h-4 w-4" />
              Create your first template
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                onEdit={() => navigate(`/admin/templates/${template.id}/edit`)}
                onView={() => navigate(`/admin/templates/${template.id}`)}
              />
            ))}
          </div>

          {/* Pagination */}
          {(skip > 0 || hasMore) && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-sm text-muted-foreground">
                Showing {skip + 1} to {Math.min(skip + itemsPerPage, total)} of {total} templates
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setSkip(Math.max(0, skip - itemsPerPage))}
                  disabled={skip === 0}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setSkip(skip + itemsPerPage)}
                  disabled={!hasMore}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
