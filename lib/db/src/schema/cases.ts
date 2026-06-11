import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { membersTable } from "./members";
import { employersTable } from "./employers";
import { policiesTable } from "./policies";

export const casesTable = pgTable("cases", {
  id: serial("id").primaryKey(),
  caseNumber: text("case_number").notNull().unique(),
  memberId: integer("member_id").notNull().references(() => membersTable.id),
  employerId: integer("employer_id").notNull().references(() => employersTable.id),
  policyId: integer("policy_id").notNull().references(() => policiesTable.id),
  conditionType: text("condition_type").notNull(),
  diagnosis: text("diagnosis"),
  status: text("status").notNull().default("Active"),
  priority: text("priority").notNull().default("Medium"),
  openedDate: text("opened_date").notNull(),
  closedDate: text("closed_date"),
  specificDeductible: numeric("specific_deductible", { precision: 12, scale: 2 }).notNull(),
  currentAccumulation: numeric("current_accumulation", { precision: 12, scale: 2 }).notNull().default("0"),
  estimatedMaxExposure: numeric("estimated_max_exposure", { precision: 12, scale: 2 }).notNull(),
  assignedCoordinator: text("assigned_coordinator").notNull(),
  filingDeadline: text("filing_deadline"),
  nextActionDate: text("next_action_date"),
  nextAction: text("next_action"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCaseSchema = createInsertSchema(casesTable).omit({ id: true, createdAt: true, caseNumber: true });
export type InsertCase = z.infer<typeof insertCaseSchema>;
export type Case = typeof casesTable.$inferSelect;
