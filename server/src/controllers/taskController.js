import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

// Only these fields can be set by the client (prevents mass assignment of `user`)
const ALLOWED = [
  'title', 'description', 'priority', 'status',
  'category', 'deadline', 'subtasks', 'aiGenerated',
];
const pick = (body) =>
  Object.fromEntries(Object.entries(body).filter(([k]) => ALLOWED.includes(k)));

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };

export const getTasks = asyncHandler(async (req, res) => {
  const { search, status, priority, category, overdue, sort = 'newest' } = req.query;
  const filter = { user: req.user._id };

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (overdue === 'true') {
    filter.status = { $ne: 'done' };
    filter.deadline = { $lt: new Date(), $ne: null };
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    deadline: { deadline: 1 },
  };

  let tasks = await Task.find(filter).sort(sortMap[sort] || sortMap.newest);

  // Priority is a string enum, so rank it in memory (per-user lists are small)
  if (sort === 'priority') {
    tasks = tasks.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
  }
  // Put tasks without a deadline last when sorting by deadline
  if (sort === 'deadline') {
    tasks = tasks.sort((a, b) => {
      const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
      const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
      if (da === db) return 0;
      return da - db;
    });
  }

  const categories = await Task.distinct('category', { user: req.user._id });
  res.json({ count: tasks.length, tasks, categories });
});

export const getStats = asyncHandler(async (req, res) => {
  const user = req.user._id;
  const [total, todo, inProgress, done, overdue] = await Promise.all([
    Task.countDocuments({ user }),
    Task.countDocuments({ user, status: 'todo' }),
    Task.countDocuments({ user, status: 'in-progress' }),
    Task.countDocuments({ user, status: 'done' }),
    Task.countDocuments({ user, status: { $ne: 'done' }, deadline: { $lt: new Date(), $ne: null } }),
  ]);
  const completionRate = total ? Math.round((done / total) * 100) : 0;
  res.json({ total, todo, inProgress, done, overdue, completionRate });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ task });
});

export const createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({ ...pick(req.body), user: req.user._id });
  res.status(201).json({ task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    pick(req.body),
    { new: true, runValidators: true }
  );
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ message: 'Task deleted' });
});
