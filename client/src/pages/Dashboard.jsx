import { useMemo, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import useTasks from '../hooks/useTasks';
import useDebounce from '../hooks/useDebounce';
import StatsCards from '../components/StatsCards';
import FilterBar from '../components/FilterBar';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';

const initialFilters = { search: '', status: '', priority: '', category: '', sort: 'newest' };

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [editing, setEditing] = useState(null); // task object, or {} for a new task
  const [actionError, setActionError] = useState('');

  const debouncedSearch = useDebounce(filters.search);
  const queryFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch]
  );

  const { tasks, categories, stats, loading, error, reload } = useTasks(queryFilters);

  const run = async (fn) => {
    setActionError('');
    try {
      await fn();
      await reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleStatusChange = (task, status) =>
    run(() => api.put(`/tasks/${task._id}`, { status }));

  const handleToggleSubtask = (task, stepIndex) => {
    const subtasks = task.subtasks.map((s, idx) =>
      idx === stepIndex ? { title: s.title, completed: !s.completed } : { title: s.title, completed: s.completed }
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
    await reload();
  };

  const clearFilters = () => setFilters(initialFilters);
  const hasFilters = Boolean(filters.search || filters.status || filters.priority || filters.category);

  return (
    <div className="container">
      <header className="topbar">
        <div>
          <h1>AI-Powered Task &amp; Productivity Manager</h1>
          <p className="muted">Plan daily priorities, track progress, and break down work with AI.</p>
        </div>
        <div className="topbar-user">
          <span className="user-greeting">Hi, {user.name}</span>
          <button type="button" className="btn" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <StatsCards stats={stats} />

      <div className="toolbar">
        <FilterBar filters={filters} setFilters={setFilters} categories={categories} />
        <button type="button" className="btn primary new-task-btn" onClick={() => setEditing({})}>
          + New task
        </button>
      </div>

      <ErrorMessage message={error || actionError} />

      {loading ? (
        <Loader label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No tasks match your filters' : 'No tasks yet'}
          hint={hasFilters ? 'Try clearing a filter or changing your search.' : 'Create your first task to get started.'}
          action={
            hasFilters ? (
              <button type="button" className="btn" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={() => setEditing({})}>
                Create task
              </button>
            )
          }
        />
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

      {editing && (
        <TaskForm
          task={editing}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
