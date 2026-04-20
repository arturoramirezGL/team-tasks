import {
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

export const taskPriorityEnum = pgEnum("task_priority", [
  "low",
  "medium",
  "high",
])

export const boardColumns = pgTable("columns", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 32 }).notNull().unique(),
  title: varchar("title", { length: 100 }).notNull(),
  position: integer("position").notNull(),
})

export const tasks = pgTable("tasks", {
  id: varchar("id", { length: 36 }).primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  assigneeId: varchar("assignee_id", { length: 32 }).notNull(),
  columnId: uuid("column_id")
    .notNull()
    .references(() => boardColumns.id, { onDelete: "restrict" }),
  boardPosition: integer("board_position").notNull().default(0),
  priority: taskPriorityEnum("priority"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})
