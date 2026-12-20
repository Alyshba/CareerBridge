import bcrypt from "bcryptjs";
import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";

const ROLES = ["student", "employer", "coordinator", "evaluator", "admin"];

const paging = (query, defaultLimit) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || defaultLimit, 1), 100);
  return { page, limit, offset: (page - 1) * limit };
};

// F1: admin creates accounts for any role (coordinators, evaluators and so on)
export const createUser = async (adminId, body) => {
  const { fullName, email, password, role } = body;
  if (!fullName || !email || !password || !role) {
    throw new AppError("All fields are required", 400);
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw new AppError("Invalid email address", 400);
  }
  if (password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }
  if (!ROLES.includes(role)) {
    throw new AppError("Invalid role", 400);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4) RETURNING id, full_name, email, role, is_active`,
      [fullName, email.toLowerCase(), passwordHash, role]
    );
    const user = result.rows[0];
    if (role === "student") {
      await client.query("INSERT INTO student_profiles (user_id) VALUES ($1)", [user.id]);
    }
    await logAction(adminId, "user_created", "user", user.id, { role }, client);
    await client.query("COMMIT");
    return user;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const listUsers = async (query) => {
  const { page, limit, offset } = paging(query, 20);
  const conditions = [];
  const params = [];
  if (query.role) {
    params.push(query.role);
    conditions.push(`role = $${params.length}`);
  }
  if (query.q) {
    params.push(`%${query.q}%`);
    conditions.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const total = await pool.query(`SELECT COUNT(*)::int AS count FROM users ${where}`, params);
  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `SELECT id, full_name, email, role, is_active, created_at FROM users ${where}
     ORDER BY id LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );
  return {
    users: result.rows,
    pagination: { page, limit, total: total.rows[0].count, totalPages: Math.ceil(total.rows[0].count / limit) },
  };
};

export const setActive = async (adminId, userId, isActive) => {
  if (typeof isActive !== "boolean") {
    throw new AppError("isActive must be true or false", 400);
  }
  if (Number(userId) === adminId) {
    throw new AppError("You cannot change your own status", 400);
  }
  const result = await pool.query(
    `UPDATE users SET is_active = $1 WHERE id = $2
     RETURNING id, full_name, email, role, is_active`,
    [isActive, userId]
  );
  if (result.rows.length === 0) {
    throw new AppError("User not found", 404);
  }
  await logAction(adminId, isActive ? "user_enabled" : "user_disabled", "user", Number(userId));
  return result.rows[0];
};

// F29: audit log viewer with filters and pagination
export const listAuditLogs = async (query) => {
  const { page, limit, offset } = paging(query, 50);
  const conditions = [];
  const params = [];
  const add = (sql, value) => {
    params.push(value);
    conditions.push(sql.replace("?", `$${params.length}`));
  };
  if (query.action) add("l.action = ?", query.action);
  if (query.entityType) add("l.entity_type = ?", query.entityType);
  if (query.userId) add("l.user_id = ?", query.userId);
  if (query.from) add("l.created_at >= ?", query.from);
  if (query.to) add("l.created_at < ?", query.to);
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const total = await pool.query(`SELECT COUNT(*)::int AS count FROM audit_logs l ${where}`, params);
  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `SELECT l.id, l.action, l.entity_type, l.entity_id, l.details, l.created_at,
            u.full_name AS user_name, u.role AS user_role
     FROM audit_logs l
     LEFT JOIN users u ON u.id = l.user_id
     ${where}
     ORDER BY l.id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );
  return {
    logs: result.rows,
    pagination: { page, limit, total: total.rows[0].count, totalPages: Math.ceil(total.rows[0].count / limit) },
  };
};