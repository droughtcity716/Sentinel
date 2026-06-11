import { Router, type IRouter } from "express";
import { eq, ilike, or, sql } from "drizzle-orm";
import { db, employersTable, casesTable, reimbursementsTable, policiesTable, carriersTable, renewalsTable } from "@workspace/db";
import {
  ListEmployersResponse,
  GetEmployerParams,
  GetEmployerResponse,
  CreateEmployerBody,
  UpdateEmployerParams,
  UpdateEmployerBody,
  UpdateEmployerResponse,
  GetEmployerSummaryParams,
  GetEmployerSummaryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeEmployer(e: typeof employersTable.$inferSelect, activeCaseCount = 0) {
  return {
    ...e,
    createdAt: e.createdAt.toISOString(),
    activeCaseCount,
  };
}

router.get("/employers", async (req, res): Promise<void> => {
  const search = req.query.search as string | undefined;
  let query = db.select().from(employersTable);
  const rows = search
    ? await db.select().from(employersTable).where(ilike(employersTable.name, `%${search}%`))
    : await db.select().from(employersTable).orderBy(employersTable.name);

  // Get active case counts
  const caseCounts = await db
    .select({ employerId: casesTable.employerId, count: sql<number>`count(*)::int` })
    .from(casesTable)
    .where(eq(casesTable.status, "Active"))
    .groupBy(casesTable.employerId);

  const countMap = Object.fromEntries(caseCounts.map(c => [c.employerId, c.count]));

  res.json(ListEmployersResponse.parse(rows.map(e => serializeEmployer(e, countMap[e.id] ?? 0))));
});

router.post("/employers", async (req, res): Promise<void> => {
  const parsed = CreateEmployerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [employer] = await db.insert(employersTable).values(parsed.data).returning();
  res.status(201).json(GetEmployerResponse.parse(serializeEmployer(employer)));
});

router.get("/employers/:id", async (req, res): Promise<void> => {
  const params = GetEmployerParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, params.data.id));
  if (!employer) {
    res.status(404).json({ error: "Employer not found" });
    return;
  }
  const [caseCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(casesTable)
    .where(eq(casesTable.employerId, employer.id));
  res.json(GetEmployerResponse.parse(serializeEmployer(employer, caseCount?.count ?? 0)));
});

router.patch("/employers/:id", async (req, res): Promise<void> => {
  const params = UpdateEmployerParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateEmployerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [employer] = await db
    .update(employersTable)
    .set(parsed.data)
    .where(eq(employersTable.id, params.data.id))
    .returning();
  if (!employer) {
    res.status(404).json({ error: "Employer not found" });
    return;
  }
  res.json(UpdateEmployerResponse.parse(serializeEmployer(employer)));
});

router.get("/employers/:id/summary", async (req, res): Promise<void> => {
  const params = GetEmployerSummaryParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, params.data.id));
  if (!employer) {
    res.status(404).json({ error: "Employer not found" });
    return;
  }

  const [activeCaseRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(casesTable)
    .where(eq(casesTable.employerId, params.data.id));

  const reimbRows = await db
    .select()
    .from(reimbursementsTable)
    .where(eq(reimbursementsTable.employerId, params.data.id));

  const totalExpected = reimbRows.reduce((s, r) => s + Number(r.expectedAmount), 0);
  const totalReceived = reimbRows.reduce((s, r) => s + Number(r.receivedAmount), 0);
  const outstanding = totalExpected - totalReceived;

  const policies = await db
    .select()
    .from(policiesTable)
    .leftJoin(carriersTable, eq(policiesTable.carrierId, carriersTable.id))
    .where(eq(policiesTable.employerId, params.data.id));

  const [highRiskRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(renewalsTable)
    .where(eq(renewalsTable.employerId, params.data.id));

  res.json(GetEmployerSummaryResponse.parse({
    employerId: employer.id,
    employerName: employer.name,
    coveredLives: employer.coveredLives,
    activeCases: activeCaseRow?.count ?? 0,
    totalReimbursementExpected: totalExpected,
    totalReimbursementReceived: totalReceived,
    outstandingReimbursement: outstanding,
    highRiskRenewals: 0,
    policies: policies.map(p => ({
      ...p.policies,
      employerName: employer.name,
      carrierName: p.carriers?.name ?? "Unknown",
      specificDeductible: Number(p.policies.specificDeductible),
      aggregateDeductible: Number(p.policies.aggregateDeductible),
      createdAt: p.policies.createdAt.toISOString(),
    })),
  }));
});

export default router;
