# DocuMind

An AI-powered document assistant. Upload a PDF or TXT file and ask questions about it — get grounded answers as text and speech, plus quick insights (summary, key points, roles, action items).

Built with **React-style vanilla JS + Vite** on the frontend and **Node.js + Express** on the backend. All LLM calls go through the backend using the **Groq API** — the API key is never exposed to the browser.

## Features

- Upload & process PDF/TXT files (text extraction via `pdf-parse`)
- Ask questions via text or voice (Web Speech API)
- Answers grounded strictly in the uploaded document
- Text + spoken responses with play / stop / repeat controls
- Quick insights: summary, key points, roles & responsibilities, action items & deadlines
- Chat history saved in LocalStorage
- Incognito mode (no history stored or displayed)
- Multilingual answers via a language hint in the prompt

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

## Notes

- Documents are stored in memory on the backend keyed by a generated `docId`. Replace the `documents` Map in `server/index.js` with MongoDB/Redis for persistence across restarts.
- Uploaded raw files are deleted from disk immediately after text extraction.
- Maximum upload size: 15 MB. Large documents are truncated at 120,000 characters to stay within model context limits.
