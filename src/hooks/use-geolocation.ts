import { useState, useCallback, useRef } from 'react'

export interface GeolocationState {
  latitude: number | null
  longitude: number | null
  accuracy: number | null
  error: string | null
  loading: boolean
  timestamp: string | null
}

interface GeolocationOptions {
  enableHighAccuracy?: boolean
  timeout?: number
  maximumAge?: number
}

/**
 * Custom hook for capturing device geolocation.
 * Handles permission requests, errors, and provides real-time location updates.
 */
export function useGeolocation(options: GeolocationOptions = {}) {
  const { enableHighAccuracy = true, timeout = 10000, maximumAge = 0 } = options

  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    error: null,
    loading: false,
    timestamp: null,
  })

  const watchIdRef = useRef<number | null>(null)

  // Single location capture
  const captureLocation = useCallback(
    (): Promise<GeolocationState> => {
      return new Promise((resolve) => {
        setState((prev) => ({ ...prev, loading: true, error: null }))

        if (!navigator.geolocation) {
          const error = 'Geolocation is not supported by your browser.'
          setState({
            latitude: null,
            longitude: null,
            accuracy: null,
            error,
            loading: false,
            timestamp: null,
          })
          resolve({
            latitude: null,
            longitude: null,
            accuracy: null,
            error,
            loading: false,
            timestamp: null,
          })
          return
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude, accuracy } = position.coords
            const timestamp = new Date(position.timestamp).toISOString()

            const newState: GeolocationState = {
              latitude,
              longitude,
              accuracy,
              error: null,
              loading: false,
              timestamp,
            }

            setState(newState)
            resolve(newState)
          },
          (error) => {
            let errorMessage = 'Unable to get your location.'

            switch (error.code) {
              case error.PERMISSION_DENIED:
                errorMessage = 'Location permission denied. Please enable location access in your settings.'
                break
              case error.POSITION_UNAVAILABLE:
                errorMessage = 'Location information is unavailable.'
                break
              case error.TIMEOUT:
                errorMessage = 'The request to get your location timed out.'
                break
            }

            const newState: GeolocationState = {
              latitude: null,
              longitude: null,
              accuracy: null,
              error: errorMessage,
              loading: false,
              timestamp: null,
            }

            setState(newState)
            resolve(newState)
          },
          {
            enableHighAccuracy,
            timeout,
            maximumAge,
          },
        )
      })
    },
    [enableHighAccuracy, timeout, maximumAge],
  )

  // Watch location (real-time updates)
  const startWatching = useCallback(() => {
    if (!navigator.geolocation) {
      setState({
        latitude: null,
        longitude: null,
        accuracy: null,
        error: 'Geolocation is not supported.',
        loading: false,
        timestamp: null,
      })
      return
    }

    setState((prev) => ({ ...prev, loading: true, error: null }))

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords
        const timestamp = new Date(position.timestamp).toISOString()

        setState({
          latitude,
          longitude,
          accuracy,
          error: null,
          loading: false,
          timestamp,
        })
      },
      (error) => {
        let errorMessage = 'Unable to get your location.'

        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied.'
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information is unavailable.'
            break
          case error.TIMEOUT:
            errorMessage = 'Location request timed out.'
            break
        }

        setState({
          latitude: null,
          longitude: null,
          accuracy: null,
          error: errorMessage,
          loading: false,
          timestamp: null,
        })
      },
      {
        enableHighAccuracy,
        timeout,
        maximumAge,
      },
    )
  }, [enableHighAccuracy, timeout, maximumAge])

  // Stop watching location
  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }, [])

  return {
    ...state,
    captureLocation,
    startWatching,
    stopWatching,
  }
}
