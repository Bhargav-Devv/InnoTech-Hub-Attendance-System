import {
  Bell,
  CalendarDays,
  ClipboardCheck,
  FileBarChart,
  LayoutDashboard,
  LayoutTemplate,
  ListChecks,
} from 'lucide-react'
import { DashboardShell, type NavItem } from './DashboardShell'

/**
 * Administrator navigation.
 *
 * Previously listed only Dashboard, Sessions and Notifications, which left the
 * whole Activity Layer — activities, review queue, templates and reports —
 * reachable only by typing a URL or following a link buried in another page.
 * Every top-level admin area now has an entry.
 */
const adminNav: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Sessions', to: '/admin/events', icon: CalendarDays },
  { label: 'Activities', to: '/admin/activities', icon: ListChecks },
  { label: 'Review queue', to: '/admin/review-queue', icon: ClipboardCheck },
  { label: 'Templates', to: '/admin/templates', icon: LayoutTemplate },
  { label: 'Reports', to: '/admin/reports', icon: FileBarChart },
  { label: 'Notifications', to: '/admin/notifications', icon: Bell },
]

export function AdminLayout() {
  return <DashboardShell roleLabel="Administrator" navItems={adminNav} />
}
