import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import type { UserRole } from '@/types/auth'

/**
 * Restrict a branch of the route tree to specific role(s). Assumes it is
 * rendered inside <ProtectedRoute> (i.e. the user is already authenticated).
 */
export function RoleRoute({ allow }: { allow: UserRole[] }) {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!allow.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />
  }

  return <Outlet />
}
