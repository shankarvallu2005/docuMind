import fs from 'node:fs';
import { DocumentModel } from '../models/documentModel.js';
import { extractText } from '../services/documentService.js';
import { askDocument, generateInsight, translateText } from '../services/groqService.js';
import { AppError } from '../utils/http.js';

function getDocumentOrThrow(docId) {
  const doc = DocumentModel.getById(docId);
  if (!doc) {
    throw new AppError('Document not found or expired. Please upload it again.', 404);
  }
  return doc;
}

export const DocumentController = {
  health(_req, res) {
    res.json({ ok: true, groqConfigured: Boolean(process.env.GROQ_API_KEY) });
  },

  async upload(req, res) {
    if (!req.file) {
      throw new AppError('No file was uploaded.', 400);
    }

    try {
      const { text, truncated } = await extractText(
        req.file.path,
        req.file.originalname,
        req.file.mimetype
      );

      fs.unlink(req.file.path, () => {});

      const doc = DocumentModel.create({
        name: req.file.originalname,
        text,
      });

      res.json({
        docId: doc.id,
        name: doc.name,
        characters: text.length,
        truncated,
        preview: text.slice(0, 240),
      });
    } catch (err) {
      fs.unlink(req.file.path, () => {});
      throw err;
    }
  },

  async ask(req, res) {
    const { docId, question, history, language } = req.body || {};
    if (!docId || typeof docId !== 'string') {
      throw new AppError('docId is required.', 400);
    }
    if (!question || typeof question !== 'string' || !question.trim()) {
      throw new AppError('question is required.', 400);
    }

    const doc = getDocumentOrThrow(docId);
    const safeHistory = Array.isArray(history)
      ? history.filter((m) => m && typeof m.content === 'string' && ['user', 'assistant'].includes(m.role))
      : [];

    const answer = await askDocument({
      documentText: doc.text,
      question: question.trim().slice(0, 4000),
      history: safeHistory,
      language: typeof language === 'string' ? language : undefined,
    });

    res.json({ answer });
  },

  async insight(req, res) {
    const { docId, type, language } = req.body || {};
    if (!docId || typeof docId !== 'string') {
      throw new AppError('docId is required.', 400);
    }

    const doc = getDocumentOrThrow(docId);
    const insight = await generateInsight({
      documentText: doc.text,
      type,
      language: typeof language === 'string' ? language : undefined,
    });

    res.json({ insight, type });
  },

  async translate(req, res) {
    const { text, targetLanguage } = req.body || {};
    const translated = await translateText({
      text: typeof text === 'string' ? text : '',
      targetLanguage: typeof targetLanguage === 'string' ? targetLanguage : '',
    });
    res.json({ translated, targetLanguage });
  },
};
