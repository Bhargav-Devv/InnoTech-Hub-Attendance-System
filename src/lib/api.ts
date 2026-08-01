import axios, { type AxiosInstance } from 'axios'
import { env } from '@/lib/env'
import { tokenStorage } from '@/utils/storage'
import type { ApiError } from '@/types/api'

/**
 * Single shared HTTP client for the whole app (rules_frontend.md §5).
 * Responsibilities: base URL, auth header injection, 401 handling, and
 * error normalization. UI components must never call axios/fetch directly —
 * they go through services → this client.
 */
export const api: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
})

/* ------------------------------------------------------------------ */
/* Request interceptor: attach the JWT when present.                   */
/* ------------------------------------------------------------------ */
api.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/* ------------------------------------------------------------------ */
/* 401 handling. The AuthContext registers a handler so the app can    */
/* reset auth state / redirect without this module importing React.    */
/* ------------------------------------------------------------------ */
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

/* ------------------------------------------------------------------ */
/* Response interceptor: normalize every failure into ApiError.        */
/* ------------------------------------------------------------------ */
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error)
    if (normalized.status === 401) {
      tokenStorage.clear()
      onUnauthorized?.()
    }
    return Promise.reject(normalized)
  },
)

interface BackendErrorShape {
  error?: { code?: string; message?: string; details?: unknown }
  success?: boolean
  message?: string
  errors?: Array<{ code?: string; details?: unknown }>
}

/**
 * Flatten any backend/network error into the shared ApiError shape.
 * Handles both documented envelopes:
 *   1. { error: { code, message, details } }
 *   2. { success: false, message, errors: [{ code, details }] }
 */
export function normalizeApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0
    const data = error.response?.data as BackendErrorShape | undefined

    // Envelope 1
    if (data?.error && (data.error.code || data.error.message)) {
      return {
        code: data.error.code ?? 'UNKNOWN_ERROR',
        message: data.error.message ?? 'Something went wrong.',
        status,
        details: data.error.details,
      }
    }

    // Envelope 2
    if (data?.errors?.length) {
      return {
        code: data.errors[0]?.code ?? 'UNKNOWN_ERROR',
        message: data.message ?? 'Something went wrong.',
        status,
        details: data.errors[0]?.details,
      }
    }

    // Plain { message }
    if (data?.message) {
      return { code: 'ERROR', message: data.message, status }
    }

    // No response = network / CORS / server down
    if (status === 0) {
      return {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the server. Check your connection and try again.',
        status,
      }
    }

    return { code: 'HTTP_ERROR', message: `Request failed (${status}).`, status }
  }

  return { code: 'UNKNOWN_ERROR', message: 'An unexpected error occurred.', status: 0 }
}

/** Type guard for the normalized error (useful in catch blocks / UI). */
export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value &&
    'status' in value
  )
}
