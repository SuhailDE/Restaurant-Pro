import { body } from 'express-validator';

export const registerValidator = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').optional().isString().trim().isLength({ max: 30 }).withMessage('Invalid phone number'),
];

export const loginValidator = [
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

export const forgotPasswordValidator = [
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
];

export const resetPasswordValidator = [
  body('token').isString().notEmpty().withMessage('Reset token is required'),
  body('password').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
];

export const foodValidator = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Dish name must be 2–120 characters'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10–1000 characters'),
  body('price').isFloat({ min: 0.5, max: 5000 }).withMessage('Price must be a valid positive number'),
  body('category').notEmpty().withMessage('Category is required'),
  body('image').isString().notEmpty().withMessage('Dish image is required'),
];

export const categoryValidator = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Category name must be 2–60 characters'),
];

export const orderValidator = [
  body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item'),
  body('items.*.food').notEmpty().withMessage('Food ID is required for every item'),
  body('items.*.quantity').isInt({ min: 1, max: 50 }).withMessage('Quantity must be between 1 and 50'),
  body('deliveryAddress').trim().isLength({ min: 5, max: 250 }).withMessage('Please enter a valid delivery address'),
  body('phone').trim().isLength({ min: 7, max: 30 }).withMessage('Please enter a valid contact number'),
  body('paymentMethod').isIn(['cod', 'stripe']).withMessage('Payment method must be cod or stripe'),
];

export const reservationValidator = [
  body('customerName').trim().isLength({ min: 2, max: 80 }).withMessage('Customer name is required'),
  body('phone').trim().isLength({ min: 7, max: 30 }).withMessage('Valid phone number is required'),
  body('date').isString().notEmpty().withMessage('Reservation date is required'),
  body('time').isString().notEmpty().withMessage('Reservation time is required'),
  body('numberOfGuests').isInt({ min: 1, max: 20 }).withMessage('Guests must be between 1 and 20'),
];

export const reviewValidator = [
  body('food').notEmpty().withMessage('Food item is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').trim().isLength({ min: 4, max: 600 }).withMessage('Comment must be 4–600 characters'),
];

export const couponValidator = [
  body('code').trim().isLength({ min: 3, max: 25 }).withMessage('Coupon code must be 3–25 characters'),
  body('discountType').isIn(['percentage', 'fixed']).withMessage('Discount type must be percentage or fixed'),
  body('discountValue').isFloat({ min: 1 }).withMessage('Discount value must be positive'),
];
