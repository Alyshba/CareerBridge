import { Router } from "express";
import { createUser, listUsers, setActive, listAuditLogs } from "./admin.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();

router.use(protect, allowRoles("admin"));

router.post("/users", createUser);
router.get("/users", listUsers);
router.patch("/users/:id/active", setActive);
router.get("/audit-logs", listAuditLogs);

export default router;