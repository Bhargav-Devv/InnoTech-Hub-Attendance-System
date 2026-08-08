import { logger } from '@/lib/logger'
/**
 * Member Activity Dashboard Page — Phase 3 Milestone 13
 *
 * Displays member's assignments with filtering and status overview.
 * Shows stats and allows quick actions like accept/decline.
 */

import { useState } from "react"
import { AlertCircle, CheckCircle, Clock, AlertTriangle, XCircle, Loader2 } from "lucide-react"
import {
  useMemberAssignments,
  useAcceptAssignment,
  useDeclineAssignment,
} from "@/hooks/use-member-assignments"
import {
  getAssignmentStatusLabel,
  getAssignmentStatusColor,
  formatActivityDate,
  isAssignmentOverdue,
  isAssignmentDueSoon,
} from "@/lib/activity-utils"
import type { AssignmentStatus, MemberAssignmentListItem } from "@/types/activity"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"

type FilterStatus = "all" | AssignmentStatus | "overdue"

export function MemberActivityDashboardPage() {
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all")
  const [declineConfirmId, setDeclineConfirmId] = useState<string | null>(null)

  const { data: assignments, isLoading, error, refetch } = useMemberAssignments()
  const acceptMutation = useAcceptAssignment()
  const declineMutation = useDeclineAssignment()

  if (isLoading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="h-24" />
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>Failed to load assignments. Please try again.</AlertDescription>
      </Alert>
    )
  }

  const stats = {
    total: assignments?.length || 0,
    assigned: assignments?.filter((a: MemberAssignmentListItem) => a.status === "ASSIGNED").length || 0,
    inProgress: assignments?.filter((a: MemberAssignmentListItem) => a.status === "IN_PROGRESS").length || 0,
    verified: assignments?.filter((a: MemberAssignmentListItem) => a.status === "VERIFIED").length || 0,
    overdue: assignments?.filter((a: MemberAssignmentListItem) => isAssignmentOverdue(a)).length || 0,
  }

  const filteredAssignments = (assignments || []).filter((assignment: MemberAssignmentListItem) => {
    if (filterStatus === "all") return true
    if (filterStatus === "overdue") return isAssignmentOverdue(assignment)
    return assignment.status === filterStatus
  })

  const handleAccept = async (assignmentId: string) => {
    try {
      await acceptMutation.mutateAsync(assignmentId)
      await refetch()
    } catch (error) {
      logger.error("Failed to accept assignment:", error)
    }
  }

  const handleDeclineConfirm = async () => {
    if (!declineConfirmId) return
    try {
      await declineMutation.mutateAsync(declineConfirmId)
      setDeclineConfirmId(null)
      await refetch()
    } catch (error) {
      logger.error("Failed to decline assignment:", error)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Assignments</h1>
        <p className="text-gray-600 mt-1">View and manage your volunteer assignments</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
              <p className="text-sm text-gray-600 mt-1">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.assigned}</div>
              <p className="text-sm text-gray-600 mt-1">Assigned</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.inProgress}</div>
              <p className="text-sm text-gray-600 mt-1">In Progress</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.verified}</div>
              <p className="text-sm text-gray-600 mt-1">Verified</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.overdue}</div>
              <p className="text-sm text-gray-600 mt-1">Overdue</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-2">
            {(["all", "ASSIGNED", "IN_PROGRESS", "UNDER_REVIEW", "VERIFIED", "NEEDS_CHANGES", "overdue"] as const).map((status) => (
              <Button
                key={status}
                variant={filterStatus === status ? "default" : "outline"}
                onClick={() => setFilterStatus(status)}
              >
                {status === "overdue" ? "🔴 Overdue" : status === "all" ? "All" : getAssignmentStatusLabel(status)}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {filteredAssignments.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <p className="text-gray-600">
                {filterStatus === "all" ? "No assignments yet." : `No ${filterStatus} assignments.`}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredAssignments.map((assignment: MemberAssignmentListItem) => (
            <Card key={assignment.assignment_id}>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-gray-900 break-words">
                        {assignment.title}
                      </h3>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Badge className={getAssignmentStatusColor(assignment.status)}>
                          {getAssignmentStatusLabel(assignment.status)}
                        </Badge>
                        {assignment.priority && (
                          <Badge variant="outline" className="capitalize">
                            {assignment.priority.toLowerCase()}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {assignment.due_time && (
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600 font-medium">Due Date</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={isAssignmentOverdue(assignment) ? "text-red-600 font-semibold" : "text-gray-900"}>
                            {formatActivityDate(assignment.due_time)}
                          </span>
                          {isAssignmentOverdue(assignment) && <AlertTriangle className="h-4 w-4 text-red-600" />}
                          {isAssignmentDueSoon(assignment) && !isAssignmentOverdue(assignment) && (
                            <Clock className="h-4 w-4 text-yellow-600" />
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {isAssignmentOverdue(assignment) && assignment.status !== "VERIFIED" && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>This assignment is overdue. Please complete it as soon as possible.</AlertDescription>
                    </Alert>
                  )}

                  {isAssignmentDueSoon(assignment) && !isAssignmentOverdue(assignment) && assignment.status !== "VERIFIED" && (
                    <Alert>
                      <Clock className="h-4 w-4" />
                      <AlertDescription>This assignment is due soon. Please plan to complete it soon.</AlertDescription>
                    </Alert>
                  )}

                  {assignment.status === "ASSIGNED" && (
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={() => handleAccept(assignment.assignment_id)}
                        disabled={acceptMutation.isPending}
                        className="flex-1 gap-2"
                      >
                        {acceptMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                        <CheckCircle className="h-4 w-4" />
                        Accept
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setDeclineConfirmId(assignment.assignment_id)}
                        className="flex-1 gap-2 text-red-600 hover:text-red-700"
                      >
                        <XCircle className="h-4 w-4" />
                        Decline
                      </Button>
                    </div>
                  )}

                  {assignment.status === "IN_PROGRESS" && (
                    <div className="text-sm text-green-700 bg-green-50 p-3 rounded border border-green-200">
                      ✓ Assignment in progress
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {declineConfirmId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Decline Assignment?</CardTitle>
              <p className="text-sm text-gray-600 mt-2">
                Are you sure you want to decline this assignment? This action cannot be undone.
              </p>
            </CardHeader>
            <CardContent className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDeclineConfirmId(null)}>
                Keep Assignment
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700"
                onClick={handleDeclineConfirm}
                disabled={declineMutation.isPending}
              >
                {declineMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Decline
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
