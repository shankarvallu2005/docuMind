import crypto from 'node:crypto';

// In-memory document store (per session).
// In production, swap this for MongoDB / Redis keyed by a real user session.
const documents = new Map();

export const DocumentModel = {
  create({ name, text }) {
    const doc = {
      id: crypto.randomUUID(),
      name,
      text,
      createdAt: Date.now(),
    };
    documents.set(doc.id, doc);
    return doc;
  },

  getById(id) {
    return documents.get(id) || null;
  },

  remove(id) {
    documents.delete(id);
  },
};
