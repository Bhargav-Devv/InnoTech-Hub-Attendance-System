import { type ComponentType } from 'react'
import { type LucideProps } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

/**
 * Placeholder card representing a feature that will be implemented in an
 * upcoming milestone. Keeps dashboards visually complete during scaffolding.
 */
export function FeaturePlaceholderCard({
  icon: Icon,
  title,
  description,
}: {
  icon: ComponentType<LucideProps>
  title: string
  description: string
}) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="flex flex-row items-center gap-3 space-y-0">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{description}</p>
        <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
          Coming soon
        </span>
      </CardContent>
    </Card>
  )
}
