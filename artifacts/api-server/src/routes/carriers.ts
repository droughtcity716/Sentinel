import { Router, type IRouter } from "express";
import { eq, ilike, or } from "drizzle-orm";
import { db, carriersTable } from "@workspace/db";
import {
  ListCarriersResponse,
  GetCarrierParams,
  GetCarrierResponse,
  CreateCarrierBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/carriers", async (_req, res): Promise<void> => {
  const carriers = await db.select().from(carriersTable).orderBy(carriersTable.name);
  res.json(ListCarriersResponse.parse(carriers.map(c => ({ ...c, createdAt: c.createdAt.toISOString() }))));
});

router.post("/carriers", async (req, res): Promise<void> => {
  const parsed = CreateCarrierBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [carrier] = await db.insert(carriersTable).values(parsed.data).returning();
  res.status(201).json(GetCarrierResponse.parse({ ...carrier, createdAt: carrier.createdAt.toISOString() }));
});

router.get("/carriers/:id", async (req, res): Promise<void> => {
  const params = GetCarrierParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [carrier] = await db.select().from(carriersTable).where(eq(carriersTable.id, params.data.id));
  if (!carrier) {
    res.status(404).json({ error: "Carrier not found" });
    return;
  }
  res.json(GetCarrierResponse.parse({ ...carrier, createdAt: carrier.createdAt.toISOString() }));
});

export default router;
