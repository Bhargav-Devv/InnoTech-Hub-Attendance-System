/**
 * Evidence Service — Milestone 15: Evidence & Offline Synchronization
 *
 * Provides API integration for evidence capture, upload, synchronization, and offline management.
 * Handles:
 * - Evidence file uploads with progress tracking
 * - Offline pending state management
 * - Automatic synchronization orchestration
 * - Lost evidence detection
 */

import { api } from '@/lib/api'
import { parseResponse } from '@/lib/api-validation/parse-response'
import { evidenceListResponseSchema } from '@/lib/api-validation/schemas/domain'
import type { Evidence, UploadProgress, SyncResult } from '@/types/evidence'

/**
 * A pending record is "lost" when its bytes are no longer available — the Blob
 * is missing or empty. This happens if IndexedDB persistence failed, storage
 * was evicted under quota pressure, or the record predates the byte-storing fix.
 *
 * Lost evidence cannot be uploaded and must be captured again; it is detected so
 * the member can be told, never turned into a placeholder or marked as
 * submitted. Only what we can actually observe on the client is checked here —
 * the server remains authoritative for anything it does receive.
 */
export function isPendingEvidenceAvailable(file: Blob | undefined | null): boolean {
  return !!file && file.size > 0
}

export const evidenceService = {
  // ========================================================================
  // EVIDENCE UPLOAD
  // ========================================================================

  /**
   * POST /activities/:id/evidence
   * Upload evidence files for an activity with progress tracking.
   *
   * @param activityId - Activity ID
   * @param files - Array of File objects to upload
   * @param onProgress - Callback for progress updates
   * @returns Array of created evidence records
   */
  async uploadEvidence(
    activityId: string,
    files: File[],
  ): Promise<Evidence[]> {
    const formData = new FormData()
    formData.append('activity_id', activityId)

    files.forEach((file) => {
      formData.append(`files`, file, file.name)
    })

    const { data } = await api.post<unknown>(
      `/activities/${activityId}/evidence`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    )

    const parsed = parseResponse(
      evidenceListResponseSchema,
      data,
      `POST /activities/${activityId}/evidence`,
    )
    return parsed.evidence as Evidence[]
  },

  /**
   * GET /activities/:id/evidence
   * Get all evidence for an activity.
   *
   * @param activityId - Activity ID
   * @returns Array of evidence records
   */
  async getEvidence(activityId: string): Promise<Evidence[]> {
    const { data } = await api.get<unknown>(`/activities/${activityId}/evidence`)
    const parsed = parseResponse(
      evidenceListResponseSchema,
      data,
      `GET /activities/${activityId}/evidence`,
    )
    return parsed.evidence as Evidence[]
  },

  /**
   * GET /evidence/:id/progress
   * Get upload progress for ongoing upload (if supported by backend).
   *
   * @param uploadId - Upload ID
   * @returns Upload progress information
   */
  async getEvidenceProgress(uploadId: string): Promise<UploadProgress> {
    const { data } = await api.get<UploadProgress>(`/evidence/${uploadId}/progress`)
    return data
  },

  // ========================================================================
  // OFFLINE & SYNCHRONIZATION (Issue #2 Fix)
  // ========================================================================

  /**
   * Synchronize pending evidence with backend (Issue #2 Fix).
   * Now uploads actual file bytes instead of just metadata.
   *
   * @param pending - Pending evidence records with Blob data
   * @returns Synchronization result
   */
  async synchronizePendingWithFiles(
    pending: Array<{
      local_id: string
      activity_id: string
      file: Blob
      file_name: string
      mime_type: string
    }>,
  ): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      synced_count: 0,
      failed_count: 0,
      lost_evidence_count: 0,
      errors: [],
      synced_ids: [],
      failed_ids: [],
    }

    // Detect lost evidence before uploading. A record whose bytes are gone
    // cannot be synced — surface it (is_lost) so the member can recapture, and
    // never upload it as a placeholder. Lost records are neither synced nor
    // queued for retry; they are reported and left for the member to re-add.
    const uploadable: typeof pending = []
    for (const item of pending) {
      if (isPendingEvidenceAvailable(item.file)) {
        uploadable.push(item)
      } else {
        result.lost_evidence_count += 1
        result.success = false
        result.errors.push({
          file_id: item.local_id,
          file_name: item.file_name,
          reason: 'This evidence is no longer available and must be captured again.',
          is_lost: true,
        })
      }
    }

    // Group by activity_id to batch uploads
    const byActivity = new Map<string, typeof pending>()
    for (const item of uploadable) {
      const items = byActivity.get(item.activity_id) || []
      items.push(item)
      byActivity.set(item.activity_id, items)
    }

    // Upload each activity's pending evidence. A group is atomic: either the
    // whole multipart request succeeds, or every item in it is still pending.
    for (const [activityId, items] of byActivity.entries()) {
      try {
        // Rebuild File objects from Blob data
        const files = items.map(
          (item) => new File([item.file], item.file_name, { type: item.mime_type }),
        )

        // Reuse the SAME multipart upload path as online
        await this.uploadEvidence(activityId, files)

        result.synced_count += items.length
        result.synced_ids.push(...items.map((item) => item.local_id))
      } catch (error) {
        result.failed_count += items.length
        result.success = false
        result.failed_ids.push(...items.map((item) => item.local_id))

        // Record individual errors
        for (const item of items) {
          result.errors.push({
            file_id: item.local_id,
            file_name: item.file_name,
            reason: error instanceof Error ? error.message : 'Upload failed',
          })
        }
      }
    }

    return result
  },

  /**
   * POST /evidence/sync
   * Synchronize pending evidence with backend.
   * @deprecated Use synchronizePendingWithFiles instead (Issue #2 fix)
   *
   * @param pending - Pending evidence to sync
   * @returns Synchronization result
   */
  async synchronizePending(pending: Evidence[]): Promise<SyncResult> {
    const { data } = await api.post<SyncResult>('/evidence/sync', {
      pending_evidence: pending,
    })
    return data
  },

  /**
   * DELETE /evidence/:id
   * Delete an evidence item (if needed for recovery).
   *
   * @param evidenceId - Evidence ID
   */
  async deleteEvidence(evidenceId: string): Promise<void> {
    await api.delete(`/evidence/${evidenceId}`)
  },
}
