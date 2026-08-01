import { api } from '@/lib/api'
import type { AttendanceHistoryResponse, CheckInResponse } from '@/types/attendance'

/**
 * Attendance API — per API_contract.md → Attendance / Check-in.
 * - POST /attendance/check-in: multipart (session_id, lat, lng, gps_accuracy_meters, photo file)
 * - GET  /attendance/history: bare array of history items
 *
 * Emergency leave is handled by the Emergency Tickets module (ticket-service.ts),
 * per the contract — attendance no longer owns an early-checkout flow.
 */
export const attendanceService = {
  /**
   * POST /attendance/check-in — multipart form: session_id, lat, lng,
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
    formData.append('lat', gpsLatitude.toString())
    formData.append('lng', gpsLongitude.toString())
    formData.append('gps_accuracy_meters', gpsAccuracyMeters.toString())
    formData.append('photo', photoFile)

    const { data } = await api.post<CheckInResponse>('/attendance/check-in', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },

  /** GET /attendance/history — the authenticated member's check-ins (bare array). */
  async getAttendanceHistory(): Promise<AttendanceHistoryResponse> {
    const { data } = await api.get<AttendanceHistoryResponse>('/attendance/history')
    return data
  },
}
