import { Router, type IRouter } from "express";
import { ilike, or } from "drizzle-orm";
import { db, employersTable, membersTable, casesTable, carriersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/search", async (req, res): Promise<void> => {
  const q = req.query.q as string;
  if (!q || q.trim().length < 2) {
    res.json({ employers: [], members: [], cases: [], carriers: [] });
    return;
  }

  const pattern = `%${q}%`;

  const [employers, members, casesRows, carriers] = await Promise.all([
    db.select().from(employersTable).where(ilike(employersTable.name, pattern)).limit(5),
    db.select().from(membersTable)
      .where(or(
        ilike(membersTable.firstName, pattern),
        ilike(membersTable.lastName, pattern),
        ilike(membersTable.memberId, pattern),
      )).limit(5),
    db.select().from(casesTable)
      .where(or(
        ilike(casesTable.caseNumber, pattern),
        ilike(casesTable.conditionType, pattern),
      )).limit(5),
    db.select().from(carriersTable).where(ilike(carriersTable.name, pattern)).limit(5),
  ]);

  const caseCounts = await db
    .select({ employerId: casesTable.employerId, count: sql<number>`count(*)::int` })
    .from(casesTable).where(eq(casesTable.status, "Active")).groupBy(casesTable.employerId);
  const countMap = Object.fromEntries(caseCounts.map(c => [c.employerId, c.count]));

  // Get member names and employer names for cases
  const caseDetails = await Promise.all(casesRows.map(async (c) => {
    const [member] = await db.select().from(membersTable).where(eq(membersTable.id, c.memberId));
    const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, c.employerId));
    const deductible = Number(c.specificDeductible);
    const accum = Number(c.currentAccumulation);
    return {
      ...c,
      memberName: member ? `${member.firstName} ${member.lastName}` : "Unknown",
      employerName: employer?.name ?? "Unknown",
      specificDeductible: deductible,
      currentAccumulation: accum,
      estimatedMaxExposure: Number(c.estimatedMaxExposure),
      percentToDeductible: deductible > 0 ? Math.min(100, (accum / deductible) * 100) : 0,
      createdAt: c.createdAt.toISOString(),
    };
  }));

  const memberDetails = await Promise.all(members.map(async (m) => {
    const [employer] = await db.select().from(employersTable).where(eq(employersTable.id, m.employerId));
    return { ...m, createdAt: m.createdAt.toISOString(), employerName: employer?.name ?? "Unknown" };
  }));

  res.json({
    employers: employers.map(e => ({ ...e, createdAt: e.createdAt.toISOString(), activeCaseCount: countMap[e.id] ?? 0 })),
    members: memberDetails,
    cases: caseDetails,
    carriers: carriers.map(c => ({ ...c, createdAt: c.createdAt.toISOString() })),
  });
});

export default router;
