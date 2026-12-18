export default function Sidebar({
  chats,
  currentChatId,
  onNewChat,
  onSelectChat,
  onClearHistory,
  incognito,
  onToggleIncognito,
  hidden,
}) {
  return (
    <aside className={`sidebar ${hidden ? 'hidden' : ''}`}>
      <div className="brand">
        <div className="brand-mark">D</div>
        <div>
          <div className="brand-name">DocuMind</div>
          <div className="brand-tag">AI Document Assistant</div>
        </div>
      </div>

      <button className="new-chat-btn" onClick={onNewChat}>
        <span className="plus">+</span> New document
      </button>

      <div className="history-section">
        <div className="history-head">
          <span>Recent chats</span>
          <button className="text-btn" title="Clear history" onClick={onClearHistory}>Clear</button>
        </div>
        <div className="history-list">
          {chats.length === 0 ? (
            <div className="incognito-note">No saved chats yet.</div>
          ) : (
            chats.map((chat) => (
              <button
                key={chat.id}
                className={`history-item ${chat.id === currentChatId ? 'active' : ''}`}
                onClick={() => onSelectChat(chat.id)}
                title={chat.name || 'Document'}
              >
                {(chat.name || 'Document') + ' — ' + (chat.messages?.[0]?.content?.slice(0, 40) || 'chat')}
              </button>
            ))
          )}
        </div>
      </div>

      <div className="sidebar-footer">
        <label className="toggle-row">
          <span>Incognito mode</span>
          <input type="checkbox" checked={incognito} onChange={(e) => onToggleIncognito(e.target.checked)} />
          <span className="toggle-ui"></span>
        </label>
        <div className="incognito-note">Private chats are not saved or shown in history.</div>
      </div>
    </aside>
  );
}
