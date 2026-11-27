import express from 'express';
import {
  createFood,
  deleteFood,
  getFoodById,
  getFoods,
  updateFood,
} from '../controllers/foodController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { foodValidator } from '../validators/schemas.js';

const router = express.Router();

router.get('/', getFoods);
router.get('/:id', getFoodById);
router.post('/', protect, authorize('admin'), foodValidator, validateRequest, createFood);
router.put('/:id', protect, authorize('admin'), updateFood);
router.delete('/:id', protect, authorize('admin'), deleteFood);

export default router;
