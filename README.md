# DocuMind

An AI-powered document assistant. Upload a PDF or TXT file and ask questions about it — get grounded answers as text and speech, plus quick insights (summary, key points, roles, action items). Answers and insight can also be translated into the selected language.

## Architecture

- **Frontend** — React components (`client/src/components`), hooks (`client/src/hooks`), services (`client/src/services`), built with Vite.
- **Backend** — MVC-style Express app:
  - `server/models` — in-memory document store (swap for MongoDB/Redis in production)
  - `server/services` — text extraction and Groq LLM calls
  - `server/controllers` — request handling
  - `server/routes` — `/api` routes
  - `server/middlewares` — upload + error handling
  - `server/config` — environment-backed configuration

All LLM calls go through the backend using the **Groq API** — the API key is never exposed to the browser.

## Features

- Upload & process PDF/TXT files (text extraction via `pdf-parse`)
- Ask questions via text or voice (Web Speech API)
- Answers grounded strictly in the uploaded document
- Text + spoken responses with repeat / stop controls
- Quick insights: summary, key points, roles & responsibilities, action items & deadlines
- **Language translation**: choose response language in the top bar; use **Translate** on any assistant message; insights also honor selected language
- Chat history saved in LocalStorage
- Incognito mode (no history stored or displayed)
- Responsive dark UI

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file from the example and add your Groq API key:

   ```bash
   copy .env.example .env
   ```

   Then edit `.env`:

   ```env
   GROQ_API_KEY=gsk_your_real_key_here
   ```

   Get a key at https://console.groq.com/keys

   The app defaults to `openai/gpt-oss-120b` (capable). For a faster, cheaper
   option set `GROQ_MODEL=openai/gpt-oss-20b` in `.env`. Older Llama 3.x IDs
   were retired by Groq in 2026 and will not work.

3. Start the app:

   ```bash
   npm run dev
   ```

   Frontend: http://localhost:5173
   Backend: http://localhost:3000

   For production-style run: `npm run build` then `npm start` (serves the built frontend from the Express server on port 3000).

## Try it out

A sample document is included at `samples/meeting-notes.txt`. Upload it and try:

- "What were the decisions made?"
- "What tasks were assigned to Tom?"
- "List all deadlines."
- Click the **Action items** chip for a checklist.
- Select **Hindi** (or another language) in the top bar, then click **Translate** on an answer.

## Notes

- Documents are stored in memory on the backend keyed by a generated `docId`. Replace `DocumentModel` in `server/models/documentModel.js` with MongoDB/Redis for persistence across restarts.
- Uploaded raw files are deleted from disk immediately after text extraction.
- Maximum upload size: 15 MB. Large documents are truncated at 120,000 characters to stay within model context limits.
