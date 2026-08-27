import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle, XCircle } from 'lucide-react'
import { useEvent } from '@/hooks/use-events'
import { attendanceService } from '@/services/attendance-service'
import { LocationCapture } from '@/components/attendance/LocationCapture'
import { CameraCapture } from '@/components/attendance/CameraCapture'
import { CheckInPreparation } from '@/components/attendance/CheckInPreparation'
import { PresenceReporter } from '@/components/attendance/PresenceReporter'
import { EmergencyTicketForm } from '@/components/tickets/EmergencyTicketForm'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { FullPageSpinner } from '@/components/common/FullPageSpinner'
import { PageHeader } from '@/pages/PageHeader'
import { formatEventDate, formatEventTime } from '@/lib/event-utils'
import { Badge } from '@/components/ui/badge'
import {
  formatAttendanceTime,
  getAttendanceStatusColor,
  getAttendanceStatusLabel,
  getCheckInStatusMessage,
  isCheckInAllowed,
} from '@/lib/attendance-utils'
import { extractCorners } from '@/lib/event-detail-utils'
import { isPointInPolygon } from '@/lib/geo-utils'
import { getCheckInErrorMessage } from '@/lib/error-messages'
import { useMutation } from '@tanstack/react-query'
import type { ApiError } from '@/types/api'
import type { AttendanceStatus, CheckInResponse, AttendanceRecord } from '@/types/attendance'

/**
 * `prepare` comes first deliberately: the capture components request GPS as
 * soon as they mount, so the consent/privacy screen has to gate them rather
 * than follow them.
 */
type CheckInStep = 'prepare' | 'location' | 'camera' | 'review' | 'success' | 'error'

const CAPTURE_STEPS = ['prepare', 'location', 'camera', 'review'] as const

/**
 * Member check-in page (contract-compliant).
 * Per API_contract.md — Attendance / Check-in:
 * 1. Fetch session from GET /sessions/{id}
 * 2. Capture GPS + live photo only
 * 3. POST /attendance/check-in multipart: session_id, coords, photo file
 */
export function MemberCheckInPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()

  const sessionQuery = useEvent(eventId ?? null)
  
  // Inline mutation to avoid import issues
  const checkInMutation = useMutation<
    CheckInResponse,
    ApiError,
    { sessionId: string; latitude: number; longitude: number; accuracy: number; photoFile: File }
  >({
    mutationFn: ({ sessionId, latitude, longitude, accuracy, photoFile }) =>
      attendanceService.checkIn(sessionId, latitude, longitude, accuracy, photoFile),
  })

  const [step, setStep] = useState<CheckInStep>('prepare')
  const [latitude, setLatitude] = useState<number | null>(null)
  const [longitude, setLongitude] = useState<number | null>(null)
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [checkInResult, setCheckInResult] = useState<{ status: AttendanceStatus; message: string } | null>(null)
  const [attendanceRecord, setAttendanceRecord] = useState<AttendanceRecord | null>(null)
  const [showEmergencyLeave, setShowEmergencyLeave] = useState(false)

  async function handleCheckIn() {
    if (!eventId || latitude === null || longitude === null || !photoBlob) return

    try {
      const photoFile = new File([photoBlob], `check-in-${Date.now()}.jpg`, { type: 'image/jpeg' })
      const result = await checkInMutation.mutateAsync({
        sessionId: eventId,
        latitude,
        longitude,
        accuracy: accuracy ?? 0,
        photoFile,
      })

      setCheckInResult({
        status: result.final_status,
        message: getCheckInStatusMessage(result.final_status),
      })
      // Store the created attendance record for the early check-out form.
      setAttendanceRecord(result)
      setStep('success')
      
      // ISSUE #2 FIX: Store attendance_id in localStorage for emergency leave requests
      try {
        const attendanceMap = JSON.parse(localStorage.getItem('attendance_ids') || '{}')
        attendanceMap[result.session_id] = result.id
        localStorage.setItem('attendance_ids', JSON.stringify(attendanceMap))
      } catch (err) {
        console.error('Failed to store attendance_id:', err)
      }
    } catch (err) {
      const errorCode = (err as Error & { code?: string })?.code || 'UNKNOWN'
      setCheckInResult({
        status: 'rejected',
        message: getCheckInErrorMessage(errorCode),
      })
      setStep('error')
    }
  }

  if (sessionQuery.isLoading) {
    return <FullPageSpinner label="Loading session..." />
  }

  if (!sessionQuery.data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Check In" description="Unable to load session information." />
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>The session could not be found.</AlertDescription>
        </Alert>
        <Button onClick={() => navigate('/member')}>Back to Dashboard</Button>
      </div>
    )
  }

  const session = sessionQuery.data
  const canCheckIn = isCheckInAllowed(session.start_time, session.end_time, session.grace_period_minutes)

  if (step === 'success' && checkInResult && attendanceRecord) {
    if (showEmergencyLeave) {
      return (
        <div className="space-y-6">
          <PageHeader title="Request Emergency Leave" description={session.title} />
          <EmergencyTicketForm
            attendanceId={attendanceRecord.id}
            onSuccess={() => navigate('/member/attendance')}
          />
        </div>
      )
    }

    // Presence reporting starts only after a successful check-in, and only
    // while the session is still open — there is nothing to report once it has
    // closed, and continuing would be tracking without purpose.
    const shouldReportPresence =
      checkInResult.status !== 'rejected' &&
      isCheckInAllowed(session.start_time, session.end_time, session.grace_period_minutes)

    return (
      <div className="space-y-6">
        <PageHeader title="Check-In Submitted" description={session.title} />
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-900">
              <CheckCircle className="h-5 w-5" />
              Check-in recorded
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-green-900">Outcome</span>
              <Badge className={getAttendanceStatusColor(checkInResult.status)}>
                {getAttendanceStatusLabel(checkInResult.status)}
              </Badge>
            </div>

            <p className="text-green-800">{checkInResult.message}</p>

            {/* The backend explains WHY a check-in needs verification via
                flag_reason (e.g. GPS_ACCURACY_TOO_LOW). Hiding it left the
                member with an outcome and no reason for it. */}
            {attendanceRecord.flag_reason && (
              <Alert>
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                <AlertDescription>
                  Reason from the organiser&apos;s system:{' '}
                  <span className="font-medium">
                    {attendanceRecord.flag_reason.replace(/_/g, ' ').toLowerCase()}
                  </span>
                </AlertDescription>
              </Alert>
            )}

            {/* What was actually recorded — the member's own receipt. */}
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-green-200 bg-white/60 p-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Checked in at</dt>
                <dd className="font-medium">
                  {formatAttendanceTime(attendanceRecord.check_in_time)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Distance from venue</dt>
                <dd className="font-medium">{Math.round(attendanceRecord.distance_meters)} m</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">GPS accuracy</dt>
                <dd className="font-medium">
                  ±{Math.round(attendanceRecord.gps_accuracy_meters)} m
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Reference</dt>
                <dd className="font-mono text-xs">{attendanceRecord.id}</dd>
              </div>
            </dl>

            <div className="space-y-2 pt-4 border-t">
              <Button
                onClick={() => navigate('/member/attendance')}
                variant="outline"
                className="w-full"
              >
                View attendance history
              </Button>
              <Button onClick={() => setShowEmergencyLeave(true)} variant="outline" className="w-full">
                Request Emergency Leave (Optional)
              </Button>
              <Button onClick={() => navigate('/member')} className="w-full">
                Back to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Feeds the organiser's live monitoring, and shows the member that it
            is happening. */}
        {shouldReportPresence && (
          <PresenceReporter
            attendanceId={attendanceRecord.id}
            intervalSeconds={session.gps_update_interval}
          />
        )}
      </div>
    )
  }

  if (step === 'error' && checkInResult) {
    return (
      <div className="space-y-6">
        <PageHeader title="Check-In Failed" description={session.title} />
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <XCircle className="h-5 w-5" />
              Error
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-red-800">{checkInResult.message}</p>
            <Button
              onClick={() => {
                // Back to capture, not to the notice: consent was already
                // given this session, so repeating it would be friction.
                setStep('location')
                setLatitude(null)
                setLongitude(null)
                setAccuracy(null)
                setPhotoBlob(null)
                setPhotoUrl(null)
                setCheckInResult(null)
                checkInMutation.reset()
              }}
              className="w-full"
            >
              Try Again
            </Button>
            <Button variant="outline" onClick={() => navigate('/member')} className="w-full">
              Cancel
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Check In: ${session.title}`}
        description={`${formatEventDate(session.start_time)} • ${formatEventTime(session.start_time)}`}
      />

      {/* On the prepare step the eligibility warning is rendered inside
          CheckInPreparation, so it is not repeated here. */}
      {!canCheckIn && step !== 'prepare' && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>This session is not currently open for check-in.</AlertDescription>
        </Alert>
      )}

      <ol
        className="flex gap-2 justify-between text-sm"
        aria-label={`Check-in progress: step ${CAPTURE_STEPS.indexOf(step as (typeof CAPTURE_STEPS)[number]) + 1} of ${CAPTURE_STEPS.length}`}
      >
        {CAPTURE_STEPS.map((s) => {
          const reached =
            CAPTURE_STEPS.indexOf(s) <=
            CAPTURE_STEPS.indexOf(step as (typeof CAPTURE_STEPS)[number])
          return (
            <li
              key={s}
              aria-current={s === step ? 'step' : undefined}
              className={`h-2 flex-1 rounded-full transition-colors ${reached ? 'bg-primary' : 'bg-muted'}`}
            />
          )
        })}
      </ol>

      {step === 'prepare' && (
        <CheckInPreparation
          session={session}
          canCheckIn={canCheckIn}
          onContinue={() => setStep('location')}
          onCancel={() => navigate('/member/events')}
        />
      )}

      {step === 'location' && (
        <div className="space-y-4">
          <LocationCapture
                onLocationCapture={(lat, lon, acc) => {
                  setLatitude(lat)
                  setLongitude(lon)
                  setAccuracy(acc)

                  // Client-side pre-check: ensure captured point is inside the stored boundary
                  try {
                    const corners = extractCorners(session.geojson)
                    if (corners.length >= 3) {
                      const inside = isPointInPolygon(lat, lon, corners)
                      if (!inside) {
                        setCheckInResult({ status: 'rejected', message: 'Outside boundary' })
                        setStep('error')
                      }
                    }
                  } catch {
                    // If unable to interpret boundary, allow server to perform authoritative check
                  }
                }}
            disabled={checkInMutation.isPending}
            isLoading={checkInMutation.isPending}
          />
          {latitude && longitude && (
            <Button
              onClick={() => setStep('camera')}
              disabled={checkInMutation.isPending || !canCheckIn}
              className="w-full"
            >
              Next: Take Photo
            </Button>
          )}
        </div>
      )}

      {step === 'camera' && (
        <div className="space-y-4">
          <CameraCapture
            onPhotoCapture={(photoBase64) => {
              const arr = photoBase64.split(',')
              const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg'
              const bstr = atob(arr[1])
              const n = bstr.length
              const u8arr = new Uint8Array(n)
              for (let i = 0; i < n; i++) {
                u8arr[i] = bstr.charCodeAt(i)
              }
              const blob = new Blob([u8arr], { type: mime })
              setPhotoBlob(blob)
              setPhotoUrl(photoBase64)
              setStep('review')
            }}
            optional={false}
            disabled={checkInMutation.isPending}
            isLoading={checkInMutation.isPending}
            enableFaceDetection={true}
          />
        </div>
      )}

      {step === 'review' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Review Your Check-In</CardTitle>
              <CardDescription>Verify the captured information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Location</p>
                  <p className="font-mono font-medium">
                    {latitude?.toFixed(6)}, {longitude?.toFixed(6)}
                  </p>
                  {accuracy && <p className="text-xs text-muted-foreground">Accuracy: ±{Math.round(accuracy)}m</p>}
                </div>
                {photoUrl && (
                  <div>
                    <p className="text-muted-foreground mb-2">Photo</p>
                    <img src={photoUrl} alt="Check-in photo" className="rounded-lg max-h-48 w-full object-cover" />
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-4 border-t">
                {/* `isPending` must gate the button, not just its label: a
                    double tap on a slow connection previously fired two
                    check-ins, which the backend rejects as a duplicate and the
                    member sees as a failure of a check-in that succeeded. */}
                <Button
                  onClick={handleCheckIn}
                  disabled={!canCheckIn || checkInMutation.isPending}
                  loading={checkInMutation.isPending}
                  className="w-full"
                >
                  {checkInMutation.isPending ? 'Submitting…' : 'Submit Check-In'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setStep('camera')}
                  disabled={checkInMutation.isPending}
                  className="w-full"
                >
                  Back to Camera
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
