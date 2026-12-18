import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';

export default function ChatArea({
  messages,
  busy,
  onRepeat,
  onStop,
  onTranslate,
  translatingId,
  onSamplePick,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  return (
    <div className="chat-area">
      {messages.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📄</div>
          <h1>Ask anything about your document</h1>
          <p>Upload a PDF or TXT file, then ask questions, get summaries, extract action items, and more. Answers can be translated to your selected language.</p>
          <div className="sample-cards">
            <button className="sample-card" onClick={() => onSamplePick('meeting-notes.txt')}>📝 Meeting notes</button>
            <button className="sample-card" onClick={() => onSamplePick('sample-report.pdf')}>📄 Sample report</button>
          </div>
        </div>
      ) : (
        <div className="messages">
          {messages.map((m) => (
            <MessageBubble
              key={m.id}
              message={m}
              onRepeat={onRepeat}
              onStop={onStop}
              onTranslate={onTranslate}
              isTranslating={translatingId === m.id}
            />
          ))}
          {busy && (
            <div className="message assistant typing">
              <div className="avatar">D</div>
              <div className="bubble typing-dots">Thinking</div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
