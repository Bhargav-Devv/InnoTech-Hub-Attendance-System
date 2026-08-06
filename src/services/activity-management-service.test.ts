/**
 * Activity Management Service Tests — Issue #7
 *
 * Tests for activity management service operations.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { activityManagementService } from './activity-management-service'
import { api } from '@/lib/api'

// Mock the API module
vi.mock('@/lib/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('activityManagementService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('listActivities', () => {
    it('should fetch activities with filters', async () => {
      const mockResponse = {
        items: [
          {
            id: 'act1',
            title: 'Activity 1',
            status: 'published',
            category: 'training',
          },
        ],
        total: 1,
        skip: 0,
        limit: 20,
      }

      vi.mocked(api.get).mockResolvedValue({ data: mockResponse })

      const filters = {
        status: ['published'],
        category: ['training'],
        skip: 0,
        limit: 20,
      }

      const result = await activityManagementService.listActivities(filters)

      expect(api.get).toHaveBeenCalledWith('/activities', {
        params: expect.objectContaining(filters),
      })
      expect(result).toEqual(mockResponse)
    })

    it('should handle empty filters', async () => {
      const mockResponse = {
        items: [],
        total: 0,
        skip: 0,
        limit: 20,
      }

      vi.mocked(api.get).mockResolvedValue({ data: mockResponse })

      const result = await activityManagementService.listActivities()

      expect(api.get).toHaveBeenCalledWith('/activities', { params: undefined })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('getActivity', () => {
    it('should fetch a single activity', async () => {
      const mockActivity = {
        id: 'act1',
        title: 'Test Activity',
        description: 'Description',
        status: 'published',
        category: 'training',
        priority: 'medium',
        created_date: '2026-08-01T00:00:00Z',
      }

      vi.mocked(api.get).mockResolvedValue({ data: mockActivity })

      const result = await activityManagementService.getActivity('act1')

      expect(api.get).toHaveBeenCalledWith('/activities/act1')
      expect(result).toEqual(mockActivity)
    })
  })

  describe('createActivity', () => {
    it('should create a new activity', async () => {
      const createRequest = {
        title: 'New Activity',
        description: 'Test description',
        category: 'training' as const,
        priority: 'medium' as const,
      }

      const mockActivity = {
        id: 'act1',
        ...createRequest,
        status: 'draft',
        created_date: '2026-08-01T00:00:00Z',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockActivity })

      const result = await activityManagementService.createActivity(createRequest)

      expect(api.post).toHaveBeenCalledWith('/activities', createRequest)
      expect(result).toEqual(mockActivity)
    })
  })

  describe('updateActivity', () => {
    it('should update an existing activity', async () => {
      const updateRequest = {
        title: 'Updated Title',
        description: 'Updated description',
      }

      const mockActivity = {
        id: 'act1',
        title: 'Updated Title',
        description: 'Updated description',
        status: 'draft',
        category: 'training',
        priority: 'medium',
      }

      vi.mocked(api.patch).mockResolvedValue({ data: mockActivity })

      const result = await activityManagementService.updateActivity('act1', updateRequest)

      expect(api.patch).toHaveBeenCalledWith('/activities/act1', updateRequest)
      expect(result).toEqual(mockActivity)
    })
  })

  describe('deleteActivity', () => {
    it('should delete an activity', async () => {
      vi.mocked(api.delete).mockResolvedValue({ data: {} })

      await activityManagementService.deleteActivity('act1')

      expect(api.delete).toHaveBeenCalledWith('/activities/act1')
    })
  })

  describe('publishActivity', () => {
    it('should publish an activity', async () => {
      const mockActivity = {
        id: 'act1',
        title: 'Test Activity',
        status: 'published',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockActivity })

      const result = await activityManagementService.publishActivity('act1')

      expect(api.post).toHaveBeenCalledWith('/activities/act1/publish', {})
      expect(result.status).toBe('published')
    })

    it('should publish with publish date', async () => {
      const mockActivity = {
        id: 'act1',
        title: 'Test Activity',
        status: 'published',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockActivity })

      const publishRequest = {
        publish_date: '2026-08-15T00:00:00Z',
      }

      await activityManagementService.publishActivity('act1', publishRequest)

      expect(api.post).toHaveBeenCalledWith('/activities/act1/publish', publishRequest)
    })
  })

  describe('assignVolunteer', () => {
    it('should assign a volunteer to an activity', async () => {
      const mockAssignment = {
        id: 'assign1',
        activity_id: 'act1',
        assigned_to_user_id: 'user1',
        status: 'pending',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockAssignment })

      const payload = {
        user_id: 'user1',
        notes: 'Test assignment',
        hours_estimated: 4,
      }

      const result = await activityManagementService.assignVolunteer('act1', payload)

      expect(api.post).toHaveBeenCalledWith('/activities/act1/assignments', payload)
      expect(result).toEqual(mockAssignment)
    })
  })

  describe('getMemberAssignments', () => {
    it('should fetch member assignments', async () => {
      const mockAssignments = [
        {
          id: 'assign1',
          activity_id: 'act1',
          activity_title: 'Activity 1',
          status: 'pending',
        },
      ]

      vi.mocked(api.get).mockResolvedValue({ data: mockAssignments })

      const result = await activityManagementService.getMemberAssignments('user1')

      expect(api.get).toHaveBeenCalledWith('/member/assignments', {
        params: { user_id: 'user1' },
      })
      expect(result).toEqual(mockAssignments)
    })

    it('should filter member assignments by status', async () => {
      const mockAssignments: never[] = []

      vi.mocked(api.get).mockResolvedValue({ data: mockAssignments })

      await activityManagementService.getMemberAssignments('user1', {
        status: ['accepted', 'completed'],
      })

      expect(api.get).toHaveBeenCalledWith('/member/assignments', {
        params: { user_id: 'user1', status: ['accepted', 'completed'] },
      })
    })
  })

  describe('memberAcceptAssignment', () => {
    it('should accept an assignment', async () => {
      const mockAssignment = {
        id: 'assign1',
        status: 'accepted',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockAssignment })

      const result = await activityManagementService.memberAcceptAssignment('assign1')

      expect(api.post).toHaveBeenCalledWith('/assignments/assign1/accept', {})
      expect(result.status).toBe('accepted')
    })
  })

  describe('memberDeclineAssignment', () => {
    it('should decline an assignment', async () => {
      const mockAssignment = {
        id: 'assign1',
        status: 'declined',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockAssignment })

      const result = await activityManagementService.memberDeclineAssignment('assign1')

      expect(api.post).toHaveBeenCalledWith('/assignments/assign1/decline', {})
      expect(result.status).toBe('declined')
    })
  })

  describe('listTemplates', () => {
    it('should fetch activity templates', async () => {
      const mockResponse = {
        items: [
          {
            id: 'tmpl1',
            name: 'Template 1',
            category: 'training',
            active: true,
          },
        ],
        total: 1,
        skip: 0,
        limit: 20,
      }

      vi.mocked(api.get).mockResolvedValue({ data: mockResponse })

      const result = await activityManagementService.listTemplates()

      expect(api.get).toHaveBeenCalledWith('/templates', { params: undefined })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('applyTemplate', () => {
    it('should apply a template to create an activity', async () => {
      const mockActivity = {
        id: 'act1',
        title: 'New Activity from Template',
        status: 'draft',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockActivity })

      const payload = {
        template_id: 'tmpl1',
        customizations: {
          title: 'Custom Title',
        },
      }

      const result = await activityManagementService.applyTemplate(payload)

      expect(api.post).toHaveBeenCalledWith('/activities/apply-template', payload)
      expect(result).toEqual(mockActivity)
    })
  })

  // ==========================================================================
  // MILESTONE 14 — Member Activities & Progress Tracking
  // ==========================================================================

  describe('startActivity', () => {
    it('should start an assigned activity via the assignment start endpoint', async () => {
      const mockAssignment = {
        id: 'assign1',
        activity_id: 'act1',
        status: 'in_progress',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockAssignment })

      const result = await activityManagementService.startActivity('assign1')

      expect(api.post).toHaveBeenCalledWith('/assignments/assign1/start', {})
      expect(result).toEqual(mockAssignment)
      expect(result.status).toBe('in_progress')
    })
  })

  describe('getActivityProgress', () => {
    it('should fetch the progress record for an activity', async () => {
      const mockProgress = {
        id: 'prog1',
        activity_id: 'act1',
        status: 'in_progress',
        percent_complete: 50,
        last_updated: '2026-08-01T10:00:00Z',
        updated_by_user_id: 'user2',
        updated_by_name: 'Member User',
      }

      vi.mocked(api.get).mockResolvedValue({ data: mockProgress })

      const result = await activityManagementService.getActivityProgress('act1')

      expect(api.get).toHaveBeenCalledWith('/activities/act1/progress')
      expect(result).toEqual(mockProgress)
    })
  })

  describe('submitProgressUpdate', () => {
    it('should submit a progress update through the approved endpoint', async () => {
      const mockProgress = {
        id: 'prog1',
        activity_id: 'act1',
        status: 'in_progress',
        percent_complete: 75,
        last_updated: '2026-08-02T10:00:00Z',
        updated_by_user_id: 'user2',
        updated_by_name: 'Member User',
      }

      vi.mocked(api.post).mockResolvedValue({ data: mockProgress })

      const payload = {
        status: 'in_progress' as const,
        description: 'Cleaned the north lot',
        evidence_ids: ['ev1'],
        hours_spent: 2,
        notes: 'Going well',
      }

      const result = await activityManagementService.submitProgressUpdate('act1', payload)

      expect(api.post).toHaveBeenCalledWith('/activities/act1/progress', payload)
      expect(result).toEqual(mockProgress)
    })
  })

  describe('getActivityHistory', () => {
    it('should fetch member activity history scoped to the user', async () => {
      const mockResponse = {
        items: [
          {
            id: 'hist1',
            activity_id: 'act1',
            activity_title: 'Community Cleanup Event',
            category: 'community_service',
            activity_type: 'ACTIVITY_COMPLETED',
            title: 'Activity Completed',
            description: 'Completed the cleanup',
            timestamp: '2026-08-01T12:00:00Z',
          },
        ],
        total: 1,
        skip: 0,
        limit: 20,
      }

      vi.mocked(api.get).mockResolvedValue({ data: mockResponse })

      const result = await activityManagementService.getActivityHistory('user2')

      expect(api.get).toHaveBeenCalledWith('/activity/user2', { params: undefined })
      expect(result).toEqual(mockResponse)
    })

    it('should forward pagination and filter params', async () => {
      vi.mocked(api.get).mockResolvedValue({
        data: { items: [], total: 0, skip: 20, limit: 20 },
      })

      const filters = {
        skip: 20,
        limit: 20,
        category: 'training',
        start_date: '2026-08-01',
        end_date: '2026-08-31',
      }

      await activityManagementService.getActivityHistory('user2', filters)

      expect(api.get).toHaveBeenCalledWith('/activity/user2', { params: filters })
    })
  })
})
