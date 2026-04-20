import { useEffect, useRef, useState, type DragEvent } from "react"
import { Menu } from "@base-ui/react/menu"
import { MoreVertical, Pencil, Trash2 } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { mergeClassNames } from "@/lib/utils"

import {
  KANBAN_TASK_DRAG_MIME,
  type KanbanTask,
  type TaskStatus,
} from "./types"
import { TaskCard } from "./task-card"

const menuItemClassName = mergeClassNames(
  "flex w-full cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none",
  "data-highlighted:bg-muted data-highlighted:text-foreground"
)

const menuPopupClassName = mergeClassNames(
  "min-w-36 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none",
  "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
  "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
)

type CardDropIndicator = {
  taskId: string
  placement: "before" | "after"
}

type KanbanColumnProps = {
  status: TaskStatus
  title: string
  tasks: KanbanTask[]
  onAddTask: () => void
  onEditTask: (task: KanbanTask) => void
  onDeleteTask: (taskId: string) => void
  onMoveTask: (taskId: string, toStatus: TaskStatus) => void
  onDropOnTask: (
    columnStatus: TaskStatus,
    draggedTaskId: string,
    targetTask: KanbanTask,
    placement: "before" | "after"
  ) => void
  onEditColumn: () => void
  onDeleteColumn: () => void
  allowDeleteColumn: boolean
  columnSlugs: TaskStatus[]
  boardColumns: { status: TaskStatus; title: string }[]
}

export function KanbanColumn({
  status,
  title,
  tasks,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onMoveTask,
  onDropOnTask,
  onEditColumn,
  onDeleteColumn,
  allowDeleteColumn,
  columnSlugs,
  boardColumns,
}: KanbanColumnProps) {
  const columnIndex = columnSlugs.indexOf(status)
  const canMoveTaskLeft = columnIndex > 0
  const canMoveTaskRight =
    columnIndex !== -1 && columnIndex < columnSlugs.length - 1

  const [isDropActive, setIsDropActive] = useState(false)
  const [cardDropIndicator, setCardDropIndicator] =
    useState<CardDropIndicator | null>(null)
  const dragDepthRef = useRef(0)

  useEffect(() => {
    function clearCardIndicator() {
      setCardDropIndicator(null)
    }
    window.addEventListener("dragend", clearCardIndicator)
    return () => window.removeEventListener("dragend", clearCardIndicator)
  }, [])

  function handleDragEnter(event: DragEvent) {
    if (!event.dataTransfer.types.includes(KANBAN_TASK_DRAG_MIME)) {
      return
    }
    dragDepthRef.current += 1
    if (dragDepthRef.current === 1) {
      setIsDropActive(true)
    }
  }

  function handleDragLeave(event: DragEvent) {
    if (!event.dataTransfer.types.includes(KANBAN_TASK_DRAG_MIME)) {
      return
    }
    dragDepthRef.current -= 1
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0
      setIsDropActive(false)
    }
    const related = event.relatedTarget
    if (
      related instanceof Node &&
      event.currentTarget instanceof HTMLElement &&
      event.currentTarget.contains(related)
    ) {
      return
    }
    setCardDropIndicator(null)
  }

  function handleDragOver(event: DragEvent) {
    if (!event.dataTransfer.types.includes(KANBAN_TASK_DRAG_MIME)) {
      return
    }
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
  }

  function handleDrop(event: DragEvent) {
    dragDepthRef.current = 0
    setIsDropActive(false)
    setCardDropIndicator(null)
    const taskId =
      event.dataTransfer.getData(KANBAN_TASK_DRAG_MIME) ||
      event.dataTransfer.getData("text/plain")
    if (!taskId) {
      return
    }
    event.preventDefault()
    onMoveTask(taskId, status)
  }

  function handleTaskRowDragOver(event: DragEvent, targetTask: KanbanTask) {
    if (!event.dataTransfer.types.includes(KANBAN_TASK_DRAG_MIME)) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = "move"
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const placement =
      event.clientY < rect.top + rect.height / 2 ? "before" : "after"
    setCardDropIndicator({ taskId: targetTask.id, placement })
  }

  function handleTaskRowDragLeave(event: DragEvent) {
    const related = event.relatedTarget
    if (
      related instanceof Node &&
      event.currentTarget instanceof HTMLElement &&
      event.currentTarget.contains(related)
    ) {
      return
    }
    setCardDropIndicator(null)
  }

  function handleTaskRowDrop(
    event: DragEvent,
    targetTask: KanbanTask
  ) {
    dragDepthRef.current = 0
    setIsDropActive(false)
    const draggedId =
      event.dataTransfer.getData(KANBAN_TASK_DRAG_MIME) ||
      event.dataTransfer.getData("text/plain")
    if (!draggedId) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    setCardDropIndicator(null)
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const placement =
      event.clientY < rect.top + rect.height / 2 ? "before" : "after"
    onDropOnTask(status, draggedId, targetTask, placement)
  }

  return (
    <Card className="flex min-h-[18rem] flex-col gap-0 py-0 shadow-sm">
      <CardHeader className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/30 py-3">
        <h2 className="min-w-0 flex-1 font-heading text-sm font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        <div className="flex shrink-0 items-center gap-1">
          <Menu.Root modal={false}>
            <Menu.Trigger
              type="button"
              className={mergeClassNames(
                buttonVariants({ variant: "ghost", size: "icon-xs" }),
                "text-muted-foreground hover:text-foreground"
              )}
              aria-label="Column actions"
            >
              <MoreVertical className="size-4" aria-hidden />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner
                sideOffset={6}
                align="end"
                className="z-50 outline-none"
              >
                <Menu.Popup className={menuPopupClassName}>
                  <Menu.Item
                    className={menuItemClassName}
                    onClick={onEditColumn}
                  >
                    <Pencil className="size-4 shrink-0 opacity-70" aria-hidden />
                    Rename column
                  </Menu.Item>
                  {allowDeleteColumn ? (
                    <Menu.Item
                      className={mergeClassNames(
                        menuItemClassName,
                        "text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive"
                      )}
                      onClick={onDeleteColumn}
                    >
                      <Trash2 className="size-4 shrink-0 opacity-70" aria-hidden />
                      Delete column
                    </Menu.Item>
                  ) : null}
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </CardHeader>
      <CardContent
        className={mergeClassNames(
          "flex flex-1 flex-col gap-3 py-4 transition-[background-color,box-shadow]",
          isDropActive && "rounded-b-xl bg-muted/40 ring-2 ring-inset ring-primary/35"
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {tasks.map((task) => {
          const showBefore =
            cardDropIndicator?.taskId === task.id &&
            cardDropIndicator.placement === "before"
          const showAfter =
            cardDropIndicator?.taskId === task.id &&
            cardDropIndicator.placement === "after"
          return (
            <div
              key={task.id}
              className="rounded-xl"
              onDragOver={(event) => handleTaskRowDragOver(event, task)}
              onDragLeave={handleTaskRowDragLeave}
              onDrop={(event) => handleTaskRowDrop(event, task)}
            >
              {showBefore ? (
                <div
                  className="mb-2 h-0.5 rounded-full bg-primary"
                  aria-hidden
                />
              ) : null}
              <TaskCard
                task={task}
                onEdit={onEditTask}
                onDelete={() => onDeleteTask(task.id)}
                onMoveTaskLeft={
                  canMoveTaskLeft
                    ? () => {
                        void onMoveTask(task.id, columnSlugs[columnIndex - 1])
                      }
                    : undefined
                }
                onMoveTaskRight={
                  canMoveTaskRight
                    ? () => {
                        void onMoveTask(task.id, columnSlugs[columnIndex + 1])
                      }
                    : undefined
                }
                moveToColumnOptions={boardColumns.filter(
                  (col) => col.status !== task.status
                )}
                onMoveTaskToStatus={(toStatus) => {
                  void onMoveTask(task.id, toStatus)
                }}
              />
              {showAfter ? (
                <div
                  className="mt-2 h-0.5 rounded-full bg-primary"
                  aria-hidden
                />
              ) : null}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
