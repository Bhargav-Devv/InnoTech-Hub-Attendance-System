/**
 * Evidence Upload Hook — Milestone 15 + Issue #2 Fix
 *
 * React Query mutation hook for uploading evidence files with progress tracking.
 * Handles:
 * - File upload initiation (online mode)
 * - Offline storage with Blob data (offline mode - Issue #2 Fix)
 * - Progress tracking (per-file and overall)
 * - Error handling with retry capability
 * - Cache invalidation
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { evidenceService } from '@/services/evidence-service'
import { normalizeApiError } from '@/lib/api'
import { logger } from '@/lib/logger'
import { storePendingEvidenceWithBlob } from '@/lib/db/offline-db'
import { useOfflineState } from '@/lib/connectivity'
import type { PendingEvidenceRecord } from '@/types/evidence'

/**
 * Evidence upload mutation hook (Issue #2 Fix).
 * Handles both online uploads and offline storage with Blob data.
 *
 * Usage:
 *   const { mutate, isPending } = useEvidenceUpload(activityId)
 *   mutate({ files })
 */
export function useEvidenceUpload(activityId: string) {
  const queryClient = useQueryClient()
  const isOffline = useOfflineState()

  return useMutation({
    mutationFn: async ({ files }: { files: File[] }) => {
      // Issue #2 Fix: Store files with Blob data when offline
      if (isOffline) {
        const pendingRecords: PendingEvidenceRecord[] = files.map((file) => ({
          local_id: `evidence-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          activity_id: activityId,
          file: file, // Store the actual Blob
          file_name: file.name,
          file_type: file.type.startsWith('image/') ? 'photo' : 'video',
          mime_type: file.type,
          file_size: file.size,
          upload_status: 'pending' as const,
          created_at: new Date().toISOString(),
          progress: 0,
        }))

        // Store in IndexedDB with actual file bytes
        await storePendingEvidenceWithBlob(pendingRecords)

        // Return metadata for UI (but files are stored in IDB)
        return pendingRecords.map((rec) => ({
          id: undefined,
          local_id: rec.local_id,
          activity_id: rec.activity_id,
          file_type: rec.file_type,
          file_name: rec.file_name,
          file_size: rec.file_size,
          mime_type: rec.mime_type,
          upload_status: rec.upload_status,
          created_at: rec.created_at,
        }))
      }

      // Online mode: upload normally
      return evidenceService.uploadEvidence(activityId, files)
    },
    onSuccess: () => {
      // Invalidate evidence gallery query to refresh
      queryClient.invalidateQueries({
        queryKey: ['evidence-gallery', activityId],
      })

      // Clear pending evidence from cache if applicable
      queryClient.setQueryData(['pending-evidence', activityId], [])
    },
    onError: (error: unknown) => {
      const normalized = normalizeApiError(error)
      logger.error('Evidence upload failed:', normalized.message)
    },
  })
}

/**
 * Evidence gallery query hook.
 * Fetch all evidence for an activity.
 * Usage:
 *   const { data: evidence, isLoading, error } = useEvidenceGalleryQuery(activityId)
 */
export function useEvidenceGalleryQuery(
  activityId: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['evidence-gallery', activityId],
    queryFn: async () => {
      if (!activityId) return []
      return evidenceService.getEvidence(activityId)
    },
    enabled: !!activityId && (options?.enabled !== false),
    staleTime: 30000, // 30 seconds
    gcTime: 300000, // 5 minutes
  })
}

