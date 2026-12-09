import { Router } from "express";
import { saveMine, getMine, listByStatus, verify } from "./companies.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();

router.get("/me", protect, allowRoles("employer"), getMine);
router.put("/me", protect, allowRoles("employer"), saveMine);
router.get("/", protect, allowRoles("coordinator", "admin"), listByStatus);
router.patch("/:id/verify", protect, allowRoles("coordinator", "admin"), verify);

export default router;