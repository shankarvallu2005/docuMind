import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { extractText } from './documentProcessor.js';
import { askDocument, generateInsight } from './groqService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const port = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// --- Upload setup -----------------------------------------------------------
const uploadDir = path.join(rootDir, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = crypto.randomUUID();
    cb(null, `${safe}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pdf' || ext === '.txt') return cb(null, true);
    cb(new Error('Only PDF and TXT files are allowed.'));
  },
});

// --- In-memory document store (per session) --------------------------------
// In production, swap this for MongoDB / Redis keyed by a real user session.
const documents = new Map();

function getDocument(docId) {
  const doc = documents.get(docId);
  if (!doc) {
    const err = new Error('Document not found or expired. Please upload it again.');
    err.status = 404;
    throw err;
  }
  return doc;
}

// --- Routes -----------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, groqConfigured: Boolean(process.env.GROQ_API_KEY) });
});

app.post('/api/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file was uploaded.' });
    }

    const { text, truncated } = await extractText(
      req.file.path,
      req.file.originalname,
      req.file.mimetype
    );

    // Remove the raw file from disk immediately; we only need the text.
    fs.unlink(req.file.path, () => {});

    const docId = crypto.randomUUID();
    documents.set(docId, {
      id: docId,
      name: req.file.originalname,
      text,
      createdAt: Date.now(),
    });

    res.json({
      docId,
      name: req.file.originalname,
      characters: text.length,
      truncated,
      preview: text.slice(0, 240),
    });
  } catch (err) {
    if (req.file) fs.unlink(req.file.path, () => {});
    next(err);
  }
});

app.post('/api/ask', async (req, res, next) => {
  try {
    const { docId, question, history, language } = req.body || {};
    if (!docId || typeof docId !== 'string') {
      return res.status(400).json({ error: 'docId is required.' });
    }
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'question is required.' });
    }

    const doc = getDocument(docId);
    const safeHistory = Array.isArray(history)
      ? history.filter((m) => m && typeof m.content === 'string' && ['user', 'assistant'].includes(m.role))
      : [];

    const answer = await askDocument(
      doc.text,
      question.trim().slice(0, 4000),
      safeHistory,
      typeof language === 'string' ? language : undefined
    );

    res.json({ answer });
  } catch (err) {
    next(err);
  }
});

app.post('/api/insight', async (req, res, next) => {
  try {
    const { docId, type } = req.body || {};
    if (!docId || typeof docId !== 'string') {
      return res.status(400).json({ error: 'docId is required.' });
    }
    const doc = getDocument(docId);
    const insight = await generateInsight(doc.text, type);
    res.json({ insight, type });
  } catch (err) {
    next(err);
  }
});

// --- Error handler ----------------------------------------------------------
app.use((err, _req, res, _next) => {
  console.error('[documind]', err.message || err);
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File is too large. Maximum size is 15 MB.' });
  }
  const status = err.status || (err instanceof multer.MulterError ? 400 : 500);
  res.status(status).json({ error: err.message || 'Something went wrong on the server.' });
});

// Serve the built frontend when available.
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.listen(port, () => {
  console.log(`DocuMind backend running on http://localhost:${port}`);
});
