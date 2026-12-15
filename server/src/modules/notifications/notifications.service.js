import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { notify } from "../../utils/notify.js";
import { saveFile } from "../../utils/upload.js";

export const listMine = async (userId) => {
  const list = await pool.query(
    `SELECT id, type, message, link, is_read, created_at
     FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [userId]
  );
  const unread = await pool.query(
    "SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE",
    [userId]
  );
  return { unread: unread.rows[0].count, notifications: list.rows };
};

export const markRead = async (id, userId) => {
  const result = await pool.query(
    "UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING id",
    [id, userId]
  );
  if (result.rows.length === 0) {
    throw new AppError("Notification not found", 404);
  }
};

export const markAllRead = async (userId) => {
  await pool.query("UPDATE notifications SET is_read = TRUE WHERE user_id = $1", [userId]);
};

// reminds students about saved jobs whose deadline is within 2 days
export const sendDeadlineReminders = async () => {
  const result = await pool.query(
    `SELECT j.id, j.title, sj.student_id
     FROM job_postings j
     JOIN saved_jobs sj ON sj.job_id = j.id
     WHERE j.status = 'approved'
       AND j.deadline BETWEEN CURRENT_DATE AND CURRENT_DATE + 2
       AND NOT EXISTS (SELECT 1 FROM applications a
                       WHERE a.job_id = j.id AND a.student_id = sj.student_id)
       AND NOT EXISTS (SELECT 1 FROM notifications n
                       WHERE n.user_id = sj.student_id AND n.type = 'deadline'
                         AND n.link = '/jobs/' || j.id::text)`
  );
  for (const row of result.rows) {
    await notify(row.student_id, "deadline",
      `Deadline approaching for "${row.title}"`, `/jobs/${row.id}`);
  }
  return result.rows.length;
};