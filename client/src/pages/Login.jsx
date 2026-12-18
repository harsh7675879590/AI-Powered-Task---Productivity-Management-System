import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckSquare, Sparkles, BarChart3, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import ErrorMessage from '../components/ErrorMessage';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const fillDemo = () => {
    setForm({ email: 'demo@taskmanager.ai', password: 'demo12345' });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-layout">
      <aside className="auth-hero">
        <div className="auth-hero-brand">
          <span className="brand-logo" aria-hidden="true">
            <CheckSquare size={22} />
          </span>
          <span>AI-Powered Task &amp; Productivity Manager</span>
        </div>

        <h2>Organize work clearly. Move faster with AI.</h2>
        <p className="auth-hero-copy">
          Plan daily priorities, track completion progress, and break complex projects into
          actionable steps from one focused workspace.
        </p>

        <ul className="auth-feature-list">
          <li>
            <Sparkles size={18} />
            <div>
              <strong>AI Task Assistant</strong>
              <span>Draft descriptions, generate subtasks, and get daily focus insights.</span>
            </div>
          </li>
          <li>
            <BarChart3 size={18} />
            <div>
              <strong>Live Productivity Analytics</strong>
              <span>Monitor completion rates, overdue deadlines, and active workload.</span>
            </div>
          </li>
          <li>
            <ShieldCheck size={18} />
            <div>
              <strong>Private &amp; Isolated Workspace</strong>
              <span>JWT-authenticated API with user-scoped MongoDB storage.</span>
            </div>
          </li>
        </ul>
      </aside>

      <main className="auth-main">
        <form className="card auth-card" onSubmit={handleSubmit}>
          <div className="auth-header">
            <span className="brand-pill mobile-only">AI-Powered Task &amp; Productivity Manager</span>
            <h1>Welcome back</h1>
            <p className="muted">Sign in to open your task dashboard.</p>
          </div>

          <ErrorMessage message={error} />

          <label>
            Email address
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Password
            <div className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button className="btn primary full-width" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>

          <button type="button" className="btn full-width" onClick={fillDemo}>
            Fill demo account (demo@taskmanager.ai)
          </button>

          <p className="auth-footer">
            New here? <Link to="/register">Create an account</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
