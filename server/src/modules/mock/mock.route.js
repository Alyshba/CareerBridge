import { Router } from "express";
import { addQuestion, listQuestions, categories, start, submit, mine } from "./mock.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/categories", allowRoles("student", "admin", "coordinator"), categories);
router.get("/questions", allowRoles("admin", "coordinator"), listQuestions);
router.post("/questions", allowRoles("admin", "coordinator"), addQuestion);

router.post("/attempts", allowRoles("student"), start);
router.get("/attempts/mine", allowRoles("student"), mine);
router.post("/attempts/:id/answers", allowRoles("student"), submit);

export default router;