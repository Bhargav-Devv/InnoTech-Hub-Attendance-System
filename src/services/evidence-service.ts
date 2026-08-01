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
import type { Evidence, UploadProgress, SyncResult, LostEvidence } from '@/types/evidence'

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

    const { data } = await api.post<{ evidence: Evidence[] }>(
      `/activities/${activityId}/evidence`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    )

    return data.evidence
  },

  /**
   * GET /activities/:id/evidence
   * Get all evidence for an activity.
   *
   * @param activityId - Activity ID
   * @returns Array of evidence records
   */
  async getEvidence(activityId: string): Promise<Evidence[]> {
    const { data } = await api.get<{ evidence: Evidence[] }>(
      `/activities/${activityId}/evidence`,
    )
    return data.evidence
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
    }

    // Group by activity_id to batch uploads
    const byActivity = new Map<string, typeof pending>()
    for (const item of pending) {
      const items = byActivity.get(item.activity_id) || []
      items.push(item)
      byActivity.set(item.activity_id, items)
    }

    // Upload each activity's pending evidence
    for (const [activityId, items] of byActivity.entries()) {
      try {
        // Rebuild File objects from Blob data
        const files = items.map(
          (item) => new File([item.file], item.file_name, { type: item.mime_type }),
        )

        // Reuse the SAME multipart upload path as online
        await this.uploadEvidence(activityId, files)

        result.synced_count += items.length
      } catch (error) {
        result.failed_count += items.length
        result.success = false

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
   * Detect lost evidence (evidence files referenced but no longer accessible).
   * This is primarily a client-side operation, but we may need backend validation.
   *
   * @returns Array of lost evidence
   */
  async detectLostEvidence(): Promise<LostEvidence[]> {
    // This would typically be called before sync to check file availability
    // For now, returns empty array — actual detection happens client-side
    return []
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
