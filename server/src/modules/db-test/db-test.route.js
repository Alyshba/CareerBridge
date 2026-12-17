import { Router } from "express";
import { testDatabase } from "./db-test.controller.js";

const router = Router();

router.get("/", testDatabase);

export default router;