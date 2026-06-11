import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, documentsTable } from "@workspace/db";
import {
  ListDocumentsQueryParams, ListDocumentsResponse,
  CreateDocumentBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/documents", async (req, res): Promise<void> => {
  const qp = ListDocumentsQueryParams.safeParse(req.query);
  let rows = await db.select().from(documentsTable).orderBy(documentsTable.uploadedAt);

  if (qp.success) {
    if (qp.data.caseId) rows = rows.filter(d => d.caseId === Number(qp.data.caseId));
    if (qp.data.type) rows = rows.filter(d => d.documentType === qp.data.type);
  }

  res.json(ListDocumentsResponse.parse(rows.map(d => ({ ...d, uploadedAt: d.uploadedAt.toISOString() }))));
});

router.post("/documents", async (req, res): Promise<void> => {
  const parsed = CreateDocumentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [doc] = await db.insert(documentsTable).values(parsed.data).returning();
  res.status(201).json({ ...doc, uploadedAt: doc.uploadedAt.toISOString() });
});

export default router;
