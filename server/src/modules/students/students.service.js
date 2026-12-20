import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { saveFile } from "../../utils/upload.js";

// F27: how complete is the profile?
const buildCompleteness = (profile, educationCount, skillCount) => {
  const checks = [
    ["Phone number", !!profile.phone],
    ["Short bio", !!profile.bio],
    ["Department", !!profile.department_id],
    ["Roll number", !!profile.roll_number],
    ["CV uploaded", !!profile.cv_path],
    ["Portfolio link", !!profile.portfolio_url],
    ["At least one education entry", educationCount > 0],
    ["At least three skills", skillCount >= 3],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter(([, ok]) => !ok).map(([label]) => label),
  };
};

export const getProfile = async (studentId) => {
  const profileResult = await pool.query(
    `SELECT u.full_name, u.email, p.*, d.name AS department_name
     FROM student_profiles p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN departments d ON d.id = p.department_id
     WHERE p.user_id = $1`,
    [studentId]
  );
  const profile = profileResult.rows[0];
  if (!profile) {
    throw new AppError("Student profile not found", 404);
  }
  const education = await pool.query(
    "SELECT * FROM education WHERE student_id = $1 ORDER BY end_year DESC NULLS LAST, id DESC",
    [studentId]
  );
  const skills = await pool.query(
    `SELECT s.id, s.name FROM student_skills ss
     JOIN skills s ON s.id = ss.skill_id
     WHERE ss.student_id = $1 ORDER BY s.name`,
    [studentId]
  );
  return {
    ...profile,
    education: education.rows,
    skills: skills.rows,
    completeness: buildCompleteness(profile, education.rows.length, skills.rows.length),
  };
};

export const updateProfile = async (studentId, body) => {
  const { departmentId, rollNumber, phone, bio, portfolioUrl } = body;
  await pool.query(
    `UPDATE student_profiles
     SET department_id = $1, roll_number = $2, phone = $3, bio = $4,
         portfolio_url = $5, updated_at = NOW()
     WHERE user_id = $6`,
    [departmentId || null, rollNumber || null, phone || null, bio || null, portfolioUrl || null, studentId]
  );
  return getProfile(studentId);
};

export const saveCv = async (studentId, file) => {
  if (!file) {
    throw new AppError("CV file is required", 400);
  }

  const cvPath = await saveFile(file);

  await pool.query(
    "UPDATE student_profiles SET cv_path = $1, updated_at = NOW() WHERE user_id = $2",
    [cvPath, studentId]
  );

  return getProfile(studentId);
};




export const addEducation = async (studentId, body) => {
  const { institution, degree, fieldOfStudy, startYear, endYear, cgpa } = body;
  if (!institution || !degree) {
    throw new AppError("Institution and degree are required", 400);
  }
  if (startYear && endYear && Number(endYear) < Number(startYear)) {
    throw new AppError("End year cannot be before start year", 400);
  }
  await pool.query(
    `INSERT INTO education (student_id, institution, degree, field_of_study, start_year, end_year, cgpa)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [studentId, institution, degree, fieldOfStudy || null, startYear || null, endYear || null, cgpa || null]
  );
  return getProfile(studentId);
};

export const deleteEducation = async (studentId, educationId) => {
  const result = await pool.query(
    "DELETE FROM education WHERE id = $1 AND student_id = $2 RETURNING id",
    [educationId, studentId]
  );
  if (result.rows.length === 0) {
    throw new AppError("Education entry not found", 404);
  }
  return getProfile(studentId);
};

// F23: skill tagging (replaces the student's skill list)
export const setSkills = async (studentId, skills) => {
  if (!Array.isArray(skills)) {
    throw new AppError("skills must be a list of names", 400);
  }
  const names = [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM student_skills WHERE student_id = $1", [studentId]);
    for (const name of names) {
      const skill = await client.query(
        `INSERT INTO skills (name) VALUES ($1)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [name]
      );
      await client.query(
        "INSERT INTO student_skills (student_id, skill_id) VALUES ($1, $2)",
        [studentId, skill.rows[0].id]
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return getProfile(studentId);
};

export const listSkills = async () => {
  const result = await pool.query("SELECT id, name FROM skills ORDER BY name");
  return result.rows;
};

export const listDepartments = async () => {
  const result = await pool.query("SELECT id, name FROM departments ORDER BY name");
  return result.rows;
};

// F7: bookmarks
export const saveJob = async (studentId, jobId) => {
  const job = await pool.query(
    "SELECT id FROM job_postings WHERE id = $1 AND status = 'approved'",
    [jobId]
  );
  if (job.rows.length === 0) {
    throw new AppError("Job not found", 404);
  }
  await pool.query(
    "INSERT INTO saved_jobs (student_id, job_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
    [studentId, jobId]
  );
};

export const unsaveJob = async (studentId, jobId) => {
  await pool.query("DELETE FROM saved_jobs WHERE student_id = $1 AND job_id = $2", [studentId, jobId]);
};

export const listSavedJobs = async (studentId) => {
  const result = await pool.query(
    `SELECT j.id, j.title, j.location, j.work_mode, j.deadline, j.status,
            c.name AS company_name, sj.saved_at
     FROM saved_jobs sj
     JOIN job_postings j ON j.id = sj.job_id
     JOIN companies c ON c.id = j.company_id
     WHERE sj.student_id = $1
     ORDER BY sj.saved_at DESC`,
    [studentId]
  );
  return result.rows;
};