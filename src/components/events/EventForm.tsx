import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { createEventSchema, type CreateEventFormValues } from '@/lib/validations/event'
import { getAuthErrorMessage } from '@/lib/error-messages'
import type { ApiError } from '@/types/api'

interface EventFormProps {
  onSubmit: (values: CreateEventFormValues) => Promise<void>
  isLoading?: boolean
  error?: ApiError | null
}

const GEOJSON_PLACEHOLDER = `{
  "type": "Polygon",
  "coordinates": [[[77.5944,12.9715],[77.5951,12.9715],[77.5951,12.9722],[77.5944,12.9715]]]
}`

const selectClass =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'

/** Convert a stored ISO string to the value a datetime-local input expects. */
function toLocalInput(iso: string): string {
  return iso ? iso.slice(0, 16) : ''
}

/**
 * Create-session form. Matches POST /sessions in API_contract.md (GeoJSON /
 * captured-points boundary, monitoring timing fields). The contract has no
 * update endpoint, so this form is create-only.
 */
export function EventForm({ onSubmit, isLoading = false, error }: EventFormProps) {
  const form = useForm<CreateEventFormValues>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: '',
      purpose: '',
      date: '',
      start_time: '',
      end_time: '',
      grace_period_minutes: 10,
      boundary_type: 'GEOJSON',
      boundary: '',
      gps_update_interval: 15,
      outside_grace_period: 10,
      auto_timeout_minutes: 30,
    },
  })

  async function handleSubmit(values: CreateEventFormValues) {
    await onSubmit(values)
  }

  const errorMessage = error ? getAuthErrorMessage(error) : null

  return (
    <div className="space-y-6">
      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6" noValidate>
          {/* Basic information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic information</CardTitle>
              <CardDescription>Title, purpose, and date</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Workshop Attendance" disabled={isLoading} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="purpose"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Purpose (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="What is this session for?"
                        rows={3}
                        disabled={isLoading}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" disabled={isLoading} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Schedule */}
          <Card>
            <CardHeader>
              <CardTitle>Schedule</CardTitle>
              <CardDescription>Start/end window and late grace period</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="start_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start time</FormLabel>
                      <FormControl>
                        <Input
                          type="datetime-local"
                          disabled={isLoading}
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={toLocalInput(field.value)}
                          onChange={(e) =>
                            field.onChange(e.target.value ? new Date(e.target.value).toISOString() : '')
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="end_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End time</FormLabel>
                      <FormControl>
                        <Input
                          type="datetime-local"
                          disabled={isLoading}
                          name={field.name}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          value={toLocalInput(field.value)}
                          onChange={(e) =>
                            field.onChange(e.target.value ? new Date(e.target.value).toISOString() : '')
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="grace_period_minutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Grace period (minutes)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        disabled={isLoading}
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(e.target.value === '' ? undefined : Number(e.target.value))
                        }
                      />
                    </FormControl>
                    <FormDescription>
                      Check-ins after start time + grace are marked <em>late</em>.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Boundary */}
          <Card>
            <CardHeader>
              <CardTitle>Attendance boundary</CardTitle>
              <CardDescription>Geographic area a volunteer must be inside to check in</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="boundary_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Boundary type</FormLabel>
                    <FormControl>
                      <select className={selectClass} disabled={isLoading} {...field}>
                        <option value="GEOJSON">GeoJSON polygon</option>
                        <option value="CAPTURED_POINTS">Captured GPS points</option>
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="boundary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Boundary definition (JSON)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={6}
                        className="font-mono text-xs"
                        placeholder={GEOJSON_PLACEHOLDER}
                        disabled={isLoading}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Paste a GeoJSON Polygon, or an array of ≥3 <code>[lng, lat]</code> points for a captured
                      boundary. A map-based drawing tool is a planned enhancement.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Monitoring */}
          <Card>
            <CardHeader>
              <CardTitle>Monitoring settings</CardTitle>
              <CardDescription>Presence-tracking timing (seconds / minutes)</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="gps_update_interval"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>GPS update interval (s)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        disabled={isLoading}
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(e.target.value === '' ? undefined : Number(e.target.value))
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="outside_grace_period"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Outside grace (s)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        disabled={isLoading}
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(e.target.value === '' ? undefined : Number(e.target.value))
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="auto_timeout_minutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Auto timeout (min)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        disabled={isLoading}
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(e.target.value === '' ? undefined : Number(e.target.value))
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button type="submit" disabled={isLoading} loading={isLoading}>
              {isLoading ? 'Creating…' : 'Create session'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
