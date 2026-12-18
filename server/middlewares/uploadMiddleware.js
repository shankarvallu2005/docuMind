import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { config } from '../config/config.js';
import { AppError } from '../utils/http.js';

fs.mkdirSync(config.uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.uploadDir),
  filename: (_req, file, cb) => {
    const safe = crypto.randomUUID();
    cb(null, `${safe}${path.extname(file.originalname).toLowerCase()}`);
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: { fileSize: config.maxFileSizeBytes },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pdf' || ext === '.txt') return cb(null, true);
    cb(new AppError('Only PDF and TXT files are allowed.', 400));
  },
}).single('file');
