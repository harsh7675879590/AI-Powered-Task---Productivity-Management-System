import asyncHandler from '../utils/asyncHandler.js';
import { generateDescription, generateBreakdown } from '../services/aiService.js';

export const describe = asyncHandler(async (req, res) => {
  res.json(await generateDescription(req.body.title, req.body.category));
});

export const breakdown = asyncHandler(async (req, res) => {
  res.json(await generateBreakdown(req.body.title, req.body.description));
});
