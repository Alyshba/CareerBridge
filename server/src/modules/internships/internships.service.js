import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";
import { notify } from "../../utils/notify.js";
import { saveFile } from "../../utils/upload.js";

const INTERNSHIP_SELECT = `
  SELECT i.*, j.title AS job_title, c.name AS company_name, c.owner_id AS company_owner_id,
         s.full_name AS student_name, sup.full_name AS supervisor_name, ev.full_name AS evaluator_name
  FROM internships i
  JOIN applications a ON a.id = i.application_id
  JOIN job_postings j ON j.id = a.job_id
  JOIN companies c ON c.id = i.company_id
  JOIN users s ON s.id = i.student_id
  LEFT JOIN users sup ON sup.id = i.company_supervisor_id
  LEFT JOIN users ev ON ev.id = i.faculty_evaluator_id`;

// if no supervisor is assigned, the company owner supervises
const supervisorOf = (i) => i.company_supervisor_id || i.company_owner_id;

const canView = (i, user) => {
  switch (user.role) {
    case "student":
      return i.student_id === user.id;
    case "employer":
      return i.company_owner_id === user.id || i.company_supervisor_id === user.id;
    case "evaluator":
      return i.faculty_evaluator_id === user.id;
    default:
      return ["coordinator", "admin"].includes(user.role);
  }
};

const loadInternship = async (id, user) => {
  const result = await pool.query(`${INTERNSHIP_SELECT} WHERE i.id = $1`, [id]);
  const internship = result.rows[0];
  if (!internship || !canView(internship, user)) {
    throw new AppError("Internship not found", 404);
  }
  return internship;
};

const requireOngoing = (i) => {
  if (i.status !== "ongoing") {
    throw new AppError("This internship is not ongoing", 400);
  }
};

const assertRole = async (userId, role, label) => {
  const result = await pool.query(
    "SELECT id FROM users WHERE id = $1 AND role = $2 AND is_active = TRUE",
    [userId, role]
  );
  if (result.rows.length === 0) {
    throw new AppError(`${label} must be an existing ${role} user`, 400);
  }
};

export const listInternships = async (user, status) => {
  const params = [];
  const conditions = [];
  if (user.role === "student") {
    params.push(user.id);
    conditions.push(`i.student_id = $${params.length}`);
  } else if (user.role === "employer") {
    params.push(user.id);
    conditions.push(`(c.owner_id = $${params.length} OR i.company_supervisor_id = $${params.length})`);
  } else if (user.role === "evaluator") {
    params.push(user.id);
    conditions.push(`i.faculty_evaluator_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`i.status = $${params.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await pool.query(`${INTERNSHIP_SELECT} ${where} ORDER BY i.created_at DESC`, params);
  return result.rows;
};

export const getInternship = async (id, user) => {
  const internship = await loadInternship(id, user);
  const history = await pool.query(
    `SELECT h.old_status, h.new_status, h.remarks, h.changed_at, u.full_name AS changed_by_name
     FROM internship_approval_history h
     LEFT JOIN users u ON u.id = h.changed_by
     WHERE h.internship_id = $1 ORDER BY h.changed_at, h.id`,
    [id]
  );
  const evaluations = await pool.query(
    "SELECT evaluator_type, score, comments, created_at FROM evaluations WHERE internship_id = $1",
    [id]
  );
  const report = await pool.query(
    "SELECT id, file_path, status, remarks, submitted_at FROM final_reports WHERE internship_id = $1",
    [id]
  );
  return {
    ...internship,
    history: history.rows,
    evaluations: evaluations.rows,
    report: report.rows[0] || null,
  };
};

// F15: coordinator approves or rejects the internship (with history)
export const decideInternship = async (id, coordinatorId, body) => {
  const { decision, remarks, startDate, endDate } = body;
  if (!["approved", "rejected"].includes(decision)) {
    throw new AppError("Decision must be approved or rejected", 400);
  }
  if (decision === "approved") {
    if (!startDate || !endDate) {
      throw new AppError("Start date and end date are required", 400);
    }
    if (new Date(endDate) <= new Date(startDate)) {
      throw new AppError("End date must be after start date", 400);
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      "SELECT status, student_id FROM internships WHERE id = $1 FOR UPDATE",
      [id]
    );
    const current = found.rows[0];
    if (!current) {
      throw new AppError("Internship not found", 404);
    }
    if (current.status !== "pending_approval") {
      throw new AppError("This internship was already decided", 400);
    }
    const newStatus = decision === "approved" ? "ongoing" : "rejected";
    await client.query(
      `UPDATE internships
       SET status = $1, coordinator_id = $2, approval_remarks = $3, start_date = $4, end_date = $5
       WHERE id = $6`,
      [newStatus, coordinatorId, remarks || null, startDate || null, endDate || null, id]
    );
    await client.query(
      `INSERT INTO internship_approval_history (internship_id, old_status, new_status, changed_by, remarks)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, current.status, newStatus, coordinatorId, remarks || null]
    );
    await logAction(coordinatorId, `internship_${decision}`, "internship", Number(id), { remarks }, client);
    await notify(current.student_id, "internship", `Your internship was ${decision}`, `/internships/${id}`, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return getInternship(id, { id: coordinatorId, role: "coordinator" });
};

// F16: coordinator assigns the company supervisor and the faculty evaluator
export const assignSupervisors = async (id, coordinatorId, body) => {
  const { supervisorId, evaluatorId } = body;
  if (!supervisorId && !evaluatorId) {
    throw new AppError("Provide supervisorId and/or evaluatorId", 400);
  }
  const internship = await loadInternship(id, { id: coordinatorId, role: "coordinator" });
  if (internship.status === "rejected") {
    throw new AppError("This internship was rejected", 400);
  }
  if (supervisorId) await assertRole(supervisorId, "employer", "Supervisor");
  if (evaluatorId) await assertRole(evaluatorId, "evaluator", "Evaluator");

  await pool.query(
    `UPDATE internships
     SET company_supervisor_id = COALESCE($1, company_supervisor_id),
         faculty_evaluator_id = COALESCE($2, faculty_evaluator_id)
     WHERE id = $3`,
    [supervisorId || null, evaluatorId || null, id]
  );
  await logAction(coordinatorId, "internship_supervisors_assigned", "internship", Number(id),
    { supervisorId, evaluatorId });
  const link = `/internships/${id}`;
  if (supervisorId) await notify(supervisorId, "internship", "You were assigned as company supervisor", link);
  if (evaluatorId) await notify(evaluatorId, "internship", "You were assigned as faculty evaluator", link);
  await notify(internship.student_id, "internship", "Your supervisors were assigned", link);
  return getInternship(id, { id: coordinatorId, role: "coordinator" });
};

// F17: weekly logbook
export const addLogbookEntry = async (id, user, body) => {
  const { weekNumber, activities, hoursWorked } = body;
  const internship = await loadInternship(id, user);
  requireOngoing(internship);
  if (!Number.isInteger(weekNumber) || weekNumber < 1 || !activities) {
    throw new AppError("weekNumber (1 or more) and activities are required", 400);
  }
  const result = await pool.query(
    `INSERT INTO logbook_entries (internship_id, week_number, activities, hours_worked)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (internship_id, week_number) DO UPDATE
       SET activities = EXCLUDED.activities, hours_worked = EXCLUDED.hours_worked,
           status = 'submitted', supervisor_comment = NULL
       WHERE logbook_entries.status <> 'approved'
     RETURNING *`,
    [id, weekNumber, activities, hoursWorked ?? null]
  );
  if (result.rows.length === 0) {
    throw new AppError("This week was already approved", 400);
  }
  await notify(supervisorOf(internship), "logbook", `Logbook week ${weekNumber} submitted`, `/internships/${id}`);
  return result.rows[0];
};

export const listLogbook = async (id, user) => {
  await loadInternship(id, user);
  const result = await pool.query(
    "SELECT * FROM logbook_entries WHERE internship_id = $1 ORDER BY week_number",
    [id]
  );
  return result.rows;
};

export const reviewLogbookEntry = async (id, entryId, user, body) => {
  const { status, comment } = body;
  const internship = await loadInternship(id, user);
  if (supervisorOf(internship) !== user.id) {
    throw new AppError("Only the company supervisor can review the logbook", 403);
  }
  if (!["approved", "needs_revision"].includes(status)) {
    throw new AppError("Status must be approved or needs_revision", 400);
  }
  const result = await pool.query(
    `UPDATE logbook_entries SET status = $1, supervisor_comment = $2
     WHERE id = $3 AND internship_id = $4 RETURNING *`,
    [status, comment || null, entryId, id]
  );
  if (result.rows.length === 0) {
    throw new AppError("Logbook entry not found", 404);
  }
  await logAction(user.id, `logbook_${status}`, "logbook", Number(entryId));
  await notify(internship.student_id, "logbook", `Logbook week ${result.rows[0].week_number}: ${status}`, `/internships/${id}`);
  return result.rows[0];
};

// F18: attendance and work hours
export const recordAttendance = async (id, user, body) => {
  const { workDate, hoursWorked = 0, status = "present" } = body;
  const internship = await loadInternship(id, user);
  requireOngoing(internship);
  if (!workDate || isNaN(new Date(workDate))) {
    throw new AppError("A valid workDate is required", 400);
  }
  if (!["present", "absent", "leave"].includes(status)) {
    throw new AppError("Status must be present, absent or leave", 400);
  }
  if (typeof hoursWorked !== "number" || hoursWorked < 0 || hoursWorked > 24) {
    throw new AppError("hoursWorked must be between 0 and 24", 400);
  }
  const day = new Date(workDate);
  if (internship.start_date && (day < new Date(internship.start_date) || day > new Date(internship.end_date))) {
    throw new AppError("Date is outside the internship period", 400);
  }
  const result = await pool.query(
    `INSERT INTO attendance_records (internship_id, work_date, hours_worked, status)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (internship_id, work_date) DO UPDATE
       SET hours_worked = EXCLUDED.hours_worked, status = EXCLUDED.status
     RETURNING *`,
    [id, workDate, hoursWorked, status]
  );
  return result.rows[0];
};

export const listAttendance = async (id, user) => {
  await loadInternship(id, user);
  const records = await pool.query(
    "SELECT * FROM attendance_records WHERE internship_id = $1 ORDER BY work_date",
    [id]
  );
  const total = await pool.query(
    "SELECT COALESCE(SUM(hours_worked), 0)::float AS total_hours FROM attendance_records WHERE internship_id = $1",
    [id]
  );
  return { totalHours: total.rows[0].total_hours, records: records.rows };
};

// F19 + F20: company supervisor and faculty evaluator each submit one evaluation
export const submitEvaluation = async (id, user, body) => {
  const { score, comments } = body;
  const internship = await loadInternship(id, user);
  if (!["ongoing", "completed"].includes(internship.status)) {
    throw new AppError("This internship cannot be evaluated yet", 400);
  }
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    throw new AppError("Score must be a whole number from 0 to 100", 400);
  }

  let evaluatorType;
  if (user.role === "employer" && supervisorOf(internship) === user.id) {
    evaluatorType = "company_supervisor";
  } else if (user.role === "evaluator" && internship.faculty_evaluator_id === user.id) {
    evaluatorType = "faculty";
  } else {
    throw new AppError("You are not assigned to evaluate this internship", 403);
  }

  const result = await pool.query(
    `INSERT INTO evaluations (internship_id, evaluator_id, evaluator_type, score, comments)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [id, user.id, evaluatorType, score, comments || null]
  );
  await logAction(user.id, "evaluation_submitted", "internship", Number(id), { evaluatorType, score });
  return result.rows[0];
};

// F21: final report upload and approval
export const submitReport = async (id, user, file) => {
  const internship = await loadInternship(id, user);
  requireOngoing(internship);
  if (!file) {
    throw new AppError("Report file is required", 400);
  }

  const reportPath = await saveFile(file);
  const result = await pool.query(
    `INSERT INTO final_reports (internship_id, file_path) VALUES ($1, $2)
     ON CONFLICT (internship_id) DO UPDATE
       SET file_path = EXCLUDED.file_path, status = 'submitted', remarks = NULL,
           reviewed_by = NULL, submitted_at = NOW()
       WHERE final_reports.status <> 'approved'
     RETURNING *`,
    [id, reportPath]
  );
  if (result.rows.length === 0) {
    throw new AppError("Your report was already approved", 400);
  }
  await logAction(user.id, "report_submitted", "internship", Number(id));
  if (internship.faculty_evaluator_id) {
    await notify(internship.faculty_evaluator_id, "report", "A final report was submitted", `/internships/${id}`);
  }
  return result.rows[0];
};

export const reviewReport = async (id, user, body) => {
  const { status, remarks } = body;
  if (!["approved", "rejected"].includes(status)) {
    throw new AppError("Status must be approved or rejected", 400);
  }
  const internship = await loadInternship(id, user);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `UPDATE final_reports SET status = $1, reviewed_by = $2, remarks = $3
       WHERE internship_id = $4 AND status = 'submitted' RETURNING id`,
      [status, user.id, remarks || null, id]
    );
    if (result.rows.length === 0) {
      throw new AppError("No submitted report to review", 404);
    }
    if (status === "approved") {
      await client.query("UPDATE internships SET status = 'completed' WHERE id = $1", [id]);
      await client.query(
        `INSERT INTO internship_approval_history (internship_id, old_status, new_status, changed_by, remarks)
         VALUES ($1, 'ongoing', 'completed', $2, 'Final report approved')`,
        [id, user.id]
      );
    }
    await logAction(user.id, `report_${status}`, "internship", Number(id), { remarks }, client);
    await notify(internship.student_id, "report", `Your final report was ${status}`, `/internships/${id}`, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return getInternship(id, user);
};

// F24: feedback after completion (student about the internship, company about the student)
export const submitFeedback = async (id, user, body) => {
  const { rating, comments } = body;
  const internship = await loadInternship(id, user);
  if (internship.status !== "completed") {
    throw new AppError("Feedback opens after the internship is completed", 400);
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError("Rating must be a whole number from 1 to 5", 400);
  }
  const fromRole = user.role === "student" ? "student" : "company";
  const result = await pool.query(
    `INSERT INTO internship_feedback (internship_id, given_by, from_role, rating, comments)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [id, user.id, fromRole, rating, comments || null]
  );
  return result.rows[0];
};

export const listStaff = async () => {
  const result = await pool.query(
    `SELECT id, full_name, email, role FROM users
     WHERE role IN ('employer', 'evaluator') AND is_active = TRUE
     ORDER BY role, full_name`
  );
  return result.rows;
};