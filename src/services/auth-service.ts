import { api } from '@/lib/api'
import type { LoginRequest, LoginResponse, User } from '@/types/auth'

/**
 * Auth API calls. Services own the endpoint shapes; hooks/components consume
 * these. Endpoints per API_contract.md → Authentication.
 */
export const authService = {
  /** POST /auth/login → JWT + user profile. */
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', payload)
    return data
  },

  /** GET /me → current user profile (used to restore a session on reload). */
  async getCurrentUser(): Promise<User> {
    const { data } = await api.get<User>('/me')
    return data
  },
}
