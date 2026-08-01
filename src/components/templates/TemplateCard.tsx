/**
 * Template Card Component
 * 
 * Displays a template in card format with key information and actions.
 */

import { Pencil, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { ActivityTemplate } from '@/types/activity'

interface TemplateCardProps {
  template: ActivityTemplate
  onEdit?: () => void
  onView?: () => void
}

/**
 * Template Card — displays template summary
 */
export function TemplateCard({ template, onEdit, onView }: TemplateCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="truncate">{template.name}</CardTitle>
            <CardDescription className="line-clamp-2 mt-1">
              {template.description}
            </CardDescription>
          </div>
          {template.active && (
            <Badge variant="secondary" className="whitespace-nowrap">
              Active
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Template Info */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          {template.category && (
            <div>
              <p className="text-muted-foreground">Category</p>
              <p className="font-medium capitalize">{template.category}</p>
            </div>
          )}
          {template.estimated_hours && (
            <div>
              <p className="text-muted-foreground">Est. Hours</p>
              <p className="font-medium">{template.estimated_hours}h</p>
            </div>
          )}
        </div>

        {/* Instructions preview */}
        {template.instructions && (
          <div className="text-sm">
            <p className="text-muted-foreground mb-1">Instructions</p>
            <p className="line-clamp-2 text-sm">{template.instructions}</p>
          </div>
        )}

        {/* Metadata */}
        <div className="text-xs text-muted-foreground">
          <p>Created by {template.created_by_name}</p>
          <p>Updated {new Date(template.updated_date).toLocaleDateString()}</p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onView}
            className="flex-1"
          >
            <Eye className="mr-2 h-4 w-4" />
            View
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onEdit}
            className="flex-1"
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
