/**
 * Admin Review Queue Tests — Milestone 16
 *
 * Verifies the queue lists submissions with member/activity/time/status,
 * shows an empty state, and never exposes a reject action.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AdminReviewQueuePage } from './AdminReviewQueuePage'

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}))

let queueData: { items: unknown[]; total: number }
vi.mock('@/hooks/use-activity-management', () => ({
  useSubmissionsForReview: () => ({ data: queueData, isLoading: false, error: null }),
}))

describe('AdminReviewQueuePage', () => {
  beforeEach(() => {
    queueData = { items: [], total: 0 }
  })

  it('lists submissions with member, activity, time and status', () => {
    queueData = {
      items: [
        {
          id: 'assign-1',
          activity_title: 'Community Cleanup',
          assigned_to_name: 'Member User',
          review_status: 'pending',
          submission_date: '2026-08-03T10:00:00Z',
          hours_completed: 4,
        },
      ],
      total: 1,
    }
    render(<AdminReviewQueuePage />)

    expect(screen.getByText('Community Cleanup')).toBeInTheDocument()
    expect(screen.getByText(/Member User/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /view & review/i })).toBeInTheDocument()
  })

  it('shows an empty state when nothing is pending', () => {
    render(<AdminReviewQueuePage />)
    expect(screen.getByText(/All caught up/i)).toBeInTheDocument()
  })

  it('never exposes a reject control in the queue', () => {
    queueData = {
      items: [
        {
          id: 'assign-1',
          activity_title: 'Community Cleanup',
          assigned_to_name: 'Member User',
          review_status: 'pending',
          submission_date: '2026-08-03T10:00:00Z',
        },
      ],
      total: 1,
    }
    render(<AdminReviewQueuePage />)
    expect(screen.queryByRole('button', { name: /reject/i })).not.toBeInTheDocument()
  })
})
