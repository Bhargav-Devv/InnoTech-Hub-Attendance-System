import { api } from '@/lib/api'
import type {
  CloseEventResponse,
  CreateEventRequest,
  Event,
  EventDetail,
  EventListResponse,
} from '@/types/event'

/**
 * Event ("session") API calls. Endpoint paths are `/sessions` per API_contract.md
 * (the contract uses /sessions even though the domain term is "event").
 *
 * The contract supports only create / list / detail / close — there is no
 * update, delete, stats, or attendees endpoint.
 */
export const eventService = {
  /** GET /sessions → list sessions (backend scopes by role; bare array). */
  async listEvents(): Promise<EventListResponse> {
    const { data } = await api.get<EventListResponse>('/sessions')
    return data
  },

  /** POST /sessions → create a session (admin only). */
  async createEvent(payload: CreateEventRequest): Promise<Event> {
    const { data } = await api.post<Event>('/sessions', payload)
    return data
  },

  /** GET /sessions/{id} → full config + all check-ins (admin only). */
  async getEvent(id: string): Promise<EventDetail> {
    const { data } = await api.get<EventDetail>(`/sessions/${id}`)
    return data
  },

  /** PATCH /sessions/{id}/close → manually close an open session (admin only). */
  async closeEvent(id: string): Promise<CloseEventResponse> {
    const { data } = await api.patch<CloseEventResponse>(`/sessions/${id}/close`)
    return data
  },
}
