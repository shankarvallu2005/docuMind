import path from 'node:path';

const MAX_TEXT_CHARS = 120_000;

/**
 * Extract readable text from an uploaded file.
 * Supports PDF (via pdf-parse) and plain text files.
 */
export async function extractText(filePath, originalName, mimetype) {
  const ext = path.extname(originalName).toLowerCase();

  let text;
  if (ext === '.pdf' || mimetype === 'application/pdf') {
    text = await extractPdfText(filePath);
  } else if (ext === '.txt' || mimetype === 'text/plain' || mimetype === '') {
    const { readFile } = await import('node:fs/promises');
    text = await readFile(filePath, 'utf-8');
  } else {
    const err = new Error('Unsupported file type. Only PDF and TXT files are allowed.');
    err.status = 400;
    throw err;
  }

  text = cleanText(text);
  if (!text || text.trim().length < 10) {
    const err = new Error('Could not extract enough readable text from the file. If this is a scanned PDF, please upload a text-based PDF or a TXT file.');
    err.status = 422;
    throw err;
  }

  return {
    text: text.slice(0, MAX_TEXT_CHARS),
    truncated: text.length > MAX_TEXT_CHARS,
  };
}

async function extractPdfText(filePath) {
  const { readFile } = await import('node:fs/promises');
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
