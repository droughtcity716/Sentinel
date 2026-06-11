import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { membersTable } from "./members";
import { employersTable } from "./employers";
import { casesTable } from "./cases";

export const medicalClaimsTable = pgTable("medical_claims", {
  id: serial("id").primaryKey(),
  claimNumber: text("claim_number").notNull().unique(),
  memberId: integer("member_id").notNull().references(() => membersTable.id),
  employerId: integer("employer_id").notNull().references(() => employersTable.id),
  caseId: integer("case_id").references(() => casesTable.id),
  serviceDate: text("service_date").notNull(),
  paidDate: text("paid_date").notNull(),
  providerName: text("provider_name").notNull(),
  providerType: text("provider_type"),
  diagnosisCode: text("diagnosis_code").notNull(),
  cptCode: text("cpt_code").notNull(),
  drgCode: text("drg_code"),
  allowedAmount: numeric("allowed_amount", { precision: 12, scale: 2 }).notNull(),
  paidAmount: numeric("paid_amount", { precision: 12, scale: 2 }).notNull(),
  patientResponsibility: numeric("patient_responsibility", { precision: 12, scale: 2 }).notNull().default("0"),
  status: text("status").notNull().default("Paid"),
  claimType: text("claim_type").notNull().default("Medical"),
  placeOfService: text("place_of_service"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMedicalClaimSchema = createInsertSchema(medicalClaimsTable).omit({ id: true, createdAt: true, claimNumber: true });
export type InsertMedicalClaim = z.infer<typeof insertMedicalClaimSchema>;
export type MedicalClaim = typeof medicalClaimsTable.$inferSelect;
