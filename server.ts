import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("cbt.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE,
    title TEXT,
    subject TEXT,
    duration INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER,
    question_text TEXT,
    option_a TEXT,
    option_b TEXT,
    option_c TEXT,
    option_d TEXT,
    option_e TEXT,
    correct_option TEXT,
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER,
    student_name TEXT,
    student_id TEXT,
    score INTEGER,
    total_questions INTEGER,
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  
  // Get all exams
  app.get("/api/exams", (req, res) => {
    const exams = db.prepare("SELECT * FROM exams ORDER BY created_at DESC").all();
    res.json(exams);
  });

  // Create exam
  app.post("/api/exams", (req, res) => {
    const { title, subject, duration, questions } = req.body;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    try {
      const insertExam = db.prepare("INSERT INTO exams (code, title, subject, duration) VALUES (?, ?, ?, ?)");
      const examResult = insertExam.run(code, title, subject, duration);
      const examId = examResult.lastInsertRowid;

      const insertQuestion = db.prepare(`
        INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, option_e, correct_option)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const transaction = db.transaction((qs) => {
        for (const q of qs) {
          insertQuestion.run(
            examId,
            q.question_text,
            q.option_a,
            q.option_b,
            q.option_c,
            q.option_d,
            q.option_e,
            q.correct_option
          );
        }
      });

      transaction(questions);
      res.json({ success: true, code, examId });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get exam by code (for students)
  app.get("/api/exams/:code", (req, res) => {
    const exam = db.prepare("SELECT * FROM exams WHERE code = ?").get(req.params.code) as any;
    if (!exam) return res.status(404).json({ error: "Exam not found" });

    const questions = db.prepare("SELECT id, question_text, option_a, option_b, option_c, option_d, option_e FROM questions WHERE exam_id = ?").all(exam.id);
    res.json({ ...exam, questions });
  });

  // Submit result
  app.post("/api/results", (req, res) => {
    const { examId, studentName, studentId, answers } = req.body;
    
    const questions = db.prepare("SELECT id, correct_option FROM questions WHERE exam_id = ?").all(examId) as any[];
    let score = 0;
    
    questions.forEach(q => {
      if (answers[q.id] === q.correct_option) {
        score++;
      }
    });

    const insertResult = db.prepare("INSERT INTO results (exam_id, student_name, student_id, score, total_questions) VALUES (?, ?, ?, ?, ?)");
    insertResult.run(examId, studentName, studentId, score, questions.length);

    res.json({ success: true, score, total: questions.length });
  });

  // Get results for an exam
  app.get("/api/exams/:id/results", (req, res) => {
    const results = db.prepare("SELECT * FROM results WHERE exam_id = ? ORDER BY score DESC").all(req.params.id);
    res.json(results);
  });

  // Delete exam
  app.delete("/api/exams/:id", (req, res) => {
    db.prepare("DELETE FROM exams WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
