import { useEffect } from 'react'
import { AlertCircle, Camera, RotateCcw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useCamera } from '@/hooks/use-camera'

interface CameraCaptureProps {
  onPhotoCapture?: (photoBase64: string) => void
  optional?: boolean
  disabled?: boolean
  isLoading?: boolean
}

/**
 * Component for capturing photo evidence from device camera.
 * Requests permission, provides preview, and allows retry.
 */
export function CameraCapture({
  onPhotoCapture,
  optional = false,
  disabled = false,
  isLoading = false,
}: CameraCaptureProps) {
  const camera = useCamera()

  useEffect(() => {
    // Start camera on mount
    if (!camera.photo && !camera.error) {
      camera.startCamera()
    }

    return () => {
      // Stop camera on unmount
      camera.stopCamera()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleCapture() {
    const photo = camera.capturePhoto()
    if (photo && onPhotoCapture) {
      onPhotoCapture(photo)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Photo Evidence {optional && <span className="text-xs text-muted-foreground ml-auto">(Optional)</span>}
        </CardTitle>
        <CardDescription>Take a photo as evidence for your attendance</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {camera.error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{camera.error}</AlertDescription>
          </Alert>
        )}

        {camera.photo ? (
          <div className="space-y-3">
            <div className="rounded-lg overflow-hidden bg-muted">
              <img src={camera.photo} alt="Captured photo" className="w-full h-auto" />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={camera.retryCapture}
                disabled={disabled || isLoading}
                className="flex-1"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Retake Photo
              </Button>
              {onPhotoCapture && (
                <Button
                  onClick={handleCapture}
                  disabled={disabled || isLoading}
                  className="flex-1"
                  loading={isLoading}
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Use This Photo
                </Button>
              )}
            </div>
          </div>
        ) : camera.hasCamera ? (
          <div className="space-y-3">
            <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
              <video
                ref={camera.videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            </div>
            <Button
              onClick={handleCapture}
              disabled={disabled || isLoading}
              className="w-full"
              loading={camera.loading}
            >
              <Camera className="h-4 w-4 mr-2" />
              Take Photo
            </Button>
            {optional && (
              <p className="text-xs text-muted-foreground text-center">
                You can skip this and continue without a photo
              </p>
            )}
          </div>
        ) : (
          <Alert>
            <Camera className="h-4 w-4" />
            <AlertDescription>Camera is not available on this device.</AlertDescription>
          </Alert>
        )}

        {/* Hidden canvas for photo capture */}
        <canvas ref={camera.canvasRef} className="hidden" />
      </CardContent>
    </Card>
  )
}
