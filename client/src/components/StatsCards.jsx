import { ListTodo, CircleDot, Clock3, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function StatsCards({ stats }) {
  if (!stats) return null;

  const items = [
    { label: 'Total tasks', value: stats.total, icon: ListTodo, tone: 'indigo' },
    { label: 'To do', value: stats.todo, icon: CircleDot, tone: 'slate' },
    { label: 'In progress', value: stats.inProgress, icon: Clock3, tone: 'amber' },
    { label: 'Completed', value: stats.done, icon: CheckCircle2, tone: 'green' },
    {
      label: 'Overdue',
      value: stats.overdue,
      icon: AlertTriangle,
      tone: stats.overdue > 0 ? 'danger' : 'slate',
    },
  ];

  return (
    <section className="stats-section" aria-label="Task statistics">
      <div className="stats-grid">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className={`card stat stat-${item.tone}`}>
              <div className="stat-top">
                <span className="stat-label">{item.label}</span>
                <span className={`stat-icon stat-icon-${item.tone}`} aria-hidden="true">
                  <Icon size={16} />
                </span>
              </div>
              <span className="stat-value">{item.value}</span>
            </div>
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
