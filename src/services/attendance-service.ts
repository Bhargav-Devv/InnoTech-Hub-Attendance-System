import { api } from '@/lib/api'
import { parseResponse } from '@/lib/api-validation/parse-response'
import {
  attendanceHistorySchema,
  checkInResponseSchema,
} from '@/lib/api-validation/schemas/domain'
import type { AttendanceHistoryResponse, CheckInResponse } from '@/types/attendance'

/**
 * Attendance API — per API_contract.md → Attendance / Check-in.
 * - POST /attendance/check-in: multipart (session_id, latitude, longitude, gps_accuracy_meters, photo file)
 * - GET  /attendance/history: bare array of history items
 *
 * Emergency leave is handled by the Emergency Tickets module (ticket-service.ts),
 * per the contract — attendance no longer owns an early-checkout flow.
 *
 * Check-in responses are validated: `final_status` and `distance_meters` are
 * the record of whether a volunteer was actually present, so an unexpected
 * shape must surface immediately rather than be rendered as a valid outcome.
 */
export const attendanceService = {
  /**
   * POST /attendance/check-in — multipart form: session_id, latitude, longitude,
   * gps_accuracy_meters, photo file. Returns the created attendance record.
   */
  async checkIn(
    sessionId: string,
    gpsLatitude: number,
    gpsLongitude: number,
    gpsAccuracyMeters: number,
    photoFile: File,
  ): Promise<CheckInResponse> {
    const formData = new FormData()
    formData.append('session_id', sessionId)
    formData.append('latitude', gpsLatitude.toString())
    formData.append('longitude', gpsLongitude.toString())
    formData.append('gps_accuracy_meters', gpsAccuracyMeters.toString())
    formData.append('photo', photoFile)

    const { data } = await api.post<unknown>('/attendance/check-in', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return parseResponse(
      checkInResponseSchema,
      data,
      'POST /attendance/check-in',
    ) as CheckInResponse
  },

  /** GET /attendance/history — the authenticated member's check-ins (bare array). */
  async getAttendanceHistory(): Promise<AttendanceHistoryResponse> {
    const { data } = await api.get<unknown>('/attendance/history')
    return parseResponse(
      attendanceHistorySchema,
      data,
      'GET /attendance/history',
    ) as AttendanceHistoryResponse
  },
}
