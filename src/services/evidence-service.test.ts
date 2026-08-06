/**
 * Evidence Service Tests — Issue #7
 *
 * Tests for evidence service, especially the offline sync fixes from Issue #2.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { evidenceService, isPendingEvidenceAvailable } from './evidence-service'
import { api } from '@/lib/api'

// Mock the API module
vi.mock('@/lib/api', () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('evidenceService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('uploadEvidence', () => {
    it('should upload files with multipart/form-data', async () => {
      const mockEvidence = [
        {
          id: 'ev1',
          file_name: 'photo.jpg',
          file_type: 'photo' as const,
          upload_status: 'succeeded' as const,
        },
      ]

      vi.mocked(api.post).mockResolvedValue({
        data: { evidence: mockEvidence },
      })

      const file1 = new File(['content1'], 'photo.jpg', { type: 'image/jpeg' })
      const file2 = new File(['content2'], 'video.mp4', { type: 'video/mp4' })

      const result = await evidenceService.uploadEvidence('activity1', [file1, file2])

      expect(api.post).toHaveBeenCalledTimes(1)
      expect(api.post).toHaveBeenCalledWith(
        '/activities/activity1/evidence',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        }),
      )

      const callArgs = vi.mocked(api.post).mock.calls[0]
      const formData = callArgs[1] as FormData
      expect(formData.get('activity_id')).toBe('activity1')

      expect(result).toEqual(mockEvidence)
    })

    it('should handle upload errors', async () => {
      vi.mocked(api.post).mockRejectedValue(new Error('Network error'))

      const file = new File(['content'], 'photo.jpg', { type: 'image/jpeg' })

      await expect(evidenceService.uploadEvidence('activity1', [file])).rejects.toThrow(
        'Network error',
      )
    })
  })

  describe('getEvidence', () => {
    it('should fetch evidence for an activity', async () => {
      const mockEvidence = [
        {
          id: 'ev1',
          file_name: 'photo1.jpg',
          file_type: 'photo' as const,
          upload_status: 'succeeded' as const,
        },
        {
          id: 'ev2',
          file_name: 'photo2.jpg',
          file_type: 'photo' as const,
          upload_status: 'succeeded' as const,
        },
      ]

      vi.mocked(api.get).mockResolvedValue({
        data: { evidence: mockEvidence },
      })

      const result = await evidenceService.getEvidence('activity1')

      expect(api.get).toHaveBeenCalledWith('/activities/activity1/evidence')
      expect(result).toEqual(mockEvidence)
    })
  })

  describe('synchronizePendingWithFiles (Issue #2 Fix)', () => {
    it('should upload actual file bytes, not just metadata', async () => {
      const mockEvidence = [
        {
          id: 'ev1',
          file_name: 'offline-photo.jpg',
          upload_status: 'succeeded' as const,
        },
      ]

      vi.mocked(api.post).mockResolvedValue({
        data: { evidence: mockEvidence },
      })

      const blob = new Blob(['photo content'], { type: 'image/jpeg' })
      const pending = [
        {
          local_id: 'local1',
          activity_id: 'activity1',
          file: blob,
          file_name: 'offline-photo.jpg',
          mime_type: 'image/jpeg',
        },
      ]

      const result = await evidenceService.synchronizePendingWithFiles(pending)

      // Should call uploadEvidence (which POSTs FormData)
      expect(api.post).toHaveBeenCalledTimes(1)
      expect(api.post).toHaveBeenCalledWith(
        '/activities/activity1/evidence',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        }),
      )

      // Should report success
      expect(result.success).toBe(true)
      expect(result.synced_count).toBe(1)
      expect(result.failed_count).toBe(0)
      expect(result.errors).toHaveLength(0)
    })

    it('should batch uploads by activity_id', async () => {
      vi.mocked(api.post).mockResolvedValue({
        data: { evidence: [] },
      })

      const blob1 = new Blob(['content1'], { type: 'image/jpeg' })
      const blob2 = new Blob(['content2'], { type: 'image/jpeg' })
      const blob3 = new Blob(['content3'], { type: 'image/jpeg' })

      const pending = [
        {
          local_id: 'local1',
          activity_id: 'activity1',
          file: blob1,
          file_name: 'photo1.jpg',
          mime_type: 'image/jpeg',
        },
        {
          local_id: 'local2',
          activity_id: 'activity1',
          file: blob2,
          file_name: 'photo2.jpg',
          mime_type: 'image/jpeg',
        },
        {
          local_id: 'local3',
          activity_id: 'activity2',
          file: blob3,
          file_name: 'photo3.jpg',
          mime_type: 'image/jpeg',
        },
      ]

      const result = await evidenceService.synchronizePendingWithFiles(pending)

      // Should make 2 API calls (one per activity)
      expect(api.post).toHaveBeenCalledTimes(2)
      expect(result.synced_count).toBe(3)
    })

    it('should handle partial failures', async () => {
      // First call succeeds, second fails
      vi.mocked(api.post)
        .mockResolvedValueOnce({
          data: { evidence: [] },
        })
        .mockRejectedValueOnce(new Error('Upload failed'))

      const blob1 = new Blob(['content1'], { type: 'image/jpeg' })
      const blob2 = new Blob(['content2'], { type: 'image/jpeg' })

      const pending = [
        {
          local_id: 'local1',
          activity_id: 'activity1',
          file: blob1,
          file_name: 'photo1.jpg',
          mime_type: 'image/jpeg',
        },
        {
          local_id: 'local2',
          activity_id: 'activity2',
          file: blob2,
          file_name: 'photo2.jpg',
          mime_type: 'image/jpeg',
        },
      ]

      const result = await evidenceService.synchronizePendingWithFiles(pending)

      expect(result.success).toBe(false)
      expect(result.synced_count).toBe(1)
      expect(result.failed_count).toBe(1)
      expect(result.errors).toHaveLength(1)
      expect(result.errors[0].file_id).toBe('local2')
      expect(result.errors[0].reason).toBe('Upload failed')

      // Identity, not just counts: the caller deletes by these ids.
      expect(result.synced_ids).toEqual(['local1'])
      expect(result.failed_ids).toEqual(['local2'])
    })

    it('should report the correct ids when the FIRST batch fails', async () => {
      // Regression guard: the previous implementation inferred which records
      // had synced via `pending.slice(0, synced_count)`. When the first batch
      // fails and a later one succeeds, that positional guess names the FAILED
      // record as synced — deleting unsynced evidence while retaining the
      // already-uploaded one. Identity must come from the server outcome.
      vi.mocked(api.post)
        .mockRejectedValueOnce(new Error('Upload failed'))
        .mockResolvedValueOnce({ data: { evidence: [] } })

      const pending = [
        {
          local_id: 'fails-first',
          activity_id: 'activity1',
          file: new Blob(['content1'], { type: 'image/jpeg' }),
          file_name: 'photo1.jpg',
          mime_type: 'image/jpeg',
        },
        {
          local_id: 'succeeds-second',
          activity_id: 'activity2',
          file: new Blob(['content2'], { type: 'image/jpeg' }),
          file_name: 'photo2.jpg',
          mime_type: 'image/jpeg',
        },
      ]

      const result = await evidenceService.synchronizePendingWithFiles(pending)

      expect(result.synced_count).toBe(1)
      expect(result.failed_count).toBe(1)

      // The record that actually uploaded is the one safe to evict.
      expect(result.synced_ids).toEqual(['succeeds-second'])
      // The failed record must be retained for retry — never deleted.
      expect(result.failed_ids).toEqual(['fails-first'])
      expect(result.synced_ids).not.toContain('fails-first')
    })

    it('should rebuild File objects from Blobs with correct metadata', async () => {
      vi.mocked(api.post).mockResolvedValue({
        data: { evidence: [] },
      })

      const blob = new Blob(['video content'], { type: 'video/mp4' })
      const pending = [
        {
          local_id: 'local1',
          activity_id: 'activity1',
          file: blob,
          file_name: 'my-video.mp4',
          mime_type: 'video/mp4',
        },
      ]

      await evidenceService.synchronizePendingWithFiles(pending)

      // Verify that FormData was created (File was rebuilt)
      const callArgs = vi.mocked(api.post).mock.calls[0]
      const formData = callArgs[1] as FormData

      // FormData should contain the file
      const files = formData.getAll('files')
      expect(files).toHaveLength(1)
      expect(files[0]).toBeInstanceOf(File)
      expect((files[0] as File).name).toBe('my-video.mp4')
      expect((files[0] as File).type).toBe('video/mp4')
    })
  })

  describe('deleteEvidence', () => {
    it('should delete evidence by ID', async () => {
      vi.mocked(api.delete).mockResolvedValue({ data: {} })

      await evidenceService.deleteEvidence('ev1')

      expect(api.delete).toHaveBeenCalledWith('/evidence/ev1')
    })
  })

  describe('isPendingEvidenceAvailable', () => {
    it('returns true for a non-empty blob', () => {
      expect(isPendingEvidenceAvailable(new Blob(['x'], { type: 'image/jpeg' }))).toBe(true)
    })

    it('returns false for a missing or empty blob', () => {
      expect(isPendingEvidenceAvailable(undefined)).toBe(false)
      expect(isPendingEvidenceAvailable(null)).toBe(false)
      expect(isPendingEvidenceAvailable(new Blob([], { type: 'image/jpeg' }))).toBe(false)
    })
  })

  describe('synchronizePendingWithFiles — lost evidence (Milestone 15)', () => {
    it('detects lost evidence, does not upload it, and reports it', async () => {
      const pending = [
        {
          local_id: 'lost1',
          activity_id: 'activity1',
          file: new Blob([], { type: 'image/jpeg' }), // bytes gone
          file_name: 'gone.jpg',
          mime_type: 'image/jpeg',
        },
      ]

      const result = await evidenceService.synchronizePendingWithFiles(pending)

      // Never attempt to upload evidence whose bytes are gone.
      expect(api.post).not.toHaveBeenCalled()
      expect(result.lost_evidence_count).toBe(1)
      expect(result.synced_count).toBe(0)
      expect(result.success).toBe(false)
      expect(result.synced_ids).toEqual([])
      expect(result.errors).toHaveLength(1)
      expect(result.errors[0].file_id).toBe('lost1')
      expect(result.errors[0].is_lost).toBe(true)
    })

    it('uploads available evidence and only flags the lost record', async () => {
      vi.mocked(api.post).mockResolvedValue({ data: { evidence: [] } })

      const pending = [
        {
          local_id: 'ok1',
          activity_id: 'activity1',
          file: new Blob(['bytes'], { type: 'image/jpeg' }),
          file_name: 'ok.jpg',
          mime_type: 'image/jpeg',
        },
        {
          local_id: 'lost1',
          activity_id: 'activity1',
          file: new Blob([], { type: 'image/jpeg' }),
          file_name: 'gone.jpg',
          mime_type: 'image/jpeg',
        },
      ]

      const result = await evidenceService.synchronizePendingWithFiles(pending)

      // Only the available file is uploaded.
      expect(api.post).toHaveBeenCalledTimes(1)
      const formData = vi.mocked(api.post).mock.calls[0][1] as FormData
      expect(formData.getAll('files')).toHaveLength(1)

      expect(result.synced_count).toBe(1)
      expect(result.synced_ids).toEqual(['ok1'])
      expect(result.lost_evidence_count).toBe(1)
      // The lost record is never treated as synced.
      expect(result.synced_ids).not.toContain('lost1')
    })
  })
})
