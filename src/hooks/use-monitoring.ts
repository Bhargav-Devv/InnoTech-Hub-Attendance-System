import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef } from 'react'
import { monitoringService } from '@/services/monitoring-service'
import type { EventMonitoring, MonitoringSummary, PresenceHistory } from '@/types/monitoring'

const MONITORING_REFRESH_INTERVAL = 5000 // 5 seconds
const CACHE_TIME = 30000 // 30 seconds

/**
 * Get real-time monitoring state for an active event.
 * Includes smart refresh to avoid duplicate requests.
 */
export function useEventMonitoring(eventId: string | null, autoRefresh = true) {
  const lastRequestRef = useRef<number>(0)
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const query = useQuery<EventMonitoring>({
    queryKey: ['eventMonitoring', eventId],
    queryFn: () => (eventId ? monitoringService.getEventMonitoring(eventId) : Promise.reject(new Error('No event ID'))),
    enabled: !!eventId,
    staleTime: CACHE_TIME,
    gcTime: CACHE_TIME * 2,
  })

  // Auto-refresh monitoring data at regular intervals
  useEffect(() => {
    if (!autoRefresh || !eventId || !query.data) return

    const scheduleRefresh = () => {
      const now = Date.now()
      const timeSinceLastRequest = now - lastRequestRef.current

      // Only refresh if enough time has passed since last request
      if (timeSinceLastRequest >= MONITORING_REFRESH_INTERVAL - 500) {
        lastRequestRef.current = now
        query.refetch()
        refreshTimeoutRef.current = setTimeout(scheduleRefresh, MONITORING_REFRESH_INTERVAL)
      } else {
        // Schedule for next interval
        const delay = MONITORING_REFRESH_INTERVAL - timeSinceLastRequest
        refreshTimeoutRef.current = setTimeout(scheduleRefresh, delay)
      }
    }

    refreshTimeoutRef.current = setTimeout(scheduleRefresh, MONITORING_REFRESH_INTERVAL)

    return () => {
      if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current)
    }
  }, [autoRefresh, eventId, query])

  const manualRefresh = useCallback(async () => {
    if (!eventId) return
    lastRequestRef.current = Date.now()
    await query.refetch()
  }, [eventId, query])

  return { ...query, manualRefresh }
}

/**
 * Get grouped participant presence summary for dashboard.
 */
export function useMonitoringSummary(eventId: string | null) {
  return useQuery<MonitoringSummary>({
    queryKey: ['monitoringSummary', eventId],
    queryFn: () => (eventId ? monitoringService.getMonitoringSummary(eventId) : Promise.reject(new Error('No event ID'))),
    enabled: !!eventId,
    staleTime: CACHE_TIME,
    gcTime: CACHE_TIME * 2,
  })
}

/**
 * Get timeline of presence events for an event.
 */
export function useMonitoringTimeline(eventId: string | null, params?: { user_id?: string }) {
  return useQuery({
    queryKey: ['monitoringTimeline', eventId, params],
    queryFn: () =>
      eventId
        ? monitoringService.getMonitoringTimeline(eventId, params)
        : Promise.reject(new Error('No event ID')),
    enabled: !!eventId,
    staleTime: CACHE_TIME,
    gcTime: CACHE_TIME * 2,
  })
}

/**
 * Get presence history for a specific participant.
 */
export function useParticipantPresenceHistory(attendanceId: string | null) {
  return useQuery<PresenceHistory>({
    queryKey: ['participantPresence', attendanceId],
    queryFn: () =>
      attendanceId
        ? monitoringService.getParticipantPresenceHistory(attendanceId)
        : Promise.reject(new Error('Missing attendance ID')),
    enabled: !!attendanceId,
    staleTime: CACHE_TIME,
    gcTime: CACHE_TIME * 2,
  })
}
