import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { membersTable } from "./members";
import { employersTable } from "./employers";
import { casesTable } from "./cases";

export const pharmacyClaimsTable = pgTable("pharmacy_claims", {
  id: serial("id").primaryKey(),
  claimNumber: text("claim_number").notNull().unique(),
  memberId: integer("member_id").notNull().references(() => membersTable.id),
  employerId: integer("employer_id").notNull().references(() => employersTable.id),
  caseId: integer("case_id").references(() => casesTable.id),
  serviceDate: text("service_date").notNull(),
  paidDate: text("paid_date").notNull(),
  drugName: text("drug_name").notNull(),
  ndcCode: text("ndc_code").notNull(),
  allowedAmount: numeric("allowed_amount", { precision: 12, scale: 2 }).notNull(),
  paidAmount: numeric("paid_amount", { precision: 12, scale: 2 }).notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull(),
  daysSupply: integer("days_supply").notNull(),
  pharmacyName: text("pharmacy_name").notNull(),
  prescriberName: text("prescriber_name"),
  status: text("status").notNull().default("Paid"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPharmacyClaimSchema = createInsertSchema(pharmacyClaimsTable).omit({ id: true, createdAt: true, claimNumber: true });
export type InsertPharmacyClaim = z.infer<typeof insertPharmacyClaimSchema>;
export type PharmacyClaim = typeof pharmacyClaimsTable.$inferSelect;
