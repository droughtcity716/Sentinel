import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, notesTable } from "@workspace/db";
import {
  ListNotesQueryParams, ListNotesResponse,
  CreateNoteBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/notes", async (req, res): Promise<void> => {
  const qp = ListNotesQueryParams.safeParse(req.query);
  let rows = await db.select().from(notesTable).orderBy(notesTable.createdAt);

  if (qp.success && qp.data.caseId) {
    rows = rows.filter(n => n.caseId === Number(qp.data.caseId));
  }

  res.json(ListNotesResponse.parse(rows.map(n => ({ ...n, createdAt: n.createdAt.toISOString() }))));
});

router.post("/notes", async (req, res): Promise<void> => {
  const parsed = CreateNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [note] = await db.insert(notesTable).values(parsed.data).returning();
  res.status(201).json({ ...note, createdAt: note.createdAt.toISOString() });
});

export default router;
