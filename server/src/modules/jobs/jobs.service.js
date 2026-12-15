import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";
import { saveFile } from "../../utils/upload.js";

const JOB_SELECT = `
  SELECT j.id, j.title, j.description, j.location, j.work_mode, j.duration_weeks,
         j.deadline, j.status, j.review_remarks, j.created_at,
         c.id AS company_id, c.name AS company_name,
         COALESCE(
           (SELECT ARRAY_AGG(s.name ORDER BY s.name)
            FROM job_skills js JOIN skills s ON s.id = js.skill_id
            WHERE js.job_id = j.id), '{}') AS skills
  FROM job_postings j
  JOIN companies c ON c.id = j.company_id`;

const attachSkills = async (client, jobId, skills = []) => {
  for (const raw of skills) {
    const name = String(raw).trim();
    if (!name) continue;
    const skill = await client.query(
      `INSERT INTO skills (name) VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [name]
    );
    await client.query(
      "INSERT INTO job_skills (job_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [jobId, skill.rows[0].id]
    );
  }
};

// F4: employer posts a job (starts as "pending")
export const createJob = async (ownerId, body) => {
  const { title, description, location, workMode = "onsite", durationWeeks, deadline, skills } = body;

  if (!title || !description || !deadline) {
    throw new AppError("Title, description and deadline are required", 400);
  }
  if (!["onsite", "remote", "hybrid"].includes(workMode)) {
    throw new AppError("Work mode must be onsite, remote or hybrid", 400);
  }
  if (new Date(deadline) < new Date(new Date().toDateString())) {
    throw new AppError("Deadline cannot be in the past", 400);
  }

  const companyResult = await pool.query(
    "SELECT id, verification_status FROM companies WHERE owner_id = $1",
    [ownerId]
  );
  const company = companyResult.rows[0];
  if (!company) {
    throw new AppError("Create your company profile first", 400);
  }
  if (company.verification_status !== "verified") {
    throw new AppError("Your company must be verified before posting", 403);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `INSERT INTO job_postings (company_id, title, description, location, work_mode, duration_weeks, deadline)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [company.id, title, description, location, workMode, durationWeeks, deadline]
    );
    const jobId = result.rows[0].id;
    await attachSkills(client, jobId, skills);
    await logAction(ownerId, "job_created", "job", jobId, null, client);
    await client.query("COMMIT");
    return getJobById(jobId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getJobById = async (jobId, user = null) => {
  const result = await pool.query(`${JOB_SELECT} WHERE j.id = $1`, [jobId]);
  const job = result.rows[0];
  if (!job) {
    throw new AppError("Job not found", 404);
  }
  if (user && user.role === "student" && job.status !== "approved") {
    throw new AppError("Job not found", 404);
  }
  return job;
};

// employer: my own postings
export const listMyJobs = async (ownerId) => {
  const result = await pool.query(
    `${JOB_SELECT} WHERE c.owner_id = $1 ORDER BY j.created_at DESC`,
    [ownerId]
  );
  return result.rows;
};

// F5: coordinator sees postings waiting for approval
export const listJobsByStatus = async (status) => {
  const result = await pool.query(
    `${JOB_SELECT} WHERE j.status = $1 ORDER BY j.created_at`,
    [status]
  );
  return result.rows;
};

// F5: coordinator approves or rejects
export const reviewJob = async (jobId, reviewerId, status, remarks) => {
  if (!["approved", "rejected"].includes(status)) {
    throw new AppError("Status must be approved or rejected", 400);
  }
  const result = await pool.query(
    `UPDATE job_postings
     SET status = $1, reviewed_by = $2, review_remarks = $3
     WHERE id = $4 AND status = 'pending'
     RETURNING id`,
    [status, reviewerId, remarks || null, jobId]
  );
  if (result.rows.length === 0) {
    throw new AppError("Posting not found or already reviewed", 404);
  }
  await logAction(reviewerId, `job_${status}`, "job", Number(jobId), { remarks });
  return getJobById(jobId);
};

// F6: search, filter, sort and pagination (only approved, open jobs)
export const searchJobs = async (query) => {
  const { q, location, workMode, skill, sort = "newest" } = query;
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 50);
  const offset = (page - 1) * limit;

  const conditions = ["j.status = 'approved'", "j.deadline >= CURRENT_DATE"];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(j.title ILIKE $${params.length} OR j.description ILIKE $${params.length})`);
  }
  if (location) {
    params.push(`%${location}%`);
    conditions.push(`j.location ILIKE $${params.length}`);
  }
  if (workMode) {
    params.push(workMode);
    conditions.push(`j.work_mode = $${params.length}`);
  }
  if (skill) {
    params.push(skill);
    conditions.push(
      `EXISTS (SELECT 1 FROM job_skills js JOIN skills s ON s.id = js.skill_id
               WHERE js.job_id = j.id AND LOWER(s.name) = LOWER($${params.length}))`
    );
  }

  const where = conditions.join(" AND ");
  const orderBy = sort === "deadline" ? "j.deadline ASC" : "j.created_at DESC";

  const countResult = await pool.query(
    `SELECT COUNT(*) FROM job_postings j WHERE ${where}`,
    params
  );
  const total = Number(countResult.rows[0].count);

  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `${JOB_SELECT} WHERE ${where} ORDER BY ${orderBy}
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    jobs: result.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};