import { Router } from "express";
import { dashboard, placements, funnel, placementsCsv, applicationsCsv } from "./analytics.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/dashboard", dashboard);
router.get("/placements", allowRoles("coordinator", "admin"), placements);
router.get("/funnel", allowRoles("employer", "coordinator", "admin"), funnel);
router.get("/reports/placements.csv", allowRoles("coordinator", "admin"), placementsCsv);
router.get("/reports/applications.csv", allowRoles("employer", "coordinator", "admin"), applicationsCsv);

export default router;