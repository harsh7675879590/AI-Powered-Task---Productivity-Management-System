import { useEffect, useState } from 'react';
import { Sparkles, X, Plus, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import ErrorMessage from './ErrorMessage';

const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function TaskForm({ task, onSave, onClose }) {
  const isEdit = Boolean(task._id);
  const [form, setForm] = useState({
    title: task.title || '',
    description: task.description || '',
    priority: task.priority || 'medium',
    status: task.status || 'todo',
    category: task.category || 'General',
    deadline: toInputDate(task.deadline),
  });
  const [subtasks, setSubtasks] = useState(task.subtasks || []);
  const [newStep, setNewStep] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // AI state
  const [aiLoading, setAiLoading] = useState(''); // '' | 'describe' | 'breakdown'
  const [aiError, setAiError] = useState('');
  const [aiSource, setAiSource] = useState('');
  const [suggestedSteps, setSuggestedSteps] = useState([]);
  const [usedAI, setUsedAI] = useState(Boolean(task.aiGenerated));

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const askAI = async (kind) => {
    if (!form.title.trim()) {
      setAiError('Enter a task title first so AI has context.');
      return;
    }
    setAiError('');
    setAiLoading(kind);
    try {
      const { data } = await api.post(`/ai/${kind}`, {
        title: form.title,
        category: form.category,
        description: form.description,
      });
      setAiSource(data.source);
      if (kind === 'describe') {
        setForm((f) => ({ ...f, description: data.description }));
      } else {
        setSuggestedSteps(data.steps);
      }
      setUsedAI(true);
    } catch (err) {
      setAiError(getErrorMessage(err, 'AI suggestion failed. You can still fill this in manually.'));
    } finally {
      setAiLoading('');
    }
  };

  const acceptStep = (title) => {
    setSubtasks((s) => [...s, { title, completed: false }]);
    setSuggestedSteps((s) => s.filter((x) => x !== title));
  };

  const acceptAll = () => {
    setSubtasks((s) => [...s, ...suggestedSteps.map((title) => ({ title, completed: false }))]);
    setSuggestedSteps([]);
  };

  const addManualStep = () => {
    const trimmed = newStep.trim();
    if (!trimmed) return;
    setSubtasks((s) => [...s, { title: trimmed, completed: false }]);
    setNewStep('');
  };

  const toggleSub = (i) =>
    setSubtasks((s) => s.map((x, idx) => (idx === i ? { ...x, completed: !x.completed } : x)));

  const removeSub = (i) => setSubtasks((s) => s.filter((_, idx) => idx !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(
        {
          ...form,
          deadline: form.deadline || null,
          subtasks: subtasks.map(({ title, completed }) => ({ title, completed })),
          aiGenerated: usedAI,
        },
        task._id
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save task'));
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="card modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="modal-head">
          <div>
            <h2 id="task-modal-title">{isEdit ? 'Edit task' : 'Create new task'}</h2>
            <p className="muted">Use AI to draft clear descriptions or break big tasks into steps.</p>
          </div>
          <button type="button" className="icon-action" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <ErrorMessage message={error} />

        <label>
          Title
          <input
            name="title"
            placeholder="e.g., Prepare quarterly API review"
            value={form.title}
            onChange={handleChange}
            maxLength={150}
            autoFocus
            required
          />
        </label>

        <label>
          Description
          <textarea
            name="description"
            rows={3}
            placeholder="Add context or generate one with AI..."
            value={form.description}
            onChange={handleChange}
          />
        </label>

        <div className="ai-actions">
          <button
            type="button"
            className="btn ai-btn"
            disabled={Boolean(aiLoading)}
            onClick={() => askAI('describe')}
          >
            <Sparkles size={15} />
            <span>{aiLoading === 'describe' ? 'Writing description...' : 'AI: Write description'}</span>
          </button>
          <button
            type="button"
            className="btn ai-btn"
            disabled={Boolean(aiLoading)}
            onClick={() => askAI('breakdown')}
          >
            <Sparkles size={15} />
            <span>{aiLoading === 'breakdown' ? 'Breaking into steps...' : 'AI: Break into steps'}</span>
          </button>
        </div>

        <ErrorMessage message={aiError} />

        {aiSource === 'mock' && (
          <p className="muted ai-note">
            Using built-in Mock AI Service (set <code>AI_API_KEY</code> in <code>server/.env</code> to switch to live Gemini).
          </p>
        )}

        {suggestedSteps.length > 0 && (
          <div className="suggestions">
            <div className="suggestions-head">
              <strong>AI suggested steps</strong>
              <div className="suggestions-head-actions">
                <button type="button" className="btn small primary" onClick={acceptAll}>
                  Add all ({suggestedSteps.length})
                </button>
                <button
                  type="button"
                  className="btn small ghost"
                  onClick={() => setSuggestedSteps([])}
                >
                  Dismiss
                </button>
              </div>
            </div>
            <ul>
              {suggestedSteps.map((s) => (
                <li key={s}>
                  <span>{s}</span>
                  <button type="button" className="btn small" onClick={() => acceptStep(s)}>
                    <Plus size={13} /> Add
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="steps-box">
          <strong>Action steps ({subtasks.length})</strong>
          {subtasks.length > 0 && (
            <ul className="subtasks">
              {subtasks.map((s, i) => (
                <li key={s._id || `${s.title}-${i}`}>
                  <label className={s.completed ? 'done' : ''}>
                    <input type="checkbox" checked={s.completed} onChange={() => toggleSub(i)} />
                    <span>{s.title}</span>
                  </label>
                  <button
                    type="button"
                    className="icon-action danger"
                    onClick={() => removeSub(i)}
                    aria-label="Remove step"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="add-step-row">
            <input
              type="text"
              placeholder="Add a step manually..."
              value={newStep}
              onChange={(e) => setNewStep(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addManualStep();
                }
              }}
              maxLength={200}
            />
            <button type="button" className="btn" onClick={addManualStep}>
              <Plus size={15} /> Add
            </button>
          </div>
        </div>

        <div className="form-row">
          <label>
            Priority
            <select name="priority" value={form.priority} onChange={handleChange}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            Status
            <select name="status" value={form.status} onChange={handleChange}>
              <option value="todo">To do</option>
              <option value="in-progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </label>
        </div>

        <div className="form-row">
          <label>
            Category
            <input
              name="category"
              placeholder="General, Work, Engineering..."
              value={form.category}
              onChange={handleChange}
              maxLength={40}
            />
          </label>
          <label>
            Deadline
            <input type="date" name="deadline" value={form.deadline} onChange={handleChange} />
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </div>
  );
}
