/**
 * My Activities Page Tests — Milestone 14
 *
 * Verifies the member "My Activities" list: loading, empty, error, list
 * rendering (title / priority / status / latest progress), and status filter.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { MemberActivitiesPage } from './MemberActivitiesPage'
import { useMemberActivities } from '@/hooks/use-member-activities'
import type { Assignment } from '@/types/activity'

vi.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({ user: { id: 'user2', role: 'member' } }),
}))

vi.mock('@/hooks/use-member-activities', () => ({
  useMemberActivities: vi.fn(),
}))

const mockedUseMemberActivities = vi.mocked(useMemberActivities)

function renderPage() {
  return render(
    <MemoryRouter>
      <MemberActivitiesPage />
    </MemoryRouter>,
  )
}

function result(overrides: Partial<ReturnType<typeof useMemberActivities>>) {
  return {
    data: [],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof useMemberActivities>
}

const assignment: Assignment = {
  id: 'assign1',
  activity_id: 'act1',
  assigned_to_user_id: 'user2',
  assigned_to_name: 'Member User',
  assigned_by_user_id: 'user1',
  assigned_by_name: 'Admin User',
  status: 'in_progress',
  assigned_date: '2026-07-20T10:00:00Z',
  hours_estimated: 4,
  hours_completed: 2,
  activity_title: 'Community Cleanup Event',
  activity_category: 'community_service',
  activity_priority: 'high',
}

describe('MemberActivitiesPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the empty state when the member has no assignments', () => {
    mockedUseMemberActivities.mockReturnValue(result({ data: [] as Assignment[] }))
    renderPage()

    expect(screen.getByText('No activities assigned yet')).toBeInTheDocument()
  })

  it('shows the error state with a retry action', () => {
    mockedUseMemberActivities.mockReturnValue(
      result({ error: new Error('boom') }),
    )
    renderPage()

    expect(screen.getByText('Failed to load activities')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
  })

  it('renders an assignment with title, priority, status and latest progress', () => {
    mockedUseMemberActivities.mockReturnValue(result({ data: [assignment] }))
    renderPage()

    expect(screen.getByText('Community Cleanup Event')).toBeInTheDocument()
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(screen.getByText('In Progress')).toBeInTheDocument()
    // Latest progress derived from hours (2/4h = 50%)
    expect(screen.getByText(/2\/4h/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
  })

  it('labels the assignment status (never "Unknown") for a pending assignment', () => {
    const pending: Assignment = { ...assignment, status: 'pending' }
    mockedUseMemberActivities.mockReturnValue(result({ data: [pending] }))
    renderPage()

    // Regression guard: the card must use the assignment-status helper, not the
    // activity-status helper (which returns "Unknown" for pending/accepted).
    const badges = screen.getAllByText('Pending')
    expect(badges.length).toBeGreaterThan(0)
    expect(screen.queryByText('Unknown')).not.toBeInTheDocument()
  })

  it('filters the visible list by assignment status', async () => {
    const user = userEvent.setup()
    const pending: Assignment = { ...assignment, id: 'assign2', status: 'pending', activity_title: 'Pending Task' }
    mockedUseMemberActivities.mockReturnValue(
      result({ data: [assignment, pending] }),
    )
    renderPage()

    expect(screen.getByText('Community Cleanup Event')).toBeInTheDocument()
    expect(screen.getByText('Pending Task')).toBeInTheDocument()

    // Filter to "Pending" only — the in_progress item should drop out.
    await user.click(screen.getByRole('button', { name: 'Pending' }))

    expect(screen.queryByText('Community Cleanup Event')).not.toBeInTheDocument()
    expect(screen.getByText('Pending Task')).toBeInTheDocument()
  })
})
