import { api } from '@/lib/api'
import type {
  EventMonitoring,
  MonitoringSummary,
  PresenceHistory,
  TimelineEvent,
  PresenceEvent,
  ParticipantPresence,
} from '@/types/monitoring'

/**
 * ✅ PHASE 2 SCOPE — CONTRACT-COMPLIANT IMPLEMENTATION
 *
 * Presence monitoring API calls using contract endpoints from API_contract.md.
 * 
 * CONTRACT ENDPOINTS USED:
 * 1. POST /presence/location - Submit GPS heartbeat (member)
 * 2. GET /presence/{attendanceId} - Get presence history for one attendance (admin)
 * 3. GET /presence - List presence events with filters (admin)
 * 
 * APPROACH: Hybrid Client-Side Aggregation
 * - Frontend fetches individual presence records
 * - Frontend aggregates locally for display (acceptable for presentation)
 * - No backend aggregation endpoint required
 * - Uses only contract endpoints
 * 
 * STATUS: All methods conform to API_contract.md
 */

/**
 * Presence event from API contract
 * GET /presence returns array of these
 */
interface ContractPresenceEvent {
  id?: string
  attendance_id: string
  status: 'CHECK_IN' | 'PRESENCE_OK' | 'LEFT' | 'RETURNED' | 'CHECK_OUT' | 'ACTIVE' | 'OUTSIDE' | 'DISCONNECTED' | 'COMPLETED'
  inside_boundary?: boolean
  captured_at?: string
  latitude?: number
  longitude?: number
  accuracy?: number
  provider?: string
  timestamp?: string
}

export const monitoringService = {
  /**
   * ✅ CONTRACT-COMPLIANT: GET /presence?event_id={eventId}
   * 
   * Fetches presence events for an event and aggregates them into EventMonitoring.
   * Frontend performs aggregation (acceptable for presentation logic).
   * 
   * Returns aggregated monitoring state that looks like an event-level dashboard.
   */
  async getEventMonitoring(eventId: string): Promise<EventMonitoring> {
    // Fetch presence events for this event using contract endpoint
    const response = await api.get<{ success: boolean; data: ContractPresenceEvent[] | ContractPresenceEvent }>('/presence', {
      params: { event_id: eventId },
    })

    // Handle both array and single object responses
    const presenceEvents = Array.isArray(response.data?.data) ? response.data.data : [response.data?.data].filter(Boolean)

    // Aggregate into per-event statistics
    const now = new Date().toISOString()
    const eventMonitoring = aggregatePresenceToEventMonitoring(eventId, presenceEvents, now)

    return eventMonitoring
  },

  /**
   * ✅ CONTRACT-COMPLIANT: GET /presence?event_id={eventId}
   * 
   * Fetches presence events and groups them by participant status.
   * Frontend performs grouping (acceptable for presentation logic).
   */
  async getMonitoringSummary(eventId: string): Promise<MonitoringSummary> {
    // Fetch presence events for this event
    const response = await api.get<{ success: boolean; data: ContractPresenceEvent[] | ContractPresenceEvent }>('/presence', {
      params: { event_id: eventId },
    })

    const presenceEvents = Array.isArray(response.data?.data) ? response.data.data : [response.data?.data].filter(Boolean)

    // Group by status for dashboard display
    const summary = groupPresenceByStatus(presenceEvents)

    return summary
  },

  /**
   * ✅ CONTRACT-COMPLIANT: GET /presence?event_id={eventId}
   * 
   * Fetches presence timeline (all presence events for an event).
   * Returns as TimelineEvent[] for components expecting timeline format.
   */
  async getMonitoringTimeline(
    eventId: string,
    params?: {
      skip?: number
      limit?: number
      user_id?: string
    }
  ): Promise<{ data: TimelineEvent[]; total: number }> {
    // Fetch presence events using contract endpoint
    const response = await api.get<{ success: boolean; data: ContractPresenceEvent[] | ContractPresenceEvent }>('/presence', {
      params: { event_id: eventId, volunteer_id: params?.user_id },
    })

    const presenceEvents = Array.isArray(response.data?.data) ? response.data.data : [response.data?.data].filter(Boolean)

    // Convert to TimelineEvent format for compatibility
    const timeline = presenceEvents.map((event, index) => ({
      id: event.id || `presence-${index}`,
      event_type: mapPresenceStatusToTimelineEventType(event.status),
      user_id: event.attendance_id, // Use attendance_id as user identifier
      timestamp: event.captured_at || event.timestamp || new Date().toISOString(),
      message: mapPresenceStatusToMessage(event.status),
      details: {
        inside_boundary: event.inside_boundary,
        latitude: event.latitude,
        longitude: event.longitude,
        accuracy: event.accuracy,
      },
    } as TimelineEvent))

    // Apply pagination if requested
    const skip = params?.skip || 0
    const limit = params?.limit || 100
    const paginatedTimeline = timeline.slice(skip, skip + limit)

    return {
      data: paginatedTimeline,
      total: timeline.length,
    }
  },

  /**
   * ✅ CONTRACT-COMPLIANT: GET /presence/{attendanceId}
   * 
   * Fetches presence history for a specific attendance record.
   */
  async getParticipantPresenceHistory(attendanceId: string): Promise<PresenceHistory> {
    // Fetch presence history for specific attendance using contract endpoint
    const response = await api.get<{ success: boolean; data: ContractPresenceEvent[] | ContractPresenceEvent }>(
      `/presence/${attendanceId}`
    )

    const presenceEvents = Array.isArray(response.data?.data) ? response.data.data : [response.data?.data].filter(Boolean)

    // Convert to PresenceHistory format
    const timeline = presenceEvents.map((event, index) => ({
      id: event.id || `presence-${index}`,
      event_type: mapPresenceStatusToTimelineEventType(event.status),
      user_id: event.attendance_id,
      timestamp: event.captured_at || event.timestamp || new Date().toISOString(),
      message: mapPresenceStatusToMessage(event.status),
    } as TimelineEvent))

    // Determine current state from last event
    const lastEvent = presenceEvents[presenceEvents.length - 1]
    const currentState = mapPresenceStatusToPresenceState(lastEvent?.status || 'ACTIVE')

    // Calculate total present time
    const totalPresentDuration = calculateTotalPresentDuration(presenceEvents)

    return {
      participant: {
        user_id: attendanceId,
        user_name: `Participant ${attendanceId.slice(0, 8)}`,
        status: currentState,
        check_in_time: presenceEvents[0]?.captured_at || new Date().toISOString(),
        last_location_time: lastEvent?.captured_at || new Date().toISOString(),
        is_verified: true,
      },
      timeline,
      current_state: currentState,
      total_present_duration_seconds: totalPresentDuration,
      last_update_time: lastEvent?.captured_at || new Date().toISOString(),
    }
  },

  /**
   * ✅ CONTRACT-COMPLIANT: POST /presence/location
   * 
   * Submit a GPS location update (presence heartbeat).
   * Called by member during event to report current location.
   */
  async submitLocationUpdate(attendanceId: string, payload: {
    latitude: number
    longitude: number
    accuracy: number
    provider: 'gps' | 'network'
    captured_at: string
  }): Promise<PresenceEvent> {
    const { data } = await api.post<PresenceEvent>('/presence/location', {
      attendance_id: attendanceId,
      latitude: payload.latitude,
      longitude: payload.longitude,
      accuracy: payload.accuracy,
      provider: payload.provider,
      captured_at: payload.captured_at,
    })

    return data
  },
}

/**
 * Helper: Map contract presence status to our PresenceState enum
 */
function mapPresenceStatusToPresenceState(
  status: string
): 'present' | 'temporarily_absent' | 'left' | 'unknown' {
  switch (status) {
    case 'CHECK_IN':
    case 'PRESENCE_OK':
    case 'ACTIVE':
      return 'present'
    case 'LEFT':
    case 'OUTSIDE':
      return 'temporarily_absent'
    case 'RETURNED':
      return 'present'
    case 'CHECK_OUT':
    case 'COMPLETED':
      return 'left'
    case 'DISCONNECTED':
      return 'unknown'
    default:
      return 'unknown'
  }
}

/**
 * Helper: Map contract presence status to timeline event type
 */
function mapPresenceStatusToTimelineEventType(status: string): string {
  switch (status) {
    case 'CHECK_IN':
      return 'checked_in'
    case 'LEFT':
    case 'OUTSIDE':
      return 'left_boundary'
    case 'RETURNED':
      return 'returned_boundary'
    case 'CHECK_OUT':
      return 'check_out'
    default:
      return 'system_message'
  }
}

/**
 * Helper: Map contract presence status to human-readable message
 */
function mapPresenceStatusToMessage(status: string): string {
  switch (status) {
    case 'CHECK_IN':
      return 'Checked in'
    case 'PRESENCE_OK':
      return 'Inside boundary'
    case 'LEFT':
    case 'OUTSIDE':
      return 'Left boundary'
    case 'RETURNED':
      return 'Returned to boundary'
    case 'CHECK_OUT':
      return 'Checked out'
    case 'DISCONNECTED':
      return 'GPS disconnected'
    case 'ACTIVE':
      return 'Presence active'
    case 'COMPLETED':
      return 'Session completed'
    default:
      return status
  }
}

/**
 * Helper: Aggregate presence events into EventMonitoring (per-event statistics)
 */
function aggregatePresenceToEventMonitoring(
  eventId: string,
  presenceEvents: ContractPresenceEvent[],
  currentTime: string
): EventMonitoring {
  // Would need to fetch event name from sessions API for real name
  const eventName = `Event ${eventId.slice(0, 8)}`
  
  // Count unique attendance records
  const uniqueAttendances = new Set(presenceEvents.map(e => e.attendance_id)).size
  
  // Count by current status
  const statusMap = new Map<string, number>()
  const lastEventByAttendance = new Map<string, ContractPresenceEvent>()
  
  presenceEvents.forEach(event => {
    lastEventByAttendance.set(event.attendance_id, event)
  })
  
  lastEventByAttendance.forEach(event => {
    const state = mapPresenceStatusToPresenceState(event.status)
    statusMap.set(state, (statusMap.get(state) || 0) + 1)
  })

  return {
    event_id: eventId,
    event_name: eventName,
    status: 'active',
    start_time: presenceEvents[0]?.captured_at || currentTime,
    current_time: currentTime,
    elapsed_seconds: Math.floor(
      (new Date(currentTime).getTime() - new Date(presenceEvents[0]?.captured_at || currentTime).getTime()) / 1000
    ),
    expected_duration_seconds: undefined, // Would need to fetch from sessions API
    total_participants: uniqueAttendances,
    present_count: statusMap.get('present') || 0,
    absent_count: statusMap.get('temporarily_absent') || 0,
    awaiting_action_count: 0, // Not tracked in presence data
    completed_count: statusMap.get('left') || 0,
    last_sync_time: currentTime,
  }
}

/**
 * Helper: Group presence events by status for dashboard display
 */
function groupPresenceByStatus(presenceEvents: ContractPresenceEvent[]): MonitoringSummary {
  const lastEventByAttendance = new Map<string, ContractPresenceEvent>()
  
  presenceEvents.forEach(event => {
    lastEventByAttendance.set(event.attendance_id, event)
  })

  const groups = {
    present: [] as ParticipantPresence[],
    temporarily_absent: [] as ParticipantPresence[],
    awaiting_action: [] as ParticipantPresence[],
    completed: [] as ParticipantPresence[],
  }

  lastEventByAttendance.forEach(event => {
    const state = mapPresenceStatusToPresenceState(event.status)
    const participant = {
      user_id: event.attendance_id,
      user_name: `Participant ${event.attendance_id.slice(0, 8)}`,
      status: state,
      check_in_time: event.captured_at || new Date().toISOString(),
      is_verified: true,
    }

    switch (state) {
      case 'present':
        groups.present.push(participant)
        break
      case 'temporarily_absent':
        groups.temporarily_absent.push(participant)
        break
      case 'left':
        groups.completed.push(participant)
        break
      default:
        groups.awaiting_action.push(participant)
    }
  })

  return groups
}

/**
 * Helper: Calculate total present duration from presence events
 */
function calculateTotalPresentDuration(presenceEvents: ContractPresenceEvent[]): number {
  if (presenceEvents.length === 0) return 0

  const checkIn = new Date(presenceEvents[0]?.captured_at || new Date()).getTime()
  const lastEvent = presenceEvents[presenceEvents.length - 1]
  const checkOut = new Date(lastEvent?.captured_at || new Date()).getTime()

  return Math.floor((checkOut - checkIn) / 1000)
}
