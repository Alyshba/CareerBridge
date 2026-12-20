import pool from "../../config/db.js";
import { getProfile } from "../students/students.service.js";
import { getEmployerDashboard } from "../applications/applications.service.js";
import { saveFile } from "../../utils/upload.js";

const STAGES = ["applied", "screening", "shortlisted", "interview", "offered", "hired", "rejected", "withdrawn"];

const countOf = async (sql, params = []) => (await pool.query(sql, params)).rows[0].count;

// F25: placement statistics by department, company and skill
export const placementStats = async () => {
  const byDepartment = await pool.query(
    `SELECT COALESCE(d.name, 'Unassigned') AS department, COUNT(*)::int AS placed
     FROM internships i
     JOIN student_profiles p ON p.user_id = i.student_id
     LEFT JOIN departments d ON d.id = p.department_id
     WHERE i.status <> 'rejected'
     GROUP BY d.name ORDER BY placed DESC`
  );
  const byCompany = await pool.query(
    `SELECT c.name AS company, COUNT(*)::int AS placed
     FROM internships i
     JOIN companies c ON c.id = i.company_id
     WHERE i.status <> 'rejected'
     GROUP BY c.name ORDER BY placed DESC`
  );
  const bySkill = await pool.query(
    `SELECT s.name AS skill, COUNT(DISTINCT i.id)::int AS placed
     FROM internships i
     JOIN student_skills ss ON ss.student_id = i.student_id
     JOIN skills s ON s.id = ss.skill_id
     WHERE i.status <> 'rejected'
     GROUP BY s.name ORDER BY placed DESC LIMIT 15`
  );
  const totals = await pool.query(
    `SELECT COUNT(*) FILTER (WHERE status <> 'rejected')::int AS placed,
            COUNT(*) FILTER (WHERE status = 'completed')::int AS completed
     FROM internships`
  );
  return {
    totals: totals.rows[0],
    byDepartment: byDepartment.rows,
    byCompany: byCompany.rows,
    bySkill: bySkill.rows,
  };
};

// F26: application funnel (counts applications that ever reached each stage)
export const hiringFunnel = async (user) => {
  const isEmployer = user.role === "employer";
  const params = isEmployer ? [user.id] : [];

  const stages = await pool.query(
    `SELECT h.new_status AS stage, COUNT(DISTINCT h.application_id)::int AS count
     FROM application_status_history h
     JOIN applications a ON a.id = h.application_id
     JOIN job_postings j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     ${isEmployer ? "WHERE c.owner_id = $1" : ""}
     GROUP BY h.new_status`,
    params
  );
  const counts = Object.fromEntries(stages.rows.map((r) => [r.stage, r.count]));
  const funnel = STAGES.map((stage) => ({ stage, count: counts[stage] || 0 }));

  const perDay = await pool.query(
    `SELECT a.applied_at::date AS day, COUNT(*)::int AS count
     FROM applications a
     JOIN job_postings j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     WHERE a.applied_at >= CURRENT_DATE - 30 ${isEmployer ? "AND c.owner_id = $1" : ""}
     GROUP BY day ORDER BY day`,
    params
  );

  const applied = counts.applied || 0;
  const hired = counts.hired || 0;
  return {
    funnel,
    hireRatePercent: applied ? Math.round((hired / applied) * 1000) / 10 : 0,
    applicationsPerDay: perDay.rows,
  };
};

// Role-specific dashboards
export const dashboardFor = async (user) => {
  switch (user.role) {
    case "student": {
      const byStatus = await pool.query(
        "SELECT status, COUNT(*)::int AS count FROM applications WHERE student_id = $1 GROUP BY status",
        [user.id]
      );
      const interviews = await pool.query(
        `SELECT i.id, i.scheduled_at, i.mode, j.title AS job_title
         FROM interviews i
         JOIN applications a ON a.id = i.application_id
         JOIN job_postings j ON j.id = a.job_id
         WHERE a.student_id = $1 AND i.status = 'scheduled' AND i.scheduled_at >= NOW()
         ORDER BY i.scheduled_at LIMIT 3`,
        [user.id]
      );
      const unread = await countOf(
        "SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE",
        [user.id]
      );
      const profile = await getProfile(user.id);
      return {
        applicationsByStatus: byStatus.rows,
        upcomingInterviews: interviews.rows,
        unreadNotifications: unread,
        profileCompleteness: profile.completeness,
      };
    }
    case "employer": {
      const base = await getEmployerDashboard(user.id);
      const upcomingInterviews = await countOf(
        `SELECT COUNT(*)::int AS count FROM interviews i
         JOIN applications a ON a.id = i.application_id
         JOIN job_postings j ON j.id = a.job_id
         JOIN companies c ON c.id = j.company_id
         WHERE c.owner_id = $1 AND i.status = 'scheduled' AND i.scheduled_at >= NOW()`,
        [user.id]
      );
      return { ...base, upcomingInterviews };
    }
    case "coordinator":
      return {
        pendingCompanies: await countOf("SELECT COUNT(*)::int AS count FROM companies WHERE verification_status = 'pending'"),
        pendingJobs: await countOf("SELECT COUNT(*)::int AS count FROM job_postings WHERE status = 'pending'"),
        pendingInternships: await countOf("SELECT COUNT(*)::int AS count FROM internships WHERE status = 'pending_approval'"),
        ongoingInternships: await countOf("SELECT COUNT(*)::int AS count FROM internships WHERE status = 'ongoing'"),
        reportsToReview: await countOf("SELECT COUNT(*)::int AS count FROM final_reports WHERE status = 'submitted'"),
      };
    case "evaluator":
      return {
        assignedInternships: await countOf(
          "SELECT COUNT(*)::int AS count FROM internships WHERE faculty_evaluator_id = $1", [user.id]),
        ongoingInternships: await countOf(
          "SELECT COUNT(*)::int AS count FROM internships WHERE faculty_evaluator_id = $1 AND status = 'ongoing'", [user.id]),
        reportsToReview: await countOf(
          `SELECT COUNT(*)::int AS count FROM final_reports r
           JOIN internships i ON i.id = r.internship_id
           WHERE i.faculty_evaluator_id = $1 AND r.status = 'submitted'`, [user.id]),
      };
    default: {
      const usersByRole = await pool.query("SELECT role, COUNT(*)::int AS count FROM users GROUP BY role ORDER BY role");
      const recent = await pool.query(
        `SELECT l.action, l.entity_type, l.created_at, u.full_name AS user_name
         FROM audit_logs l LEFT JOIN users u ON u.id = l.user_id
         ORDER BY l.id DESC LIMIT 10`
      );
      return {
        usersByRole: usersByRole.rows,
        totalJobs: await countOf("SELECT COUNT(*)::int AS count FROM job_postings"),
        totalApplications: await countOf("SELECT COUNT(*)::int AS count FROM applications"),
        totalInternships: await countOf("SELECT COUNT(*)::int AS count FROM internships"),
        recentActivity: recent.rows,
      };
    }
  }
};

// F28: report data and CSV export
export const placementReportRows = async () => {
  const result = await pool.query(
    `SELECT s.full_name AS student, s.email AS student_email, COALESCE(d.name, '') AS department,
            c.name AS company, j.title AS position, i.status, i.start_date, i.end_date,
            (SELECT score FROM evaluations e WHERE e.internship_id = i.id AND e.evaluator_type = 'company_supervisor') AS supervisor_score,
            (SELECT score FROM evaluations e WHERE e.internship_id = i.id AND e.evaluator_type = 'faculty') AS faculty_score
     FROM internships i
     JOIN applications a ON a.id = i.application_id
     JOIN job_postings j ON j.id = a.job_id
     JOIN companies c ON c.id = i.company_id
     JOIN users s ON s.id = i.student_id
     LEFT JOIN student_profiles p ON p.user_id = i.student_id
     LEFT JOIN departments d ON d.id = p.department_id
     ORDER BY i.created_at`
  );
  return result.rows;
};

export const applicationReportRows = async (user) => {
  const isEmployer = user.role === "employer";
  const result = await pool.query(
    `SELECT j.title AS position, c.name AS company, u.full_name AS student, u.email AS student_email,
            a.status, a.applied_at
     FROM applications a
     JOIN job_postings j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     JOIN users u ON u.id = a.student_id
     ${isEmployer ? "WHERE c.owner_id = $1" : ""}
     ORDER BY a.applied_at DESC`,
    isEmployer ? [user.id] : []
  );
  return result.rows;
};

export const toCsv = (rows) => {
  if (rows.length === 0) {
    return "no_data";
  }
  const headers = Object.keys(rows[0]);
  const clean = (value) => {
    if (value === null || value === undefined) return "";
    let text = value instanceof Date ? value.toISOString().slice(0, 19).replace("T", " ") : String(value);
    // stops spreadsheet programs from running text as a formula
    if (typeof value === "string" && /^[=+\-@]/.test(text)) text = `'${text}`;
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers.join(","), ...rows.map((row) => headers.map((h) => clean(row[h])).join(","))].join("\n");
};