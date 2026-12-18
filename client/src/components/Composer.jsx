export default function Composer({
  fileName,
  onUpload,
  question,
  onQuestionChange,
  onAsk,
  onMic,
  listening,
  disabled,
  busy,
  onInsight,
  hasDocument,
}) {
  const onSubmit = (e) => {
    e.preventDefault();
    onAsk();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onAsk();
    }
  };

  return (
    <div className="composer-wrap">
      {hasDocument && (
        <div className="insight-bar">
          <span className="insight-label">Quick insights:</span>
          <button className="chip" onClick={() => onInsight('summary')} disabled={busy}>Summary</button>
          <button className="chip" onClick={() => onInsight('keypoints')} disabled={busy}>Key points</button>
          <button className="chip" onClick={() => onInsight('roles')} disabled={busy}>Roles</button>
          <button className="chip" onClick={() => onInsight('actions')} disabled={busy}>Action items</button>
        </div>
      )}

      <div className="upload-strip">
        <label className="upload-btn">
          <input
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
              e.target.value = '';
            }}
          />
          <span className="upload-icon">⬆</span>
          <span>{fileName ? 'Change document' : 'Upload PDF or TXT'}</span>
        </label>
        <span className="file-meta">{fileName || ''}</span>
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <button type="button" className={`mic-btn ${listening ? 'listening' : ''}`} onClick={onMic} title="Speak your question">🎤</button>
        <textarea
          rows={1}
          placeholder="Ask a question about your document…"
          disabled={disabled}
          value={question}
          onChange={(e) => onQuestionChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button type="submit" className="send-btn" disabled={disabled || !question.trim()}>Send ➤</button>
      </form>
      <div className="composer-note">Answers are grounded in your document and powered by Groq. Press Enter to send, Shift+Enter for a new line.</div>
    </div>
  );
}
