import { Outlet } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'

/**
 * Layout for public/authentication screens: a centered card on a soft
 * gradient. Redirect-if-already-authenticated logic lives in the pages.
 */
export function AuthLayout() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      {/* Decorative background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60rem_60rem_at_50%_-10%,hsl(var(--primary)/0.10),transparent)]"
      />

      <div className="mb-8">
        <Logo />
      </div>

      <div className="w-full max-w-md">
        <Outlet />
      </div>

      <p className="mt-8 text-center text-xs text-muted-foreground">
        InnoTech-Hub Attendance &amp; Activity Tracking
      </p>
    </div>
  )
}
