import type { AssigneeId } from "@/lib/assignee-ids"

export const KANBAN_TASK_DRAG_MIME = "application/x-team-tasks-task-id"

export type TaskStatus = string

export type TaskPriority = "low" | "medium" | "high"

export type KanbanTask = {
  id: string
  title: string
  description: string
  assigneeId: AssigneeId
  status: TaskStatus
  boardPosition?: number
  priority?: TaskPriority
}
