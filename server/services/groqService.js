import Groq from 'groq-sdk';
import { config } from '../config/config.js';
import { AppError } from '../utils/http.js';

let client;

function getClient() {
  if (!config.groqApiKey) {
    throw new AppError('GROQ_API_KEY is not configured. Add it to your .env file.', 500);
  }
  if (!client) {
    client = new Groq({ apiKey: config.groqApiKey });
  }
  return client;
}

const GROUNDING_RULE = `You are DocuMind, a precise document assistant.
Answer ONLY using information found in the provided document. Never use outside knowledge.
If the answer cannot be found in the document, say: "I couldn't find that in the uploaded document."
Be concise, clear, and helpful. Use short paragraphs or bullet points when appropriate.
Do not invent names, dates, numbers, or facts.`;

const INSIGHT_TYPES = {
  summary: 'Write a concise summary of the document (3-6 sentences).',
  keypoints: 'List the most important key points as bullet points.',
  roles: 'Identify all roles, people, and responsibilities mentioned. Use bullet points.',
  actions: 'Extract all action items, tasks, and deadlines. Use a checklist with owners and due dates where available.',
};

async function complete(messages, { temperature = 0.3, maxTokens = 1024 } = {}) {
  const groq = getClient();
  const completion = await groq.chat.completions.create({
    model: config.groqModel,
    messages,
    temperature,
    max_completion_tokens: maxTokens,
    include_reasoning: false,
    stream: false,
  });
  return completion.choices?.[0]?.message?.content?.trim() || '';
}

export async function askDocument({ documentText, question, history = [], language }) {
  const systemContent =
    GROUNDING_RULE +
    (language && language !== 'English' ? `\nRespond in ${language}.` : '') +
    `\n\n--- DOCUMENT START ---\n${documentText}\n--- DOCUMENT END ---`;

  const messages = [
    { role: 'system', content: systemContent },
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content).slice(0, 4000),
    })),
    { role: 'user', content: question },
  ];

  return (await complete(messages, { temperature: 0.3 })) ||
    'The model did not return an answer. Please try again.';
}

export async function generateInsight({ documentText, type, language }) {
  const instruction = INSIGHT_TYPES[type];
  if (!instruction) {
    throw new AppError('Unknown insight type.', 400);
  }

  const langNote = language && language !== 'English' ? ` Respond in ${language}.` : '';
  const content = await complete([
    {
      role: 'system',
      content: `You are DocuMind. Use ONLY the provided document. Do not invent information.${langNote}\n\n--- DOCUMENT START ---\n${documentText}\n--- DOCUMENT END ---`,
    },
    { role: 'user', content: instruction },
  ], { temperature: 0.2 });

  return content;
}

export async function translateText({ text, targetLanguage }) {
  if (!text || !text.trim()) {
    throw new AppError('text is required.', 400);
  }
  if (!targetLanguage || !targetLanguage.trim()) {
    throw new AppError('targetLanguage is required.', 400);
  }

  const content = await complete([
    {
      role: 'system',
      content: `You are a precise translator. Translate the user's text into ${targetLanguage.trim()}.
Preserve meaning, names, numbers, dates, formatting, and bullet points.
Return ONLY the translated text, with no extra commentary.`,
    },
    { role: 'user', content: String(text).slice(0, 8000) },
  ], { temperature: 0.1, maxTokens: 1500 });

  return content || text;
}

export function getSupportedInsightTypes() {
  return Object.keys(INSIGHT_TYPES);
}
