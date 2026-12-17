export default function StatsCards({ stats }) {
  if (!stats) return null;

  const items = [
    { label: 'Total', value: stats.total },
    { label: 'To do', value: stats.todo },
    { label: 'In progress', value: stats.inProgress },
    { label: 'Done', value: stats.done },
    { label: 'Overdue', value: stats.overdue, danger: stats.overdue > 0 },
  ];

  return (
    <section className="stats-section" aria-label="Task statistics">
      <div className="stats-grid">
        {items.map((item) => (
          <div key={item.label} className={`card stat ${item.danger ? 'danger' : ''}`}>
            <span className="stat-value">{item.value}</span>
            <span className="stat-label">{item.label}</span>
          </div>
        ))}
      </div>
      <div className="progress-wrap">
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
        <p className="muted progress-text">{stats.completionRate}% of tasks completed</p>
      </div>
    </section>
  );
}
