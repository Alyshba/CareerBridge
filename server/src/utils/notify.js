import pool from "../config/db.js";

export const notify = async (userId, type, message, link = null, db = pool) => {
  await db.query(
    "INSERT INTO notifications (user_id, type, message, link) VALUES ($1, $2, $3, $4)",
    [userId, type, message, link]
  );
};