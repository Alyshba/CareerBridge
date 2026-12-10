import { Router } from "express";
import {
  apply, listMine, getOne, listApplicants, updateStatus, withdraw, dashboard,
} from "./applications.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";
import { uploadDocument } from "../../utils/upload.js";

const router = Router();

router.post("/", protect, allowRoles("student"), uploadDocument.single("cv"), apply);
router.get("/mine", protect, allowRoles("student"), listMine);
router.get("/employer/dashboard", protect, allowRoles("employer"), dashboard);
router.get("/job/:jobId", protect, allowRoles("employer"), listApplicants);
router.get("/:id", protect, getOne);
router.patch("/:id/status", protect, allowRoles("employer"), updateStatus);
router.patch("/:id/withdraw", protect, allowRoles("student"), withdraw);

export default router;