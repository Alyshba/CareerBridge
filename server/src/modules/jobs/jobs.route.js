import { Router } from "express";
import { create, listMine, listPending, review, search, getOne } from "./jobs.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();

router.get("/", protect, search);
router.get("/mine", protect, allowRoles("employer"), listMine);
router.get("/pending", protect, allowRoles("coordinator", "admin"), listPending);
router.post("/", protect, allowRoles("employer"), create);
router.patch("/:id/review", protect, allowRoles("coordinator", "admin"), review);
router.get("/:id", protect, getOne);

export default router;