import { Navigate, Route, Routes } from 'react-router-dom'
import { Navigate, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { ProtectedRoute } from './ProtectedRoute'
import { RoleRoute } from './RoleRoute'
import { AuthLayout } from '@/layouts/AuthLayout'
import { AdminLayout } from '@/layouts/AdminLayout'
import { MemberLayout } from '@/layouts/MemberLayout'

// Lazy load all pages for optimal bundle splitting (Issue #13)
const LoginPage = lazy(() => import('@/pages/LoginPage').then(m => ({ default: m.LoginPage })))

// Admin pages
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage').then(m => ({ default: m.AdminDashboardPage })))
const AdminEventsPage = lazy(() => import('@/pages/admin/AdminEventsPage').then(m => ({ default: m.AdminEventsPage })))
const EventCreatePage = lazy(() => import('@/pages/admin/EventCreatePage').then(m => ({ default: m.EventCreatePage })))
const EventDetailPage = lazy(() => import('@/pages/admin/EventDetailPage').then(m => ({ default: m.EventDetailPage })))
const AdminMonitoringPage = lazy(() => import('@/pages/admin/AdminMonitoringPage').then(m => ({ default: m.AdminMonitoringPage })))
const AdminReportingPage = lazy(() => import('@/pages/admin/AdminReportingPage').then(m => ({ default: m.AdminReportingPage })))
const AdminTicketsPage = lazy(() => import('@/pages/admin/AdminTicketsPage').then(m => ({ default: m.AdminTicketsPage })))
const AdminActivityPage = lazy(() => import('@/pages/admin/AdminActivityPage').then(m => ({ default: m.AdminActivityPage })))
const AdminActivityDetailPage = lazy(() => import('@/pages/admin/AdminActivityDetailPage').then(m => ({ default: m.AdminActivityDetailPage })))
const AdminActivityEditPage = lazy(() => import('@/pages/admin/AdminActivityEditPage').then(m => ({ default: m.AdminActivityEditPage })))
const AdminActivityCreatePage = lazy(() => import('@/pages/admin/AdminActivityCreatePage').then(m => ({ default: m.AdminActivityCreatePage })))
const AdminReviewQueuePage = lazy(() => import('@/pages/admin/AdminReviewQueuePage').then(m => ({ default: m.AdminReviewQueuePage })))
const AdminActivityReviewPage = lazy(() => import('@/pages/admin/AdminActivityReviewPage').then(m => ({ default: m.AdminActivityReviewPage })))
const TemplateManagementPage = lazy(() => import('@/pages/admin/TemplateManagementPage').then(m => ({ default: m.TemplateManagementPage })))
const TemplateDetailPage = lazy(() => import('@/pages/admin/TemplateDetailPage').then(m => ({ default: m.TemplateDetailPage })))
const TemplateCreatePage = lazy(() => import('@/pages/admin/TemplateCreatePage').then(m => ({ default: m.TemplateCreatePage })))
const TemplateEditPage = lazy(() => import('@/pages/admin/TemplateEditPage').then(m => ({ default: m.TemplateEditPage })))
const ApplyTemplatePage = lazy(() => import('@/pages/admin/ApplyTemplatePage').then(m => ({ default: m.ApplyTemplatePage })))
const ActivityReportsPage = lazy(() => import('@/pages/admin/ActivityReportsPage').then(m => ({ default: m.ActivityReportsPage })))
const AdminReportingHubPage = lazy(() => import('@/pages/admin/AdminReportingHubPage').then(m => ({ default: m.AdminReportingHubPage })))
const AdminBlocksPage = lazy(() => import('@/pages/admin/AdminBlocksPage').then(m => ({ default: m.AdminBlocksPage })))

// Member pages.
// NOTE: import each page from its own module, never from the '@/pages/member'
// barrel â€” a barrel import pulls every member page into a single chunk, which
// silently defeats per-route code splitting.
const MemberDashboardPage = lazy(() => import('@/pages/member/MemberDashboardPage').then(m => ({ default: m.MemberDashboardPage })))
const MemberEventsPage = lazy(() => import('@/pages/member/MemberEventsPage').then(m => ({ default: m.MemberEventsPage })))
const MemberCheckInPage = lazy(() => import('@/pages/member/MemberCheckInPage').then(m => ({ default: m.MemberCheckInPage })))
const MemberAttendanceHistoryPage = lazy(() => import('@/pages/member/MemberAttendanceHistoryPage').then(m => ({ default: m.MemberAttendanceHistoryPage })))
const MemberActivityPage = lazy(() => import('@/pages/member/MemberActivityPage').then(m => ({ default: m.MemberActivityPage })))
const MemberActivityDetailPage = lazy(() => import('@/pages/member/MemberActivityDetailPage').then(m => ({ default: m.MemberActivityDetailPage })))
const MemberActivityDashboardPage = lazy(() => import('@/pages/member/MemberActivityDashboardPage').then(m => ({ default: m.MemberActivityDashboardPage })))
const MemberAssignmentDetailPage = lazy(() => import('@/pages/member/MemberAssignmentDetailPage').then(m => ({ default: m.MemberAssignmentDetailPage })))
const MemberActivitiesPage = lazy(() => import('@/pages/member/MemberActivitiesPage').then(m => ({ default: m.MemberActivitiesPage })))
const MemberActivityHistoryPage = lazy(() => import('@/pages/member/MemberActivityHistoryPage').then(m => ({ default: m.MemberActivityHistoryPage })))
const MemberEmergencyRequestPage = lazy(() => import('@/pages/member/MemberEmergencyRequestPage').then(m => ({ default: m.MemberEmergencyRequestPage })))
const EvidenceCapture = lazy(() => import('@/pages/member/evidence/EvidenceCapture').then(m => ({ default: m.EvidenceCapture })))
const MemberActivitySubmitPage = lazy(() => import('@/pages/member/MemberActivitySubmitPage').then(m => ({ default: m.MemberActivitySubmitPage })))

// Shared pages
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage').then(m => ({ default: m.NotificationsPage })))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })))
const UnauthorizedPage = lazy(() => import('@/pages/UnauthorizedPage').then(m => ({ default: m.UnauthorizedPage })))

/** Loading fallback component for Suspense boundaries */
function LoadingFallback() {
  return <div className="flex items-center justify-center min-h-screen"><div className="text-lg">Loading...</div></div>
}

/** Send the user from "/" to the dashboard appropriate for their role. */
function HomeRedirect() {
  const { status, user } = useAuth()
  if (status === 'loading') return null
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'admin' ? '/admin' : '/member'} replace />
}

/**
 * Central route table (frontend_routing.md): public/auth, protected admin,
 * protected member, plus shared error routes.
 *
 * All pages are lazy-loaded with Suspense for optimal bundle splitting (Issue #13).
 */
export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />

        {/* Public / authentication */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Protected â€” administrator */}
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute allow={['admin']} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/events" element={<AdminEventsPage />} />
              <Route path="/admin/events/new" element={<EventCreatePage />} />
              <Route path="/admin/events/:id" element={<EventDetailPage />} />
              <Route path="/admin/events/:eventId/monitoring" element={<AdminMonitoringPage />} />
              <Route path="/admin/events/:eventId/report" element={<AdminReportingPage />} />
              <Route path="/admin/events/:eventId/tickets" element={<AdminTicketsPage />} />
              <Route path="/admin/activities" element={<AdminActivityPage />} />
              <Route path="/admin/activities/new" element={<AdminActivityCreatePage />} />
              <Route path="/admin/activities/:id" element={<AdminActivityDetailPage />} />
              <Route path="/admin/activities/:id/edit" element={<AdminActivityEditPage />} />
              <Route path="/admin/review-queue" element={<AdminReviewQueuePage />} />
              <Route path="/admin/submissions/:assignmentId/review" element={<AdminActivityReviewPage />} />
              <Route path="/admin/templates" element={<TemplateManagementPage />} />
              <Route path="/admin/templates/create" element={<TemplateCreatePage />} />
              <Route path="/admin/templates/:templateId" element={<TemplateDetailPage />} />
              <Route path="/admin/templates/:templateId/edit" element={<TemplateEditPage />} />
              <Route path="/admin/templates/:templateId/apply" element={<ApplyTemplatePage />} />
              <Route path="/admin/reports" element={<ActivityReportsPage />} />
              <Route path="/admin/reporting" element={<AdminReportingHubPage />} />
              <Route path="/admin/blocks" element={<AdminBlocksPage />} />
              <Route path="/admin/notifications" element={<NotificationsPage />} />
            </Route>
          </Route>

          {/* Protected â€” member */}
          <Route element={<RoleRoute allow={['member']} />}>
            <Route element={<MemberLayout />}>
              <Route path="/member" element={<MemberDashboardPage />} />
              <Route path="/member/events" element={<MemberEventsPage />} />
              <Route path="/member/check-in/:eventId" element={<MemberCheckInPage />} />
              <Route path="/member/attendance" element={<MemberAttendanceHistoryPage />} />
              <Route path="/member/emergency-request" element={<MemberEmergencyRequestPage />} />
              <Route path="/member/activities" element={<MemberActivityPage />} />
              <Route path="/member/my-activities" element={<MemberActivitiesPage />} />
              <Route path="/member/activities/:id" element={<MemberActivityDetailPage />} />
              <Route path="/member/assignments/:assignmentId/evidence" element={<EvidenceCapture />} />
              <Route path="/member/activities/:assignmentId/submit" element={<MemberActivitySubmitPage />} />
              <Route path="/member/history" element={<MemberActivityHistoryPage />} />
              <Route path="/member/dashboard" element={<MemberActivityDashboardPage />} />
              <Route path="/member/assignments/:assignmentId" element={<MemberAssignmentDetailPage />} />
              <Route path="/member/notifications" element={<NotificationsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Error routes */}
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}


