import "dotenv/config";
import express from "express";
import cors from "cors";
import dbTestRoutes from "./modules/db-test/db-test.route.js";
import authRoutes from "./modules/auth/auth.route.js";
import companyRoutes from "./modules/companies/companies.route.js";
import jobRoutes from "./modules/jobs/jobs.route.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import applicationRoutes from "./modules/applications/applications.route.js";
import notificationRoutes from "./modules/notifications/notifications.route.js";
import interviewRoutes from "./modules/interviews/interviews.route.js";
import offerRoutes from "./modules/offers/offers.route.js";
import { sendDeadlineReminders } from "./modules/notifications/notifications.service.js";
import studentRoutes from "./modules/students/students.route.js";
import internshipRoutes from "./modules/internships/internships.route.js";
import analyticsRoutes from "./modules/analytics/analytics.route.js";
import adminRoutes from "./modules/admin/admin.route.js";
import cvRoutes from "./modules/cv/cv.route.js";
import matchingRoutes from "./modules/matching/matching.route.js";
import mockRoutes from "./modules/mock/mock.route.js";
import pool from "./config/db.js";
import AppError from "./utils/AppError.js";



const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/db-test", dbTestRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/offers", offerRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/internships", internshipRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/cv", cvRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/mock", mockRoutes);

app.get("/uploads/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT original_name, mime_type, data FROM files WHERE id = $1",
      [req.params.id]
    );

    const file = result.rows[0];

    if (!file) {
      throw new AppError("File not found", 404);
    }

    res.setHeader("Content-Type", file.mime_type || "application/octet-stream");

    res.setHeader(
      "Content-Disposition",
      `inline; filename*=UTF-8''${encodeURIComponent(file.original_name)}`
    );

    res.setHeader("X-Content-Type-Options", "nosniff");

    res.send(file.data);
  } catch (error) {
    next(error);
  }
});

app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`App is listening on port:${port}`);
});
setInterval(() => sendDeadlineReminders().catch(console.error), 60 * 60 * 1000);
sendDeadlineReminders().catch(console.error);