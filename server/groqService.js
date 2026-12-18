import Groq from 'groq-sdk';

// Current Groq models (Llama 3.x / older Qwen IDs were retired in 2026).
// gpt-oss-120b is the capable flagship; gpt-oss-20b is the fast/cheap option.
const DEFAULT_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

let client;

function getClient() {
  if (!process.env.GROQ_API_KEY) {
    const err = new Error('GROQ_API_KEY is not configured. Add it to your .env file.');
    err.status = 500;
    throw err;
  }
  if (!client) {
    client = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return client;
}

const GROUNDING_RULE = `You are DocuMind, a precise document assistant.
Answer ONLY using information found in the provided document. Never use outside knowledge.
If the answer cannot be found in the document, say: "I couldn't find that in the uploaded document."
Be concise, clear, and helpful. Use short paragraphs or bullet points when appropriate.
Do not invent names, dates, numbers, or facts.`;

/**
 * Ask a question grounded in the document text.
 * @param {string} documentText
 * @param {string} question
 * @param {Array<{role: 'user'|'assistant', content: string}>} history
 * @param {string} [language] - optional language instruction (bonus: multilingual)
 */
export async function askDocument(documentText, question, history = [], language) {
  const groq = getClient();

  const systemContent = GROUNDING_RULE +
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

  const completion = await groq.chat.completions.create({
    model: DEFAULT_MODEL,
    messages,
    temperature: 0.3,
    max_completion_tokens: 1024,
    include_reasoning: false,
    stream: false,
  });

  return completion.choices?.[0]?.message?.content?.trim() ||
    'The model did not return an answer. Please try again.';
}

const INSIGHT_TYPES = {
  summary: 'Write a concise summary of the document (3-6 sentences).',
  keypoints: 'List the most important key points as bullet points.',
  roles: 'Identify all roles, people, and responsibilities mentioned. Use bullet points.',
  actions: 'Extract all action items, tasks, and deadlines. Use a checklist with owners and due dates where available.',
};

/**
 * Generate a particular document insight.
 */
export async function generateInsight(documentText, type) {
  const instruction = INSIGHT_TYPES[type];
  if (!instruction) {
    const err = new Error('Unknown insight type.');
    err.status = 400;
    throw err;
  }

  const groq = getClient();
  const completion = await groq.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      {
        role: 'system',
        content: `You are DocuMind. Use ONLY the provided document. Do not invent information.\n\n--- DOCUMENT START ---\n${documentText}\n--- DOCUMENT END ---`,
      },
      { role: 'user', content: instruction },
    ],
    temperature: 0.2,
    max_completion_tokens: 1024,
    include_reasoning: false,
  });

  return completion.choices?.[0]?.message?.content?.trim() || '';
}
