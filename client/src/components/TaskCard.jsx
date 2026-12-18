import { Calendar, Sparkles, Pencil, Trash2, CheckSquare } from 'lucide-react';

function formatDeadline(dateStr) {
  if (!dateStr) return 'No deadline';
  const d = new Date(dateStr);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((dueStart - todayStart) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Due today';
  if (diffDays === 1) return 'Due tomorrow';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function TaskCard({
  task,
  onEdit,
  onDelete,
  onStatusChange,
  onToggleSubtask,
}) {
  const isDone = task.status === 'done';
  const overdue = Boolean(task.deadline && !isDone && new Date(task.deadline) < new Date());
  const totalSteps = task.subtasks.length;
  const doneSteps = task.subtasks.filter((s) => s.completed).length;
  const stepPct = totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0;

  return (
    <article className={`card task priority-border-${task.priority} ${isDone ? 'is-done' : ''}`}>
      <header className="task-header">
        <div className="task-badges">
          <span className={`badge ${task.priority}`}>{task.priority}</span>
          <span className="badge neutral">{task.category || 'General'}</span>
          {task.aiGenerated && (
            <span className="badge ai" title="Created or enhanced with AI">
              <Sparkles size={11} />
              <span>AI</span>
            </span>
          )}
        </div>

        <div className="task-icon-actions">
          <button
            type="button"
            className="icon-action"
            onClick={() => onEdit(task)}
            title="Edit task"
            aria-label={`Edit ${task.title}`}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-action danger"
            onClick={() => onDelete(task)}
            title="Delete task"
            aria-label={`Delete ${task.title}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </header>

      <h3 className={`task-title ${isDone ? 'done' : ''}`}>{task.title}</h3>

      {task.description && <p className="task-desc">{task.description}</p>}

      {totalSteps > 0 && (
        <div className="subtask-section">
          <div className="subtask-progress-row">
            <span className="subtask-label">
              <CheckSquare size={13} />
              <span>
                Steps {doneSteps}/{totalSteps}
              </span>
            </span>
            <span className="muted">{stepPct}%</span>
          </div>
          <div className="mini-progress">
            <div className="mini-progress-bar" style={{ width: `${stepPct}%` }} />
          </div>
          <ul className="card-subtasks">
            {task.subtasks.slice(0, 3).map((step, index) => (
              <li key={step._id || `${step.title}-${index}`}>
                <label className={step.completed ? 'done' : ''}>
                  <input
                    type="checkbox"
                    checked={step.completed}
                    onChange={() => onToggleSubtask(task, index)}
                  />
                  <span>{step.title}</span>
                </label>
              </li>
            ))}
            {totalSteps > 3 && (
              <li className="more-steps">
                <button type="button" className="link-btn" onClick={() => onEdit(task)}>
                  +{totalSteps - 3} more steps
                </button>
              </li>
            )}
          </ul>
        </div>
      )}

      <footer className="task-footer">
        <span className={`deadline-pill ${overdue ? 'overdue' : ''}`}>
          <Calendar size={13} />
          <span>{overdue ? `Overdue · ${formatDeadline(task.deadline)}` : formatDeadline(task.deadline)}</span>
        </span>

        <select
          className={`status-select status-${task.status}`}
          value={task.status}
          onChange={(e) => onStatusChange(task, e.target.value)}
          aria-label={`Change status for ${task.title}`}
        >
          <option value="todo">To do</option>
          <option value="in-progress">In progress</option>
          <option value="done">Done</option>
        </select>
      </footer>
    </article>
  );
}
