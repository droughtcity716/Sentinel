import { Router, type IRouter } from "express";
import healthRouter from "./health";
import carriersRouter from "./carriers";
import employersRouter from "./employers";
import membersRouter from "./members";
import policiesRouter from "./policies";
import casesRouter from "./cases";
import claimsRouter from "./claims";
import reimbursementsRouter from "./reimbursements";
import renewalsRouter from "./renewals";
import tasksRouter from "./tasks";
import notesRouter from "./notes";
import documentsRouter from "./documents";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";
import searchRouter from "./search";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(carriersRouter);
router.use(employersRouter);
router.use(membersRouter);
router.use(policiesRouter);
router.use(casesRouter);
router.use(claimsRouter);
router.use(reimbursementsRouter);
router.use(renewalsRouter);
router.use(tasksRouter);
router.use(notesRouter);
router.use(documentsRouter);
router.use(reportsRouter);
router.use(searchRouter);

export default router;
