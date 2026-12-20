import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";

export const saveMyCompany = async (ownerId, body) => {
  const { name, industry, website, location, description } = body;
  if (!name) {
    throw new AppError("Company name is required", 400);
  }
  const result = await pool.query(
    `INSERT INTO companies (owner_id, name, industry, website, location, description)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (owner_id) DO UPDATE SET
       name = EXCLUDED.name,
       industry = EXCLUDED.industry,
       website = EXCLUDED.website,
       location = EXCLUDED.location,
       description = EXCLUDED.description
     RETURNING *`,
    [ownerId, name, industry, website, location, description]
  );
  return result.rows[0];
};

export const getMyCompany = async (ownerId) => {
  const result = await pool.query("SELECT * FROM companies WHERE owner_id = $1", [ownerId]);
  if (result.rows.length === 0) {
    throw new AppError("Company profile not created yet", 404);
  }
  return result.rows[0];
};

export const listCompaniesByStatus = async (status) => {
  const result = await pool.query(
    `SELECT c.*, u.email AS owner_email
     FROM companies c
     JOIN users u ON u.id = c.owner_id
     WHERE c.verification_status = $1
     ORDER BY c.created_at`,
    [status]
  );
  return result.rows;
};

export const verifyCompany = async (companyId, reviewerId, status) => {
  if (!["verified", "rejected"].includes(status)) {
    throw new AppError("Status must be verified or rejected", 400);
  }
  const result = await pool.query(
    `UPDATE companies SET verification_status = $1, verified_by = $2
     WHERE id = $3 RETURNING *`,
    [status, reviewerId, companyId]
  );
  if (result.rows.length === 0) {
    throw new AppError("Company not found", 404);
  }
  await logAction(reviewerId, `company_${status}`, "company", Number(companyId));
  return result.rows[0];
};