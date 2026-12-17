import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';

export default function useTasks(filters) {
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const [list, summary] = await Promise.all([
        api.get('/tasks', { params }),
        api.get('/tasks/stats'),
      ]);
      setTasks(list.data.tasks);
      setCategories(list.data.categories);
      setStats(summary.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load tasks'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  return { tasks, categories, stats, loading, error, reload: load };
}
