import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { logAction } from "../../utils/audit.js";

export const errorHandler = (err, req, res, next) => {
  console.error(err);
  let statusCode = err.statusCode || 500;
  let message = err.message || "Something went wrong on the server";

  if (err.code === "23505") {
    statusCode = 409;
    message = "This record already exists";
  } else if (err.code === "23503") {
    statusCode = 400;
    message = "A linked record does not exist";
  } else if (err.code === "23514" || err.code === "22P02") {
    statusCode = 400;
    message = "Invalid value provided";
  } else if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 400;
    message = "File is too large (maximum 5 MB)";
  }

  res.status(statusCode).json({ success: false, message });
};