import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  getTasks, getStats, getTask, createTask, updateTask, deleteTask,
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();
router.use(protect); // every task route is private

const taskRules = (required) => [
  body('title')
    .if((v, { req }) => required || req.body.title !== undefined)
    .trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 150 }).withMessage('Title must be 150 characters or fewer'),
  body('description').optional().isString().isLength({ max: 2000 }),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('status').optional().isIn(['todo', 'in-progress', 'done']),
  body('category').optional().isString().trim().isLength({ max: 40 }),
  body('deadline').optional({ nullable: true, checkFalsy: true }).isISO8601()
    .withMessage('Deadline must be a valid date'),
  body('subtasks').optional().isArray({ max: 20 }),
  body('subtasks.*.title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('subtasks.*.completed').optional().isBoolean(),
  body('aiGenerated').optional().isBoolean(),
];

const idRule = param('id').isMongoId().withMessage('Invalid task ID');

router.get(
  '/',
  [
    query('status').optional().isIn(['todo', 'in-progress', 'done']),
    query('priority').optional().isIn(['low', 'medium', 'high']),
    query('overdue').optional().isIn(['true', 'false']),
    query('sort').optional().isIn(['newest', 'oldest', 'deadline', 'priority']),
  ],
  validate,
  getTasks
);

// Must be declared before '/:id' or "stats" would be treated as an ID
router.get('/stats', getStats);

router.post('/', taskRules(true), validate, createTask);
router.get('/:id', idRule, validate, getTask);
router.put('/:id', idRule, taskRules(false), validate, updateTask);
router.delete('/:id', idRule, validate, deleteTask);

export default router;
