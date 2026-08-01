/**
 * Offline Database — Milestone 15 Phase 5 + Issue #2 Fix
 *
 * IndexedDB utilities for storing pending evidence and updates locally.
 * Handles:
 * - Pending evidence file storage (including Blob data)
 * - Pending progress update storage
 * - Query and retrieval
 * - Data clearing after sync
 *
 * Issue #2 Fix: Now stores actual Blob data, not just metadata.
 */

import type { Evidence, PendingEvidenceRecord } from '@/types/evidence'

const DB_NAME = 'ith-volunteering-offline'
const DB_VERSION = 1
const PENDING_EVIDENCE_STORE = 'pending_evidence'
const PENDING_UPDATES_STORE = 'pending_updates'

/**
 * Initialize IndexedDB and create object stores.
 */
async function initializeDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => {
      reject(new Error('Failed to open IndexedDB'))
    }

    request.onsuccess = () => {
      resolve(request.result)
    }

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result

      // Create pending evidence store
      if (!db.objectStoreNames.contains(PENDING_EVIDENCE_STORE)) {
        const store = db.createObjectStore(PENDING_EVIDENCE_STORE, { keyPath: 'local_id' })
        store.createIndex('activity_id', 'activity_id', { unique: false })
        store.createIndex('created_at', 'created_at', { unique: false })
      }

      // Create pending updates store
      if (!db.objectStoreNames.contains(PENDING_UPDATES_STORE)) {
        const store = db.createObjectStore(PENDING_UPDATES_STORE, { keyPath: 'local_id' })
        store.createIndex('activity_id', 'activity_id', { unique: false })
        store.createIndex('status', 'status', { unique: false })
      }
    }
  })
}

/**
 * Store pending evidence to IndexedDB.
 * @deprecated Use storePendingEvidenceWithBlob instead (Issue #2 fix)
 */
export async function storePendingEvidence(evidence: Evidence[]): Promise<void> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readwrite')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)

    for (const item of evidence) {
      await new Promise<void>((resolve, reject) => {
        const request = store.put(item)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    }
  } catch (err) {
    console.error('Failed to store pending evidence:', err)
    throw err
  }
}

/**
 * Store pending evidence with Blob data to IndexedDB (Issue #2 Fix).
 * This stores the actual file bytes, not just metadata.
 */
export async function storePendingEvidenceWithBlob(
  records: PendingEvidenceRecord[],
): Promise<void> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readwrite')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)

    for (const record of records) {
      await new Promise<void>((resolve, reject) => {
        const request = store.put(record)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    }

    // Wait for transaction to complete
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch (err) {
    console.error('Failed to store pending evidence with Blob:', err)
    throw err
  }
}

/**
 * Retrieve pending evidence from IndexedDB.
 * @deprecated Use getPendingEvidenceWithBlob instead (Issue #2 fix)
 */
export async function getPendingEvidence(activityId: string): Promise<Evidence[]> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readonly')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)
    const index = store.index('activity_id')

    return new Promise<Evidence[]>((resolve, reject) => {
      const request = index.getAll(activityId)
      request.onsuccess = () => resolve(request.result as Evidence[])
      request.onerror = () => reject(request.error)
    })
  } catch (err) {
    console.error('Failed to retrieve pending evidence:', err)
    return []
  }
}

/**
 * Retrieve pending evidence with Blob data from IndexedDB (Issue #2 Fix).
 */
export async function getPendingEvidenceWithBlob(
  activityId: string,
): Promise<PendingEvidenceRecord[]> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readonly')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)
    const index = store.index('activity_id')

    return new Promise<PendingEvidenceRecord[]>((resolve, reject) => {
      const request = index.getAll(activityId)
      request.onsuccess = () => resolve(request.result as PendingEvidenceRecord[])
      request.onerror = () => reject(request.error)
    })
  } catch (err) {
    console.error('Failed to retrieve pending evidence with Blob:', err)
    return []
  }
}

/**
 * Get all pending items across all activities (Issue #2 Fix).
 */
export async function getAllPendingEvidenceWithBlob(): Promise<PendingEvidenceRecord[]> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readonly')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)

    return new Promise<PendingEvidenceRecord[]>((resolve, reject) => {
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result as PendingEvidenceRecord[])
      request.onerror = () => reject(request.error)
    })
  } catch (err) {
    console.error('Failed to retrieve all pending evidence with Blob:', err)
    return []
  }
}

/**
 * Clear synchronized evidence from IndexedDB.
 * Only removes items marked as succeeded.
 */
export async function clearSynchronizedEvidence(activityId: string): Promise<void> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readwrite')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)
    const index = store.index('activity_id')

    // Get all evidence for this activity
    const allEvidence = await new Promise<Evidence[]>((resolve, reject) => {
      const request = index.getAll(activityId)
      request.onsuccess = () => resolve(request.result as Evidence[])
      request.onerror = () => reject(request.error)
    })

    // Delete only succeeded items
    for (const item of allEvidence) {
      if (item.upload_status === 'succeeded') {
        await new Promise<void>((resolve, reject) => {
          const request = store.delete(item.local_id)
          request.onsuccess = () => resolve()
          request.onerror = () => reject(request.error)
        })
      }
    }
  } catch (err) {
    console.error('Failed to clear synchronized evidence:', err)
    throw err
  }
}

/**
 * Delete a specific evidence item from IndexedDB.
 */
export async function deletePendingEvidence(localId: string): Promise<void> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readwrite')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)

    return new Promise<void>((resolve, reject) => {
      const request = store.delete(localId)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  } catch (err) {
    console.error('Failed to delete pending evidence:', err)
    throw err
  }
}

/**
 * Get all pending items across all activities.
 */
export async function getAllPendingEvidence(): Promise<Evidence[]> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readonly')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)

    return new Promise<Evidence[]>((resolve, reject) => {
      const request = store.getAll()
      request.onsuccess = () => resolve(request.result as Evidence[])
      request.onerror = () => reject(request.error)
    })
  } catch (err) {
    console.error('Failed to retrieve all pending evidence:', err)
    return []
  }
}

/**
 * Clear all pending evidence (for testing or manual reset).
 */
export async function clearAllPendingEvidence(): Promise<void> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readwrite')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)

    return new Promise<void>((resolve, reject) => {
      const request = store.clear()
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  } catch (err) {
    console.error('Failed to clear all pending evidence:', err)
    throw err
  }
}
