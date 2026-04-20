"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import type { KanbanTask, TaskStatus } from "@/components/kanban/types"
import {
  createBoardColumn,
  deleteBoardColumn,
  deleteTaskById,
  reorderTasksInColumn,
  updateBoardColumnTitle,
  upsertTask,
} from "@/lib/task-repository"

const columnSlugSchema = z.string().min(1).max(32)

const reorderColumnTaskIdsSchema = z.object({
  status: columnSlugSchema,
  orderedIds: z.array(z.string().min(1).max(36)),
})

const createBoardColumnSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: "Title is required." })
    .max(100, { message: "Title must be at most 100 characters." }),
})

const deleteTaskSchema = z.object({
  id: z.string().min(1).max(36),
})

const updateBoardColumnSchema = z.object({
  slug: columnSlugSchema,
  title: z
    .string()
    .trim()
    .min(1, { message: "Title is required." })
    .max(100, { message: "Title must be at most 100 characters." }),
})

const deleteBoardColumnSchema = z.object({
  slug: columnSlugSchema,
})

export type PersistTaskResult =
  | { ok: true }
  | { ok: false; message: string }

function persistFailureMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.message.startsWith("No board column found")) {
      return error.message
    }
  }
  return "Could not save the task. Please try again."
}

function updateColumnFailureMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.message === "Title is required.") {
      return "Title is required."
    }
    if (error.message.startsWith("No board column found")) {
      return "That column no longer exists."
    }
  }
  return "Could not update the column. Please try again."
}

function deleteColumnFailureMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.message === "Cannot delete the only board column.") {
      return "The board must keep at least one column."
    }
    if (error.message.startsWith("No board column found")) {
      return "That column no longer exists."
    }
  }
  return "Could not delete the column. Please try again."
}

export async function persistTaskAction(
  task: KanbanTask
): Promise<PersistTaskResult> {
  try {
    await upsertTask(task)
  } catch (error) {
    return { ok: false, message: persistFailureMessage(error) }
  }
  revalidatePath("/")
  return { ok: true }
}

export async function reorderColumnTaskIdsAction(input: {
  status: TaskStatus
  orderedIds: string[]
}): Promise<PersistTaskResult> {
  const parsed = reorderColumnTaskIdsSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, message: "Invalid column order payload." }
  }
  try {
    await reorderTasksInColumn(parsed.data.status, parsed.data.orderedIds)
  } catch (error) {
    return { ok: false, message: persistFailureMessage(error) }
  }
  revalidatePath("/")
  return { ok: true }
}

export async function updateBoardColumnAction(input: {
  slug: string
  title: string
}): Promise<PersistTaskResult> {
  const parsed = updateBoardColumnSchema.safeParse(input)
  if (!parsed.success) {
    const first =
      parsed.error.flatten().fieldErrors.title?.[0] ??
      parsed.error.flatten().fieldErrors.slug?.[0]
    return { ok: false, message: first ?? "Invalid column data." }
  }
  try {
    await updateBoardColumnTitle(parsed.data.slug, parsed.data.title)
  } catch (error) {
    return { ok: false, message: updateColumnFailureMessage(error) }
  }
  revalidatePath("/")
  return { ok: true }
}

export async function deleteBoardColumnAction(input: {
  slug: string
}): Promise<PersistTaskResult> {
  const parsed = deleteBoardColumnSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, message: "Invalid column delete payload." }
  }
  try {
    await deleteBoardColumn(parsed.data.slug)
  } catch (error) {
    return { ok: false, message: deleteColumnFailureMessage(error) }
  }
  revalidatePath("/")
  return { ok: true }
}

export async function createBoardColumnAction(input: {
  title: string
}): Promise<PersistTaskResult> {
  const parsed = createBoardColumnSchema.safeParse(input)
  if (!parsed.success) {
    const first = parsed.error.flatten().fieldErrors.title?.[0]
    return { ok: false, message: first ?? "Invalid column title." }
  }
  try {
    await createBoardColumn(parsed.data.title)
  } catch {
    return { ok: false, message: "Could not add the column. Please try again." }
  }
  revalidatePath("/")
  return { ok: true }
}

export async function deleteTaskAction(input: {
  id: string
}): Promise<PersistTaskResult> {
  const parsed = deleteTaskSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, message: "Invalid task id." }
  }
  try {
    await deleteTaskById(parsed.data.id)
  } catch {
    return { ok: false, message: "Could not delete the task. Please try again." }
  }
  revalidatePath("/")
  return { ok: true }
}
