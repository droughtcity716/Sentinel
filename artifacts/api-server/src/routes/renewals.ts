import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, renewalsTable, employersTable, policiesTable } from "@workspace/db";
import {
  ListRenewalsQueryParams, ListRenewalsResponse,
  GetRenewalParams, GetRenewalResponse,
  CreateRenewalBody,
  UpdateRenewalParams, UpdateRenewalBody, UpdateRenewalResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeRenewal(r: typeof renewalsTable.$inferSelect, employerName: string) {
  return {
    ...r,
    employerName,
    lossRatio: Number(r.lossRatio),
    currentDeductible: Number(r.currentDeductible),
    proposedDeductible: Number(r.proposedDeductible),
    projectedIncrease: Number(r.projectedIncrease),
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/renewals", async (req, res): Promise<void> => {
  const qp = ListRenewalsQueryParams.safeParse(req.query);
  const rows = await db
    .select()
    .from(renewalsTable)
    .leftJoin(employersTable, eq(renewalsTable.employerId, employersTable.id))
    .orderBy(renewalsTable.renewalDate);

  let filtered = rows;
  if (qp.success) {
    if (qp.data.employerId) filtered = filtered.filter(r => r.renewals.employerId === Number(qp.data.employerId));
    if (qp.data.riskLevel) filtered = filtered.filter(r => r.renewals.riskLevel === qp.data.riskLevel);
  }

  res.json(ListRenewalsResponse.parse(filtered.map(r => serializeRenewal(r.renewals, r.employers?.name ?? "Unknown"))));
});

router.post("/renewals", async (req, res): Promise<void> => {
  const parsed = CreateRenewalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [r] = await db.insert(renewalsTable).values(parsed.data).returning();
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, r.employerId));
  res.status(201).json(GetRenewalResponse.parse(serializeRenewal(r, employer?.name ?? "Unknown")));
});

router.get("/renewals/:id", async (req, res): Promise<void> => {
  const params = GetRenewalParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(renewalsTable)
    .leftJoin(employersTable, eq(renewalsTable.employerId, employersTable.id))
    .where(eq(renewalsTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Renewal not found" });
    return;
  }
  res.json(GetRenewalResponse.parse(serializeRenewal(row.renewals, row.employers?.name ?? "Unknown")));
});

router.patch("/renewals/:id", async (req, res): Promise<void> => {
  const params = UpdateRenewalParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateRenewalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [r] = await db.update(renewalsTable).set(parsed.data).where(eq(renewalsTable.id, params.data.id)).returning();
  if (!r) {
    res.status(404).json({ error: "Renewal not found" });
    return;
  }
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, r.employerId));
  res.json(UpdateRenewalResponse.parse(serializeRenewal(r, employer?.name ?? "Unknown")));
});

export default router;
