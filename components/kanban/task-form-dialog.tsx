"use client"

import { useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { PersistTaskResult } from "@/app/actions/task-actions"

import type { KanbanTask } from "./types"
import {
  createTaskFormSchema,
  getDefaultTaskFormValues,
  taskFormValuesToTaskFields,
  taskToFormValues,
  type TaskFormValues,
} from "./task-form-schema"
import { useTeamAssignees } from "./team-assignees-context"

const priorityFormLabels: Record<
  Exclude<TaskFormValues["priority"], never>,
  string
> = {
  none: "None",
  low: "Low",
  medium: "Medium",
  high: "High",
}

type BoardColumnOption = { status: string; title: string }

type TaskFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: "create" | "edit"
  task: KanbanTask | null
  boardColumns: BoardColumnOption[]
  defaultStatus: string
  onSave: (task: KanbanTask) => PersistTaskResult | Promise<PersistTaskResult>
}

export function TaskFormDialog({
  open,
  onOpenChange,
  mode,
  task,
  boardColumns,
  defaultStatus,
  onSave,
}: TaskFormDialogProps) {
  const { assigneeSelectOrder, getMember } = useTeamAssignees()
  const assigneeSelectItems = useMemo(
    () =>
      Object.fromEntries(
        assigneeSelectOrder.map((id) => [id, getMember(id).name])
      ),
    [assigneeSelectOrder, getMember]
  )
  const columnSlugs = useMemo(
    () => boardColumns.map((column) => column.status),
    [boardColumns]
  )
  const taskFormSchema = useMemo(
    () => createTaskFormSchema(columnSlugs),
    [columnSlugs]
  )
  const statusSelectItems = useMemo(
    () =>
      Object.fromEntries(
        boardColumns.map((column) => [column.status, column.title])
      ),
    [boardColumns]
  )
  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: getDefaultTaskFormValues(defaultStatus),
  })

  useEffect(() => {
    if (!open) {
      return
    }
    if (mode === "edit" && task) {
      form.reset(taskToFormValues(task))
    } else {
      form.reset(getDefaultTaskFormValues(defaultStatus))
    }
  }, [open, mode, task, defaultStatus, form])

  async function handleSubmit(values: TaskFormValues) {
    form.clearErrors("root")
    const fields = taskFormValuesToTaskFields(values)
    const id = mode === "edit" && task ? task.id : crypto.randomUUID()
    const result = await onSave({ id, ...fields })
    if (!result.ok) {
      form.setError("root", { message: result.message })
      return
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="flex max-h-[min(90vh,40rem)] min-w-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <DialogHeader className="shrink-0 border-b border-border/60 px-4 py-4">
          <DialogTitle>
            {mode === "edit" ? "Edit task" : "Create task"}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? "Update the task details below."
              : "Add a new task to the board."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex min-h-0 min-w-0 flex-1 flex-col"
          >
            <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              <div className="grid gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Task title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="What needs to be done?"
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="assigneeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assignee</FormLabel>
                    <Select
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                      items={assigneeSelectItems}
                    >
                      <FormControl>
                        <SelectTrigger
                          className="w-full min-w-0"
                          onBlur={field.onBlur}
                        >
                          <SelectValue placeholder="Choose assignee" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {assigneeSelectOrder.map((id) => (
                          <SelectItem key={id} value={id}>
                            {getMember(id).name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                      items={statusSelectItems}
                    >
                      <FormControl>
                        <SelectTrigger
                          className="w-full min-w-0"
                          onBlur={field.onBlur}
                        >
                          <SelectValue placeholder="Choose status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {boardColumns.map((column) => (
                          <SelectItem key={column.status} value={column.status}>
                            {column.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                      items={{
                        none: priorityFormLabels.none,
                        low: priorityFormLabels.low,
                        medium: priorityFormLabels.medium,
                        high: priorityFormLabels.high,
                      }}
                    >
                      <FormControl>
                        <SelectTrigger
                          className="w-full min-w-0"
                          onBlur={field.onBlur}
                        >
                          <SelectValue placeholder="Choose priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(
                          [
                            "none",
                            "low",
                            "medium",
                            "high",
                          ] as const satisfies readonly TaskFormValues["priority"][]
                        ).map((value) => (
                          <SelectItem key={value} value={value}>
                            {priorityFormLabels[value]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              </div>
            </div>
            {form.formState.errors.root?.message ? (
              <p
                className="shrink-0 px-4 pb-2 text-sm text-destructive"
                role="alert"
              >
                {form.formState.errors.root.message}
              </p>
            ) : null}
            <DialogFooter className="mx-0 mb-0 shrink-0 border-t border-border/60 bg-muted/40 px-4 py-4 sm:justify-end">
              <DialogClose render={<Button variant="outline" type="button" />}>
                Cancel
              </DialogClose>
              <Button type="submit">
                {mode === "edit" ? "Save changes" : "Create task"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
