import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const rootDir = path.resolve(__dirname, '..', '..');

export const config = {
  port: Number(process.env.PORT) || 3000,
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  uploadDir: path.join(rootDir, 'uploads'),
  distDir: path.join(rootDir, 'dist'),
  maxFileSizeBytes: 15 * 1024 * 1024,
  maxTextChars: 120_000,
};
