import { Bell, CalendarDays, LayoutDashboard } from 'lucide-react'
import { DashboardShell, type NavItem } from './DashboardShell'

const adminNav: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Sessions', to: '/admin/events', icon: CalendarDays },
  { label: 'Notifications', to: '/admin/notifications', icon: Bell },
]

export function AdminLayout() {
  return <DashboardShell roleLabel="Administrator" navItems={adminNav} />
}
