import { randomUUID } from "node:crypto"

import { asc, desc, eq } from "drizzle-orm"

import type { KanbanTask, TaskStatus } from "@/components/kanban/types"
import { boardColumns, tasks } from "@/db/schema"

import { db } from "./db"

function rowToTask(
  row: typeof tasks.$inferSelect,
  statusSlug: string
): KanbanTask {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    assigneeId: row.assigneeId as KanbanTask["assigneeId"],
    status: statusSlug,
    boardPosition: row.boardPosition,
    ...(row.priority ? { priority: row.priority } : {}),
  }
}

export type BoardColumnForKanban = {
  status: TaskStatus
  title: string
}

export async function listBoardColumns(): Promise<BoardColumnForKanban[]> {
  const rows = await db
    .select({
      slug: boardColumns.slug,
      title: boardColumns.title,
    })
    .from(boardColumns)
    .orderBy(asc(boardColumns.position))

  return rows.map((row) => ({ status: row.slug, title: row.title }))
}

export async function createBoardColumn(
  title: string
): Promise<BoardColumnForKanban> {
  const trimmed = title.trim()
  if (!trimmed) {
    throw new Error("Title is required.")
  }
  const storedTitle = trimmed.length > 100 ? trimmed.slice(0, 100) : trimmed
  const [last] = await db
    .select({ position: boardColumns.position })
    .from(boardColumns)
    .orderBy(desc(boardColumns.position))
    .limit(1)
  const position = (last?.position ?? -1) + 1
  let lastError: unknown
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = randomUUID().replace(/-/g, "")
    try {
      await db.insert(boardColumns).values({
        slug,
        title: storedTitle,
        position,
      })
      return { status: slug, title: storedTitle }
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Could not create board column.")
}

export async function listTasks(): Promise<KanbanTask[]> {
  const rows = await db
    .select({
      task: tasks,
      slug: boardColumns.slug,
    })
    .from(tasks)
    .innerJoin(boardColumns, eq(tasks.columnId, boardColumns.id))
    .orderBy(
      asc(boardColumns.position),
      asc(tasks.boardPosition),
      asc(tasks.createdAt)
    )

  return rows.map((row) => rowToTask(row.task, row.slug))
}

export async function upsertTask(task: KanbanTask): Promise<void> {
  const [column] = await db
    .select({ id: boardColumns.id })
    .from(boardColumns)
    .where(eq(boardColumns.slug, task.status))
    .limit(1)

  if (!column) {
    throw new Error(`No board column found for status slug: ${task.status}`)
  }

  const [existing] = await db
    .select({
      boardPosition: tasks.boardPosition,
      columnId: tasks.columnId,
    })
    .from(tasks)
    .where(eq(tasks.id, task.id))
    .limit(1)

  let boardPosition = task.boardPosition
  if (boardPosition === undefined) {
    if (existing) {
      if (existing.columnId === column.id) {
        boardPosition = existing.boardPosition
      } else {
        const siblings = await db
          .select({ boardPosition: tasks.boardPosition })
          .from(tasks)
          .where(eq(tasks.columnId, column.id))
        boardPosition =
          siblings.length === 0
            ? 0
            : Math.max(...siblings.map((row) => row.boardPosition)) + 1
      }
    } else {
      const siblings = await db
        .select({ boardPosition: tasks.boardPosition })
        .from(tasks)
        .where(eq(tasks.columnId, column.id))
      boardPosition =
        siblings.length === 0
          ? 0
          : Math.max(...siblings.map((row) => row.boardPosition)) + 1
    }
  }

  await db
    .insert(tasks)
    .values({
      id: task.id,
      title: task.title,
      description: task.description,
      assigneeId: task.assigneeId,
      columnId: column.id,
      boardPosition,
      priority: task.priority ?? null,
    })
    .onConflictDoUpdate({
      target: tasks.id,
      set: {
        title: task.title,
        description: task.description,
        assigneeId: task.assigneeId,
        columnId: column.id,
        boardPosition,
        priority: task.priority ?? null,
      },
    })
}

export async function reorderTasksInColumn(
  status: TaskStatus,
  orderedIds: string[]
): Promise<void> {
  const [column] = await db
    .select({ id: boardColumns.id })
    .from(boardColumns)
    .where(eq(boardColumns.slug, status))
    .limit(1)

  if (!column) {
    throw new Error(`No board column found for status slug: ${status}`)
  }

  const rows = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(eq(tasks.columnId, column.id))
    .orderBy(asc(tasks.boardPosition), asc(tasks.createdAt))

  const existingIds = rows.map((row) => row.id)
  if (existingIds.length !== orderedIds.length) {
    throw new Error("Column task count mismatch for reorder.")
  }
  const existingSet = new Set(existingIds)
  for (const id of orderedIds) {
    if (!existingSet.has(id)) {
      throw new Error("Column task order references a task that is not in this column.")
    }
  }
  if (new Set(orderedIds).size !== orderedIds.length) {
    throw new Error("Duplicate task id in column order.")
  }

  await db.transaction(async (tx) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await tx
        .update(tasks)
        .set({ boardPosition: i })
        .where(eq(tasks.id, orderedIds[i]))
    }
  })
}

export async function deleteTaskById(taskId: string): Promise<void> {
  await db.delete(tasks).where(eq(tasks.id, taskId))
}

export async function updateBoardColumnTitle(
  slug: string,
  title: string
): Promise<void> {
  const trimmed = title.trim()
  if (!trimmed) {
    throw new Error("Title is required.")
  }
  const storedTitle = trimmed.length > 100 ? trimmed.slice(0, 100) : trimmed
  const updated = await db
    .update(boardColumns)
    .set({ title: storedTitle })
    .where(eq(boardColumns.slug, slug))
    .returning({ id: boardColumns.id })

  if (updated.length === 0) {
    throw new Error("No board column found for slug.")
  }
}

export async function deleteBoardColumn(slug: string): Promise<void> {
  await db.transaction(async (tx) => {
    const columnsInBoard = await tx
      .select({ id: boardColumns.id, slug: boardColumns.slug })
      .from(boardColumns)

    if (columnsInBoard.length <= 1) {
      throw new Error("Cannot delete the only board column.")
    }

    const source = columnsInBoard.find((row) => row.slug === slug)
    if (!source) {
      throw new Error("No board column found for slug.")
    }

    await tx.delete(tasks).where(eq(tasks.columnId, source.id))
    await tx.delete(boardColumns).where(eq(boardColumns.id, source.id))
  })
}
