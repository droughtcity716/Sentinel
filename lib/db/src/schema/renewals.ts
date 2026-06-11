import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { employersTable } from "./employers";
import { policiesTable } from "./policies";

export const renewalsTable = pgTable("renewals", {
  id: serial("id").primaryKey(),
  employerId: integer("employer_id").notNull().references(() => employersTable.id),
  policyId: integer("policy_id").notNull().references(() => policiesTable.id),
  renewalDate: text("renewal_date").notNull(),
  riskLevel: text("risk_level").notNull().default("Medium"),
  currentDeductible: numeric("current_deductible", { precision: 12, scale: 2 }).notNull(),
  proposedDeductible: numeric("proposed_deductible", { precision: 12, scale: 2 }).notNull(),
  lossRatio: numeric("loss_ratio", { precision: 6, scale: 3 }).notNull(),
  activeLargeCases: integer("active_large_cases").notNull().default(0),
  projectedIncrease: numeric("projected_increase", { precision: 6, scale: 3 }).notNull().default("0"),
  status: text("status").notNull().default("Pending"),
  brokerName: text("broker_name"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRenewalSchema = createInsertSchema(renewalsTable).omit({ id: true, createdAt: true });
export type InsertRenewal = z.infer<typeof insertRenewalSchema>;
export type Renewal = typeof renewalsTable.$inferSelect;
