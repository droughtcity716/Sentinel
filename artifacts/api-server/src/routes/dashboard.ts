import { Router, type IRouter } from "express";
import { eq, sql, gte, lte, and } from "drizzle-orm";
import {
  db, casesTable, reimbursementsTable, renewalsTable, tasksTable,
  documentsTable, medicalClaimsTable, membersTable, employersTable
} from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [activeCasesRow] = await db.select({ count: sql<number>`count(*)::int` })
    .from(casesTable).where(eq(casesTable.status, "Active"));

  const [claimsNearRow] = await db.select({ count: sql<number>`count(*)::int` })
    .from(casesTable)
    .where(and(eq(casesTable.status, "Active"),
      sql`(CAST(current_accumulation AS FLOAT) / NULLIF(CAST(specific_deductible AS FLOAT), 0)) >= 0.75`));

  const reimbRows = await db.select().from(reimbursementsTable);
  const expectedReimbursement = reimbRows.filter(r => r.status !== "Received").reduce((s, r) => s + Number(r.expectedAmount), 0);
  const outstandingReimbursement = reimbRows.filter(r => r.status !== "Received").reduce((s, r) => s + (Number(r.expectedAmount) - Number(r.receivedAmount)), 0);

  const [highRiskRow] = await db.select({ count: sql<number>`count(*)::int` })
    .from(renewalsTable).where(eq(renewalsTable.riskLevel, "High"));

  const [missingDocRow] = await db.select({ count: sql<number>`count(*)::int` })
    .from(casesTable).where(and(eq(casesTable.status, "Active"),
      sql`(SELECT COUNT(*) FROM documents WHERE documents.case_id = cases.id) < 2`));

  const [openTasksRow] = await db.select({ count: sql<number>`count(*)::int` })
    .from(tasksTable).where(eq(tasksTable.status, "Open"));

  // Monthly claims data — last 18 months from medical claims
  const monthlyData = await db.execute(sql`
    SELECT 
      TO_CHAR(TO_DATE(service_date, 'YYYY-MM-DD'), 'Mon YYYY') as month,
      SUM(CAST(paid_amount AS FLOAT))::float as "totalPaid",
      COUNT(*)::int as "caseCount"
    FROM medical_claims
    WHERE service_date >= TO_CHAR(CURRENT_DATE - INTERVAL '18 months', 'YYYY-MM-DD')
    GROUP BY TO_CHAR(TO_DATE(service_date, 'YYYY-MM-DD'), 'Mon YYYY'),
             DATE_TRUNC('month', TO_DATE(service_date, 'YYYY-MM-DD'))
    ORDER BY DATE_TRUNC('month', TO_DATE(service_date, 'YYYY-MM-DD'))
  `);

  // Cases by condition
  const conditionData = await db.execute(sql`
    SELECT condition_type as condition, COUNT(*)::int as count,
      SUM(CAST(current_accumulation AS FLOAT))::float as "totalAmount"
    FROM cases WHERE status = 'Active'
    GROUP BY condition_type ORDER BY count DESC
  `);

  res.json({
    activeCases: activeCasesRow?.count ?? 0,
    claimsNearThreshold: claimsNearRow?.count ?? 0,
    expectedReimbursement,
    outstandingReimbursement,
    highRiskRenewals: highRiskRow?.count ?? 0,
    missingDocumentationCount: missingDocRow?.count ?? 0,
    openTasksCount: openTasksRow?.count ?? 0,
    monthlyClaimsData: (monthlyData.rows as any[]).map(r => ({
      month: r.month,
      totalPaid: Number(r.totalPaid) || 0,
      caseCount: Number(r.caseCount) || 0,
    })),
    casesByCondition: (conditionData.rows as any[]).map(r => ({
      condition: r.condition,
      count: Number(r.count),
      totalAmount: Number(r.totalAmount) || 0,
    })),
  });
});

router.get("/dashboard/work-queue", async (_req, res): Promise<void> => {
  const cases = await db
    .select()
    .from(casesTable)
    .leftJoin(membersTable, eq(casesTable.memberId, membersTable.id))
    .leftJoin(employersTable, eq(casesTable.employerId, employersTable.id))
    .where(eq(casesTable.status, "Active"))
    .orderBy(sql`CASE cases.priority WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END`);

  const now = new Date();
  const items = cases.map(r => {
    const deductible = Number(r.cases.specificDeductible);
    const accum = Number(r.cases.currentAccumulation);
    const pct = deductible > 0 ? Math.min(100, (accum / deductible) * 100) : 0;
    const openedMs = new Date(r.cases.openedDate).getTime();
    const daysOpen = Math.floor((now.getTime() - openedMs) / 86400000);
    return {
      id: r.cases.id,
      caseId: r.cases.id,
      priority: r.cases.priority,
      employerName: r.employers?.name ?? "Unknown",
      memberName: r.members ? `${r.members.firstName} ${r.members.lastName}` : "Unknown",
      currentAccumulation: accum,
      specificDeductible: deductible,
      percentToDeductible: pct,
      status: r.cases.status,
      nextAction: r.cases.nextAction ?? "Review",
      daysOpen,
    };
  });

  res.json(items);
});

router.get("/dashboard/upcoming-deadlines", async (_req, res): Promise<void> => {
  const cases = await db
    .select()
    .from(casesTable)
    .leftJoin(employersTable, eq(casesTable.employerId, employersTable.id))
    .where(and(eq(casesTable.status, "Active"),
      sql`cases.filing_deadline IS NOT NULL`))
    .orderBy(casesTable.filingDeadline);

  const now = new Date();
  const deadlines = cases.slice(0, 10).map((r, i) => {
    const due = new Date(r.cases.filingDeadline!);
    const daysUntilDue = Math.floor((due.getTime() - now.getTime()) / 86400000);
    return {
      id: i + 1,
      description: `Stop-loss filing deadline — Case ${r.cases.caseNumber}`,
      dueDate: r.cases.filingDeadline!,
      caseId: r.cases.id,
      employerName: r.employers?.name ?? "Unknown",
      type: "Filing Deadline",
      daysUntilDue,
    };
  });

  res.json(deadlines);
});

router.get("/dashboard/missing-documentation", async (_req, res): Promise<void> => {
  const cases = await db
    .select()
    .from(casesTable)
    .leftJoin(membersTable, eq(casesTable.memberId, membersTable.id))
    .leftJoin(employersTable, eq(casesTable.employerId, employersTable.id))
    .where(eq(casesTable.status, "Active"));

  const now = new Date();
  const result = [];
  for (const r of cases) {
    const docs = await db.select().from(documentsTable).where(eq(documentsTable.caseId, r.cases.id));
    const docTypes = docs.map(d => d.documentType);
    const required = ["Medical Records", "EOB", "Itemized Bill"];
    const missing = required.filter(t => !docTypes.includes(t));
    if (missing.length > 0) {
      const daysOpen = Math.floor((now.getTime() - new Date(r.cases.openedDate).getTime()) / 86400000);
      result.push({
        caseId: r.cases.id,
        employerName: r.employers?.name ?? "Unknown",
        memberName: r.members ? `${r.members.firstName} ${r.members.lastName}` : "Unknown",
        missingDocs: missing,
        daysOpen,
      });
    }
  }

  res.json(result.slice(0, 10));
});

export default router;
