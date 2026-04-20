"use client"

import { useId, useState, type DragEvent } from "react"
import { Menu } from "@base-ui/react/menu"
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Columns2,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { mergeClassNames } from "@/lib/utils"
import { ASSIGNEE_IDS, UNASSIGNED_ID, type AssigneeId } from "@/lib/assignee-ids"

import {
  KANBAN_TASK_DRAG_MIME,
  type KanbanTask,
  type TaskPriority,
  type TaskStatus,
} from "./types"
import { useTeamAssignees } from "./team-assignees-context"

const priorityLabels: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
}

function priorityVariant(
  priority: TaskPriority
): "default" | "secondary" | "destructive" | "outline" {
  if (priority === "high") return "destructive"
  if (priority === "medium") return "secondary"
  return "outline"
}

function nameInitials(name: string): string {
  const trimmed = name.trim()
  if (!trimmed || trimmed === "Unassigned") {
    return "?"
  }
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const menuItemClassName = mergeClassNames(
  "flex w-full cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none",
  "data-highlighted:bg-muted data-highlighted:text-foreground"
)

const menuPopupClassName = mergeClassNames(
  "min-w-36 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none",
  "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
  "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
)

type TaskCardProps = {
  task: KanbanTask
  onEdit?: (task: KanbanTask) => void
  onDelete?: () => void
  onMoveTaskLeft?: () => void
  onMoveTaskRight?: () => void
  moveToColumnOptions?: { status: TaskStatus; title: string }[]
  onMoveTaskToStatus?: (status: TaskStatus) => void
}

export function TaskCard({
  task,
  onEdit,
  onDelete,
  onMoveTaskLeft,
  onMoveTaskRight,
  moveToColumnOptions = [],
  onMoveTaskToStatus,
}: TaskCardProps) {
  const assigneeSelectId = useId()
  const { getMember } = useTeamAssignees()
  const [assigneeId, setAssigneeId] = useState<AssigneeId>(task.assigneeId)
  const display = getMember(assigneeId)

  const isUnassigned = assigneeId === UNASSIGNED_ID

  const showMoveToSubmenu =
    moveToColumnOptions.length > 0 && Boolean(onMoveTaskToStatus)

  const showHeaderActions =
    Boolean(onEdit) ||
    Boolean(onDelete) ||
    Boolean(onMoveTaskLeft) ||
    Boolean(onMoveTaskRight) ||
    showMoveToSubmenu

  function handleCardDragStart(event: DragEvent<HTMLDivElement>) {
    const target = event.target
    const element =
      target instanceof Element
        ? target
        : target instanceof Node
          ? target.parentElement
          : null
    if (
      element?.closest("[data-task-card-no-drag]") ||
      element?.closest("select")
    ) {
      event.preventDefault()
      return
    }
    event.dataTransfer.setData(KANBAN_TASK_DRAG_MIME, task.id)
    event.dataTransfer.setData("text/plain", task.id)
    event.dataTransfer.effectAllowed = "move"
  }

  return (
    <Card
      size="sm"
      draggable
      onDragStart={handleCardDragStart}
      title="Drag to reorder or move to another column"
      className={mergeClassNames(
        "cursor-default gap-0 border-0 py-0 shadow-sm ring-1 ring-border/50 transition-[box-shadow,ring-color,cursor] hover:cursor-move hover:shadow-md hover:ring-border/70 active:cursor-grabbing"
      )}
    >
      <div className="flex items-center gap-2 border-b border-border/60 bg-muted/40 px-2 py-2.5 sm:gap-3 sm:px-3">
        <Avatar
          size="sm"
          className={mergeClassNames(
            "ring-1 ring-border/60 ring-offset-1 ring-offset-muted/40",
            isUnassigned && "opacity-90"
          )}
        >
          {display.thumbnailUrl ? (
            <AvatarImage
              src={display.thumbnailUrl}
              alt={display.name}
              className="object-cover"
            />
          ) : null}
          <AvatarFallback
            className={mergeClassNames(
              "text-[0.625rem] font-semibold tracking-tight",
              isUnassigned && "bg-muted text-muted-foreground"
            )}
          >
            {nameInitials(display.name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          <div className="relative min-w-0 flex-1">
            <select
              id={assigneeSelectId}
              draggable={false}
              value={assigneeId}
              onChange={(event) =>
                setAssigneeId(event.target.value as AssigneeId)
              }
              aria-label={`Assigned: ${display.name}`}
              className={mergeClassNames(
                "h-8 w-full min-w-0 cursor-pointer appearance-none rounded-lg border border-border/80 bg-background pl-2.5 pr-8 text-sm font-medium text-foreground shadow-xs outline-none transition-[color,box-shadow,background-color,border-color]",
                "hover:border-border hover:bg-background",
                "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/45",
                "disabled:pointer-events-none disabled:opacity-50"
              )}
            >
              {ASSIGNEE_IDS.map((id) => (
                <option key={id} value={id}>
                  {getMember(id).name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
          </div>
          {showHeaderActions ? (
            <Menu.Root modal={false}>
              <Menu.Trigger
                type="button"
                draggable={false}
                data-task-card-no-drag=""
                className={mergeClassNames(
                  buttonVariants({ variant: "ghost", size: "icon-xs" }),
                  "shrink-0 text-muted-foreground hover:text-foreground"
                )}
                aria-label="Task actions"
              >
                <MoreHorizontal className="size-4" aria-hidden />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner
                  sideOffset={6}
                  align="end"
                  className="z-50 outline-none"
                >
                  <Menu.Popup className={menuPopupClassName}>
                    {onEdit ? (
                      <Menu.Item
                        className={menuItemClassName}
                        onClick={() => onEdit(task)}
                      >
                        <Pencil className="size-4 shrink-0 opacity-70" aria-hidden />
                        Edit
                      </Menu.Item>
                    ) : null}
                    {onDelete ? (
                      <Menu.Item
                        className={mergeClassNames(
                          menuItemClassName,
                          "text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive"
                        )}
                        onClick={() => onDelete()}
                      >
                        <Trash2 className="size-4 shrink-0 opacity-70" aria-hidden />
                        Delete
                      </Menu.Item>
                    ) : null}

                    <hr className="my-1 w-full border-border/60" />
                    {onMoveTaskLeft ? (
                      <Menu.Item
                        className={menuItemClassName}
                        onClick={onMoveTaskLeft}
                      >
                        <ArrowLeft className="size-4 shrink-0 opacity-70" aria-hidden />
                        Move left
                      </Menu.Item>
                    ) : null}
                    {onMoveTaskRight ? (
                      <Menu.Item
                        className={menuItemClassName}
                        onClick={onMoveTaskRight}
                      >
                        <ArrowRight className="size-4 shrink-0 opacity-70" aria-hidden />
                        Move right
                      </Menu.Item>
                    ) : null}
                    {showMoveToSubmenu ? (
                      <Menu.SubmenuRoot>
                        <Menu.SubmenuTrigger
                          openOnHover
                          delay={0}
                          className={mergeClassNames(
                            menuItemClassName,
                            "justify-between gap-1 pr-1.5"
                          )}
                          label="Move to"
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-2">
                            <Columns2
                              className="size-4 shrink-0 opacity-70"
                              aria-hidden
                            />
                            <span className="truncate">Move to</span>
                          </span>
                          <ChevronRight
                            className="size-4 shrink-0 opacity-70"
                            aria-hidden
                          />
                        </Menu.SubmenuTrigger>
                        <Menu.Portal>
                          <Menu.Positioner
                            side="inline-end"
                            align="start"
                            sideOffset={4}
                            className="z-[60] outline-none"
                          >
                            <Menu.Popup className={menuPopupClassName}>
                              {moveToColumnOptions.map((col) => (
                                <Menu.Item
                                  key={col.status}
                                  className={mergeClassNames(
                                    menuItemClassName,
                                    "min-w-[10rem] max-w-[min(18rem,calc(100vw-2rem))]"
                                  )}
                                  onClick={() =>
                                    onMoveTaskToStatus?.(col.status)
                                  }
                                >
                                  <span className="truncate">{col.title}</span>
                                </Menu.Item>
                              ))}
                            </Menu.Popup>
                          </Menu.Positioner>
                        </Menu.Portal>
                      </Menu.SubmenuRoot>
                    ) : null}

                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          ) : null}
        </div>
      </div>
      <CardHeader className="gap-2 rounded-t-none px-3 pb-3 pt-3">
        <CardTitle className="pr-1 text-pretty leading-snug">
          {task.title}
        </CardTitle>
        {task.priority ? (
          <CardAction className="flex flex-wrap items-center justify-end gap-1.5">
            <Badge
              variant={priorityVariant(task.priority)}
              className="font-medium"
            >
              {priorityLabels[task.priority]}
            </Badge>
          </CardAction>
        ) : null}
        <CardDescription className="line-clamp-3 text-pretty leading-relaxed">
          {task.description}
        </CardDescription>
      </CardHeader>
    </Card>
  )
}
