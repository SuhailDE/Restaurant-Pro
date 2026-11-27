import express from 'express';
import {
  cancelOrder,
  createOrder,
  createStripeIntent,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { orderValidator } from '../validators/schemas.js';

const router = express.Router();

router.post('/create-payment-intent', protect, createStripeIntent);
router.post('/', protect, orderValidator, validateRequest, createOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/', protect, authorize('admin', 'kitchen'), getAllOrders);
router.get('/:id', protect, getOrderById);
router.patch('/:id/status', protect, authorize('admin', 'kitchen'), updateOrderStatus);
router.patch('/:id/cancel', protect, cancelOrder);

export default router;
