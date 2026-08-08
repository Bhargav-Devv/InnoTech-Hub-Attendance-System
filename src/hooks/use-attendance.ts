import { useQuery } from '@tanstack/react-query'
import { attendanceService } from '@/services/attendance-service'
import type { AttendanceHistoryResponse } from '@/types/attendance'

/**
 * Get member's attendance history.
 * Per contract: GET /attendance/history returns bare array of AttendanceRecord[].
 */
export function useAttendanceHistory() {
  return useQuery<AttendanceHistoryResponse>({
    queryKey: ['attendanceHistory'],
    queryFn: () => attendanceService.getAttendanceHistory(),
  })
}
