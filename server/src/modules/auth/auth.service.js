import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { saveFile } from "../../utils/upload.js";

const SELF_SIGNUP_ROLES = ["student", "employer"];

export const registerUser = async ({ fullName, email, password, role }) => {
  if (!fullName || !email || !password || !role) {
    throw new AppError("All fields are required", 400);
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw new AppError("Invalid email address", 400);
  }
  if (password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }
  if (!SELF_SIGNUP_ROLES.includes(role)) {
    throw new AppError("Role must be student or employer", 400);
  }

  const cleanEmail = email.toLowerCase();
  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [cleanEmail]);
  if (existing.rows.length > 0) {
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, role`,
      [fullName, cleanEmail, passwordHash, role]
    );
    const user = result.rows[0];
    if (role === "student") {
      await client.query("INSERT INTO student_profiles (user_id) VALUES ($1)", [user.id]);
    }
    await client.query("COMMIT");
    return user;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const loginUser = async ({ email, password }) => {
  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const result = await pool.query(
    "SELECT id, full_name, email, role, password_hash, is_active FROM users WHERE email = $1",
    [email.toLowerCase()]
  );
  const user = result.rows[0];

  const passwordOk = user && (await bcrypt.compare(password, user.password_hash));
  if (!passwordOk) {
    throw new AppError("Invalid email or password", 401);
  }
  if (!user.is_active) {
    throw new AppError("Account is disabled", 403);
  }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

  const { password_hash, ...safeUser } = user;
  return { token, user: safeUser };
};
export const getUserById = async (id) => {
  const result = await pool.query(
    "SELECT id, full_name, email, role FROM users WHERE id = $1",
    [id]
  );
  if (result.rows.length === 0) {
    throw new AppError("User not found", 404);
  }
  return result.rows[0];
};