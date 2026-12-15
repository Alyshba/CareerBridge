import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";
import { notify } from "../../utils/notify.js";
import { applyStatus } from "../applications/applications.service.js";
import { saveFile } from "../../utils/upload.js";

const MODES = ["online", "onsite", "phone"];

export const scheduleInterview = async (employerId, body) => {
  const { applicationId, scheduledAt, mode, locationOrLink } = body;
  if (!applicationId || !scheduledAt || !mode) {
    throw new AppError("applicationId, scheduledAt and mode are required", 400);
  }
  if (!MODES.includes(mode)) {
    throw new AppError("Mode must be online, onsite or phone", 400);
  }
  const when = new Date(scheduledAt);
  if (isNaN(when) || when <= new Date()) {
    throw new AppError("Interview time must be a valid future date", 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      `SELECT a.id, a.status, a.student_id, j.title
       FROM applications a
       JOIN job_postings j ON j.id = a.job_id
       JOIN companies c ON c.id = j.company_id
       WHERE a.id = $1 AND c.owner_id = $2
       FOR UPDATE OF a`,
      [applicationId, employerId]
    );
    const application = found.rows[0];
    if (!application) {
      throw new AppError("Application not found", 404);
    }
    if (!["shortlisted", "interview"].includes(application.status)) {
      throw new AppError("Shortlist the applicant before scheduling an interview", 400);
    }

    const result = await client.query(
      `INSERT INTO interviews (application_id, scheduled_at, mode, location_or_link, created_by)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [applicationId, when.toISOString(), mode, locationOrLink || null, employerId]
    );
    const interview = result.rows[0];

    if (application.status === "shortlisted") {
      await applyStatus(client, applicationId, "shortlisted", "interview", employerId, "Interview scheduled");
    }
    await logAction(employerId, "interview_scheduled", "interview", interview.id, { applicationId }, client);
    await notify(application.student_id, "interview",
      `Interview for "${application.title}" on ${when.toDateString()}`,
      `/applications/${applicationId}`, client);

    await client.query("COMMIT");
    return interview;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const listMyInterviews = async (user) => {
  const isEmployer = user.role === "employer";
  const result = await pool.query(
    `SELECT i.id, i.application_id, i.scheduled_at, i.mode, i.location_or_link, i.status,
            j.title AS job_title, u.full_name AS student_name
            ${isEmployer ? ", f.rating, f.comments, f.recommendation" : ""}
     FROM interviews i
     JOIN applications a ON a.id = i.application_id
     JOIN job_postings j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN users u ON u.id = a.student_id
     ${isEmployer ? "LEFT JOIN interview_feedback f ON f.interview_id = i.id" : ""}
     WHERE ${isEmployer ? "c.owner_id = $1" : "a.student_id = $1"}
     ORDER BY i.scheduled_at`,
    [user.id]
  );
  return result.rows;
};

export const submitFeedback = async (interviewId, employerId, body) => {
  const { rating, comments, recommendation } = body;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError("Rating must be a whole number from 1 to 5", 400);
  }
  if (recommendation && !["hire", "hold", "reject"].includes(recommendation)) {
    throw new AppError("Recommendation must be hire, hold or reject", 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      `SELECT i.id FROM interviews i
       JOIN applications a ON a.id = i.application_id
       JOIN job_postings j ON j.id = a.job_id
       JOIN companies c ON c.id = j.company_id
       WHERE i.id = $1 AND c.owner_id = $2`,
      [interviewId, employerId]
    );
    if (found.rows.length === 0) {
      throw new AppError("Interview not found", 404);
    }
    const result = await client.query(
      `INSERT INTO interview_feedback (interview_id, rating, comments, recommendation, submitted_by)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [interviewId, rating, comments || null, recommendation || null, employerId]
    );
    await client.query("UPDATE interviews SET status = 'completed' WHERE id = $1", [interviewId]);
    await logAction(employerId, "interview_feedback", "interview", Number(interviewId), { rating }, client);
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};