import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { casesTable } from "./cases";

export const tasksTable = pgTable("tasks", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id").references(() => casesTable.id),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").notNull().default("Medium"),
  status: text("status").notNull().default("Open"),
  dueDate: text("due_date").notNull(),
  assignedTo: text("assigned_to").notNull(),
  completedDate: text("completed_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTaskSchema = createInsertSchema(tasksTable).omit({ id: true, createdAt: true });
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasksTable.$inferSelect;
