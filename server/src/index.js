import "dotenv/config";
import express from "express";
import cors from "cors";
import dbTestRoutes from "./modules/db-test/db-test.route.js";
import authRoutes from "./modules/auth/auth.route.js";
import companyRoutes from "./modules/companies/companies.route.js";
import jobRoutes from "./modules/jobs/jobs.route.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import applicationRoutes from "./modules/applications/applications.route.js";

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

app.use("/api/db-test", dbTestRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);
app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`App is listening on port:${port}`);
});