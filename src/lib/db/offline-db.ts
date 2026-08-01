/**
 * Offline Database — Milestone 15 Phase 5 + Issue #2 & #8 Fixes
 *
 * IndexedDB utilities for storing pending evidence and updates locally.
 * Handles:
 * - Pending evidence file storage (including Blob data)
 * - Pending progress update storage
 * - Query and retrieval
 * - Data clearing after sync
 *
 * Issue #2 Fix: Now stores actual Blob data, not just metadata.
 * Issue #8 Fix: Proper transaction and connection handling to prevent leaks and errors.
 */

import type { Evidence, PendingEvidenceRecord } from '@/types/evidence'

const DB_NAME = 'ith-volunteering-offline'
const DB_VERSION = 1
const PENDING_EVIDENCE_STORE = 'pending_evidence'
const PENDING_UPDATES_STORE = 'pending_updates'

// Issue #8 Fix: Reuse single connection instance
let dbInstance: IDBDatabase | null = null
let dbPromise: Promise<IDBDatabase> | null = null

/**
 * Initialize IndexedDB and create object stores (Issue #8 Fix).
 * Reuses existing connection to prevent connection leaks.
 */
async function initializeDB(): Promise<IDBDatabase> {
  // Return existing connection if available
  if (dbInstance && !dbInstance.objectStoreNames.length) {
    // Connection was closed, reset
    dbInstance = null
    dbPromise = null
  }

  if (dbInstance) {
    return dbInstance
  }

  // Return in-progress connection promise if available
  if (dbPromise) {
    return dbPromise
  }

  // Create new connection
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => {
      dbPromise = null
      reject(new Error('Failed to open IndexedDB'))
    }

    request.onsuccess = () => {
      dbInstance = request.result

      // Handle unexpected close events
      dbInstance.onclose = () => {
        console.warn('IndexedDB connection closed unexpectedly')
        dbInstance = null
        dbPromise = null
      }

      // Handle version change (another tab upgraded schema)
      dbInstance.onversionchange = () => {
        console.warn('IndexedDB version changed, closing connection')
        dbInstance?.close()
        dbInstance = null
        dbPromise = null
      }

      resolve(dbInstance)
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

  return dbPromise
}

/**
 * Close the database connection (for cleanup/testing).
 * Issue #8 Fix: Explicit connection management.
 */
export async function closeDB(): Promise<void> {
  if (dbInstance) {
    dbInstance.close()
    dbInstance = null
    dbPromise = null
  }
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

    // Issue #8 Fix: Don't await inside transaction loop
    // Queue all operations first, then wait for transaction completion
    const requests: IDBRequest[] = []
    for (const item of evidence) {
      requests.push(store.put(item))
    }

    // Wait for transaction to complete (not individual requests)
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(new Error('Transaction aborted'))
    })
  } catch (err) {
    console.error('Failed to store pending evidence:', err)
    throw err
  }
}

/**
 * Store pending evidence with Blob data to IndexedDB (Issue #2 & #8 Fix).
 * This stores the actual file bytes, not just metadata.
 * Issue #8: Proper transaction handling to prevent TransactionInactiveError.
 */
export async function storePendingEvidenceWithBlob(
  records: PendingEvidenceRecord[],
): Promise<void> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readwrite')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)

    // Issue #8 Fix: Queue all operations synchronously before awaiting
    // This prevents the transaction from auto-committing
    const requests: IDBRequest[] = []
    for (const record of records) {
      requests.push(store.put(record))
    }

    // Wait for transaction to complete
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(new Error('Transaction aborted'))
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
 * Clear synchronized evidence from IndexedDB (Issue #8 Fix).
 * Only removes items marked as succeeded.
 * Fixed to prevent TransactionInactiveError by queuing operations.
 */
export async function clearSynchronizedEvidence(activityId: string): Promise<void> {
  try {
    const db = await initializeDB()
    
    // First transaction: Read all evidence
    const tx1 = db.transaction([PENDING_EVIDENCE_STORE], 'readonly')
    const store1 = tx1.objectStore(PENDING_EVIDENCE_STORE)
    const index = store1.index('activity_id')

    const allEvidence = await new Promise<Evidence[]>((resolve, reject) => {
      const request = index.getAll(activityId)
      request.onsuccess = () => resolve(request.result as Evidence[])
      request.onerror = () => reject(request.error)
    })

    // Issue #8 Fix: Separate transaction for batch deletes
    // Don't await inside the transaction loop
    if (allEvidence.length > 0) {
      const succeededIds = allEvidence
        .filter((item) => item.upload_status === 'succeeded')
        .map((item) => item.local_id)

      if (succeededIds.length > 0) {
        const tx2 = db.transaction([PENDING_EVIDENCE_STORE], 'readwrite')
        const store2 = tx2.objectStore(PENDING_EVIDENCE_STORE)

        // Queue all delete operations synchronously
        for (const localId of succeededIds) {
          store2.delete(localId)
        }

        // Wait for transaction to complete
        await new Promise<void>((resolve, reject) => {
          tx2.oncomplete = () => resolve()
          tx2.onerror = () => reject(tx2.error)
          tx2.onabort = () => reject(new Error('Transaction aborted'))
        })
      }
    }
  } catch (err) {
    console.error('Failed to clear synchronized evidence:', err)
    throw err
  }
}

/**
 * Delete a specific evidence item from IndexedDB (Issue #8 Fix).
 */
export async function deletePendingEvidence(localId: string): Promise<void> {
  try {
    const db = await initializeDB()
    const tx = db.transaction([PENDING_EVIDENCE_STORE], 'readwrite')
    const store = tx.objectStore(PENDING_EVIDENCE_STORE)

    store.delete(localId)

    // Wait for transaction to complete
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(new Error('Transaction aborted'))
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
