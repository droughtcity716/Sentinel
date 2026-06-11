import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, medicalClaimsTable, pharmacyClaimsTable, membersTable, employersTable } from "@workspace/db";
import {
  ListMedicalClaimsQueryParams, ListMedicalClaimsResponse,
  GetMedicalClaimParams, GetMedicalClaimResponse,
  CreateMedicalClaimBody,
  UpdateMedicalClaimParams, UpdateMedicalClaimBody, UpdateMedicalClaimResponse,
  ListPharmacyClaimsQueryParams, ListPharmacyClaimsResponse,
  GetPharmacyClaimParams, GetPharmacyClaimResponse,
  CreatePharmacyClaimBody,
  UpdatePharmacyClaimParams, UpdatePharmacyClaimBody, UpdatePharmacyClaimResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeMedical(c: typeof medicalClaimsTable.$inferSelect, memberName: string) {
  return {
    ...c,
    memberName,
    allowedAmount: Number(c.allowedAmount),
    paidAmount: Number(c.paidAmount),
    patientResponsibility: Number(c.patientResponsibility),
    createdAt: c.createdAt.toISOString(),
  };
}

function serializePharmacy(c: typeof pharmacyClaimsTable.$inferSelect, memberName: string) {
  return {
    ...c,
    memberName,
    allowedAmount: Number(c.allowedAmount),
    paidAmount: Number(c.paidAmount),
    quantity: Number(c.quantity),
    createdAt: c.createdAt.toISOString(),
  };
}

// ── Medical ───────────────────────────────────────────────────────────────────

router.get("/claims/medical", async (req, res): Promise<void> => {
  const qp = ListMedicalClaimsQueryParams.safeParse(req.query);
  const rows = await db
    .select()
    .from(medicalClaimsTable)
    .leftJoin(membersTable, eq(medicalClaimsTable.memberId, membersTable.id))
    .orderBy(medicalClaimsTable.serviceDate);

  let filtered = rows;
  if (qp.success) {
    if (qp.data.memberId) filtered = filtered.filter(r => r.medical_claims.memberId === Number(qp.data.memberId));
    if (qp.data.caseId) filtered = filtered.filter(r => r.medical_claims.caseId === Number(qp.data.caseId));
    if (qp.data.status) filtered = filtered.filter(r => r.medical_claims.status === qp.data.status);
    if (qp.data.search) {
      const s = qp.data.search.toLowerCase();
      filtered = filtered.filter(r =>
        r.medical_claims.claimNumber.toLowerCase().includes(s) ||
        r.medical_claims.providerName.toLowerCase().includes(s) ||
        (r.members?.firstName + " " + r.members?.lastName).toLowerCase().includes(s)
      );
    }
  }

  res.json(ListMedicalClaimsResponse.parse(filtered.map(r =>
    serializeMedical(r.medical_claims, r.members ? `${r.members.firstName} ${r.members.lastName}` : "Unknown")
  )));
});

router.post("/claims/medical", async (req, res): Promise<void> => {
  const parsed = CreateMedicalClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const claimNumber = `MC-${Date.now()}`;
  const [claim] = await db.insert(medicalClaimsTable).values({ ...parsed.data, claimNumber }).returning();
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, claim.memberId));
  res.status(201).json(GetMedicalClaimResponse.parse(serializeMedical(claim, member ? `${member.firstName} ${member.lastName}` : "Unknown")));
});

router.get("/claims/medical/:id", async (req, res): Promise<void> => {
  const params = GetMedicalClaimParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(medicalClaimsTable)
    .leftJoin(membersTable, eq(medicalClaimsTable.memberId, membersTable.id))
    .where(eq(medicalClaimsTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  res.json(GetMedicalClaimResponse.parse(serializeMedical(row.medical_claims, row.members ? `${row.members.firstName} ${row.members.lastName}` : "Unknown")));
});

router.patch("/claims/medical/:id", async (req, res): Promise<void> => {
  const params = UpdateMedicalClaimParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateMedicalClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [claim] = await db.update(medicalClaimsTable).set(parsed.data).where(eq(medicalClaimsTable.id, params.data.id)).returning();
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, claim.memberId));
  res.json(UpdateMedicalClaimResponse.parse(serializeMedical(claim, member ? `${member.firstName} ${member.lastName}` : "Unknown")));
});

// ── Pharmacy ──────────────────────────────────────────────────────────────────

router.get("/claims/pharmacy", async (req, res): Promise<void> => {
  const qp = ListPharmacyClaimsQueryParams.safeParse(req.query);
  const rows = await db
    .select()
    .from(pharmacyClaimsTable)
    .leftJoin(membersTable, eq(pharmacyClaimsTable.memberId, membersTable.id))
    .orderBy(pharmacyClaimsTable.serviceDate);

  let filtered = rows;
  if (qp.success) {
    if (qp.data.memberId) filtered = filtered.filter(r => r.pharmacy_claims.memberId === Number(qp.data.memberId));
    if (qp.data.caseId) filtered = filtered.filter(r => r.pharmacy_claims.caseId === Number(qp.data.caseId));
    if (qp.data.search) {
      const s = qp.data.search.toLowerCase();
      filtered = filtered.filter(r =>
        r.pharmacy_claims.claimNumber.toLowerCase().includes(s) ||
        r.pharmacy_claims.drugName.toLowerCase().includes(s) ||
        (r.members?.firstName + " " + r.members?.lastName).toLowerCase().includes(s)
      );
    }
  }

  res.json(ListPharmacyClaimsResponse.parse(filtered.map(r =>
    serializePharmacy(r.pharmacy_claims, r.members ? `${r.members.firstName} ${r.members.lastName}` : "Unknown")
  )));
});

router.post("/claims/pharmacy", async (req, res): Promise<void> => {
  const parsed = CreatePharmacyClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const claimNumber = `PC-${Date.now()}`;
  const [claim] = await db.insert(pharmacyClaimsTable).values({ ...parsed.data, claimNumber }).returning();
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, claim.memberId));
  res.status(201).json(GetPharmacyClaimResponse.parse(serializePharmacy(claim, member ? `${member.firstName} ${member.lastName}` : "Unknown")));
});

router.get("/claims/pharmacy/:id", async (req, res): Promise<void> => {
  const params = GetPharmacyClaimParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(pharmacyClaimsTable)
    .leftJoin(membersTable, eq(pharmacyClaimsTable.memberId, membersTable.id))
    .where(eq(pharmacyClaimsTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  res.json(GetPharmacyClaimResponse.parse(serializePharmacy(row.pharmacy_claims, row.members ? `${row.members.firstName} ${row.members.lastName}` : "Unknown")));
});

router.patch("/claims/pharmacy/:id", async (req, res): Promise<void> => {
  const params = UpdatePharmacyClaimParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdatePharmacyClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [claim] = await db.update(pharmacyClaimsTable).set(parsed.data).where(eq(pharmacyClaimsTable.id, params.data.id)).returning();
  if (!claim) {
    res.status(404).json({ error: "Claim not found" });
    return;
  }
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, claim.memberId));
  res.json(UpdatePharmacyClaimResponse.parse(serializePharmacy(claim, member ? `${member.firstName} ${member.lastName}` : "Unknown")));
});

export default router;
