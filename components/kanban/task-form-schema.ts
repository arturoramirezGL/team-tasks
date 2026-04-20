import { z } from "zod"

import { ASSIGNEE_IDS } from "@/lib/assignee-ids"

import type { KanbanTask, TaskPriority } from "./types"

const COLUMN_SLUG_MAX = 32

const baseTaskFormFields = {
  title: z
    .string()
    .trim()
    .min(1, { message: "Title is required" })
    .max(200, { message: "Title must be at most 200 characters" }),
  description: z
    .string()
    .trim()
    .max(2000, { message: "Description must be at most 2000 characters" }),
  assigneeId: z.enum(ASSIGNEE_IDS),
  priority: z.enum(["none", "low", "medium", "high"]),
}

export function createTaskFormSchema(columnSlugs: readonly string[]) {
  if (columnSlugs.length === 0) {
    throw new Error("At least one board column is required.")
  }
  const slugSet = new Set(columnSlugs)
  return z.object({
    ...baseTaskFormFields,
    status: z
      .string()
      .min(1)
      .max(COLUMN_SLUG_MAX)
      .refine((value) => slugSet.has(value), {
        message: "Pick a valid column.",
      }),
  })
}

export type TaskFormValues = z.infer<ReturnType<typeof createTaskFormSchema>>

export function getDefaultTaskFormValues(
  status: string
): TaskFormValues {
  return {
    title: "",
    description: "",
    assigneeId: "unassigned",
    status,
    priority: "none",
  }
}

export function taskFormValuesToTaskFields(
  values: TaskFormValues
): Omit<KanbanTask, "id"> {
  return {
    title: values.title,
    description: values.description,
    assigneeId: values.assigneeId,
    status: values.status,
    ...(values.priority !== "none"
      ? { priority: values.priority as TaskPriority }
      : {}),
  }
}

export function taskToFormValues(task: KanbanTask): TaskFormValues {
  return {
    title: task.title,
    description: task.description,
    assigneeId: task.assigneeId,
    status: task.status,
    priority: task.priority ?? "none",
  }
}
