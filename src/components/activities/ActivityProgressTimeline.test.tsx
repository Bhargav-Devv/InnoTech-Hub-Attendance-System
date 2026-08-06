/**
 * Activity Progress Timeline Tests — Milestone 14
 *
 * Covers the reusable, read-only progress timeline:
 *  - chronological ordering (newest first)
 *  - timestamps, descriptions, status, author
 *  - associated evidence rendering
 *  - loading / empty / error states
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import {
  ActivityProgressTimeline,
  type ProgressTimelineUpdate,
} from './ActivityProgressTimeline'

const updates: ProgressTimelineUpdate[] = [
  {
    id: 'u1',
    timestamp: '2026-08-01T09:00:00Z',
    description: 'Started sorting donations',
    status: 'in_progress',
    created_by_name: 'Member User',
  },
  {
    id: 'u2',
    timestamp: '2026-08-02T09:00:00Z',
    description: 'Finished sorting all boxes',
    status: 'completed',
    created_by_name: 'Member User',
  },
]

describe('ActivityProgressTimeline', () => {
  it('renders each update with description, status and author', () => {
    render(<ActivityProgressTimeline updates={updates} />)

    expect(screen.getByText('Started sorting donations')).toBeInTheDocument()
    expect(screen.getByText('Finished sorting all boxes')).toBeInTheDocument()
    expect(screen.getByText('completed')).toBeInTheDocument()
    expect(screen.getAllByText('Member User')).toHaveLength(2)
  })

  it('orders updates chronologically with the newest first', () => {
    render(<ActivityProgressTimeline updates={updates} />)

    const descriptions = screen.getAllByText(/sorting/i)
    // Newest (Aug 2) should render before the older (Aug 1) entry.
    expect(descriptions[0]).toHaveTextContent('Finished sorting all boxes')
    expect(descriptions[1]).toHaveTextContent('Started sorting donations')
  })

  it('displays associated evidence when provided', () => {
    const withEvidence: ProgressTimelineUpdate[] = [
      {
        id: 'u1',
        timestamp: '2026-08-01T09:00:00Z',
        description: 'Uploaded proof',
        evidence: [
          {
            id: 'ev1',
            filename: 'cleanup.pdf',
            file_type: 'application/pdf',
            file_size: 2048,
          },
        ],
      },
    ]

    render(<ActivityProgressTimeline updates={withEvidence} />)

    expect(screen.getByText('Evidence (1)')).toBeInTheDocument()
    expect(screen.getByText('cleanup.pdf')).toBeInTheDocument()
  })

  it('renders the empty state when there are no updates', () => {
    render(<ActivityProgressTimeline updates={[]} />)

    expect(screen.getByText('No progress updates recorded')).toBeInTheDocument()
  })

  it('renders the loading state', () => {
    const { container } = render(<ActivityProgressTimeline isLoading />)

    expect(screen.getByText('Progress Timeline')).toBeInTheDocument()
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0)
  })

  it('renders the error state and calls onRefresh when retried', async () => {
    const user = userEvent.setup()
    const onRefresh = vi.fn()

    render(
      <ActivityProgressTimeline
        error={new Error('boom')}
        onRefresh={onRefresh}
      />,
    )

    expect(
      screen.getByText('Failed to load progress updates'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /retry/i }))
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })
})
