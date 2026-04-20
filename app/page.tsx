import { KanbanBoard } from "@/components/kanban/kanban-board"
import { ModeToggle } from "@/components/mode-toggle"
import { listBoardColumns, listTasks } from "@/lib/task-repository"

export const dynamic = "force-dynamic"

export default async function Home() {
  const [columns, initialTasks] = await Promise.all([
    listBoardColumns(),
    listTasks(),
  ])

  return (
    <div
      data-testid="page-root"
      className="relative flex min-h-full w-full flex-1 flex-col bg-background text-foreground"
    >
      <div className="absolute right-4 top-4 z-10">
        <ModeToggle />
      </div>
      <KanbanBoard columns={columns} initialTasks={initialTasks} />
    </div>
  )
}
