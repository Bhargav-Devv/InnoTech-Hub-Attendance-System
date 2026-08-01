import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Info,
  LogIn,
  LogOut,
  MapPin,
  MapPinOff,
  ShieldAlert,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import type { NotificationStatus } from '@/types/notification'

interface TypeMeta {
  label: string
  icon: LucideIcon
}

/**
 * Display metadata for every notification type in the contract — both the
 * authoritative "Status Enums" spellings and the module-section variants.
 */
const TYPE_META: Record<string, TypeMeta> = {
  // Authoritative
  CHECK_IN: { label: 'Check-in', icon: LogIn },
  CHECK_OUT: { label: 'Check-out', icon: LogOut },
  LEFT_BOUNDARY: { label: 'Left boundary', icon: MapPinOff },
  RETURNED: { label: 'Returned', icon: MapPin },
  EMERGENCY: { label: 'Emergency', icon: AlertTriangle },
  BLOCKED: { label: 'Blocked', icon: ShieldAlert },
  SYSTEM: { label: 'System', icon: Info },
  // Module-section variants
  EVENT_REMINDER: { label: 'Reminder', icon: CalendarClock },
  CHECK_IN_SUCCESS: { label: 'Check-in', icon: LogIn },
  CHECK_OUT_SUCCESS: { label: 'Check-out', icon: LogOut },
  EMERGENCY_APPROVED: { label: 'Emergency approved', icon: AlertTriangle },
  EMERGENCY_REJECTED: { label: 'Emergency rejected', icon: AlertTriangle },
  VOLUNTEER_LEFT: { label: 'Left boundary', icon: MapPinOff },
  GPS_DISCONNECTED: { label: 'GPS lost', icon: WifiOff },
  GENERAL: { label: 'General', icon: Info },
}

/** Icon + label for a notification type; unknown types fall back to a bell. */
export function getNotificationMeta(type: string): TypeMeta {
  return TYPE_META[type] ?? { label: 'Notification', icon: Bell }
}

export function getNotificationTypeLabel(type: string): string {
  return getNotificationMeta(type).label
}

export function formatNotificationTime(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getNotificationStatusColor(status: NotificationStatus): string {
  switch (status) {
    case 'UNREAD':
      return 'bg-blue-100 text-blue-800'
    case 'READ':
      return 'bg-slate-100 text-slate-700'
    case 'EXPIRED':
      return 'bg-gray-100 text-gray-500'
    default:
      return 'bg-slate-100 text-slate-700'
  }
}

/**
 * Best-effort navigation target for a notification.
 *
 * ⚠️ The contract's notification payload has no event_id/attendance_id, so this
 * routes to a page *relevant to the notification type* for the user's role —
 * not to a specific record. Once the payload includes target IDs this can deep-link.
 */
export function getNotificationLink(type: string, role: 'admin' | 'member' | undefined): string {
  const isAdmin = role === 'admin'
  switch (type) {
    case 'CHECK_IN':
    case 'CHECK_IN_SUCCESS':
    case 'CHECK_OUT':
    case 'CHECK_OUT_SUCCESS':
    case 'LEFT_BOUNDARY':
    case 'RETURNED':
    case 'VOLUNTEER_LEFT':
    case 'GPS_DISCONNECTED':
      return isAdmin ? '/admin/events' : '/member/attendance'
    case 'EMERGENCY':
    case 'EMERGENCY_APPROVED':
    case 'EMERGENCY_REJECTED':
      return isAdmin ? '/admin' : '/member/attendance'
    case 'EVENT_REMINDER':
      return isAdmin ? '/admin/events' : '/member'
    case 'BLOCKED':
      return isAdmin ? '/admin' : '/member'
    default:
      return isAdmin ? '/admin/notifications' : '/member/notifications'
  }
}

/** Recency bucket for grouping notifications in the center. */
export function getNotificationDateGroup(iso: string): 'Today' | 'Yesterday' | 'Earlier' {
  const d = new Date(iso)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfYesterday = new Date(startOfToday.getTime() - 86_400_000)
  if (d >= startOfToday) return 'Today'
  if (d >= startOfYesterday) return 'Yesterday'
  return 'Earlier'
}
