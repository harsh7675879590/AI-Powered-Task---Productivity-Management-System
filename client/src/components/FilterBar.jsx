import { Search, X, LayoutGrid, Columns3 } from 'lucide-react';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'todo', label: 'To do' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

export default function FilterBar({
  filters,
  setFilters,
  categories,
  stats,
  viewMode,
  setViewMode,
}) {
  const update = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));

  const getTabCount = (val) => {
    if (!stats) return null;
    if (val === '') return stats.total;
    if (val === 'todo') return stats.todo;
    if (val === 'in-progress') return stats.inProgress;
    if (val === 'done') return stats.done;
    return null;
  };

  return (
    <div className="controls-stack">
      <div className="controls-top">
        <div className="status-tabs" role="tablist" aria-label="Filter tasks by status">
          {STATUS_TABS.map((tab) => {
            const count = getTabCount(tab.value);
            const active = filters.status === tab.value && !filters.overdue;
            return (
              <button
                key={tab.value || 'all'}
                type="button"
                role="tab"
                aria-selected={active}
                className={`status-tab ${active ? 'active' : ''}`}
                onClick={() => setFilters((f) => ({ ...f, status: tab.value, overdue: '' }))}
              >
                <span>{tab.label}</span>
                {count !== null && <span className="tab-count">{count}</span>}
              </button>
            );
          })}
          {stats?.overdue > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={filters.overdue === 'true'}
              className={`status-tab overdue-tab ${filters.overdue === 'true' ? 'active' : ''}`}
              onClick={() =>
                setFilters((f) => ({
                  ...f,
                  status: '',
                  overdue: f.overdue === 'true' ? '' : 'true',
                }))
              }
            >
              <span>Overdue</span>
              <span className="tab-count">{stats.overdue}</span>
            </button>
          )}
        </div>

        <div className="view-toggle" role="group" aria-label="Switch layout view">
          <button
            type="button"
            className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Grid view"
          >
            <LayoutGrid size={15} />
            <span>Grid</span>
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === 'board' ? 'active' : ''}`}
            onClick={() => setViewMode('board')}
            title="Kanban board view"
          >
            <Columns3 size={15} />
            <span>Board</span>
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-field">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            name="search"
            type="text"
            placeholder="Search tasks by title or description..."
            value={filters.search}
            onChange={update}
            aria-label="Search tasks"
          />
          {filters.search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setFilters((f) => ({ ...f, search: '' }))}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select name="priority" value={filters.priority} onChange={update} aria-label="Filter by priority">
          <option value="">All priorities</option>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </select>

        <select name="category" value={filters.category} onChange={update} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select name="sort" value={filters.sort} onChange={update} aria-label="Sort tasks">
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
          <option value="deadline">Sort: Deadline</option>
          <option value="priority">Sort: Priority</option>
        </select>
      </div>
    </div>
  );
}
