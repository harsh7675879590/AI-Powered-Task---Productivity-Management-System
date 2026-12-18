import Task from '../models/Task.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  generateDescription,
  generateBreakdown,
  generateDashboardSuggestions,
} from '../services/aiService.js';

export const describe = asyncHandler(async (req, res) => {
  res.json(await generateDescription(req.body.title, req.body.category));
});

export const breakdown = asyncHandler(async (req, res) => {
  res.json(await generateBreakdown(req.body.title, req.body.description));
});

export const suggestions = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(await generateDashboardSuggestions(tasks));
});
