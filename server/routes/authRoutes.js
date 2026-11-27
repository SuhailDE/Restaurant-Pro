import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  forgotPassword,
  getAllCustomers,
  getMe,
  login,
  logout,
  register,
  resetPassword,
  updateCustomerAccount,
  updateProfile,
} from '../controllers/authController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  forgotPasswordValidator,
  loginValidator,
  registerValidator,
  resetPasswordValidator,
} from '../validators/schemas.js';

const router = express.Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

router.post('/register', authRateLimiter, registerValidator, validateRequest, register);
router.post('/login', authRateLimiter, loginValidator, validateRequest, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/forgot-password', authRateLimiter, forgotPasswordValidator, validateRequest, forgotPassword);
router.post('/reset-password', authRateLimiter, resetPasswordValidator, validateRequest, resetPassword);

// Admin customer management routes
router.get('/users', protect, authorize('admin'), getAllCustomers);
router.patch('/users/:id', protect, authorize('admin'), updateCustomerAccount);

export default router;
