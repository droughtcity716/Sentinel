import { Router, type IRouter } from "express";
import { eq, ilike, and } from "drizzle-orm";
import { db, membersTable, employersTable } from "@workspace/db";
import {
  ListMembersQueryParams,
  ListMembersResponse,
  GetMemberParams,
  GetMemberResponse,
  CreateMemberBody,
  UpdateMemberParams,
  UpdateMemberBody,
  UpdateMemberResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeMember(m: typeof membersTable.$inferSelect, employerName: string) {
  return { ...m, createdAt: m.createdAt.toISOString(), employerName };
}

router.get("/members", async (req, res): Promise<void> => {
  const qp = ListMembersQueryParams.safeParse(req.query);
  const search = (qp.success ? qp.data.search : undefined) as string | undefined;
  const employerId = qp.success ? qp.data.employerId : undefined;

  const rows = await db
    .select()
    .from(membersTable)
    .leftJoin(employersTable, eq(membersTable.employerId, employersTable.id))
    .orderBy(membersTable.lastName);

  let filtered = rows;
  if (search) {
    const s = search.toLowerCase();
    filtered = rows.filter(r =>
      r.members.firstName.toLowerCase().includes(s) ||
      r.members.lastName.toLowerCase().includes(s) ||
      r.members.memberId.toLowerCase().includes(s)
    );
  }
  if (employerId) {
    filtered = filtered.filter(r => r.members.employerId === Number(employerId));
  }

  res.json(ListMembersResponse.parse(filtered.map(r => serializeMember(r.members, r.employers?.name ?? "Unknown"))));
});

router.post("/members", async (req, res): Promise<void> => {
  const parsed = CreateMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const memberId = `MBR-${Date.now()}`;
  const [member] = await db.insert(membersTable).values({ ...parsed.data, memberId }).returning();
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, member.employerId));
  res.status(201).json(GetMemberResponse.parse(serializeMember(member, employer?.name ?? "Unknown")));
});

router.get("/members/:id", async (req, res): Promise<void> => {
  const params = GetMemberParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(membersTable)
    .leftJoin(employersTable, eq(membersTable.employerId, employersTable.id))
    .where(eq(membersTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Member not found" });
    return;
  }
  res.json(GetMemberResponse.parse(serializeMember(row.members, row.employers?.name ?? "Unknown")));
});

router.patch("/members/:id", async (req, res): Promise<void> => {
  const params = UpdateMemberParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [member] = await db.update(membersTable).set(parsed.data).where(eq(membersTable.id, params.data.id)).returning();
  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }
  const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, member.employerId));
  res.json(UpdateMemberResponse.parse(serializeMember(member, employer?.name ?? "Unknown")));
});

export default router;
