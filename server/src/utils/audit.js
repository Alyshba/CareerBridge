import pool from "../config/db.js";

export const logAction = async (userId, action, entityType, entityId, details = null, db = pool) => {
  await db.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, action, entityType, entityId, details ? JSON.stringify(details) : null]
  );
};