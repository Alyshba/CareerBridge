import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";
import { notify } from "../../utils/notify.js";
import { saveFile } from "../../utils/upload.js";

// F10: allowed moves in the hiring pipeline
// Other moves happen elsewhere: interview (scheduling), offered (offer upload), hired (offer accepted)
const TRANSITIONS = {
  applied: ["screening", "shortlisted", "rejected"],
  screening: ["shortlisted", "rejected"],
  shortlisted: ["rejected"],
  interview: ["rejected"],
  offered: ["rejected"],
};
const WITHDRAWABLE = ["applied", "screening", "shortlisted", "interview", "offered"];

const APPLICATION_SELECT = `
  SELECT a.id, a.status, a.cover_letter, a.cv_path, a.applied_at, a.updated_at,
         j.id AS job_id, j.title AS job_title,
         c.name AS company_name, c.owner_id AS employer_user_id,
         u.id AS student_id, u.full_name AS student_name, u.email AS student_email
  FROM applications a
  JOIN job_postings j ON j.id = a.job_id
  JOIN companies c ON c.id = j.company_id
  JOIN users u ON u.id = a.student_id`;

// saves the new status, the history row and the audit log together
export const applyStatus = async (client, applicationId, oldStatus, newStatus, userId, note) => {
  await client.query(
    "UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2",
    [newStatus, applicationId]
  );
  await client.query(
    `INSERT INTO application_status_history (application_id, old_status, new_status, changed_by, note)
     VALUES ($1, $2, $3, $4, $5)`,
    [applicationId, oldStatus, newStatus, userId, note || null]
  );
  await logAction(userId, "application_status_changed", "application", applicationId,
    { from: oldStatus, to: newStatus }, client);

  const info = await client.query(
    `SELECT a.student_id, j.title FROM applications a
     JOIN job_postings j ON j.id = a.job_id WHERE a.id = $1`,
    [applicationId]
  );
  const { student_id, title } = info.rows[0];
  if (student_id !== userId) {
    await notify(student_id, "application_status",
      `Your application for "${title}" is now ${newStatus}`,
      `/applications/${applicationId}`, client);
  }
};

// F8 + F9: apply with CV and cover letter, no duplicates
export const applyToJob = async (studentId, body, file) => {
  const { jobId, coverLetter } = body;
  if (!jobId) {
    throw new AppError("jobId is required", 400);
  }

  const jobResult = await pool.query(
    "SELECT id, status, deadline FROM job_postings WHERE id = $1",
    [jobId]
  );
  const job = jobResult.rows[0];
  if (!job || job.status !== "approved") {
    throw new AppError("Job not found", 404);
  }
  if (new Date(job.deadline) < new Date(new Date().toDateString())) {
    throw new AppError("The deadline for this job has passed", 400);
  }

  let cvPath = file ? await saveFile(file) : null;
  if (!cvPath) {
    const profile = await pool.query(
      "SELECT cv_path FROM student_profiles WHERE user_id = $1",
      [studentId]
    );
    cvPath = profile.rows[0]?.cv_path || null;
  }
  if (!cvPath) {
    throw new AppError("Please upload your CV", 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `INSERT INTO applications (job_id, student_id, cover_letter, cv_path)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [jobId, studentId, coverLetter || null, cvPath]
    );
    const applicationId = result.rows[0].id;
    await client.query(
      `INSERT INTO application_status_history (application_id, old_status, new_status, changed_by, note)
       VALUES ($1, NULL, 'applied', $2, 'Application submitted')`,
      [applicationId, studentId]
    );
    await logAction(studentId, "application_submitted", "application", applicationId,
      { jobId: Number(jobId) }, client);
    await client.query("COMMIT");
    return getApplication(applicationId, { id: studentId, role: "student" });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") {
      throw new AppError("You have already applied to this job", 409);
    }
    throw error;
  } finally {
    client.release();
  }
};

export const getApplication = async (id, user) => {
  const result = await pool.query(`${APPLICATION_SELECT} WHERE a.id = $1`, [id]);
  const application = result.rows[0];
  if (!application) {
    throw new AppError("Application not found", 404);
  }

  const isOwnerStudent = user.role === "student" && application.student_id === user.id;
  const isOwnerEmployer = user.role === "employer" && application.employer_user_id === user.id;
  const isStaff = ["coordinator", "admin"].includes(user.role);
  if (!isOwnerStudent && !isOwnerEmployer && !isStaff) {
    throw new AppError("Application not found", 404);
  }

  const history = await pool.query(
    `SELECT h.old_status, h.new_status, h.note, h.changed_at, u.full_name AS changed_by_name
     FROM application_status_history h
     LEFT JOIN users u ON u.id = h.changed_by
     WHERE h.application_id = $1
     ORDER BY h.changed_at, h.id`,
    [id]
  );

  const { employer_user_id, ...rest } = application;
  return { ...rest, history: history.rows };
};

export const listMyApplications = async (studentId) => {
  const result = await pool.query(
    `${APPLICATION_SELECT} WHERE a.student_id = $1 ORDER BY a.applied_at DESC`,
    [studentId]
  );
  return result.rows;
};

// F11: employer sees applicants for one of their jobs
export const listApplicantsForJob = async (employerId, jobId, query) => {
  const owner = await pool.query(
    `SELECT j.id FROM job_postings j
     JOIN companies c ON c.id = j.company_id
     WHERE j.id = $1 AND c.owner_id = $2`,
    [jobId, employerId]
  );
  if (owner.rows.length === 0) {
    throw new AppError("Job not found", 404);
  }

  const conditions = ["a.job_id = $1"];
  const params = [jobId];
  if (query.status) {
    params.push(query.status);
    conditions.push(`a.status = $${params.length}`);
  }
  if (query.q) {
    params.push(`%${query.q}%`);
    conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }
  if (query.skill) {
    params.push(query.skill);
    conditions.push(
      `EXISTS (SELECT 1 FROM student_skills ss JOIN skills s ON s.id = ss.skill_id
               WHERE ss.student_id = a.student_id AND LOWER(s.name) = LOWER($${params.length}))`
    );
  }
  

  const result = await pool.query(
    `${APPLICATION_SELECT} WHERE ${conditions.join(" AND ")} ORDER BY a.applied_at DESC`,
    params
  );
  return result.rows;
};

// F10: employer moves an application through the pipeline
export const updateStatus = async (applicationId, employerId, newStatus, note) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT a.id, a.status FROM applications a
       JOIN job_postings j ON j.id = a.job_id
       JOIN companies c ON c.id = j.company_id
       WHERE a.id = $1 AND c.owner_id = $2
       FOR UPDATE OF a`,
      [applicationId, employerId]
    );
    const current = result.rows[0];
    if (!current) {
      throw new AppError("Application not found", 404);
    }
    const allowed = TRANSITIONS[current.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new AppError(`Cannot move from ${current.status} to ${newStatus}`, 400);
    }
    await applyStatus(client, applicationId, current.status, newStatus, employerId, note);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return getApplication(applicationId, { id: employerId, role: "employer" });
};

// F10: student withdraws
export const withdrawApplication = async (applicationId, studentId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT id, status FROM applications
       WHERE id = $1 AND student_id = $2 FOR UPDATE`,
      [applicationId, studentId]
    );
    const current = result.rows[0];
    if (!current) {
      throw new AppError("Application not found", 404);
    }
    if (!WITHDRAWABLE.includes(current.status)) {
      throw new AppError("This application can no longer be withdrawn", 400);
    }
    await applyStatus(client, applicationId, current.status, "withdrawn", studentId, "Withdrawn by student");
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return getApplication(applicationId, { id: studentId, role: "student" });
};

// F11: numbers for the employer dashboard
export const getEmployerDashboard = async (employerId) => {
  const byStatus = await pool.query(
    `SELECT a.status, COUNT(*)::int AS count
     FROM applications a
     JOIN job_postings j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     WHERE c.owner_id = $1
     GROUP BY a.status`,
    [employerId]
  );
  const jobs = await pool.query(
    `SELECT j.id, j.title, j.status, COUNT(a.id)::int AS applicants
     FROM job_postings j
     JOIN companies c ON c.id = j.company_id
     LEFT JOIN applications a ON a.job_id = j.id
     WHERE c.owner_id = $1
     GROUP BY j.id
     ORDER BY j.created_at DESC`,
    [employerId]
  );
  return { byStatus: byStatus.rows, jobs: jobs.rows };
};