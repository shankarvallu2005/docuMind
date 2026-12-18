import { useMemo, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import ChatArea from './components/ChatArea.jsx';
import Composer from './components/Composer.jsx';
import { useChatHistory } from './hooks/useChatHistory.js';
import { useSpeech } from './hooks/useSpeech.js';
import { LANGUAGES, languageByLabel } from './utils/languages.js';
import { askQuestion, getInsight, translateText, uploadDocument } from './services/api.js';

function makeId() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
}

function makeMessage(role, content, extra = {}) {
  return {
    id: makeId(),
    role,
    content,
    createdAt: Date.now(),
    ...extra,
  };
}

export default function App() {
  const [docId, setDocId] = useState(null);
  const [docName, setDocName] = useState('');
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Ready');
  const [error, setError] = useState('');
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [incognito, setIncognito] = useState(false);
  const [language, setLanguage] = useState('English');
  const [currentChatId, setCurrentChatId] = useState(null);
  const [translatingId, setTranslatingId] = useState(null);

  const { chats, upsertChat, clearChats } = useChatHistory(incognito);
  const selectedLang = useMemo(() => languageByLabel(language), [language]);
  const speech = useSpeech(selectedLang.speech);

  const showError = (msg) => {
    setError(msg);
    window.clearTimeout(showError._t);
    showError._t = window.setTimeout(() => setError(''), 6000);
  };

  const persistChat = (nextMessages, nextDoc = { docId, docName }, chatId = currentChatId) => {
    if (incognito) return chatId;
    const id = chatId || makeId();
    const record = {
      id,
      name: nextDoc.docName || 'Document',
      docId: nextDoc.docId || null,
      messages: nextMessages,
      updatedAt: Date.now(),
    };
    upsertChat(record);
    if (!chatId) setCurrentChatId(id);
    return id;
  };

  const resetChat = () => {
    setDocId(null);
    setDocName('');
    setMessages([]);
    setQuestion('');
    setCurrentChatId(null);
    setStatus('Ready');
    setError('');
  };

  const handleUpload = async (file) => {
    setBusy(true);
    setStatus('Processing document...');
    setError('');
    try {
      const data = await uploadDocument(file);
      const welcome = makeMessage(
        'assistant',
        `I've read "${data.name}". Ask me anything about it, or try a quick insight below.`
      );
      const nextMessages = [welcome];
      setDocId(data.docId);
      setDocName(data.name);
      setMessages(nextMessages);
      setCurrentChatId(null);
      const newId = makeId();
      setCurrentChatId(newId);
      persistChat(nextMessages, { docId: data.docId, docName: data.name }, newId);
      setStatus('Document ready');
    } catch (err) {
      showError(err.message || 'Upload failed.');
      setStatus('Ready');
    } finally {
      setBusy(false);
    }
  };

  const handleAsk = async () => {
    const trimmed = question.trim();
    if (!docId || !trimmed || busy) return;

    const userMsg = makeMessage('user', trimmed);
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setQuestion('');
    setBusy(true);
    setStatus('Thinking...');
    persistChat(nextMessages);

    try {
      const data = await askQuestion({
        docId,
        question: trimmed,
        history: nextMessages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        language,
      });
      const assistantMsg = makeMessage('assistant', data.answer);
      const finalMessages = [...nextMessages, assistantMsg];
      setMessages(finalMessages);
      persistChat(finalMessages);
      speech.speak(data.answer, selectedLang.speech);
      setStatus('Ready');
    } catch (err) {
      showError(err.message || 'Failed to get answer.');
      setStatus('Ready');
    } finally {
      setBusy(false);
    }
  };

  const handleInsight = async (type) => {
    if (!docId || busy) return;
    const labels = {
      summary: 'Summary',
      keypoints: 'Key points',
      roles: 'Roles & responsibilities',
      actions: 'Action items & deadlines',
    };
    const label = labels[type] || type;
    const userMsg = makeMessage('user', `Give me the ${label.toLowerCase()} of this document.`);
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setBusy(true);
    setStatus(`Generating ${label.toLowerCase()}...`);
    persistChat(nextMessages);

    try {
      const data = await getInsight({ docId, type, language });
      const assistantMsg = makeMessage('assistant', data.insight);
      const finalMessages = [...nextMessages, assistantMsg];
      setMessages(finalMessages);
      persistChat(finalMessages);
      speech.speak(data.insight, selectedLang.speech);
      setStatus('Ready');
    } catch (err) {
      showError(err.message || 'Failed to generate insight.');
      setStatus('Ready');
    } finally {
      setBusy(false);
    }
  };

  const handleTranslate = async (message) => {
    if (!message?.content || translatingId) return;
    setTranslatingId(message.id);
    try {
      const data = await translateText({ text: message.content, targetLanguage: language });
      const nextMessages = messages.map((m) =>
        m.id === message.id
          ? { ...m, translated: data.translated, translationLanguage: language }
          : m
      );
      setMessages(nextMessages);
      persistChat(nextMessages);
    } catch (err) {
      showError(err.message || 'Translation failed.');
    } finally {
      setTranslatingId(null);
    }
  };

  const handleMic = () => {
    if (!speech.supported) {
      showError('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    speech.listen(
      (transcript) => setQuestion((prev) => (prev ? `${prev} ${transcript}` : transcript)),
      (msg) => showError(msg)
    );
  };

  const handleSelectChat = (id) => {
    const chat = chats.find((c) => c.id === id);
    if (!chat) return;
    setCurrentChatId(chat.id);
    setDocId(chat.docId || null);
    setDocName(chat.name || '');
    setMessages(Array.isArray(chat.messages) ? chat.messages : []);
    setQuestion('');
    setStatus(chat.docId ? 'Document ready' : 'Ready');
  };

  const handleSamplePick = (name) => {
    showError(`Upload "${name}" from the samples folder to try this example.`);
  };

  return (
    <div className="app-shell">
      <Sidebar
        chats={chats}
        currentChatId={currentChatId}
        onNewChat={resetChat}
        onSelectChat={handleSelectChat}
        onClearHistory={clearChats}
        incognito={incognito}
        onToggleIncognito={setIncognito}
        hidden={sidebarHidden}
      />

      <main className="main">
        <Topbar
          title={docName || 'New conversation'}
          language={language}
          onLanguageChange={setLanguage}
          languages={LANGUAGES}
          onMenu={() => setSidebarHidden((v) => !v)}
          status={busy ? status : 'Ready'}
        />

        <ChatArea
          messages={messages}
          busy={busy}
          onRepeat={(text) => speech.speak(text, selectedLang.speech)}
          onStop={speech.stop}
          onTranslate={handleTranslate}
          translatingId={translatingId}
          onSamplePick={handleSamplePick}
        />

        <Composer
          fileName={docName}
          onUpload={handleUpload}
          question={question}
          onQuestionChange={setQuestion}
          onAsk={handleAsk}
          onMic={handleMic}
          listening={speech.listening}
          disabled={!docId || busy}
          busy={busy}
          onInsight={handleInsight}
          hasDocument={Boolean(docId)}
        />
      </main>

      {error && <div className="error-toast">{error}</div>}
    </div>
  );
}
