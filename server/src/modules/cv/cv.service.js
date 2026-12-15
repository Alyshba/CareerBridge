import path from "path";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import mammoth from "mammoth";
import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { saveFile } from "../../utils/upload.js";

const DEGREE = /\b(bachelor|master|bscs|bsse|bsc|msc|mphil|ph\.?d|intermediate|f\.?sc|matric|diploma|a-levels?|o-levels?)\b/i;
const INSTITUTION = /\b(university|college|institute|academy)\b/i;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// whole-word match that also works for names like C++ or Node.js
const hasWord = (text, word) =>
  new RegExp(`(^|[^a-z0-9+#])${escapeRegex(word.toLowerCase())}($|[^a-z0-9+#])`).test(text);


const extractText = async (cvPath) => {
  const id = path.basename(cvPath);

  const result = await pool.query(
    "SELECT extension, data FROM files WHERE id = $1",
    [id]
  );

  const file = result.rows[0];

  if (!file) {
    throw new AppError("CV file was not found. Upload it again.", 404);
  }

  if (file.extension === ".pdf") {
    return (await pdfParse(file.data)).text;
  }

  if (file.extension === ".docx") {
    return (await mammoth.extractRawText({ buffer: file.data })).value;
  }

  throw new AppError("Only PDF and DOCX files can be read automatically", 400);
};


// returns suggestions only. The student reviews them before anything is saved.
export const parseMyCv = async (studentId) => {
  const profile = await pool.query("SELECT cv_path FROM student_profiles WHERE user_id = $1", [studentId]);
  const cvPath = profile.rows[0]?.cv_path;
  if (!cvPath) {
    throw new AppError("Upload your CV first", 400);
  }

  const text = await extractText(cvPath);
  const lower = text.toLowerCase();

  const known = await pool.query("SELECT name FROM skills ORDER BY name");
  const skills = known.rows.map((r) => r.name).filter((name) => hasWord(lower, name));

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length >= 5 && l.length <= 160);
  const education = [...new Set(lines.filter((l) => DEGREE.test(l) || INSTITUTION.test(l)))].slice(0, 6);

  return { skills, education };
};

// adds the confirmed skills to the profile (keeps existing ones)
export const addSkills = async (studentId, skills) => {
  if (!Array.isArray(skills) || skills.length === 0) {
    throw new AppError("Send a list of skills to add", 400);
  }
  const names = [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const name of names) {
      const skill = await client.query(
        `INSERT INTO skills (name) VALUES ($1)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [name]
      );
      await client.query(
        "INSERT INTO student_skills (student_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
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
  return { added: names };
};