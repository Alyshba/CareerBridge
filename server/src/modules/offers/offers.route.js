import { Router } from "express";
import { create, listMine, respond } from "./offers.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";
import { uploadDocument } from "../../utils/upload.js";

const router = Router();

router.post("/", protect, allowRoles("employer"), uploadDocument.single("offer"), create);
router.get("/mine", protect, allowRoles("student"), listMine);
router.patch("/:id/respond", protect, allowRoles("student"), respond);

export default router;