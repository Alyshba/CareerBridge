import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { saveFile } from "../../utils/upload.js";

// skill-coverage score: how many of the job's required skills the student has
const JOB_MATCH_SELECT = `
  SELECT j.id, j.title, j.location, j.work_mode, j.deadline, c.name AS company_name,
    COALESCE(ARRAY_AGG(s.name ORDER BY s.name) FILTER (WHERE ss.student_id IS NOT NULL), '{}') AS matched_skills,
    COALESCE(ARRAY_AGG(s.name ORDER BY s.name) FILTER (WHERE s.id IS NOT NULL AND ss.student_id IS NULL), '{}') AS missing_skills
  FROM job_postings j
  JOIN companies c ON c.id = j.company_id
  LEFT JOIN job_skills js ON js.job_id = j.id
  LEFT JOIN skills s ON s.id = js.skill_id
  LEFT JOIN student_skills ss ON ss.skill_id = s.id AND ss.student_id = $1`;

const scoreOf = (matched, missing) => {
  const total = matched.length + missing.length;
  return total ? Math.round((matched.length / total) * 100) : null;
};

const withScore = (row) => ({ ...row, matchScore: scoreOf(row.matched_skills, row.missing_skills) });

export const recommendedJobs = async (studentId) => {
  const result = await pool.query(
    `${JOB_MATCH_SELECT}
     WHERE j.status = 'approved' AND j.deadline >= CURRENT_DATE
       AND NOT EXISTS (SELECT 1 FROM applications a WHERE a.job_id = j.id AND a.student_id = $1)
     GROUP BY j.id, c.name`,
    [studentId]
  );
  return result.rows
    .map(withScore)
    .sort((a, b) => (b.matchScore ?? -1) - (a.matchScore ?? -1))
    .slice(0, 20);
};

export const matchForJob = async (studentId, jobId) => {
  const result = await pool.query(
    `${JOB_MATCH_SELECT}
     WHERE j.id = $2 AND j.status = 'approved'
     GROUP BY j.id, c.name`,
    [studentId, jobId]
  );
  if (result.rows.length === 0) {
    throw new AppError("Job not found", 404);
  }
  return withScore(result.rows[0]);
};

// employer view: applicants for one job, best match first
export const rankApplicants = async (employerId, jobId) => {
  const owner = await pool.query(
    `SELECT j.id FROM job_postings j JOIN companies c ON c.id = j.company_id
     WHERE j.id = $1 AND c.owner_id = $2`,
    [jobId, employerId]
  );
  if (owner.rows.length === 0) {
    throw new AppError("Job not found", 404);
  }
  const result = await pool.query(
    `SELECT a.id AS application_id, a.status, u.id AS student_id, u.full_name,
       COALESCE(ARRAY_AGG(s.name ORDER BY s.name) FILTER (WHERE ss.student_id IS NOT NULL), '{}') AS matched_skills,
       COALESCE(ARRAY_AGG(s.name ORDER BY s.name) FILTER (WHERE s.id IS NOT NULL AND ss.student_id IS NULL), '{}') AS missing_skills
     FROM applications a
     JOIN users u ON u.id = a.student_id
     LEFT JOIN job_skills js ON js.job_id = a.job_id
     LEFT JOIN skills s ON s.id = js.skill_id
     LEFT JOIN student_skills ss ON ss.skill_id = s.id AND ss.student_id = a.student_id
     WHERE a.job_id = $1
     GROUP BY a.id, u.id`,
    [jobId]
  );
  return result.rows
    .map(withScore)
    .sort((a, b) => (b.matchScore ?? -1) - (a.matchScore ?? -1));
};