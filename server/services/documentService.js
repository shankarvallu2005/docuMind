import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { config } from '../config/config.js';
import { AppError } from '../utils/http.js';

export async function extractText(filePath, originalName, mimetype) {
  const ext = path.extname(originalName).toLowerCase();

  let text;
  if (ext === '.pdf' || mimetype === 'application/pdf') {
    text = await extractPdfText(filePath);
  } else if (ext === '.txt' || mimetype === 'text/plain' || mimetype === '') {
    text = await readFile(filePath, 'utf-8');
  } else {
    throw new AppError('Unsupported file type. Only PDF and TXT files are allowed.', 400);
  }

  text = cleanText(text);
  if (!text || text.trim().length < 10) {
    throw new AppError(
      'Could not extract enough readable text from the file. If this is a scanned PDF, please upload a text-based PDF or a TXT file.',
      422
    );
  }

  return {
    text: text.slice(0, config.maxTextChars),
    truncated: text.length > config.maxTextChars,
  };
}

async function extractPdfText(filePath) {
  const { PDFParse } = await import('pdf-parse');
  const buffer = await readFile(filePath);
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    // pdf-parse appends a "-- N of N --" page footer; strip it.
    return (result.text || '').replace(/--\s*\d+\s*of\s*\d+\s*--/g, '');
  } finally {
    await parser.destroy();
  }
}

function cleanText(text) {
  return String(text)
    .replace(/\r\n/g, '\n')
    .replace(/[\t]+/g, ' ')
    .replace(/[ \u00A0]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
