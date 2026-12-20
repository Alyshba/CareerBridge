import pool from "../../config/db.js";
import { saveFile } from "../../utils/upload.js";

export const getCurrentTime = async () => {
  const result = await pool.query("SELECT CURRENT_TIME;");
  return result.rows;
};