import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { employersTable } from "./employers";
import { carriersTable } from "./carriers";

export const policiesTable = pgTable("policies", {
  id: serial("id").primaryKey(),
  employerId: integer("employer_id").notNull().references(() => employersTable.id),
  carrierId: integer("carrier_id").notNull().references(() => carriersTable.id),
  policyNumber: text("policy_number").notNull(),
  specificDeductible: numeric("specific_deductible", { precision: 12, scale: 2 }).notNull(),
  aggregateDeductible: numeric("aggregate_deductible", { precision: 12, scale: 2 }).notNull(),
  contractBasis: text("contract_basis").notNull(),
  policyYear: integer("policy_year").notNull(),
  effectiveDate: text("effective_date").notNull(),
  terminationDate: text("termination_date").notNull(),
  status: text("status").notNull().default("active"),
  lasers: text("lasers"),
  exclusions: text("exclusions"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPolicySchema = createInsertSchema(policiesTable).omit({ id: true, createdAt: true });
export type InsertPolicy = z.infer<typeof insertPolicySchema>;
export type Policy = typeof policiesTable.$inferSelect;
