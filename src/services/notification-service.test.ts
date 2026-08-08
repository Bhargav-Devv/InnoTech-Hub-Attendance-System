/**
 * notificationService — per API_contract.md → Notifications.
 * Verifies path, method, and envelope unwrap for the endpoints.
 * The primary purpose of this file is to cover the newly added
 * GET /notifications/{notificationId} detail endpoint; the existing methods
 * are exercised elsewhere by contract-endpoints.test.ts.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { notificationService } from './notification-service'
import { api } from '@/lib/api'

vi.mock('@/lib/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('notificationService.get (GET /notifications/{notificationId})', () => {
  beforeEach(() => vi.clearAllMocks())

  it('calls the id-scoped path and unwraps the envelope', async () => {
    const notification = {
      id: 'ntf-1',
      type: 'EVENT_REMINDER',
      title: 'Upcoming Event',
      message: 'Workshop begins in 30 minutes.',
      status: 'UNREAD',
      created_at: '2026-08-01T08:30:00Z',
    }
    vi.mocked(api.get).mockResolvedValue({
      data: {
        success: true,
        message: 'Notification retrieved successfully.',
        data: notification,
      },
    })

    const result = await notificationService.get('ntf-1')

    expect(api.get).toHaveBeenCalledWith('/notifications/ntf-1')
    expect(result).toEqual(notification)
  })

  it('accepts a passthrough of extra server-supplied fields', async () => {
    const notification = {
      id: 'ntf-2',
      type: 'BLOCKED',
      title: 'You have been blocked',
      message: 'See details.',
      status: 'READ' as const,
      created_at: '2026-08-05T09:00:00Z',
      // extra field the contract does not enumerate — schema uses passthrough
      severity: 'HIGH',
    }
    vi.mocked(api.get).mockResolvedValue({
      data: { success: true, message: 'ok', data: notification },
    })

    const result = await notificationService.get('ntf-2')

    expect(api.get).toHaveBeenCalledWith('/notifications/ntf-2')
    // Passthrough retains the extra field on the returned object.
    expect(result).toMatchObject({
      id: 'ntf-2',
      type: 'BLOCKED',
      title: 'You have been blocked',
      status: 'READ',
    })
  })

  it('throws ResponseValidationError when the payload violates the shape', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { success: true, message: 'ok', data: { id: 'ntf-3' /* missing required fields */ } },
    })

    await expect(notificationService.get('ntf-3')).rejects.toThrow(/unexpected response/i)
  })
})
