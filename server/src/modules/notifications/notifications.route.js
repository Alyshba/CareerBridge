import { Router } from "express";
import { list, read, readAll } from "./notifications.controller.js";
import { protect } from "../../middleware/auth.js";

const router = Router();

router.get("/", protect, list);
router.patch("/read-all", protect, readAll);
router.patch("/:id/read", protect, read);

export default router;