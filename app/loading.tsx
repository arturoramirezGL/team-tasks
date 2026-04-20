import { KanbanBoardSkeleton } from "@/components/kanban/kanban-board-skeleton"
import { ModeToggle } from "@/components/mode-toggle"

export default function Loading() {
  return (
    <div
      data-testid="page-root"
      className="relative flex min-h-full w-full flex-1 flex-col bg-background text-foreground"
    >
      <div className="absolute right-4 top-4 z-10">
        <ModeToggle />
      </div>
      <KanbanBoardSkeleton />
    </div>
  )
}
