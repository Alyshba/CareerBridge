import { Router } from "express";
import { recommended, forJob, applicants } from "./matching.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/recommended", allowRoles("student"), recommended);
router.get("/jobs/:jobId", allowRoles("student"), forJob);
router.get("/applicants/:jobId", allowRoles("employer"), applicants);

export default router;