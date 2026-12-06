import { Router } from "express";
import { register, login, me } from "./auth.controller.js";
import { protect, allowRoles } from "../../middleware/auth.js";

const router = Router();
export default router;