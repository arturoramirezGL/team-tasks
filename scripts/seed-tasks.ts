import "dotenv/config"

import { count } from "drizzle-orm"

import { boardColumns, tasks } from "@/db/schema"
import { kanbanTasks } from "@/lib/kanban-data"
import { db } from "@/lib/db"

const defaultColumns = [
  { slug: "todo", title: "Todo", position: 0 },
  { slug: "inProgress", title: "In Progress", position: 1 },
  { slug: "done", title: "Done", position: 2 },
] as const

async function main() {
  const [taskCountRow] = await db.select({ value: count() }).from(tasks)
  if (Number(taskCountRow.value) > 0) {
    console.info(
      `Skipping seed: tasks table already has ${taskCountRow.value} row(s).`
    )
    return
  }

  const existingColumns = await db.select().from(boardColumns)
  let slugToColumnId = new Map(
    existingColumns.map((column) => [column.slug, column.id] as const)
  )

  if (existingColumns.length === 0) {
    const inserted = await db
      .insert(boardColumns)
      .values([...defaultColumns])
      .returning({ id: boardColumns.id, slug: boardColumns.slug })
    slugToColumnId = new Map(inserted.map((column) => [column.slug, column.id]))
    console.info(`Seeded ${inserted.length} board columns.`)
  }

  for (const task of kanbanTasks) {
    const columnId = slugToColumnId.get(task.status)
    if (!columnId) {
      throw new Error(`Missing column for status: ${task.status}`)
    }
    await db.insert(tasks).values({
      id: task.id,
      title: task.title,
      description: task.description,
      assigneeId: task.assigneeId,
      columnId,
      boardPosition: task.boardPosition ?? 0,
      priority: task.priority ?? null,
    })
  }
  console.info(`Seeded ${kanbanTasks.length} tasks.`)
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
