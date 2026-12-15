
import multer from "multer";
import path from "path";
import crypto from "crypto";
import pool from "../config/db.js";
import AppError from "./AppError.js";

const allowedTypes = [".pdf", ".doc", ".docx"];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedTypes.includes(ext)) {
    return cb(new AppError("Only PDF, DOC or DOCX files are allowed", 400));
  }
  cb(null, true);
};

export const uploadDocument = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Saves the uploaded file in the database and returns its address.
export const saveFile = async (file, db = pool) => {
  const id = crypto.randomUUID();
  const ext = path.extname(file.originalname).toLowerCase();

  await db.query(
    `INSERT INTO files (id, original_name, extension, mime_type, data)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, file.originalname, ext, file.mimetype, file.buffer]
  );

  return `/uploads/${id}`;
};
