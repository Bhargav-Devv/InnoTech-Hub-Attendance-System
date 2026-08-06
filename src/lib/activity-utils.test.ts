import { describe, it, expect } from 'vitest'
import {
  canArchive,
  canAssign,
  canCancel,
  canEdit,
  canPublish,
  getActivityStatusLabel,
  getAvailableTransitions,
  getCategoryLabel,
  getPriorityLabel,
  getReviewStatusColor,
  getReviewStatusLabel,
  validateActivityCreation,
} from './activity-utils'
import type { Activity, ActivityStatus } from '@/types/activity'

function activity(status: ActivityStatus): Activity {
  return {
    id: 'a1',
    title: 'Test',
    description: 'd',
    category: 'other',
    priority: 'medium',
    status,
    created_by: 'u1',
    created_by_name: 'Admin',
    created_date: '2026-08-01T00:00:00Z',
  } as Activity
}

/**
 * Lifecycle guards are the rules behind the admin action buttons and the edit
 * route. They must match the backend's state machine exactly, so each is
 * asserted for every status rather than a happy-path sample.
 */
describe('lifecycle guards', () => {
  const statuses: ActivityStatus[] = [
    'draft',
    'published',
    'in_progress',
    'completed',
    'cancelled',
    'archived',
  ]

  it('canPublish / canEdit only for draft', () => {
    for (const s of statuses) {
      const expected = s === 'draft'
      expect(canPublish(activity(s))).toBe(expected)
      expect(canEdit(activity(s))).toBe(expected)
    }
  })

  it('canCancel for anything except completed or archived', () => {
    expect(canCancel(activity('draft'))).toBe(true)
    expect(canCancel(activity('published'))).toBe(true)
    expect(canCancel(activity('in_progress'))).toBe(true)
    expect(canCancel(activity('completed'))).toBe(false)
    expect(canCancel(activity('archived'))).toBe(false)
  })

  it('canArchive only for completed or cancelled', () => {
    expect(canArchive(activity('completed'))).toBe(true)
    expect(canArchive(activity('cancelled'))).toBe(true)
    expect(canArchive(activity('draft'))).toBe(false)
    expect(canArchive(activity('published'))).toBe(false)
    expect(canArchive(activity('archived'))).toBe(false)
  })

  it('canAssign only for published or in_progress', () => {
    expect(canAssign(activity('published'))).toBe(true)
    expect(canAssign(activity('in_progress'))).toBe(true)
    expect(canAssign(activity('draft'))).toBe(false)
    expect(canAssign(activity('completed'))).toBe(false)
  })
})

describe('getAvailableTransitions', () => {
  it('offers publish + delete from draft', () => {
    expect(getAvailableTransitions('draft').map((t) => t.action)).toEqual(['publish', 'delete'])
  })

  it('offers only cancel from published and in_progress', () => {
    expect(getAvailableTransitions('published').map((t) => t.action)).toEqual(['cancel'])
    expect(getAvailableTransitions('in_progress').map((t) => t.action)).toEqual(['cancel'])
  })

  it('offers archive from completed and cancelled', () => {
    expect(getAvailableTransitions('completed').map((t) => t.action)).toEqual(['archive'])
    expect(getAvailableTransitions('cancelled').map((t) => t.action)).toEqual(['archive'])
  })

  it('offers nothing from archived (a terminal state)', () => {
    expect(getAvailableTransitions('archived')).toEqual([])
  })
})

describe('validateActivityCreation', () => {
  const valid = { title: 'Set up desk', description: 'Lay out badges', category: 'other', priority: 'low' }

  it('accepts a complete activity', () => {
    expect(validateActivityCreation(valid)).toEqual({ valid: true, errors: [] })
  })

  it('requires a title', () => {
    const result = validateActivityCreation({ ...valid, title: '  ' })
    expect(result.valid).toBe(false)
    expect(result.errors).toContain('Title is required')
  })

  it('requires a description', () => {
    const result = validateActivityCreation({ ...valid, description: '' })
    expect(result.valid).toBe(false)
    expect(result.errors).toContain('Description is required')
  })

  it('rejects an over-long title', () => {
    const result = validateActivityCreation({ ...valid, title: 'x'.repeat(201) })
    expect(result.valid).toBe(false)
    expect(result.errors.some((e) => /200 characters/.test(e))).toBe(true)
  })

  it('collects every problem at once', () => {
    const result = validateActivityCreation({ title: '', description: '' })
    expect(result.errors.length).toBeGreaterThanOrEqual(2)
  })
})

describe('label helpers', () => {
  it('labels statuses, priorities and categories', () => {
    expect(getActivityStatusLabel('in_progress')).toBe('In Progress')
    expect(getPriorityLabel('urgent')).toBe('Urgent')
    expect(getCategoryLabel('community_service')).toBe('Community Service')
  })

  it('falls back for an unknown value rather than throwing', () => {
    expect(getCategoryLabel('made_up' as never)).toBe('Unknown')
  })
})

describe('review status helpers (Milestone 16)', () => {
  it('labels the verified state instead of falling back to Unknown', () => {
    expect(getReviewStatusLabel('verified')).toBe('Verified')
    expect(getReviewStatusLabel('pending')).toBe('Pending Review')
    expect(getReviewStatusLabel('needs_revision')).toBe('Needs Revision')
  })

  it('gives verified a distinct (non-fallback) colour', () => {
    expect(getReviewStatusColor('verified')).not.toBe('bg-gray-100 text-gray-800')
    expect(getReviewStatusColor('verified')).toBe(getReviewStatusColor('approved'))
  })

  it('falls back for an unknown review status', () => {
    expect(getReviewStatusLabel('made_up')).toBe('Unknown')
    expect(getReviewStatusColor('made_up')).toBe('bg-gray-100 text-gray-800')
  })
})
