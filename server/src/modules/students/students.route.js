import { Router } from "express";
import {
  getProfile, updateProfile, uploadCv, addEducation, deleteEducation,
  setSkills, listSkills, listDepartments, listSaved, saveJob, unsaveJob,
} from "./students.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";
import { uploadDocument } from "../../utils/upload.js";

const router = Router();

// any logged-in user (employers need the skill list for job forms)
router.get("/skills", protect, listSkills);
router.get("/departments", protect, listDepartments);

// students only, everything below
router.use(protect, allowRoles("student"));

router.get("/me/profile", getProfile);
router.put("/me/profile", updateProfile);
router.post("/me/cv", uploadDocument.single("cv"), uploadCv);
router.post("/me/education", addEducation);
router.delete("/me/education/:id", deleteEducation);
router.put("/me/skills", setSkills);
router.get("/me/saved", listSaved);
router.post("/me/saved/:jobId", saveJob);
router.delete("/me/saved/:jobId", unsaveJob);

export default router;