import { ListTodo, CircleDot, Clock3, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function StatsCards({ stats, filters, onQuickFilter }) {
  if (!stats) return null;

  const items = [
    {
      label: 'Total tasks',
      value: stats.total,
      icon: ListTodo,
      tone: 'indigo',
      active: !filters?.status && !filters?.overdue,
      filter: { status: '', overdue: '' },
    },
    {
      label: 'To do',
      value: stats.todo,
      icon: CircleDot,
      tone: 'slate',
      active: filters?.status === 'todo' && !filters?.overdue,
      filter: { status: 'todo', overdue: '' },
    },
    {
      label: 'In progress',
      value: stats.inProgress,
      icon: Clock3,
      tone: 'amber',
      active: filters?.status === 'in-progress' && !filters?.overdue,
      filter: { status: 'in-progress', overdue: '' },
    },
    {
      label: 'Completed',
      value: stats.done,
      icon: CheckCircle2,
      tone: 'green',
      active: filters?.status === 'done' && !filters?.overdue,
      filter: { status: 'done', overdue: '' },
    },
    {
      label: 'Overdue',
      value: stats.overdue,
      icon: AlertTriangle,
      tone: stats.overdue > 0 ? 'danger' : 'slate',
      active: filters?.overdue === 'true',
      filter: { status: '', overdue: filters?.overdue === 'true' ? '' : 'true' },
    },
  ];

  return (
    <section className="stats-section" aria-label="Task statistics">
      <div className="stats-grid">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              className={`card stat stat-btn stat-${item.tone} ${item.active ? 'is-active' : ''}`}
              onClick={() => onQuickFilter?.(item.filter)}
              title={`Filter by ${item.label.toLowerCase()}`}
            >
              <div className="stat-top">
                <span className="stat-label">{item.label}</span>
                <span className={`stat-icon stat-icon-${item.tone}`} aria-hidden="true">
                  <Icon size={16} />
                </span>
              </div>
              <span className="stat-value">{item.value}</span>
            </button>
          );
        })}
      </div>

      <div className="card progress-card">
        <div className="progress-header">
          <span className="progress-title">Overall completion progress</span>
          <span className="progress-metric">
            <strong>{stats.completionRate}%</strong> ({stats.done} of {stats.total} completed)
          </span>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-valuenow={stats.completionRate}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Completion ${stats.completionRate}%`}
        >
          <div className="progress-bar" style={{ width: `${stats.completionRate}%` }} />
        </div>
      </div>
    </section>
  );
}
