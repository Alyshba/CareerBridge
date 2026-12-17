import "dotenv/config";
import bcrypt from "bcryptjs";
import pool from "../src/config/db.js";

const DEMO_PASSWORD = "Password123";

const users = [
  { fullName: "Demo Admin", email: "admin@careerbridge.test", role: "admin" },
  { fullName: "Demo Coordinator", email: "coordinator@careerbridge.test", role: "coordinator" },
  { fullName: "Demo Evaluator", email: "evaluator@careerbridge.test", role: "evaluator" },
  { fullName: "Demo Employer", email: "employer@careerbridge.test", role: "employer" },
  { fullName: "Demo Student", email: "student@careerbridge.test", role: "student" },
];

const seed = async () => {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const u of users) {
    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [u.fullName, u.email, hash, u.role]
    );

    if (result.rows.length > 0 && u.role === "student") {
      await pool.query("INSERT INTO student_profiles (user_id) VALUES ($1)", [result.rows[0].id]);
    }
  }

  console.log("Demo users ready. Password for all: " + DEMO_PASSWORD);
  await pool.end();
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});