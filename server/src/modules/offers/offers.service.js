import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";
import { notify } from "../../utils/notify.js";
import { applyStatus } from "../applications/applications.service.js";
import { saveFile } from "../../utils/upload.js";

export const createOffer = async (employerId, applicationId, file) => {
  if (!applicationId) {
    throw new AppError("applicationId is required", 400);
  }
  if (!file) {
    throw new AppError("Offer letter file is required", 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      `SELECT a.id, a.status FROM applications a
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
    if (application.status !== "interview") {
      throw new AppError("The applicant must be at the interview stage", 400);
    }
    const offerPath = await saveFile(file, client);
    const result = await client.query(
      `INSERT INTO offers (application_id, offer_letter_path)
       VALUES ($1, $2) RETURNING *`,
      [applicationId, offerPath]
    );
    await applyStatus(client, applicationId, "interview", "offered", employerId, "Offer sent");
    await logAction(employerId, "offer_created", "offer", result.rows[0].id, null, client);
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const listMyOffers = async (studentId) => {
  const result = await pool.query(
    `SELECT o.id, o.status, o.offer_letter_path, o.created_at, o.responded_at,
            j.title AS job_title, c.name AS company_name
     FROM offers o
     JOIN applications a ON a.id = o.application_id
     JOIN job_postings j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     WHERE a.student_id = $1
     ORDER BY o.created_at DESC`,
    [studentId]
  );
  return result.rows;
};

// student accepts or rejects. Accepting creates the internship record (F15 starts here)
export const respondToOffer = async (offerId, studentId, decision) => {
  if (!["accepted", "rejected"].includes(decision)) {
    throw new AppError("Decision must be accepted or rejected", 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      `SELECT o.id, o.status, o.application_id, j.title, c.id AS company_id, c.owner_id
       FROM offers o
       JOIN applications a ON a.id = o.application_id
       JOIN job_postings j ON j.id = a.job_id
       JOIN companies c ON c.id = j.company_id
       WHERE o.id = $1 AND a.student_id = $2
       FOR UPDATE OF o, a`,
      [offerId, studentId]
    );
    const offer = found.rows[0];
    if (!offer) {
      throw new AppError("Offer not found", 404);
    }
    if (offer.status !== "pending") {
      throw new AppError("You have already responded to this offer", 400);
    }

    await client.query(
      "UPDATE offers SET status = $1, responded_at = NOW() WHERE id = $2",
      [decision, offerId]
    );

    if (decision === "accepted") {
      await applyStatus(client, offer.application_id, "offered", "hired", studentId, "Offer accepted");
      const internship = await client.query(
        `INSERT INTO internships (application_id, student_id, company_id)
         VALUES ($1, $2, $3) RETURNING id`,
        [offer.application_id, studentId, offer.company_id]
      );
      await client.query(
        `INSERT INTO internship_approval_history (internship_id, old_status, new_status, changed_by, remarks)
         VALUES ($1, NULL, 'pending_approval', $2, 'Created after offer acceptance')`,
        [internship.rows[0].id, studentId]
      );
    } else {
      await applyStatus(client, offer.application_id, "offered", "withdrawn", studentId, "Offer declined");
    }

    await logAction(studentId, `offer_${decision}`, "offer", Number(offerId), null, client);
    await notify(offer.owner_id, "offer", `An offer for "${offer.title}" was ${decision}`, null, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};