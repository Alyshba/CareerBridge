import pool from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import { saveFile } from "../../utils/upload.js";

export const addQuestion = async (body) => {
  const { category, question, keywords, maxScore = 10 } = body;
  if (!category || !question || !keywords) {
    throw new AppError("category, question and keywords are required", 400);
  }
  if (!Number.isInteger(maxScore) || maxScore < 1 || maxScore > 100) {
    throw new AppError("maxScore must be a whole number from 1 to 100", 400);
  }
  const cleanKeywords = String(keywords).split(",").map((k) => k.trim().toLowerCase()).filter(Boolean).join(",");
  if (!cleanKeywords) {
    throw new AppError("Provide at least one keyword", 400);
  }
  const result = await pool.query(
    `INSERT INTO mock_questions (category, question, keywords, max_score)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [category, question, cleanKeywords, maxScore]
  );
  return result.rows[0];
};

export const listQuestions = async () => {
  const result = await pool.query("SELECT * FROM mock_questions ORDER BY category, id");
  return result.rows;
};

export const listCategories = async () => {
  const result = await pool.query(
    "SELECT category, COUNT(*)::int AS questions FROM mock_questions GROUP BY category ORDER BY category"
  );
  return result.rows;
};

export const startAttempt = async (studentId, body) => {
  const count = Math.min(Math.max(parseInt(body.count) || 5, 1), 10);
  const params = body.category ? [body.category] : [];
  const questions = await pool.query(
    `SELECT id, category, question, max_score FROM mock_questions
     ${body.category ? "WHERE category = $1" : ""}
     ORDER BY RANDOM() LIMIT ${count}`,
    params
  );
  if (questions.rows.length === 0) {
    throw new AppError("No questions available for this category", 404);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const attempt = await client.query(
      "INSERT INTO mock_attempts (student_id) VALUES ($1) RETURNING id",
      [studentId]
    );
    const attemptId = attempt.rows[0].id;
    for (const q of questions.rows) {
      await client.query(
        "INSERT INTO mock_answers (attempt_id, question_id) VALUES ($1, $2)",
        [attemptId, q.id]
      );
    }
    await client.query("COMMIT");
    return { attemptId, questions: questions.rows };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// scoring: share of the question's keywords found in the answer (very short answers score 0)
export const submitAnswers = async (attemptId, studentId, answers) => {
  if (!Array.isArray(answers)) {
    throw new AppError("answers must be a list", 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const attempt = await client.query(
      "SELECT id, completed_at FROM mock_attempts WHERE id = $1 AND student_id = $2 FOR UPDATE",
      [attemptId, studentId]
    );
    if (attempt.rows.length === 0) {
      throw new AppError("Attempt not found", 404);
    }
    if (attempt.rows[0].completed_at) {
      throw new AppError("This attempt was already submitted", 400);
    }

    const rows = await client.query(
      `SELECT a.id, a.question_id, q.question, q.keywords, q.max_score
       FROM mock_answers a JOIN mock_questions q ON q.id = a.question_id
       WHERE a.attempt_id = $1 ORDER BY a.id`,
      [attemptId]
    );

    let total = 0;
    let possible = 0;
    const results = [];
    for (const row of rows.rows) {
      const given = answers.find((a) => Number(a.questionId) === row.question_id);
      const text = String(given?.answerText || "").trim();
      const lower = text.toLowerCase();
      const keywords = row.keywords.split(",");
      const matched = keywords.filter((k) => lower.includes(k));
      const words = text.split(/\s+/).filter(Boolean).length;
      const score = words < 5 ? 0 : Math.round((row.max_score * matched.length) / keywords.length);

      await client.query("UPDATE mock_answers SET answer_text = $1, score = $2 WHERE id = $3", [text, score, row.id]);
      total += score;
      possible += row.max_score;
      results.push({
        questionId: row.question_id,
        question: row.question,
        score,
        maxScore: row.max_score,
        missingKeywords: keywords.filter((k) => !matched.includes(k)),
      });
    }

    await client.query(
      "UPDATE mock_attempts SET total_score = $1, completed_at = NOW() WHERE id = $2",
      [total, attemptId]
    );
    await client.query("COMMIT");
    return {
      attemptId: Number(attemptId),
      totalScore: total,
      maxScore: possible,
      percent: possible ? Math.round((total / possible) * 100) : 0,
      results,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const listMyAttempts = async (studentId) => {
  const result = await pool.query(
    `SELECT t.id, t.total_score, t.started_at, t.completed_at,
            COALESCE(SUM(q.max_score), 0)::int AS max_score
     FROM mock_attempts t
     LEFT JOIN mock_answers a ON a.attempt_id = t.id
     LEFT JOIN mock_questions q ON q.id = a.question_id
     WHERE t.student_id = $1
     GROUP BY t.id
     ORDER BY t.id DESC`,
    [studentId]
  );
  return result.rows;
};