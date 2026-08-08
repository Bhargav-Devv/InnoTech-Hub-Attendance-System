import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { queryClient } from '@/lib/query-client'
import { AuthProvider } from '@/contexts/AuthContext'
import { ToastProvider } from '@/components/ui/toast'
import { AppRoutes } from '@/routes/AppRoutes'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { TRANSITION } from '@/lib/motion'

/**
 * Application root: wires the global providers in the order
 * QueryClient → Router → Auth so that auth/session logic can use both
 * server-state caching and navigation.
 *
 * MotionConfig sets the app-wide animation defaults. `reducedMotion="user"`
 * makes every Framer Motion animation honour the OS "reduce motion" setting
 * automatically, so accessibility is the default rather than something each
 * component has to remember.
 *
 * ErrorBoundary wraps AppRoutes so a render error shows a recoverable fallback
 * instead of a blank page.
 */
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <MotionConfig reducedMotion="user" transition={TRANSITION.base}>
          <AuthProvider>
            <ToastProvider>
              <ErrorBoundary>
                <AppRoutes />
              </ErrorBoundary>
            </ToastProvider>
          </AuthProvider>
        </MotionConfig>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
