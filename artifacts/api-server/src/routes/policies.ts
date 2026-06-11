import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, policiesTable, employersTable, carriersTable } from "@workspace/db";
import {
  ListPoliciesQueryParams,
  ListPoliciesResponse,
  GetPolicyParams,
  GetPolicyResponse,
  CreatePolicyBody,
  UpdatePolicyParams,
  UpdatePolicyBody,
  UpdatePolicyResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializePolicy(p: typeof policiesTable.$inferSelect, employerName: string, carrierName: string) {
  return {
    ...p,
    specificDeductible: Number(p.specificDeductible),
    aggregateDeductible: Number(p.aggregateDeductible),
    policyYear: Number(p.policyYear),
    createdAt: p.createdAt.toISOString(),
    employerName,
    carrierName,
  };
}

router.get("/policies", async (req, res): Promise<void> => {
  const qp = ListPoliciesQueryParams.safeParse(req.query);
  const employerId = qp.success ? qp.data.employerId : undefined;
  const carrierId = qp.success ? qp.data.carrierId : undefined;

  const rows = await db
    .select()
    .from(policiesTable)
    .leftJoin(employersTable, eq(policiesTable.employerId, employersTable.id))
    .leftJoin(carriersTable, eq(policiesTable.carrierId, carriersTable.id))
    .orderBy(policiesTable.effectiveDate);

  let filtered = rows;
  if (employerId) filtered = filtered.filter(r => r.policies.employerId === Number(employerId));
  if (carrierId) filtered = filtered.filter(r => r.policies.carrierId === Number(carrierId));

  res.json(ListPoliciesResponse.parse(filtered.map(r =>
    serializePolicy(r.policies, r.employers?.name ?? "Unknown", r.carriers?.name ?? "Unknown")
  )));
});

router.post("/policies", async (req, res): Promise<void> => {
  const parsed = CreatePolicyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [policy] = await db.insert(policiesTable).values(parsed.data).returning();
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, policy.employerId));
  const [carrier] = await db.select().from(carriersTable).where(eq(carriersTable.id, policy.carrierId));
  res.status(201).json(GetPolicyResponse.parse(serializePolicy(policy, employer?.name ?? "Unknown", carrier?.name ?? "Unknown")));
});

router.get("/policies/:id", async (req, res): Promise<void> => {
  const params = GetPolicyParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(policiesTable)
    .leftJoin(employersTable, eq(policiesTable.employerId, employersTable.id))
    .leftJoin(carriersTable, eq(policiesTable.carrierId, carriersTable.id))
    .where(eq(policiesTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }
  res.json(GetPolicyResponse.parse(serializePolicy(row.policies, row.employers?.name ?? "Unknown", row.carriers?.name ?? "Unknown")));
});

router.patch("/policies/:id", async (req, res): Promise<void> => {
  const params = UpdatePolicyParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdatePolicyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [policy] = await db.update(policiesTable).set(parsed.data).where(eq(policiesTable.id, params.data.id)).returning();
  if (!policy) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, policy.employerId));
  const [carrier] = await db.select().from(carriersTable).where(eq(carriersTable.id, policy.carrierId));
  res.json(UpdatePolicyResponse.parse(serializePolicy(policy, employer?.name ?? "Unknown", carrier?.name ?? "Unknown")));
});

export default router;
