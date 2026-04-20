"use client"

import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState, type FormEvent } from "react"

import {
  createBoardColumnAction,
  deleteBoardColumnAction,
  deleteTaskAction,
  persistTaskAction,
  reorderColumnTaskIdsAction,
  updateBoardColumnAction,
  type PersistTaskResult,
} from "@/app/actions/task-actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import type { KanbanTask, TaskStatus } from "./types"
import { KanbanColumn } from "./kanban-column"
import { TaskFormDialog } from "./task-form-dialog"
import { TeamAssigneesProvider } from "./team-assignees-context"

function boardPositionSortKey(task: KanbanTask): number {
  return task.boardPosition ?? 0
}

function groupTasksByColumn(
  allTasks: KanbanTask[],
  columnSlugs: string[]
): Record<string, KanbanTask[]> {
  const grouped: Record<string, KanbanTask[]> = {}
  for (const slug of columnSlugs) {
    grouped[slug] = []
  }
  const order = (a: KanbanTask, b: KanbanTask) =>
    boardPositionSortKey(a) - boardPositionSortKey(b)
  for (const task of allTasks) {
    const bucket = grouped[task.status]
    if (bucket) {
      bucket.push(task)
    }
  }
  for (const slug of columnSlugs) {
    grouped[slug].sort(order)
  }
  return grouped
}

function orderedIdsForColumn(
  allTasks: KanbanTask[],
  status: TaskStatus
): string[] {
  return allTasks
    .filter((t) => t.status === status)
    .sort((a, b) => boardPositionSortKey(a) - boardPositionSortKey(b))
    .map((t) => t.id)
}

function compressColumnBoardPositions(
  allTasks: KanbanTask[],
  status: TaskStatus
): KanbanTask[] {
  const inColumn = allTasks
    .filter((t) => t.status === status)
    .sort((a, b) => boardPositionSortKey(a) - boardPositionSortKey(b))
  const nextPositionById = new Map(
    inColumn.map((task, index) => [task.id, index])
  )
  return allTasks.map((t) =>
    t.status === status && nextPositionById.has(t.id)
      ? { ...t, boardPosition: nextPositionById.get(t.id)! }
      : t
  )
}

function nextAppendBoardPosition(
  allTasks: KanbanTask[],
  status: TaskStatus
): number {
  const inCol = allTasks.filter((t) => t.status === status)
  if (inCol.length === 0) {
    return 0
  }
  return Math.max(...inCol.map((t) => boardPositionSortKey(t))) + 1
}

function reorderTaskIdsInColumn(
  orderedIds: string[],
  draggedId: string,
  targetId: string,
  placement: "before" | "after"
): string[] {
  if (draggedId === targetId) {
    return orderedIds
  }
  const without = orderedIds.filter((id) => id !== draggedId)
  const targetIndex = without.indexOf(targetId)
  if (targetIndex < 0) {
    return orderedIds
  }
  const insertAt = placement === "before" ? targetIndex : targetIndex + 1
  const next = [...without]
  next.splice(insertAt, 0, draggedId)
  return next
}

function applyColumnOrderToTasks(
  allTasks: KanbanTask[],
  status: TaskStatus,
  orderedIds: string[]
): KanbanTask[] {
  const positionById = new Map(orderedIds.map((id, index) => [id, index]))
  return allTasks.map((t) =>
    t.status === status && positionById.has(t.id)
      ? { ...t, boardPosition: positionById.get(t.id)! }
      : t
  )
}

type KanbanBoardProps = {
  columns: { status: TaskStatus; title: string }[]
  initialTasks: KanbanTask[]
}

export function KanbanBoard({ columns, initialTasks }: KanbanBoardProps) {
  const router = useRouter()
  const [isSaving, setIsSaving] = useState(false)
  const [tasks, setTasks] = useState<KanbanTask[]>(initialTasks)

  useEffect(() => {
    setTasks(initialTasks)
  }, [initialTasks])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create")
  const [editingTask, setEditingTask] = useState<KanbanTask | null>(null)
  const [createDefaultStatus, setCreateDefaultStatus] = useState<TaskStatus>(
    () => columns[0]?.status ?? ""
  )
  const [addColumnOpen, setAddColumnOpen] = useState(false)
  const [newColumnTitle, setNewColumnTitle] = useState("")
  const [addColumnError, setAddColumnError] = useState<string | null>(null)
  const [editColumnSlug, setEditColumnSlug] = useState<string | null>(null)
  const [editColumnTitleInput, setEditColumnTitleInput] = useState("")
  const [editColumnError, setEditColumnError] = useState<string | null>(null)
  const [deleteColumnSlug, setDeleteColumnSlug] = useState<string | null>(null)
  const [deleteColumnPhase, setDeleteColumnPhase] = useState<1 | 2>(1)
  const [deleteColumnError, setDeleteColumnError] = useState<string | null>(
    null
  )

  const columnSlugs = useMemo(
    () => columns.map((column) => column.status),
    [columns]
  )
  const tasksByStatus = useMemo(
    () => groupTasksByColumn(tasks, columnSlugs),
    [tasks, columnSlugs]
  )

  const firstColumnStatus = columns[0]?.status
  const allowDeleteColumn = columns.length > 1

  const tasksInDeleteColumnCount =
    deleteColumnSlug === null
      ? 0
      : tasks.filter((task) => task.status === deleteColumnSlug).length

  useEffect(() => {
    if (firstColumnStatus && !columnSlugs.includes(createDefaultStatus)) {
      setCreateDefaultStatus(firstColumnStatus)
    }
  }, [firstColumnStatus, columnSlugs, createDefaultStatus])

  useEffect(() => {
    if (deleteColumnSlug === null) {
      return
    }
    setDeleteColumnPhase(1)
    setDeleteColumnError(null)
  }, [deleteColumnSlug])

  function openCreate(status: TaskStatus) {
    setDialogMode("create")
    setEditingTask(null)
    setCreateDefaultStatus(status)
    setDialogOpen(true)
  }

  useEffect(() => {
    if (!addColumnOpen) {
      return
    }
    setNewColumnTitle("")
    setAddColumnError(null)
  }, [addColumnOpen])

  async function handleCreateColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAddColumnError(null)
    setIsSaving(true)
    try {
      const result = await createBoardColumnAction({ title: newColumnTitle })
      if (!result.ok) {
        setAddColumnError(result.message)
        return
      }
      setAddColumnOpen(false)
      router.refresh()
    } finally {
      setIsSaving(false)
    }
  }

  async function handleUpdateColumnTitle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editColumnSlug === null) {
      return
    }
    setEditColumnError(null)
    setIsSaving(true)
    try {
      const result = await updateBoardColumnAction({
        slug: editColumnSlug,
        title: editColumnTitleInput,
      })
      if (!result.ok) {
        setEditColumnError(result.message)
        return
      }
      setEditColumnSlug(null)
      router.refresh()
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (deleteColumnSlug === null) {
      return
    }
    setDeleteColumnError(null)
    setIsSaving(true)
    try {
      const result = await deleteBoardColumnAction({
        slug: deleteColumnSlug,
      })
      if (!result.ok) {
        setDeleteColumnError(result.message)
        return
      }
      setDeleteColumnSlug(null)
      router.refresh()
    } finally {
      setIsSaving(false)
    }
  }

  function openEdit(task: KanbanTask) {
    setDialogMode("edit")
    setEditingTask(task)
    setDialogOpen(true)
  }

  async function handleSaveTask(
    task: KanbanTask
  ): Promise<PersistTaskResult> {
    const existing = tasks.find((item) => item.id === task.id)
    let boardPosition = task.boardPosition
    if (boardPosition === undefined) {
      if (existing && existing.status === task.status) {
        boardPosition = existing.boardPosition
      } else {
        boardPosition = nextAppendBoardPosition(
          tasks.filter((item) => item.id !== task.id),
          task.status
        )
      }
    }
    const toPersist: KanbanTask = { ...task, boardPosition }
    setIsSaving(true)
    try {
      const result = await persistTaskAction(toPersist)
      if (result.ok) {
        setTasks((prev) => {
          const index = prev.findIndex((item) => item.id === toPersist.id)
          if (index >= 0) {
            const next = [...prev]
            next[index] = toPersist
            return next
          }
          return [...prev, toPersist]
        })
        router.refresh()
      }
      return result
    } finally {
      setIsSaving(false)
    }
  }

  async function handleReorderInColumn(
    columnStatus: TaskStatus,
    draggedId: string,
    targetId: string,
    placement: "before" | "after"
  ) {
    const dragged = tasks.find((t) => t.id === draggedId)
    if (!dragged || dragged.status !== columnStatus) {
      return
    }
    if (draggedId === targetId) {
      return
    }
    const orderedIds = orderedIdsForColumn(tasks, columnStatus)
    const newIds = reorderTaskIdsInColumn(
      orderedIds,
      draggedId,
      targetId,
      placement
    )
    if (newIds.every((id, index) => id === orderedIds[index])) {
      return
    }
    const previousSnapshot = tasks
    const next = applyColumnOrderToTasks(tasks, columnStatus, newIds)
    setTasks(next)
    setIsSaving(true)
    try {
      const result = await reorderColumnTaskIdsAction({
        status: columnStatus,
        orderedIds: newIds,
      })
      if (!result.ok) {
        setTasks(previousSnapshot)
      } else {
        router.refresh()
      }
    } finally {
      setIsSaving(false)
    }
  }

  function handleDropOnTaskInColumn(
    columnStatus: TaskStatus,
    draggedTaskId: string,
    targetTask: KanbanTask,
    placement: "before" | "after"
  ) {
    const dragged = tasks.find((t) => t.id === draggedTaskId)
    if (!dragged) {
      return
    }
    if (dragged.status === columnStatus) {
      void handleReorderInColumn(
        columnStatus,
        draggedTaskId,
        targetTask.id,
        placement
      )
    } else {
      void handleMoveTask(draggedTaskId, columnStatus)
    }
  }

  async function handleMoveTask(taskId: string, toStatus: TaskStatus) {
    const current = tasks.find((item) => item.id === taskId)
    if (!current || current.status === toStatus) {
      return
    }
    const fromStatus = current.status
    const toOthers = tasks.filter(
      (item) => item.status === toStatus && item.id !== taskId
    )
    const appendPosition =
      toOthers.length === 0
        ? 0
        : Math.max(...toOthers.map((t) => boardPositionSortKey(t))) + 1
    const moved: KanbanTask = {
      ...current,
      status: toStatus,
      boardPosition: appendPosition,
    }

    const fromOrderedIds = orderedIdsForColumn(tasks, fromStatus).filter(
      (id) => id !== taskId
    )
    const toOrderedIds = [
      ...orderedIdsForColumn(tasks, toStatus).filter((id) => id !== taskId),
      taskId,
    ]

    const previousSnapshot = tasks
    let nextTasks = tasks.map((item) => (item.id === taskId ? moved : item))
    nextTasks = compressColumnBoardPositions(nextTasks, fromStatus)
    nextTasks = compressColumnBoardPositions(nextTasks, toStatus)

    setTasks(nextTasks)
    setIsSaving(true)
    try {
      const persistResult = await persistTaskAction(moved)
      if (!persistResult.ok) {
        setTasks(previousSnapshot)
        return
      }
      const fromReorder = await reorderColumnTaskIdsAction({
        status: fromStatus,
        orderedIds: fromOrderedIds,
      })
      if (!fromReorder.ok) {
        setTasks(previousSnapshot)
        return
      }
      const toReorder = await reorderColumnTaskIdsAction({
        status: toStatus,
        orderedIds: toOrderedIds,
      })
      if (!toReorder.ok) {
        setTasks(previousSnapshot)
        return
      }
      router.refresh()
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteTask(taskId: string) {
    const current = tasks.find((item) => item.id === taskId)
    if (!current) {
      return
    }
    const columnStatus = current.status
    if (editingTask?.id === taskId) {
      setDialogOpen(false)
      setEditingTask(null)
    }
    const previousSnapshot = tasks
    const nextWithout = tasks.filter((item) => item.id !== taskId)
    const nextCompressed = compressColumnBoardPositions(
      nextWithout,
      columnStatus
    )
    setTasks(nextCompressed)
    setIsSaving(true)
    try {
      const deleteResult = await deleteTaskAction({ id: taskId })
      if (!deleteResult.ok) {
        setTasks(previousSnapshot)
        return
      }
      const orderedIds = orderedIdsForColumn(nextCompressed, columnStatus)
      const reorderResult = await reorderColumnTaskIdsAction({
        status: columnStatus,
        orderedIds,
      })
      if (!reorderResult.ok) {
        router.refresh()
        return
      }
      router.refresh()
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <TeamAssigneesProvider>
      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Team tasks
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              Track work across your board columns without leaving this page.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 self-start sm:flex-row sm:self-auto">
            <Button
              type="button"
              disabled={isSaving || !firstColumnStatus}
              onClick={() => {
                if (firstColumnStatus) {
                  openCreate(firstColumnStatus)
                }
              }}
            >
              New task
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setAddColumnOpen(true)}
            >
              Add column
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-flow-col lg:auto-cols-fr lg:items-start lg:gap-6">
          {columns.map((column) => (
            <KanbanColumn
              key={column.status}
              status={column.status}
              title={column.title}
              tasks={tasksByStatus[column.status]}
              columnSlugs={columnSlugs}
              boardColumns={columns}
              onAddTask={() => openCreate(column.status)}
              onEditTask={openEdit}
              onDeleteTask={handleDeleteTask}
              onMoveTask={handleMoveTask}
              onDropOnTask={handleDropOnTaskInColumn}
              onEditColumn={() => {
                setEditColumnSlug(column.status)
                setEditColumnTitleInput(column.title)
                setEditColumnError(null)
              }}
              onDeleteColumn={() => {
                setDeleteColumnSlug(column.status)
                setDeleteColumnError(null)
              }}
              allowDeleteColumn={allowDeleteColumn}
            />
          ))}
        </div>
        <Dialog open={addColumnOpen} onOpenChange={setAddColumnOpen}>
          <DialogContent showCloseButton className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add column</DialogTitle>
              <DialogDescription>
                Name the new column. Tasks can be moved into it from the board.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateColumn} className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="new-column-title">Title</Label>
                <Input
                  id="new-column-title"
                  name="title"
                  value={newColumnTitle}
                  onChange={(event) => setNewColumnTitle(event.target.value)}
                  placeholder="Column title"
                  maxLength={100}
                  autoFocus
                />
              </div>
              {addColumnError ? (
                <p className="text-sm text-destructive" role="alert">
                  {addColumnError}
                </p>
              ) : null}
              <DialogFooter className="gap-2 sm:gap-0">
                <DialogClose
                  render={<Button variant="outline" type="button" />}
                >
                  Cancel
                </DialogClose>
                <Button type="submit" disabled={isSaving}>
                  Add column
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <Dialog
          open={editColumnSlug !== null}
          onOpenChange={(open) => {
            if (!open) {
              setEditColumnSlug(null)
            }
          }}
        >
          <DialogContent showCloseButton className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Rename column</DialogTitle>
              <DialogDescription>
                Update the title shown on the board. Task data is unchanged.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdateColumnTitle} className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-column-title">Title</Label>
                <Input
                  id="edit-column-title"
                  name="title"
                  value={editColumnTitleInput}
                  onChange={(event) =>
                    setEditColumnTitleInput(event.target.value)
                  }
                  placeholder="Column title"
                  maxLength={100}
                  autoFocus
                />
              </div>
              {editColumnError ? (
                <p className="text-sm text-destructive" role="alert">
                  {editColumnError}
                </p>
              ) : null}
              <DialogFooter className="gap-2 sm:gap-0">
                <DialogClose
                  render={<Button variant="outline" type="button" />}
                >
                  Cancel
                </DialogClose>
                <Button type="submit" disabled={isSaving}>
                  Save
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <Dialog
          open={deleteColumnSlug !== null}
          onOpenChange={(open) => {
            if (!open) {
              setDeleteColumnSlug(null)
              setDeleteColumnPhase(1)
            }
          }}
        >
          <DialogContent showCloseButton className="sm:max-w-md">
            {tasksInDeleteColumnCount > 0 && deleteColumnPhase === 1 ? (
              <>
                <DialogHeader>
                  <DialogTitle>Delete column</DialogTitle>
                  <DialogDescription>
                    This column has {tasksInDeleteColumnCount} task
                    {tasksInDeleteColumnCount === 1 ? "" : "s"}. Deleting it
                    will permanently remove those tasks. Continue only if you
                    intend to delete them.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-0">
                  <DialogClose
                    render={<Button variant="outline" type="button" />}
                  >
                    Cancel
                  </DialogClose>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setDeleteColumnPhase(2)}
                  >
                    Continue
                  </Button>
                </DialogFooter>
              </>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle>
                    {tasksInDeleteColumnCount > 0
                      ? "Confirm deletion"
                      : "Delete column"}
                  </DialogTitle>
                  <DialogDescription>
                    {tasksInDeleteColumnCount > 0 ? (
                      <>
                        You are about to permanently delete{" "}
                        {tasksInDeleteColumnCount} task
                        {tasksInDeleteColumnCount === 1 ? "" : "s"} and remove
                        this column. This cannot be undone.
                      </>
                    ) : (
                      "This column has no tasks. It will be removed from the board."
                    )}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleDeleteColumn} className="grid gap-4 py-2">
                  {deleteColumnError ? (
                    <p className="text-sm text-destructive" role="alert">
                      {deleteColumnError}
                    </p>
                  ) : null}
                  <DialogFooter className="gap-2 sm:gap-0">
                    {tasksInDeleteColumnCount > 0 ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDeleteColumnPhase(1)}
                      >
                        Back
                      </Button>
                    ) : (
                      <DialogClose
                        render={<Button variant="outline" type="button" />}
                      >
                        Cancel
                      </DialogClose>
                    )}
                    <Button type="submit" variant="destructive" disabled={isSaving}>
                      {tasksInDeleteColumnCount > 0
                        ? "Delete column and tasks"
                        : "Delete column"}
                    </Button>
                  </DialogFooter>
                </form>
              </>
            )}
          </DialogContent>
        </Dialog>
        <TaskFormDialog
          key={[...columnSlugs].sort().join("|")}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          mode={dialogMode}
          task={editingTask}
          boardColumns={columns}
          defaultStatus={createDefaultStatus}
          onSave={handleSaveTask}
        />
      </div>
    </TeamAssigneesProvider>
  )
}
