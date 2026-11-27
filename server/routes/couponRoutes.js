import express from 'express';
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  validateCoupon,
} from '../controllers/couponController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { couponValidator } from '../validators/schemas.js';

const router = express.Router();

router.post('/validate', validateCoupon);
router.get('/', protect, authorize('admin'), getCoupons);
router.post('/', protect, authorize('admin'), couponValidator, validateRequest, createCoupon);
router.delete('/:id', protect, authorize('admin'), deleteCoupon);

export default router;
