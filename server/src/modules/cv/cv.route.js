import { Router } from "express";
import { parse, applySkills } from "./cv.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();

router.use(protect, allowRoles("student"));

router.post("/parse", parse);
router.post("/apply-skills", applySkills);

export default router;