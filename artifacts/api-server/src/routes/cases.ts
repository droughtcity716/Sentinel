import { Router, type IRouter } from "express";
import { eq, ilike, and, sql } from "drizzle-orm";
import {
  db, casesTable, membersTable, employersTable, policiesTable, carriersTable,
  reimbursementsTable, tasksTable, notesTable, documentsTable,
  medicalClaimsTable, pharmacyClaimsTable
} from "@workspace/db";
import {
  ListCasesQueryParams, ListCasesResponse,
  GetCaseParams, GetCaseResponse,
  CreateCaseBody,
  UpdateCaseParams, UpdateCaseBody, UpdateCaseResponse,
  DeleteCaseParams,
  GetCaseClaimsParams, GetCaseClaimsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeCase(c: typeof casesTable.$inferSelect, memberName: string, employerName: string) {
  const deductible = Number(c.specificDeductible);
  const accum = Number(c.currentAccumulation);
  return {
    ...c,
    specificDeductible: deductible,
    currentAccumulation: accum,
    estimatedMaxExposure: Number(c.estimatedMaxExposure),
    percentToDeductible: deductible > 0 ? Math.min(100, (accum / deductible) * 100) : 0,
    createdAt: c.createdAt.toISOString(),
    memberName,
    employerName,
  };
}

router.get("/cases", async (req, res): Promise<void> => {
  const qp = ListCasesQueryParams.safeParse(req.query);
  const rows = await db
    .select()
    .from(casesTable)
    .leftJoin(membersTable, eq(casesTable.memberId, membersTable.id))
    .leftJoin(employersTable, eq(casesTable.employerId, employersTable.id))
    .orderBy(casesTable.openedDate);

  let filtered = rows;
  if (qp.success) {
    if (qp.data.status) filtered = filtered.filter(r => r.cases.status === qp.data.status);
    if (qp.data.employerId) filtered = filtered.filter(r => r.cases.employerId === Number(qp.data.employerId));
    if (qp.data.priority) filtered = filtered.filter(r => r.cases.priority === qp.data.priority);
    if (qp.data.search) {
      const s = qp.data.search.toLowerCase();
      filtered = filtered.filter(r =>
        r.cases.caseNumber.toLowerCase().includes(s) ||
        (r.members?.firstName + " " + r.members?.lastName).toLowerCase().includes(s) ||
        (r.employers?.name ?? "").toLowerCase().includes(s)
      );
    }
  }

  res.json(ListCasesResponse.parse(filtered.map(r =>
    serializeCase(r.cases,
      r.members ? `${r.members.firstName} ${r.members.lastName}` : "Unknown",
      r.employers?.name ?? "Unknown"
    )
  )));
});

router.post("/cases", async (req, res): Promise<void> => {
  const parsed = CreateCaseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const year = new Date().getFullYear();
  const [countRow] = await db.select({ count: sql<number>`count(*)::int` }).from(casesTable);
  const caseNumber = `SL-${year}-${String((countRow?.count ?? 0) + 1).padStart(4, "0")}`;
  const [c] = await db.insert(casesTable).values({ ...parsed.data, caseNumber }).returning();
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, c.memberId));
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, c.employerId));
  res.status(201).json(serializeCase(c, member ? `${member.firstName} ${member.lastName}` : "Unknown", employer?.name ?? "Unknown"));
});

router.get("/cases/:id", async (req, res): Promise<void> => {
  const params = GetCaseParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(casesTable)
    .leftJoin(membersTable, eq(casesTable.memberId, membersTable.id))
    .leftJoin(employersTable, eq(casesTable.employerId, employersTable.id))
    .leftJoin(policiesTable, eq(casesTable.policyId, policiesTable.id))
    .leftJoin(carriersTable, eq(policiesTable.carrierId, carriersTable.id))
    .where(eq(casesTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Case not found" });
    return;
  }

  const reimbursements = await db.select().from(reimbursementsTable).where(eq(reimbursementsTable.caseId, params.data.id));
  const tasks = await db.select().from(tasksTable).where(eq(tasksTable.caseId, params.data.id));
  const [noteCount] = await db.select({ count: sql<number>`count(*)::int` }).from(notesTable).where(eq(notesTable.caseId, params.data.id));
  const [docCount] = await db.select({ count: sql<number>`count(*)::int` }).from(documentsTable).where(eq(documentsTable.caseId, params.data.id));

  const memberName = row.members ? `${row.members.firstName} ${row.members.lastName}` : "Unknown";
  const employerName = row.employers?.name ?? "Unknown";
  const base = serializeCase(row.cases, memberName, employerName);

  const carrierName = row.carriers?.name ?? "Unknown";

  res.json(GetCaseResponse.parse({
    ...base,
    member: row.members ? { ...row.members, createdAt: row.members.createdAt.toISOString(), employerName } : null,
    employer: row.employers ? { ...row.employers, createdAt: row.employers.createdAt.toISOString(), activeCaseCount: 0 } : null,
    policy: row.policies ? {
      ...row.policies,
      specificDeductible: Number(row.policies.specificDeductible),
      aggregateDeductible: Number(row.policies.aggregateDeductible),
      policyYear: Number(row.policies.policyYear),
      createdAt: row.policies.createdAt.toISOString(),
      employerName,
      carrierName,
    } : null,
    reimbursements: reimbursements.map(r => ({
      ...r,
      caseNumber: row.cases.caseNumber,
      employerName,
      memberName,
      carrierName,
      expectedAmount: Number(r.expectedAmount),
      submittedAmount: Number(r.submittedAmount),
      receivedAmount: Number(r.receivedAmount),
      outstandingAmount: Number(r.expectedAmount) - Number(r.receivedAmount),
      createdAt: r.createdAt.toISOString(),
      carrierId: r.carrierId,
    })),
    tasks: tasks.map(t => ({ ...t, createdAt: t.createdAt.toISOString() })),
    noteCount: noteCount?.count ?? 0,
    documentCount: docCount?.count ?? 0,
  }));
});

router.patch("/cases/:id", async (req, res): Promise<void> => {
  const params = UpdateCaseParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCaseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [c] = await db.update(casesTable).set(parsed.data).where(eq(casesTable.id, params.data.id)).returning();
  if (!c) {
    res.status(404).json({ error: "Case not found" });
    return;
  }
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, c.memberId));
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, c.employerId));
  res.json(UpdateCaseResponse.parse(serializeCase(c,
    member ? `${member.firstName} ${member.lastName}` : "Unknown",
    employer?.name ?? "Unknown"
  )));
});

router.delete("/cases/:id", async (req, res): Promise<void> => {
  const params = DeleteCaseParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [c] = await db.delete(casesTable).where(eq(casesTable.id, params.data.id)).returning();
  if (!c) {
    res.status(404).json({ error: "Case not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/cases/:id/claims", async (req, res): Promise<void> => {
  const params = GetCaseClaimsParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const medical = await db
    .select()
    .from(medicalClaimsTable)
    .leftJoin(membersTable, eq(medicalClaimsTable.memberId, membersTable.id))
    .where(eq(medicalClaimsTable.caseId, params.data.id));

  const pharmacy = await db
    .select()
    .from(pharmacyClaimsTable)
    .leftJoin(membersTable, eq(pharmacyClaimsTable.memberId, membersTable.id))
    .where(eq(pharmacyClaimsTable.caseId, params.data.id));

  res.json(GetCaseClaimsResponse.parse({
    medical: medical.map(r => ({
      ...r.medical_claims,
      memberName: r.members ? `${r.members.firstName} ${r.members.lastName}` : "Unknown",
      allowedAmount: Number(r.medical_claims.allowedAmount),
      paidAmount: Number(r.medical_claims.paidAmount),
      patientResponsibility: Number(r.medical_claims.patientResponsibility),
      createdAt: r.medical_claims.createdAt.toISOString(),
    })),
    pharmacy: pharmacy.map(r => ({
      ...r.pharmacy_claims,
      memberName: r.members ? `${r.members.firstName} ${r.members.lastName}` : "Unknown",
      allowedAmount: Number(r.pharmacy_claims.allowedAmount),
      paidAmount: Number(r.pharmacy_claims.paidAmount),
      quantity: Number(r.pharmacy_claims.quantity),
      createdAt: r.pharmacy_claims.createdAt.toISOString(),
    })),
  }));
});

export default router;
