/**
 * Member Progress Hook Tests — Milestone 14
 *
 * Covers the member-facing activity hooks:
 *  - useStartActivity      → calls startActivity + invalidates assignment state
 *  - useSubmitProgressUpdate → calls submitProgressUpdate + invalidates progress
 *  - useMemberActivities    → fetches assignments scoped to the given user
 *  - useActivityHistory     → fetches the member activity-history audit trail
 */

import { type ReactNode } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useStartActivity } from './use-start-activity'
import { useSubmitProgressUpdate } from './use-submit-progress-update'
import { useMemberActivities } from './use-member-activities'
import { useActivityHistory } from './use-activity-history'
import { activityManagementService } from '@/services/activity-management-service'

vi.mock('@/services/activity-management-service', () => ({
  activityManagementService: {
    startActivity: vi.fn(),
    submitProgressUpdate: vi.fn(),
    getMemberAssignments: vi.fn(),
    getActivityHistory: vi.fn(),
  },
}))

function createHarness() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  return { wrapper, invalidateSpy }
}

describe('useStartActivity', () => {
  beforeEach(() => vi.clearAllMocks())

  it('starts the activity and refreshes assignment + progress state', async () => {
    vi.mocked(activityManagementService.startActivity).mockResolvedValue({
      id: 'assign1',
      activity_id: 'act1',
      status: 'in_progress',
    } as never)

    const { wrapper, invalidateSpy } = createHarness()
    const { result } = renderHook(() => useStartActivity('assign1'), { wrapper })

    await result.current.mutateAsync()

    expect(activityManagementService.startActivity).toHaveBeenCalledWith('assign1')

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['member-activities'] })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['activity-progress', 'act1'],
    })
  })
})

describe('useSubmitProgressUpdate', () => {
  beforeEach(() => vi.clearAllMocks())

  it('submits the update and invalidates progress + member activities', async () => {
    vi.mocked(activityManagementService.submitProgressUpdate).mockResolvedValue({
      id: 'prog1',
      activity_id: 'act1',
      status: 'in_progress',
      percent_complete: 50,
    } as never)

    const { wrapper, invalidateSpy } = createHarness()
    const { result } = renderHook(() => useSubmitProgressUpdate('act1'), { wrapper })

    await result.current.mutateAsync({
      status: 'in_progress',
      description: 'Halfway done',
    })

    expect(activityManagementService.submitProgressUpdate).toHaveBeenCalledWith('act1', {
      status: 'in_progress',
      description: 'Halfway done',
    })

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['activity-progress', 'act1'],
      })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['member-activities'] })
  })
})

describe('useMemberActivities', () => {
  beforeEach(() => vi.clearAllMocks())

  it('fetches assignments scoped to the given member', async () => {
    const assignments = [
      { id: 'assign1', activity_id: 'act1', status: 'pending' },
    ]
    vi.mocked(activityManagementService.getMemberAssignments).mockResolvedValue(
      assignments as never,
    )

    const { wrapper } = createHarness()
    const { result } = renderHook(
      () => useMemberActivities('user2', { skip: 0, limit: 10 }),
      { wrapper },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(activityManagementService.getMemberAssignments).toHaveBeenCalledWith('user2', {
      skip: 0,
      limit: 10,
    })
    expect(result.current.data).toEqual(assignments)
  })

  it('does not fetch when no user id is provided', () => {
    const { wrapper } = createHarness()
    renderHook(() => useMemberActivities(''), { wrapper })

    expect(activityManagementService.getMemberAssignments).not.toHaveBeenCalled()
  })
})

describe('useActivityHistory', () => {
  beforeEach(() => vi.clearAllMocks())

  it('fetches the member activity-history audit trail', async () => {
    const history = { items: [], total: 0, skip: 0, limit: 20 }
    vi.mocked(activityManagementService.getActivityHistory).mockResolvedValue(
      history as never,
    )

    const { wrapper } = createHarness()
    const { result } = renderHook(
      () => useActivityHistory('user2', { skip: 0, limit: 20 }),
      { wrapper },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(activityManagementService.getActivityHistory).toHaveBeenCalledWith('user2', {
      skip: 0,
      limit: 20,
    })
    expect(result.current.data).toEqual(history)
  })
})
