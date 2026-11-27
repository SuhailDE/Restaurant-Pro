import express from 'express';
import {
  createReview,
  deleteReview,
  getReviews,
  moderateReview,
} from '../controllers/reviewController.js';
import { authorize, optionalAuth, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { reviewValidator } from '../validators/schemas.js';

const router = express.Router();

router.get('/', optionalAuth, getReviews);
router.post('/', protect, reviewValidator, validateRequest, createReview);
router.patch('/:id/moderate', protect, authorize('admin'), moderateReview);
router.delete('/:id', protect, deleteReview);

export default router;
