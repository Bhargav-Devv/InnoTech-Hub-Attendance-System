/**
 * Evidence Upload Hook — Milestone 15
 *
 * React Query mutation hook for uploading evidence files with progress tracking.
 * Handles:
 * - File upload initiation
 * - Progress tracking (per-file and overall)
 * - Error handling with retry capability
 * - Cache invalidation
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { evidenceService } from '@/services/evidence-service'
import { normalizeApiError } from '@/lib/api'

/**
 * Evidence upload mutation hook.
 * Usage:
 *   const { mutate, isPending } = useEvidenceUpload(activityId)
 *   mutate({ files })
 */
export function useEvidenceUpload(activityId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      files,
    }: {
      files: File[]
    }) => {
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
      console.error('Evidence upload failed:', normalized.message)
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
