import { Bell, CalendarDays, ClipboardCheck, History } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { PageHeader } from '@/pages/PageHeader'
import { FeaturePlaceholderCard } from '@/pages/FeaturePlaceholderCard'

export function MemberDashboardPage() {
  const { user } = useAuth()
  const firstName = user?.full_name?.split(' ')[0] ?? 'there'

  return (
    <div>
      <PageHeader
        title={`Hi, ${firstName}`}
        description="Your volunteer dashboard — find events, check in, and track your attendance."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FeaturePlaceholderCard
          icon={CalendarDays}
          title="Available events"
          description="Browse events that are open for check-in."
        />
        <FeaturePlaceholderCard
          icon={ClipboardCheck}
          title="Check in"
          description="Check in with your live location and a camera photo."
        />
        <FeaturePlaceholderCard
          icon={History}
          title="Attendance history"
          description="Review your past check-ins and their outcomes."
        />
        <FeaturePlaceholderCard
          icon={Bell}
          title="Notifications"
          description="Stay updated on attendance and event activity."
        />
      </div>
    </div>
  )
}
