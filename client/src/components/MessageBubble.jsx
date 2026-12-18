export default function MessageBubble({ message, onRepeat, onStop, onTranslate, isTranslating }) {
  const isUser = message.role === 'user';
  return (
    <div className={`message ${isUser ? 'user' : 'assistant'}`}>
      <div className="avatar">{isUser ? 'You' : 'D'}</div>
      <div className="bubble">
        <div className="bubble-content">{message.content}</div>
        {!isUser && (
          <div className="bubble-actions">
            <button onClick={() => onRepeat(message.content)}>Repeat</button>
            <button onClick={onStop}>Stop</button>
            <button onClick={() => onTranslate(message)} disabled={isTranslating}>
              {isTranslating ? 'Translating…' : 'Translate'}
            </button>
          </div>
        )}
        {message.translated && (
          <div className="translation-block">
            <div className="translation-label">Translation ({message.translationLanguage})</div>
            <div>{message.translated}</div>
          </div>
        )}
      </div>
    </div>
  );
}
