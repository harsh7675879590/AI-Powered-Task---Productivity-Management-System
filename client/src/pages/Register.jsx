import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckSquare, Sparkles, BarChart3, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import ErrorMessage from '../components/ErrorMessage';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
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

        <h2>Build momentum with structured daily execution.</h2>
        <p className="auth-hero-copy">
          Create your personal workspace in seconds and turn overwhelming goals into clear,
          trackable checklists.
        </p>

        <ul className="auth-feature-list">
          <li>
            <Sparkles size={18} />
            <div>
              <strong>Instant Step Breakdowns</strong>
              <span>Convert vague tasks into concrete steps with one click.</span>
            </div>
          </li>
          <li>
            <BarChart3 size={18} />
            <div>
              <strong>Grid &amp; Kanban Board Views</strong>
              <span>Switch smoothly between filtered cards and status columns.</span>
            </div>
          </li>
          <li>
            <ShieldCheck size={18} />
            <div>
              <strong>Encrypted Passwords</strong>
              <span>Protected with bcrypt hashing and stateless JWT sessions.</span>
            </div>
          </li>
        </ul>
      </aside>

      <main className="auth-main">
        <form className="card auth-card" onSubmit={handleSubmit}>
          <div className="auth-header">
            <span className="brand-pill mobile-only">AI-Powered Task &amp; Productivity Manager</span>
            <h1>Create your account</h1>
            <p className="muted">Start managing your tasks and daily progress.</p>
          </div>

          <ErrorMessage message={error} />

          <label>
            Full name
            <input
              type="text"
              name="name"
              placeholder="Alex Morgan"
              maxLength={60}
              value={form.name}
              onChange={handleChange}
              required
            />
          </label>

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
            Password (min. 8 characters)
            <div className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="At least 8 characters"
                minLength={8}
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
            {submitting ? 'Creating account...' : 'Create account'}
          </button>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
