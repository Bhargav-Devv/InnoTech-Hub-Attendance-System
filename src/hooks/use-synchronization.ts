/**
 * Synchronization Hook — Milestone 15 Phase 6 + Issue #2 Fix
 *
 * Handles automatic synchronization of pending data when connectivity is restored.
 * Now properly uploads file bytes, not just metadata.
 */

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { evidenceService } from '@/services/evidence-service'
import { useOnConnectivityChange } from '@/lib/connectivity'
import {
  getPendingEvidenceWithBlob,
  deletePendingEvidence,
} from '@/lib/db/offline-db'
import type { SyncResult } from '@/types/evidence'

/**
 * Synchronization mutation hook (Issue #2 Fix).
 * Syncs pending evidence with actual file bytes when connectivity is restored.
 *
 * Usage:
 *   const { mutate: sync, isPending: isSyncing } = useSynchronization(activityId)
 */
export function useSynchronization(activityId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      if (!activityId) throw new Error('Activity ID required')

      // Get pending evidence WITH Blob data (Issue #2 Fix)
      const pending = await getPendingEvidenceWithBlob(activityId)
      if (pending.length === 0) {
        return {
          success: true,
          synced_count: 0,
          failed_count: 0,
          lost_evidence_count: 0,
          errors: [],
        } as SyncResult
      }

      // Sync pending evidence with actual file bytes (Issue #2 Fix)
      const result = await evidenceService.synchronizePendingWithFiles(pending)

      // Clear ONLY successfully synced evidence from IndexedDB (Issue #2 Fix)
      // Only delete records after confirmed upload success
      if (result.synced_count > 0) {
        // Delete successfully synced items
        const successfulIds = pending
          .slice(0, result.synced_count)
          .map((item) => item.local_id)

        for (const localId of successfulIds) {
          try {
            await deletePendingEvidence(localId)
          } catch (error) {
            console.error(`Failed to delete synced evidence ${localId}:`, error)
          }
        }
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
