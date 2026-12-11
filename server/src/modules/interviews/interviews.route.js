import { Router } from "express";
import { schedule, listMine, feedback } from "./interviews.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();

router.post("/", protect, allowRoles("employer"), schedule);
router.get("/mine", protect, allowRoles("student", "employer"), listMine);
router.post("/:id/feedback", protect, allowRoles("employer"), feedback);

export default router;