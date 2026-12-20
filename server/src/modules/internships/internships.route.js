import { Router } from "express";
import {
  list, getOne, decide, assign, listLogbook, addLogbook, reviewLogbook,
  listAttendance, addAttendance, addEvaluation, submitReport, reviewReport, addFeedback, staff,
} from "./internships.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";
import { uploadDocument } from "../../utils/upload.js";

const router = Router();

router.use(protect);

router.get("/", list);
router.get("/staff", allowRoles("coordinator"), staff);
router.get("/:id", getOne);
router.patch("/:id/decision", allowRoles("coordinator"), decide);
router.patch("/:id/supervisors", allowRoles("coordinator"), assign);

router.get("/:id/logbook", listLogbook);
router.post("/:id/logbook", allowRoles("student"), addLogbook);
router.patch("/:id/logbook/:entryId", allowRoles("employer"), reviewLogbook);

router.get("/:id/attendance", listAttendance);
router.post("/:id/attendance", allowRoles("student"), addAttendance);

router.post("/:id/evaluations", allowRoles("employer", "evaluator"), addEvaluation);

router.post("/:id/report", allowRoles("student"), uploadDocument.single("report"), submitReport);
router.patch("/:id/report/review", allowRoles("coordinator", "evaluator"), reviewReport);

router.post("/:id/feedback", allowRoles("student", "employer"), addFeedback);

export default router;