import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import {
  db, casesTable, medicalClaimsTable, membersTable, employersTable,
  reimbursementsTable, carriersTable, renewalsTable
} from "@workspace/db";

const router: IRouter = Router();

router.get("/reports/monthly-large-claimants", async (req, res): Promise<void> => {
  const cases = await db
    .select()
    .from(casesTable)
    .leftJoin(membersTable, eq(casesTable.memberId, membersTable.id))
    .leftJoin(employersTable, eq(casesTable.employerId, employersTable.id))
    .where(eq(casesTable.status, "Active"));

  const totalPaid = cases.reduce((s, r) => s + Number(r.cases.currentAccumulation), 0);

  const claimants = cases.map(r => ({
    memberName: r.members ? `${r.members.firstName} ${r.members.lastName}` : "Unknown",
    employerName: r.employers?.name ?? "Unknown",
    conditionType: r.cases.conditionType,
    currentAccumulation: Number(r.cases.currentAccumulation),
    specificDeductible: Number(r.cases.specificDeductible),
    percentToDeductible: Number(r.cases.specificDeductible) > 0
      ? Math.min(100, (Number(r.cases.currentAccumulation) / Number(r.cases.specificDeductible)) * 100)
      : 0,
    status: r.cases.status,
  })).sort((a, b) => b.currentAccumulation - a.currentAccumulation);

  const now = new Date();
  res.json({
    month: now.toLocaleString("default", { month: "long" }),
    year: now.getFullYear(),
    totalClaimants: claimants.length,
    totalPaid,
    claimants,
  });
});

router.get("/reports/reimbursement-pipeline", async (_req, res): Promise<void> => {
  const reimbRows = await db
    .select()
    .from(reimbursementsTable)
    .leftJoin(carriersTable, eq(reimbursementsTable.carrierId, carriersTable.id));

  const totalExpected = reimbRows.reduce((s, r) => s + Number(r.reimbursements.expectedAmount), 0);
  const totalSubmitted = reimbRows.reduce((s, r) => s + Number(r.reimbursements.submittedAmount), 0);
  const totalReceived = reimbRows.reduce((s, r) => s + Number(r.reimbursements.receivedAmount), 0);
  const totalOutstanding = totalExpected - totalReceived;

  const byCarrier: Record<string, { caseCount: number; expected: number; submitted: number; received: number }> = {};
  for (const r of reimbRows) {
    const name = r.carriers?.name ?? "Unknown";
    if (!byCarrier[name]) byCarrier[name] = { caseCount: 0, expected: 0, submitted: 0, received: 0 };
    byCarrier[name].caseCount++;
    byCarrier[name].expected += Number(r.reimbursements.expectedAmount);
    byCarrier[name].submitted += Number(r.reimbursements.submittedAmount);
    byCarrier[name].received += Number(r.reimbursements.receivedAmount);
  }

  res.json({
    totalExpected,
    totalSubmitted,
    totalReceived,
    totalOutstanding,
    pipeline: Object.entries(byCarrier).map(([carrierName, v]) => ({
      carrierName,
      caseCount: v.caseCount,
      expectedAmount: v.expected,
      submittedAmount: v.submitted,
      receivedAmount: v.received,
      outstandingAmount: v.expected - v.received,
    })),
  });
});

router.get("/reports/renewal-planning", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(renewalsTable)
    .leftJoin(employersTable, eq(renewalsTable.employerId, employersTable.id))
    .orderBy(renewalsTable.renewalDate);

  const now = new Date();
  const next90 = new Date(now.getTime() + 90 * 86400000);
  const renewalsNext90 = rows.filter(r => {
    const d = new Date(r.renewals.renewalDate);
    return d >= now && d <= next90;
  }).length;

  const highRiskCount = rows.filter(r => r.renewals.riskLevel === "High").length;
  const avgLossRatio = rows.length > 0
    ? rows.reduce((s, r) => s + Number(r.renewals.lossRatio), 0) / rows.length
    : 0;

  res.json({
    renewalsNext90Days: renewalsNext90,
    highRiskCount,
    avgLossRatio,
    renewals: rows.map(r => ({
      ...r.renewals,
      employerName: r.employers?.name ?? "Unknown",
      lossRatio: Number(r.renewals.lossRatio),
      currentDeductible: Number(r.renewals.currentDeductible),
      proposedDeductible: Number(r.renewals.proposedDeductible),
      projectedIncrease: Number(r.renewals.projectedIncrease),
      createdAt: r.renewals.createdAt.toISOString(),
    })),
  });
});

export default router;
