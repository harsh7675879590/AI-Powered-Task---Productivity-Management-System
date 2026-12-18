import { Sparkles, LogOut, CheckSquare } from 'lucide-react';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'U';
}

export default function Navbar({ user, aiSource, onLogout }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-logo" aria-hidden="true">
            <CheckSquare size={20} />
          </div>
          <div>
            <h1 className="brand-title">AI-Powered Task &amp; Productivity Manager</h1>
            <p className="brand-subtitle">Smart daily planning, progress analytics &amp; AI workflows</p>
          </div>
        </div>

        <div className="navbar-right">
          <span className="ai-status-pill" title="Active AI provider mode">
            <Sparkles size={14} />
            <span>{aiSource === 'gemini' ? 'Gemini AI Active' : 'Mock AI Ready'}</span>
          </span>

          <div className="user-chip">
            <span className="avatar" aria-hidden="true">
              {getInitials(user?.name)}
            </span>
            <div className="user-meta">
              <span className="user-name">{user?.name}</span>
              <span className="user-email">{user?.email}</span>
            </div>
          </div>

          <button type="button" className="btn ghost" onClick={onLogout} title="Log out">
            <LogOut size={16} />
            <span className="hide-xs">Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
