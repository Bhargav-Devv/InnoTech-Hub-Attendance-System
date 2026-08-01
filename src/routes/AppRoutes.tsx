import { Navigate, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { ProtectedRoute } from './ProtectedRoute'
import { RoleRoute } from './RoleRoute'
import { AuthLayout } from '@/layouts/AuthLayout'
import { AdminLayout } from '@/layouts/AdminLayout'
import { MemberLayout } from '@/layouts/MemberLayout'
import { LoginPage } from '@/pages/LoginPage'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { AdminEventsPage } from '@/pages/admin/AdminEventsPage'
import { EventCreatePage } from '@/pages/admin/EventCreatePage'
import { EventDetailPage } from '@/pages/admin/EventDetailPage'
import { AdminMonitoringPage } from '@/pages/admin/AdminMonitoringPage'
import { AdminReportingPage } from '@/pages/admin/AdminReportingPage'
import { AdminTicketsPage } from '@/pages/admin/AdminTicketsPage'
import { AdminActivityPage } from '@/pages/admin/AdminActivityPage'
import { AdminActivityDetailPage } from '@/pages/admin/AdminActivityDetailPage'
import { AdminActivityCreatePage } from '@/pages/admin/AdminActivityCreatePage'
import { AdminReviewQueuePage } from '@/pages/admin/AdminReviewQueuePage'
import { AdminActivityReviewPage } from '@/pages/admin/AdminActivityReviewPage'
import { MemberDashboardPage, MemberCheckInPage, MemberAttendanceHistoryPage, MemberActivityPage, MemberActivityDetailPage, MemberActivityDashboardPage, MemberAssignmentDetailPage, MemberActivitiesPage, MemberActivityHistoryPage, EvidenceCapture } from '@/pages/member'
import { MemberActivitySubmitPage } from '@/pages/member/MemberActivitySubmitPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { UnauthorizedPage } from '@/pages/UnauthorizedPage'

// Lazy load Milestone 17 template pages for performance
const TemplateManagementPage = lazy(() => 
  import('@/pages/admin/TemplateManagementPage').then(m => ({ default: m.TemplateManagementPage }))
)
const TemplateDetailPage = lazy(() =>
  import('@/pages/admin/TemplateDetailPage').then(m => ({ default: m.TemplateDetailPage }))
)
const TemplateCreatePage = lazy(() =>
  import('@/pages/admin/TemplateCreatePage').then(m => ({ default: m.TemplateCreatePage }))
)
const TemplateEditPage = lazy(() =>
  import('@/pages/admin/TemplateEditPage').then(m => ({ default: m.TemplateEditPage }))
)
const ApplyTemplatePage = lazy(() =>
  import('@/pages/admin/ApplyTemplatePage').then(m => ({ default: m.ApplyTemplatePage }))
)
const ActivityReportsPage = lazy(() =>
  import('@/pages/admin/ActivityReportsPage').then(m => ({ default: m.ActivityReportsPage }))
)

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
 * Feature routes (events, attendance, reports, …) are added under the relevant
 * layout in later milestones.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      {/* Public / authentication */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Protected — administrator */}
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
            <Route path="/admin/review-queue" element={<AdminReviewQueuePage />} />
            <Route path="/admin/submissions/:assignmentId/review" element={<AdminActivityReviewPage />} />
            
            {/* Template Management Routes - Milestone 17 (Lazy Loaded) */}
            <Route path="/admin/templates" element={
              <Suspense fallback={<div className="p-8">Loading...</div>}>
                <TemplateManagementPage />
              </Suspense>
            } />
            <Route path="/admin/templates/create" element={
              <Suspense fallback={<div className="p-8">Loading...</div>}>
                <TemplateCreatePage />
              </Suspense>
            } />
            <Route path="/admin/templates/:templateId" element={
              <Suspense fallback={<div className="p-8">Loading...</div>}>
                <TemplateDetailPage />
              </Suspense>
            } />
            <Route path="/admin/templates/:templateId/edit" element={
              <Suspense fallback={<div className="p-8">Loading...</div>}>
                <TemplateEditPage />
              </Suspense>
            } />
            <Route path="/admin/templates/:templateId/apply" element={
              <Suspense fallback={<div className="p-8">Loading...</div>}>
                <ApplyTemplatePage />
              </Suspense>
            } />
            
            {/* Activity Reports - Milestone 17 (Lazy Loaded) */}
            <Route path="/admin/reports" element={
              <Suspense fallback={<div className="p-8">Loading...</div>}>
                <ActivityReportsPage />
              </Suspense>
            } />
            
            <Route path="/admin/notifications" element={<NotificationsPage />} />
          </Route>
        </Route>

        {/* Protected — member */}
        <Route element={<RoleRoute allow={['member']} />}>
          <Route element={<MemberLayout />}>
            <Route path="/member" element={<MemberDashboardPage />} />
            <Route path="/member/check-in/:eventId" element={<MemberCheckInPage />} />
            <Route path="/member/attendance" element={<MemberAttendanceHistoryPage />} />
            <Route path="/member/activities" element={<MemberActivityPage />} />
            <Route path="/member/my-activities" element={<MemberActivitiesPage />} />
            <Route path="/member/activities/:id" element={<MemberActivityDetailPage />} />
            <Route path="/member/activities/:id/evidence" element={<EvidenceCapture />} />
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
  )
}
