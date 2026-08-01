import { logger } from '@/lib/logger'
/**
 * Bulk Assignment Dialog Component — Phase 3 Milestone 13
 *
 * Provides UI for admins to bulk assign multiple members to an activity.
 * Includes conflict detection and member selection.
 */

import { useState, useMemo } from 'react'
import {
  AlertCircle,
  Check,
  Loader2,
  Users,
  AlertTriangle,
} from 'lucide-react'
import { useAssignMultiple } from '@/hooks/use-activity-management'
import type { Assignment } from '@/types/activity'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'

interface BulkAssignmentDialogProps {
  activityId: string
  activityTitle: string
  existingAssignments: Assignment[] | undefined
  availableMembers: Array<{ id: string; name: string; email: string }>
  onClose: () => void
  onSuccess: () => void
}

export function BulkAssignmentDialog({
  activityId,
  activityTitle,
  existingAssignments = [],
  availableMembers,
  onClose,
  onSuccess,
}: BulkAssignmentDialogProps) {
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const assignMutation = useAssignMultiple(activityId)

  // Get IDs of already assigned members
  const assignedMemberIds = useMemo(
    () => new Set(existingAssignments.map((a) => a.assigned_to_user_id)),
    [existingAssignments],
  )

  // Filter available members
  const filteredMembers = useMemo(
    () =>
      availableMembers.filter(
        (member) =>
          !assignedMemberIds.has(member.id) &&
          (member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            member.email.toLowerCase().includes(searchTerm.toLowerCase())),
      ),
    [availableMembers, assignedMemberIds, searchTerm],
  )

  // Check for conflicts for selected members
  const selectedMembersData = filteredMembers.filter((m) =>
    selectedMembers.includes(m.id),
  )

  const handleSelectMember = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    )
  }

  const handleSelectAll = () => {
    if (selectedMembers.length === filteredMembers.length) {
      setSelectedMembers([])
    } else {
      setSelectedMembers(filteredMembers.map((m) => m.id))
    }
  }

  const handleAssign = async () => {
    try {
      await assignMutation.mutateAsync({
        user_ids: selectedMembers,
      })
      setShowConfirm(false)
      onSuccess()
    } catch (error) {
      logger.error('Failed to assign members:', error)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Assign Members to {activityTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {showConfirm ? (
            // Confirmation Step
            <>
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Are you sure you want to assign {selectedMembers.length}{' '}
                  member{selectedMembers.length !== 1 ? 's' : ''} to this
                  activity?
                </AlertDescription>
              </Alert>

              <div className="max-h-40 overflow-y-auto">
                <p className="text-sm font-medium mb-2">Selected Members:</p>
                <div className="space-y-1">
                  {selectedMembersData.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded"
                    >
                      <Check className="h-4 w-4 text-green-600" />
                      <span>
                        {member.name} ({member.email})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowConfirm(false)}
                  disabled={assignMutation.isPending}
                >
                  Back
                </Button>
                <Button
                  onClick={handleAssign}
                  disabled={assignMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {assignMutation.isPending && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  Confirm Assignment
                </Button>
              </div>
            </>
          ) : (
            // Selection Step
            <>
              {existingAssignments.length > 0 && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    {existingAssignments.length} member
                    {existingAssignments.length !== 1 ? 's' : ''} already
                    assigned to this activity. They are not shown below.
                  </AlertDescription>
                </Alert>
              )}

              <div>
                <label className="block text-sm font-medium mb-2">
                  Search Members
                </label>
                <Input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-medium">
                    Available Members ({filteredMembers.length})
                  </p>
                  {filteredMembers.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleSelectAll}
                    >
                      {selectedMembers.length === filteredMembers.length
                        ? 'Deselect All'
                        : 'Select All'}
                    </Button>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                  {filteredMembers.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">
                      {availableMembers.length === assignedMemberIds.size
                        ? 'All members already assigned'
                        : 'No members found'}
                    </div>
                  ) : (
                    <div className="divide-y">
                      {filteredMembers.map((member) => (
                        <label
                          key={member.id}
                          className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedMembers.includes(member.id)}
                            onChange={() => handleSelectMember(member.id)}
                            className="w-4 h-4"
                          />
                          <div className="flex-1">
                            <p className="text-sm font-medium">{member.name}</p>
                            <p className="text-xs text-gray-500">
                              {member.email}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <p className="text-sm font-medium">
                  {selectedMembers.length} member
                  {selectedMembers.length !== 1 ? 's' : ''} selected
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    onClick={() => setShowConfirm(true)}
                    disabled={selectedMembers.length === 0}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
