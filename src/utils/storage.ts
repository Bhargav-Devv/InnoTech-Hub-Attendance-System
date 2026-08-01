const TOKEN_KEY = 'ith.auth.token'

/**
 * Thin, defensive wrapper around localStorage for the auth token.
 * All access is guarded so the app never crashes in environments where
 * storage is unavailable (SSR, privacy mode, tests).
 */
export const tokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token: string): void {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* storage unavailable — ignore */
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* storage unavailable — ignore */
    }
  },
}
