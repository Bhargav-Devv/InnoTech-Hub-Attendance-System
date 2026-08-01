/**
 * Synchronization Hook — Milestone 15 Phase 6
 *
 * Handles automatic synchronization of pending data when connectivity is restored.
 */

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { evidenceService } from '@/services/evidence-service'
import { useOnConnectivityChange } from '@/lib/connectivity'
import { getPendingEvidence, clearSynchronizedEvidence } from '@/lib/db/offline-db'
import type { SyncResult } from '@/types/evidence'

/**
 * Synchronization mutation hook.
 * Syncs pending evidence when connectivity is restored.
 *
 * Usage:
 *   const { mutate: sync, isPending: isSyncing } = useSynchronization(activityId)
 */
export function useSynchronization(activityId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      if (!activityId) throw new Error('Activity ID required')

      // Get pending evidence
      const pending = await getPendingEvidence(activityId)
      if (pending.length === 0) {
        return { success: true, synced_count: 0, failed_count: 0, lost_evidence_count: 0, errors: [] } as SyncResult
      }

      // Sync pending evidence
      const result = await evidenceService.synchronizePending(pending)

      // Clear synced evidence from local storage
      if (result.success || result.synced_count > 0) {
        await clearSynchronizedEvidence(activityId)
      }

      return result
    },
    onSuccess: () => {
      // Invalidate evidence gallery query
      queryClient.invalidateQueries({
        queryKey: ['evidence-gallery', activityId],
      })

      // Clear pending evidence from cache
      queryClient.setQueryData(['pending-evidence', activityId], [])
    },
    onError: (error: unknown) => {
      console.error('Synchronization failed:', error)
    },
  })
}

/**
 * Hook to trigger automatic sync when connectivity changes.
 * Call this at app level to automatically sync when user comes back online.
 *
 * Usage:
 *   useAutoSyncOnConnect(activityId)
 */
export function useAutoSyncOnConnect(activityId: string | undefined) {
  const [hasAttemptedSync, setHasAttemptedSync] = useState(false)
  const { mutate: sync, isPending: isSyncing } = useSynchronization(activityId)

  useOnConnectivityChange((isOnline) => {
    if (isOnline && !hasAttemptedSync && !isSyncing && activityId) {
      setHasAttemptedSync(true)
      sync()
    }
  })

  return { isSyncing }
}

/**
 * Manual trigger to sync pending data.
 * Use when you want explicit user control over sync.
 *
 * Usage:
 *   const sync = useSyncTrigger()
 *   sync(activityId)
 */
export function useSyncTrigger() {
  const [activityId, setActivityId] = useState<string | undefined>(undefined)
  const { mutate: sync, isPending: isSyncing } = useSynchronization(activityId)

  const triggerSync = (id: string) => {
    setActivityId(id)
    sync()
  }

  return { triggerSync, isSyncing }
}
