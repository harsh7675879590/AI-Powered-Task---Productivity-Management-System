import { Router } from 'express';
import { body } from 'express-validator';
import { describe, breakdown, suggestions } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();
router.use(protect);

const titleRule = body('title')
  .trim()
  .notEmpty()
  .withMessage('Title is required')
  .isLength({ max: 150 });

router.post('/describe', [titleRule, body('category').optional().isString()], validate, describe);
router.post('/breakdown', [titleRule, body('description').optional().isString()], validate, breakdown);
router.get('/suggestions', suggestions);

export default router;
