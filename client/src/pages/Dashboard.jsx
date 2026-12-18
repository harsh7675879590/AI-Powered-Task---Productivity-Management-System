import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import useTasks from '../hooks/useTasks';
import useDebounce from '../hooks/useDebounce';
import Navbar from '../components/Navbar';
import StatsCards from '../components/StatsCards';
import AISuggestionsPanel from '../components/AISuggestionsPanel';
import FilterBar from '../components/FilterBar';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';

const initialFilters = {
  search: '',
  status: '',
  priority: '',
  category: '',
  overdue: '',
  sort: 'newest',
};

const BOARD_COLUMNS = [
  { key: 'todo', label: 'To do' },
  { key: 'in-progress', label: 'In progress' },
  { key: 'done', label: 'Done' },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [viewMode, setViewMode] = useState('grid');
  const [editing, setEditing] = useState(null); // task object, or {} for a new task
  const [actionError, setActionError] = useState('');

  // Dashboard AI suggestions state
  const [suggestions, setSuggestions] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const debouncedSearch = useDebounce(filters.search);
  const queryFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch]
  );

  const { tasks, categories, stats, loading, error, reload } = useTasks(queryFilters);

  const loadSuggestions = useCallback(async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const { data } = await api.get('/ai/suggestions');
      setSuggestions(data);
    } catch (err) {
      setAiError(getErrorMessage(err, 'Could not load AI suggestions'));
    } finally {
      setAiLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  const refreshAll = async () => {
    await Promise.all([reload(), loadSuggestions()]);
  };

  const run = async (fn) => {
    setActionError('');
    try {
      await fn();
      await refreshAll();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleStatusChange = (task, status) =>
    run(() => api.put(`/tasks/${task._id}`, { status }));

  const handleToggleSubtask = (task, stepIndex) => {
    const subtasks = task.subtasks.map((s, idx) =>
      idx === stepIndex
        ? { title: s.title, completed: !s.completed }
        : { title: s.title, completed: s.completed }
    );
    return run(() => api.put(`/tasks/${task._id}`, { subtasks }));
  };

  const handleDelete = (task) => {
    if (window.confirm(`Delete "${task.title}"?`)) {
      run(() => api.delete(`/tasks/${task._id}`));
    }
  };

  const handleSave = async (data, id) => {
    if (id) await api.put(`/tasks/${id}`, data);
    else await api.post('/tasks', data);
    setEditing(null);
    await refreshAll();
  };

  const handleSelectFocusTask = async (taskId) => {
    const found = tasks.find((t) => t._id === taskId);
    if (found) {
      setEditing(found);
      return;
    }
    try {
      const { data } = await api.get(`/tasks/${taskId}`);
      if (data.task) setEditing(data.task);
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not open task'));
    }
  };

  const handleQuickFilter = (patch) => {
    setFilters((f) => ({ ...f, ...patch }));
  };

  const clearFilters = () => setFilters(initialFilters);
  const hasFilters = Boolean(
    filters.search || filters.status || filters.priority || filters.category || filters.overdue
  );

  return (
    <div className="app-shell">
      <Navbar user={user} aiSource={suggestions?.source} onLogout={logout} />

      <main className="container">
        <StatsCards stats={stats} filters={filters} onQuickFilter={handleQuickFilter} />

        <AISuggestionsPanel
          suggestions={suggestions}
          loading={aiLoading}
          error={aiError}
          onRefresh={loadSuggestions}
          onSelectTask={handleSelectFocusTask}
        />

        <section className="workspace-section" aria-label="Task list">
          <div className="workspace-header">
            <div>
              <h2>Your Tasks</h2>
              <p className="muted">
                {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} shown
                {hasFilters ? ' (filtered)' : ''}
              </p>
            </div>
            <button type="button" className="btn primary new-task-btn" onClick={() => setEditing({})}>
              <Plus size={16} />
              <span>New task</span>
            </button>
          </div>

          <FilterBar
            filters={filters}
            setFilters={setFilters}
            categories={categories}
            stats={stats}
            viewMode={viewMode}
            setViewMode={setViewMode}
          />

          <ErrorMessage message={error || actionError} />

          {loading ? (
            <Loader label="Loading your tasks..." />
          ) : tasks.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'No tasks match your filters' : 'No tasks yet'}
              hint={
                hasFilters
                  ? 'Try clearing a filter or searching with different keywords.'
                  : 'Create your first task and let AI help break it down.'
              }
              action={
                hasFilters ? (
                  <button type="button" className="btn" onClick={clearFilters}>
                    Clear filters
                  </button>
                ) : (
                  <button type="button" className="btn primary" onClick={() => setEditing({})}>
                    <Plus size={16} /> Create first task
                  </button>
                )
              }
            />
          ) : viewMode === 'board' ? (
            <div className="board-grid">
              {BOARD_COLUMNS.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col.key);
                return (
                  <div key={col.key} className="board-column">
                    <div className="board-col-head">
                      <span className={`col-dot col-dot-${col.key}`} />
                      <h3>{col.label}</h3>
                      <span className="tab-count">{colTasks.length}</span>
                    </div>
                    <div className="board-col-list">
                      {colTasks.length === 0 ? (
                        <div className="board-empty">No tasks in {col.label.toLowerCase()}</div>
                      ) : (
                        colTasks.map((t) => (
                          <TaskCard
                            key={t._id}
                            task={t}
                            onEdit={setEditing}
                            onDelete={handleDelete}
                            onStatusChange={handleStatusChange}
                            onToggleSubtask={handleToggleSubtask}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="task-grid">
              {tasks.map((t) => (
                <TaskCard
                  key={t._id}
                  task={t}
                  onEdit={setEditing}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                  onToggleSubtask={handleToggleSubtask}
                />
              ))}
            </div>
          )}
        </section>

        {editing && (
          <TaskForm
            task={editing}
            onSave={handleSave}
            onClose={() => setEditing(null)}
          />
        )}
      </main>
    </div>
  );
}
