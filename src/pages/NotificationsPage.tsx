import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Bell, Check, CheckCheck, ChevronRight, Search } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/use-notifications'
import { useToast } from '@/components/ui/toast'
import { PageHeader } from '@/pages/PageHeader'
import { FullPageSpinner } from '@/components/common/FullPageSpinner'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  formatNotificationTime,
  getNotificationDateGroup,
  getNotificationLink,
  getNotificationMeta,
  getNotificationStatusColor,
  getNotificationTypeLabel,
} from '@/lib/notification-utils'
import type { Notification, NotificationStatus } from '@/types/notification'

type StatusFilter = 'all' | 'UNREAD' | 'READ'

const STATUS_FILTERS: { label: string; value: StatusFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Unread', value: 'UNREAD' },
  { label: 'Read', value: 'READ' },
]

const TYPE_OPTIONS = [
  'all',
  'CHECK_IN',
  'CHECK_OUT',
  'LEFT_BOUNDARY',
  'RETURNED',
  'EMERGENCY',
  'BLOCKED',
  'SYSTEM',
] as const

const GROUP_ORDER = ['Today', 'Yesterday', 'Earlier'] as const

const selectClass =
  'flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

/**
 * Notification Center — per API_contract.md → Notifications.
 * Server-side filters: status + type. Search + grouping are client-side (the
 * contract exposes neither). Clicking a notification marks it read and navigates
 * to a page relevant to its type (see getNotificationLink caveat).
 */
export function NotificationsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [status, setStatus] = useState<StatusFilter>('all')
  const [type, setType] = useState<string>('all')
  const [search, setSearch] = useState('')

  const query = useNotifications({
    status: status === 'all' ? undefined : (status as NotificationStatus),
    type: type === 'all' ? undefined : type,
  })
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()

  // Filter (client search) + sort (newest first) + group by recency.
  const groups = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = (query.data ?? [])
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    const byGroup: Record<string, Notification[]> = { Today: [], Yesterday: [], Earlier: [] }
    for (const n of list) byGroup[getNotificationDateGroup(n.created_at)].push(n)
    return { list, byGroup }
  }, [query.data, search])

  const unreadCount = (query.data ?? []).filter((n) => n.status === 'UNREAD').length
  const isFiltered = search.trim() !== '' || status !== 'all' || type !== 'all'

  function handleMarkAll() {
    markAll.mutate(undefined, {
      onSuccess: () => toast({ title: 'All notifications marked as read.', variant: 'success' }),
      onError: () =>
        toast({ title: "Couldn't mark all as read.", description: 'Please try again.', variant: 'destructive' }),
    })
  }

  function handleOpen(n: Notification) {
    if (n.status === 'UNREAD') markRead.mutate(n.id)
    navigate(getNotificationLink(n.type, user?.role))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="System alerts about your attendance, events, and requests."
      />

      {/* Filters + mark-all */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((f) => (
            <Button
              key={f.value}
              variant={status === f.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatus(f.value)}
            >
              {f.label}
            </Button>
          ))}
          <select
            className={selectClass}
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Filter by type"
          >
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t === 'all' ? 'All types' : getNotificationTypeLabel(t)}
              </option>
            ))}
          </select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleMarkAll}
          disabled={unreadCount === 0 || markAll.isPending}
        >
          <CheckCheck className="mr-2 h-4 w-4" aria-hidden="true" />
          Mark all read
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          className="pl-9"
          placeholder="Search notifications…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* List */}
      {query.isLoading ? (
        <FullPageSpinner label="Loading notifications…" />
      ) : query.isError ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>Failed to load notifications. Please try again.</AlertDescription>
        </Alert>
      ) : groups.list.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <Bell className="mx-auto mb-3 h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            {isFiltered ? 'No notifications match your filters.' : "You're all caught up — no notifications."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {GROUP_ORDER.filter((g) => groups.byGroup[g].length > 0).map((groupName) => (
            <section key={groupName} className="space-y-2">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {groupName}
              </h2>
              <ul className="space-y-2">
                {groups.byGroup[groupName].map((n) => {
                  const meta = getNotificationMeta(n.type)
                  const Icon = meta.icon
                  const unread = n.status === 'UNREAD'
                  return (
                    <li key={n.id}>
                      <Card
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpen(n)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleOpen(n)
                          }
                        }}
                        className={
                          unread
                            ? 'cursor-pointer border-primary/30 bg-primary/5 transition-shadow hover:shadow-md'
                            : 'cursor-pointer transition-shadow hover:shadow-md'
                        }
                      >
                        <CardContent className="flex items-start gap-3 py-4">
                          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-medium">{n.title}</p>
                              <Badge variant="secondary" className="text-xs">
                                {meta.label}
                              </Badge>
                              <Badge className={getNotificationStatusColor(n.status)}>
                                {n.status.toLowerCase()}
                              </Badge>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">{n.message}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {formatNotificationTime(n.created_at)}
                            </p>
                          </div>
                          {unread ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                markRead.mutate(n.id)
                              }}
                              disabled={markRead.isPending}
                            >
                              <Check className="mr-1 h-4 w-4" aria-hidden="true" />
                              <span className="hidden sm:inline">Mark read</span>
                            </Button>
                          ) : (
                            <ChevronRight
                              className="mt-1 h-4 w-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                        </CardContent>
                      </Card>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
