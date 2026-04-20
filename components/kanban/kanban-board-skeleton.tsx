import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

function TaskCardSkeleton() {
  return (
    <Card
      size="sm"
      className="gap-0 border-0 py-0 shadow-sm ring-1 ring-border/50"
    >
      <div className="flex items-center gap-3 border-b border-border/60 bg-muted/40 px-3 py-2.5">
        <Skeleton className="size-8 shrink-0 rounded-full ring-1 ring-border/60 ring-offset-1 ring-offset-muted/40" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Skeleton className="h-3 w-[4.5rem] max-sm:self-start sm:shrink-0" />
          <Skeleton className="h-8 w-full min-w-0 flex-1 rounded-lg" />
        </div>
      </div>
      <div className="space-y-2 px-3 pb-3 pt-3">
        <Skeleton className="h-4 w-4/5 max-w-[18rem]" />
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Skeleton className="h-6 w-11 rounded-md" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-[72%]" />
      </div>
    </Card>
  )
}

function KanbanColumnSkeleton({ taskPlaceholders }: { taskPlaceholders: number }) {
  return (
    <Card className="flex min-h-[18rem] flex-col gap-0 py-0 shadow-sm">
      <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-2 border-b border-border/80 bg-muted/30 py-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-6 w-[4.75rem] rounded-lg" />
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 py-4">
        {Array.from({ length: taskPlaceholders }, (_, index) => (
          <TaskCardSkeleton key={index} />
        ))}
      </CardContent>
    </Card>
  )
}

export function KanbanBoardSkeleton() {
  const columnTaskCounts = [2, 2, 1]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 sm:h-9 sm:w-56" />
          <Skeleton className="h-4 w-full max-w-xl" />
          <Skeleton className="h-4 w-full max-w-lg sm:hidden" />
        </div>
        <div className="flex shrink-0 flex-col gap-2 self-start sm:flex-row sm:self-auto">
          <Skeleton className="h-8 w-[6.5rem] rounded-lg" />
          <Skeleton className="h-8 w-[6.5rem] rounded-lg" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-flow-col lg:auto-cols-fr lg:items-start lg:gap-6">
        {columnTaskCounts.map((count, index) => (
          <KanbanColumnSkeleton key={index} taskPlaceholders={count} />
        ))}
      </div>
    </div>
  )
}
