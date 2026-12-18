const $ = (sel) => document.querySelector(sel);

const state = {
  docId: null,
  docName: '',
  history: [], // {role, content}
  chats: loadChats(),
  currentChatId: null,
  busy: false,
};

// --- LocalStorage-backed history (bonus feature) ----------------------------
function loadChats() {
  try {
    return JSON.parse(localStorage.getItem('documind_chats') || '[]');
  } catch {
    return [];
  }
}

function saveChats() {
  if ($('#incognitoToggle').checked) return;
  localStorage.setItem('documind_chats', JSON.stringify(state.chats.slice(0, 30)));
}

function renderHistory() {
  const list = $('#historyList');
  list.innerHTML = '';
  if (!state.chats.length) {
    list.innerHTML = '<div class="incognito-note">No saved chats yet.</div>';
    return;
  }
  state.chats.forEach((chat) => {
    const btn = document.createElement('button');
    btn.className = 'history-item' + (chat.id === state.currentChatId ? ' active' : '');
    btn.textContent = `${chat.name || 'Document'} — ${chat.messages?.[0]?.content?.slice(0, 40) || 'chat'}`;
    btn.title = btn.textContent;
    btn.onclick = () => restoreChat(chat.id);
    list.appendChild(btn);
  });
}

function currentChatRecord() {
  let chat = state.chats.find((c) => c.id === state.currentChatId);
  if (!chat) {
    chat = { id: crypto.randomUUID(), name: state.docName, docId: state.docId, messages: [] };
    state.chats.unshift(chat);
    state.currentChatId = chat.id;
  }
  chat.name = state.docName || chat.name;
  chat.docId = state.docId;
  chat.messages = [...state.history];
  return chat;
}

function restoreChat(id) {
  const chat = state.chats.find((c) => c.id === id);
  if (!chat) return;
  state.currentChatId = id;
  state.docId = chat.docId;
  state.docName = chat.name;
  state.history = [...(chat.messages || [])];
  $('#topbarTitle').textContent = chat.name || 'Conversation';
  $('#fileMeta').textContent = chat.name || '';
  $('#questionInput').disabled = !state.docId;
  $('#sendBtn').disabled = !state.docId;
  $('#insightBar').hidden = !state.docId;
  $('#messages').innerHTML = '';
  $('#emptyState').hidden = true;
  state.history.forEach((m) => addMessage(m.role, m.content, false));
  renderHistory();
}

// --- UI helpers -------------------------------------------------------------
function showError(message) {
  document.querySelectorAll('.error-toast').forEach((el) => el.remove());
  const toast = document.createElement('div');
  toast.className = 'error-toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 6000);
}

function addMessage(role, content, save = true, withActions = false) {
  const empty = $('#emptyState');
  if (empty) empty.hidden = true;

  const wrap = document.createElement('div');
  wrap.className = `message ${role}`;
  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? 'You' : 'D';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = content;

  if (withActions && role === 'assistant') {
    const actions = document.createElement('div');
    actions.className = 'bubble-actions';
    ['Repeat', 'Stop'].forEach((label) => {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.onclick = () => {
        if (label === 'Repeat') speak(content);
        else stopSpeaking();
      };
      actions.appendChild(btn);
    });
    bubble.appendChild(actions);
  }

  wrap.append(avatar, bubble);
  $('#messages').appendChild(wrap);
  $('#chatArea').scrollTop = $('#chatArea').scrollHeight;

  if (save) {
    state.history.push({ role, content });
    currentChatRecord();
    saveChats();
    renderHistory();
  }
  return bubble;
}

function setBusy(busy) {
  state.busy = busy;
  $('#sendBtn').disabled = busy || !state.docId;
  $('#questionInput').disabled = busy || !state.docId;
}

// --- Speech (Web Speech API) -------------------------------------------------
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/[#*`>]/g, '').slice(0, 1200);
  const utter = new SpeechSynthesisUtterance(clean);
  utter.rate = 1;
  window.speechSynthesis.speak(utter);
}

function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function initVoiceInput() {
  const micBtn = $('#micBtn');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    micBtn.title = 'Voice input not supported in this browser';
    micBtn.onclick = () => showError('Voice input is not supported in this browser. Try Chrome or Edge.');
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    $('#questionInput').value = transcript;
    $('#questionInput').focus();
  };
  recognition.onerror = () => micBtn.classList.remove('listening');
  recognition.onend = () => micBtn.classList.remove('listening');
  micBtn.onclick = () => {
    micBtn.classList.add('listening');
    recognition.start();
  };
}

// --- API calls ---------------------------------------------------------------
async function api(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

async function uploadFile(file) {
  if (!file) return;
  const formData = new FormData();
  formData.append('file', file);
  setBusy(true);
  $('#uploadLabel').textContent = 'Processing…';
  try {
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Upload failed');

    state.docId = data.docId;
    state.docName = data.name;
    state.history = [];
    state.currentChatId = null;
    $('#topbarTitle').textContent = data.name;
    $('#fileMeta').textContent = `${data.name} · ${data.characters.toLocaleString()} chars${data.truncated ? ' (truncated)' : ''}`;
    $('#uploadLabel').textContent = file.name;
    $('#questionInput').disabled = false;
    $('#sendBtn').disabled = false;
    $('#insightBar').hidden = false;
    currentChatRecord();
    saveChats();
    renderHistory();
    addMessage('assistant', `📄 I've read **${data.name}**. Ask me anything about it, or try a quick insight below.`);
  } catch (err) {
    showError(err.message);
    $('#uploadLabel').textContent = 'Upload PDF or TXT';
  } finally {
    setBusy(false);
  }
}

async function askQuestion(question) {
  if (!state.docId || !question.trim() || state.busy) return;
  addMessage('user', question);
  $('#questionInput').value = '';
  autoResize();
  setBusy(true);

  const typing = document.createElement('div');
  typing.className = 'message assistant typing';
  typing.innerHTML = '<div class="avatar">D</div><div class="bubble typing-dots">Thinking</div>';
  $('#messages').appendChild(typing);
  $('#chatArea').scrollTop = $('#chatArea').scrollHeight;

  try {
    const data = await api('/api/ask', {
      docId: state.docId,
      question,
      history: state.history.slice(-8, -1),
    });
    typing.remove();
    addMessage('assistant', data.answer, true, true);
    speak(data.answer);
  } catch (err) {
    typing.remove();
    showError(err.message);
  } finally {
    setBusy(false);
    $('#questionInput').focus();
  }
}

async function getInsight(type) {
  if (!state.docId || state.busy) return;
  setBusy(true);
  const label = { summary: 'Summary', keypoints: 'Key points', roles: 'Roles & responsibilities', actions: 'Action items & deadlines' }[type];
  addMessage('user', `Give me the ${label.toLowerCase()} of this document.`);
  try {
    const data = await api('/api/insight', { docId: state.docId, type });
    addMessage('assistant', data.insight, true, true);
    speak(data.insight);
  } catch (err) {
    showError(err.message);
  } finally {
    setBusy(false);
  }
}

function autoResize() {
  const el = $('#questionInput');
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 150) + 'px';
}

// --- Wiring -----------------------------------------------------------------
function init() {
  initVoiceInput();
  renderHistory();

  $('#fileInput').addEventListener('change', (e) => uploadFile(e.target.files[0]));
  $('#newChatBtn').onclick = () => {
    state.docId = null;
    state.docName = '';
    state.history = [];
    state.currentChatId = null;
    $('#topbarTitle').textContent = 'New conversation';
    $('#fileMeta').textContent = '';
    $('#uploadLabel').textContent = 'Upload PDF or TXT';
    $('#questionInput').disabled = true;
    $('#sendBtn').disabled = true;
    $('#insightBar').hidden = true;
    $('#messages').innerHTML = '';
    $('#emptyState').hidden = false;
    $('#fileInput').value = '';
    renderHistory();
  };

  $('#clearHistoryBtn').onclick = () => {
    state.chats = [];
    localStorage.removeItem('documind_chats');
    renderHistory();
  };

  $('#incognitoToggle').onchange = (e) => {
    if (e.target.checked) {
      state.chats = [];
      state.currentChatId = null;
      localStorage.removeItem('documind_chats');
      renderHistory();
    }
  };

  $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('hidden');

  $('#askForm').addEventListener('submit', (e) => {
    e.preventDefault();
    askQuestion($('#questionInput').value.trim());
  });

  $('#questionInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      askQuestion($('#questionInput').value.trim());
    }
  });
  $('#questionInput').addEventListener('input', autoResize);

  $('#insightBar').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-insight]');
    if (chip) getInsight(chip.dataset.insight);
  });

  document.querySelectorAll('.sample-card').forEach((card) => {
    card.onclick = () => {
      const map = {
        resume: 'resume.pdf', jd: 'job-description.txt',
        chat: 'whatsapp-chat.txt', meeting: 'meeting-notes.txt',
      };
      $('#topbarTitle').textContent = map[card.dataset.sample];
      showError('Click "Upload PDF or TXT" and choose a matching file to try this example.');
    };
  });
}

init();
