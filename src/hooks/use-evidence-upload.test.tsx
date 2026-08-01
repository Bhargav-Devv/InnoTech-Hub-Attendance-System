/**
 * Evidence Upload Hook Tests — Issue #7
 *
 * Covers both branches of the upload mutation:
 *  - online  → delegates to evidenceService.uploadEvidence (multipart)
 *  - offline → persists the real Blob to IndexedDB via storePendingEvidenceWithBlob
 */

import { type ReactNode } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEvidenceUpload } from './use-evidence-upload'
import { evidenceService } from '@/services/evidence-service'
import { storePendingEvidenceWithBlob } from '@/lib/db/offline-db'

vi.mock('@/services/evidence-service', () => ({
  evidenceService: {
    uploadEvidence: vi.fn(),
  },
}))

vi.mock('@/lib/db/offline-db', () => ({
  storePendingEvidenceWithBlob: vi.fn().mockResolvedValue(undefined),
}))

// The hook reads connectivity from '@/lib/connectivity'. Default to ONLINE;
// individual tests flip this via the exported mock.
const mockIsOffline = vi.fn(() => false)
vi.mock('@/lib/connectivity', () => ({
  useOfflineState: () => mockIsOffline(),
}))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useEvidenceUpload', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsOffline.mockReturnValue(false)
  })

  it('should upload evidence files when online', async () => {
    const mockEvidence = [
      {
        id: 'ev1',
        local_id: 'local1',
        activity_id: 'activity1',
        file_name: 'photo.jpg',
        file_type: 'photo' as const,
        file_size: 1024,
        mime_type: 'image/jpeg',
        upload_status: 'succeeded' as const,
        created_at: '2026-08-01T00:00:00Z',
      },
    ]

    vi.mocked(evidenceService.uploadEvidence).mockResolvedValue(mockEvidence)

    const { result } = renderHook(() => useEvidenceUpload('activity1'), {
      wrapper: createWrapper(),
    })

    const file = new File(['content'], 'photo.jpg', { type: 'image/jpeg' })

    result.current.mutate({ files: [file] })

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })

    expect(evidenceService.uploadEvidence).toHaveBeenCalledWith('activity1', [file])
    expect(result.current.data).toEqual(mockEvidence)
    // Offline storage must NOT be touched on the online path.
    expect(storePendingEvidenceWithBlob).not.toHaveBeenCalled()
  })

  it('should store the actual file bytes in IndexedDB when offline', async () => {
    mockIsOffline.mockReturnValue(true)

    const { result } = renderHook(() => useEvidenceUpload('activity1'), {
      wrapper: createWrapper(),
    })

    const file = new File(['real-bytes'], 'photo.jpg', { type: 'image/jpeg' })

    result.current.mutate({ files: [file] })

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })

    // No network call while offline.
    expect(evidenceService.uploadEvidence).not.toHaveBeenCalled()

    // The persisted record must carry the real File/Blob — this is the
    // regression guard for the Issue #2 data-loss bug.
    expect(storePendingEvidenceWithBlob).toHaveBeenCalledTimes(1)
    const [records] = vi.mocked(storePendingEvidenceWithBlob).mock.calls[0]
    expect(records).toHaveLength(1)
    expect(records[0].file).toBe(file)
    expect(records[0].file_name).toBe('photo.jpg')
    expect(records[0].mime_type).toBe('image/jpeg')
    expect(records[0].activity_id).toBe('activity1')
    expect(records[0].upload_status).toBe('pending')
  })

  it('should handle upload errors', async () => {
    const error = new Error('Upload failed')
    vi.mocked(evidenceService.uploadEvidence).mockRejectedValue(error)

    const { result } = renderHook(() => useEvidenceUpload('activity1'), {
      wrapper: createWrapper(),
    })

    const file = new File(['content'], 'photo.jpg', { type: 'image/jpeg' })

    result.current.mutate({ files: [file] })

    await waitFor(() => {
      expect(result.current.isError).toBe(true)
    })

    expect(result.current.error).toEqual(error)
  })

  it('should track pending state during upload', async () => {
    vi.mocked(evidenceService.uploadEvidence).mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve([]), 50)
        }),
    )

    const { result } = renderHook(() => useEvidenceUpload('activity1'), {
      wrapper: createWrapper(),
    })

    const file = new File(['content'], 'photo.jpg', { type: 'image/jpeg' })

    expect(result.current.isPending).toBe(false)

    result.current.mutate({ files: [file] })

    await waitFor(() => {
      expect(result.current.isPending).toBe(true)
    })

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })
  })
})
