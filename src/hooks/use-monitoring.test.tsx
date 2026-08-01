import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/query-client'
import { useEventMonitoring, useMonitoringSummary, useMonitoringTimeline, useParticipantPresenceHistory } from './use-monitoring'
import { monitoringService } from '@/services/monitoring-service'

// Mock the monitoring service module
vi.mock('@/services/monitoring-service', () => ({
  monitoringService: {
    getEventMonitoring: vi.fn(),
    getMonitoringSummary: vi.fn(),
    getMonitoringTimeline: vi.fn(),
    getParticipantPresenceHistory: vi.fn(),
  },
}))

describe('Monitoring Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    queryClient.clear()
  })

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  const mockEventMonitoring = {
    event_id: 'evt1',
    event_name: 'Test Event',
    status: 'active' as const,
    start_time: '2024-01-15T10:00:00Z',
    current_time: '2024-01-15T10:30:00Z',
    elapsed_seconds: 1800,
    expected_duration_seconds: 3600,
    total_participants: 10,
    present_count: 8,
    absent_count: 2,
    awaiting_action_count: 0,
    completed_count: 0,
    last_sync_time: '2024-01-15T10:30:00Z',
  }

  const mockMonitoringSummary = {
    present: [
      {
        user_id: 'user1',
        user_name: 'John Doe',
        status: 'present' as const,
        check_in_time: '2024-01-15T10:00:00Z',
        is_verified: true,
        warning_level: 'none' as const,
      },
    ],
    temporarily_absent: [],
    awaiting_action: [],
    completed: [],
  }

  const mockTimelineData = {
    data: [
      {
        id: 'evt1',
        event_type: 'checked_in' as const,
        user_id: 'user1',
        user_name: 'John Doe',
        timestamp: '2024-01-15T10:00:00Z',
        message: 'User checked in',
      },
    ],
    total: 1,
  }

  describe('useEventMonitoring', () => {
    it('should not fetch when eventId is null', async () => {
      const { result } = renderHook(() => useEventMonitoring(null), { wrapper })

      expect(result.current.isLoading).toBe(false)
      expect(result.current.data).toBeUndefined()
    })

    it('should fetch monitoring data when eventId is provided', async () => {
      vi.mocked(monitoringService.getEventMonitoring).mockResolvedValue(mockEventMonitoring)

      const { result } = renderHook(() => useEventMonitoring('evt1'), { wrapper })

      expect(result.current.isLoading).toBe(true)

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.data).toEqual(mockEventMonitoring)
    })

    it('should provide manual refresh function', async () => {
      vi.mocked(monitoringService.getEventMonitoring).mockResolvedValue(mockEventMonitoring)

      const { result } = renderHook(() => useEventMonitoring('evt1'), { wrapper })

      await waitFor(() => {
        expect(result.current.data).toBeDefined()
      })

      expect(typeof result.current.manualRefresh).toBe('function')
    })
  })

  describe('useMonitoringSummary', () => {
    it('should not fetch when eventId is null', async () => {
      const { result } = renderHook(() => useMonitoringSummary(null), { wrapper })

      expect(result.current.isLoading).toBe(false)
      expect(result.current.data).toBeUndefined()
    })

    it('should fetch summary data when eventId is provided', async () => {
      vi.mocked(monitoringService.getMonitoringSummary).mockResolvedValue(mockMonitoringSummary)

      const { result } = renderHook(() => useMonitoringSummary('evt1'), { wrapper })

      expect(result.current.isLoading).toBe(true)

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.data).toEqual(mockMonitoringSummary)
    })
  })

  describe('useMonitoringTimeline', () => {
    it('should not fetch when eventId is null', async () => {
      const { result } = renderHook(() => useMonitoringTimeline(null), { wrapper })

      expect(result.current.isLoading).toBe(false)
      expect(result.current.data).toBeUndefined()
    })

    it('should fetch timeline data when eventId is provided', async () => {
      vi.mocked(monitoringService.getMonitoringTimeline).mockResolvedValue(mockTimelineData)

      const { result } = renderHook(() => useMonitoringTimeline('evt1'), { wrapper })

      expect(result.current.isLoading).toBe(true)

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.data).toEqual(mockTimelineData)
    })
  })

  describe('useParticipantPresenceHistory', () => {
    const mockPresenceHistory = {
      participant: {
        user_id: 'user1',
        user_name: 'John Doe',
        status: 'present' as const,
        check_in_time: '2024-01-15T10:00:00Z',
        is_verified: true,
        warning_level: 'none' as const,
      },
      timeline: [],
      current_state: 'present' as const,
      total_present_duration_seconds: 1800,
      last_update_time: '2024-01-15T10:30:00Z',
    }

    it('should not fetch when attendanceId is null', async () => {
      const { result } = renderHook(() => useParticipantPresenceHistory(null), { wrapper })

      expect(result.current.isLoading).toBe(false)
      expect(result.current.data).toBeUndefined()
    })

    it('should fetch presence history when attendanceId is provided', async () => {
      vi.mocked(monitoringService.getParticipantPresenceHistory).mockResolvedValue(mockPresenceHistory)

      const { result } = renderHook(() => useParticipantPresenceHistory('att1'), { wrapper })

      expect(result.current.isLoading).toBe(true)

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.data).toEqual(mockPresenceHistory)
    })
  })
})
