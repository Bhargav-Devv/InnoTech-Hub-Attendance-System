/**
 * Centralized access to build-time environment configuration.
 * Never read `import.meta.env` directly elsewhere — import from here so the
 * API base URL (and any future config) has a single, typed source.
 */
const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export const env = {
  /** Backend origin without a trailing slash, e.g. http://localhost:8000 */
  apiBaseUrl: rawApiBaseUrl.replace(/\/+$/, ''),
  mode: import.meta.env.MODE,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const
