const fmt = (d) => (d ? new Date(d).toLocaleDateString() : 'No deadline');

export default function TaskCard({ task, onEdit, onDelete, onStatusChange, onToggleSubtask }) {
  const overdue = task.deadline && task.status !== 'done' && new Date(task.deadline) < new Date();
  const doneSteps = task.subtasks.filter((s) => s.completed).length;

  return (
    <article className={`card task ${task.status === 'done' ? 'is-done' : ''}`}>
      <header className="task-header">
        <h3 className={task.status === 'done' ? 'done' : ''}>{task.title}</h3>
        <span className={`badge ${task.priority}`}>{task.priority}</span>
      </header>

      {task.description && <p className="task-desc">{task.description}</p>}

      <div className="meta">
        <span className="badge neutral">{task.category || 'General'}</span>
        {task.aiGenerated && <span className="badge ai">AI assisted</span>}
        <span className={overdue ? 'overdue' : 'muted'}>
          {overdue ? 'Overdue: ' : ''}
          {fmt(task.deadline)}
        </span>
        {task.subtasks.length > 0 && (
          <span className="muted">
            {doneSteps}/{task.subtasks.length} steps
          </span>
        )}
      </div>

      {task.subtasks.length > 0 && (
        <ul className="card-subtasks">
          {task.subtasks.slice(0, 4).map((step, index) => (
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
          {task.subtasks.length > 4 && (
            <li className="muted">+{task.subtasks.length - 4} more steps (click Edit to view all)</li>
          )}
        </ul>
      )}

      <footer className="task-footer">
        <select
          value={task.status}
          onChange={(e) => onStatusChange(task, e.target.value)}
          aria-label={`Change status for ${task.title}`}
        >
          <option value="todo">To do</option>
          <option value="in-progress">In progress</option>
          <option value="done">Done</option>
        </select>
        <div className="task-actions">
          <button type="button" className="btn" onClick={() => onEdit(task)}>
            Edit
          </button>
          <button type="button" className="btn danger" onClick={() => onDelete(task)}>
            Delete
          </button>
        </div>
      </footer>
    </article>
  );
}
