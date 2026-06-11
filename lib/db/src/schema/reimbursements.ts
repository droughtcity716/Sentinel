import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { casesTable } from "./cases";
import { employersTable } from "./employers";
import { carriersTable } from "./carriers";

export const reimbursementsTable = pgTable("reimbursements", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id").notNull().references(() => casesTable.id),
  employerId: integer("employer_id").notNull().references(() => employersTable.id),
  carrierId: integer("carrier_id").notNull().references(() => carriersTable.id),
  expectedAmount: numeric("expected_amount", { precision: 12, scale: 2 }).notNull(),
  submittedAmount: numeric("submitted_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  receivedAmount: numeric("received_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  status: text("status").notNull().default("Expected"),
  submittedDate: text("submitted_date").notNull(),
  receivedDate: text("received_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReimbursementSchema = createInsertSchema(reimbursementsTable).omit({ id: true, createdAt: true });
export type InsertReimbursement = z.infer<typeof insertReimbursementSchema>;
export type Reimbursement = typeof reimbursementsTable.$inferSelect;
