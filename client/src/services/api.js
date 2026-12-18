export async function apiFetch(path, { method = 'GET', body, isForm = false } = {}) {
  const res = await fetch(path, {
    method,
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function uploadDocument(file) {
  const formData = new FormData();
  formData.append('file', file);
  return apiFetch('/api/upload', { method: 'POST', body: formData, isForm: true });
}

export function askQuestion(payload) {
  return apiFetch('/api/ask', { method: 'POST', body: payload });
}

export function getInsight(payload) {
  return apiFetch('/api/insight', { method: 'POST', body: payload });
}

export function translateText(payload) {
  return apiFetch('/api/translate', { method: 'POST', body: payload });
}
