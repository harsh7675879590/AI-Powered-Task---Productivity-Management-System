export default function FilterBar({ filters, setFilters, categories }) {
  const update = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <div className="filter-bar">
      <input
        name="search"
        type="search"
        placeholder="Search tasks..."
        value={filters.search}
        onChange={update}
        aria-label="Search tasks"
      />
      <select name="status" value={filters.status} onChange={update} aria-label="Filter by status">
        <option value="">All statuses</option>
        <option value="todo">To do</option>
        <option value="in-progress">In progress</option>
        <option value="done">Done</option>
      </select>
      <select name="priority" value={filters.priority} onChange={update} aria-label="Filter by priority">
        <option value="">All priorities</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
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
        <option value="newest">Newest</option>
        <option value="oldest">Oldest</option>
        <option value="deadline">Deadline</option>
        <option value="priority">Priority</option>
      </select>
    </div>
  );
}
