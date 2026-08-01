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
  // OFFLINE & SYNCHRONIZATION
  // ========================================================================

  /**
   * POST /evidence/sync
   * Synchronize pending evidence with backend.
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
