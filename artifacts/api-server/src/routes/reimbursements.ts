import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, reimbursementsTable, casesTable, employersTable, carriersTable, membersTable } from "@workspace/db";
import {
  ListReimbursementsQueryParams, ListReimbursementsResponse,
  GetReimbursementParams, GetReimbursementResponse,
  CreateReimbursementBody,
  UpdateReimbursementParams, UpdateReimbursementBody, UpdateReimbursementResponse,
  GetReimbursementSummaryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function buildReimbursement(r: typeof reimbursementsTable.$inferSelect) {
  const [c] = await db.select().from(casesTable).where(eq(casesTable.id, r.caseId));
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, r.employerId));
  const [carrier] = await db.select().from(carriersTable).where(eq(carriersTable.id, r.carrierId));
  const [member] = c ? await db.select().from(membersTable).where(eq(membersTable.id, c.memberId)) : [null];

  return {
    ...r,
    caseNumber: c?.caseNumber ?? "Unknown",
    employerName: employer?.name ?? "Unknown",
    memberName: member ? `${member.firstName} ${member.lastName}` : "Unknown",
    carrierName: carrier?.name ?? "Unknown",
    expectedAmount: Number(r.expectedAmount),
    submittedAmount: Number(r.submittedAmount),
    receivedAmount: Number(r.receivedAmount),
    outstandingAmount: Number(r.expectedAmount) - Number(r.receivedAmount),
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/reimbursements", async (req, res): Promise<void> => {
  const qp = ListReimbursementsQueryParams.safeParse(req.query);
  let rows = await db.select().from(reimbursementsTable).orderBy(reimbursementsTable.submittedDate);

  if (qp.success) {
    if (qp.data.caseId) rows = rows.filter(r => r.caseId === Number(qp.data.caseId));
    if (qp.data.status) rows = rows.filter(r => r.status === qp.data.status);
    if (qp.data.employerId) rows = rows.filter(r => r.employerId === Number(qp.data.employerId));
  }

  const result = await Promise.all(rows.map(buildReimbursement));
  res.json(ListReimbursementsResponse.parse(result));
});

router.post("/reimbursements", async (req, res): Promise<void> => {
  const parsed = CreateReimbursementBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [caseRow] = await db.select().from(casesTable).where(eq(casesTable.id, parsed.data.caseId));
  if (!caseRow) {
    res.status(404).json({ error: "Case not found" });
    return;
  }
  const [policy] = await db.select().from(casesTable).where(eq(casesTable.id, parsed.data.caseId));
  const [r] = await db.insert(reimbursementsTable).values({
    ...parsed.data,
    employerId: caseRow.employerId,
    carrierId: 1, // will be pulled from policy
  }).returning();
  res.status(201).json(GetReimbursementResponse.parse(await buildReimbursement(r)));
});

router.get("/reimbursements/summary", async (req, res): Promise<void> => {
  const rows = await db.select().from(reimbursementsTable);
  const totalExpected = rows.reduce((s, r) => s + Number(r.expectedAmount), 0);
  const totalSubmitted = rows.reduce((s, r) => s + Number(r.submittedAmount), 0);
  const totalReceived = rows.reduce((s, r) => s + Number(r.receivedAmount), 0);
  const totalOutstanding = totalExpected - totalReceived;

  const statusGroups: Record<string, { count: number; amount: number }> = {};
  for (const r of rows) {
    if (!statusGroups[r.status]) statusGroups[r.status] = { count: 0, amount: 0 };
    statusGroups[r.status].count++;
    statusGroups[r.status].amount += Number(r.expectedAmount) - Number(r.receivedAmount);
  }

  res.json(GetReimbursementSummaryResponse.parse({
    totalExpected,
    totalSubmitted,
    totalReceived,
    totalOutstanding,
    byStatus: Object.entries(statusGroups).map(([status, v]) => ({ status, ...v })),
  }));
});

router.get("/reimbursements/:id", async (req, res): Promise<void> => {
  const params = GetReimbursementParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [r] = await db.select().from(reimbursementsTable).where(eq(reimbursementsTable.id, params.data.id));
  if (!r) {
    res.status(404).json({ error: "Reimbursement not found" });
    return;
  }
  res.json(GetReimbursementResponse.parse(await buildReimbursement(r)));
});

router.patch("/reimbursements/:id", async (req, res): Promise<void> => {
  const params = UpdateReimbursementParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateReimbursementBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [r] = await db.update(reimbursementsTable).set(parsed.data).where(eq(reimbursementsTable.id, params.data.id)).returning();
  if (!r) {
    res.status(404).json({ error: "Reimbursement not found" });
    return;
  }
  res.json(UpdateReimbursementResponse.parse(await buildReimbursement(r)));
});

export default router;
