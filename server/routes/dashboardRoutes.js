import express from 'express';
import {
  getDashboardStats,
  getPopularFoods,
  getSalesAnalytics,
} from '../controllers/dashboardController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', protect, authorize('admin'), getDashboardStats);
router.get('/sales', protect, authorize('admin'), getSalesAnalytics);
router.get('/popular-foods', protect, authorize('admin'), getPopularFoods);

export default router;
