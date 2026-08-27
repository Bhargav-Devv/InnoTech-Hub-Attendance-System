import { useQuery } from '@tanstack/react-query'
import { eventService } from '@/services/event-service'
import type { EventListResponse } from '@/types/event'

/** Fetch the list of sessions (GET /sessions — backend scopes by role). */
export function useEvents() {
  return useQuery<EventListResponse>({
    queryKey: ['events'],
    queryFn: () => eventService.listEvents(),
    refetchInterval: 30000, // Refetch every 30 seconds for admin dashboard
  })
}

/** Fetch a single session's full detail (GET /sessions/{id} — admin only). */
export function useEvent(id: string | null) {
  return useQuery({
    queryKey: ['event', id],
    queryFn: () => (id ? eventService.getEvent(id) : Promise.reject(new Error('No ID'))),
    enabled: !!id,
    refetchInterval: 15000, // Refetch every 15 seconds for real-time session monitoring
  })
}
