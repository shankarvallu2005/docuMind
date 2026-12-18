export default function Topbar({ title, language, onLanguageChange, languages, onMenu, status }) {
  return (
    <header className="topbar">
      <button className="menu-btn" onClick={onMenu} aria-label="Toggle menu">☰</button>
      <div className="topbar-title">{title}</div>
      <label className="lang-select-wrap" title="Response language">
        <span className="lang-label">Lang</span>
        <select className="lang-select" value={language} onChange={(e) => onLanguageChange(e.target.value)}>
          {languages.map((l) => (
            <option key={l.code} value={l.label}>{l.label}</option>
          ))}
        </select>
      </label>
      <div className="status-pill"><span className="dot"></span> {status}</div>
    </header>
  );
}
