import crypto from 'crypto';
import Coupon from '../models/Coupon.js';
import Food from '../models/Food.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { createPaymentIntent, verifyStripePayment } from '../services/stripeService.js';
import { emitOrderCreated, emitOrderStatusUpdated } from '../socket.js';

const FREE_DELIVERY_THRESHOLD = 45;
const STANDARD_DELIVERY_FEE = 4.99;

// Track recent submission keys in memory to prevent accidental duplicate clicks
const recentSubmissionTokens = new Map();

async function calculateServerOrderTotals(items, couponCode = '') {
  if (!Array.isArray(items) || items.length === 0) {
    throw Object.assign(new Error('Order must contain at least one item.'), { statusCode: 400 });
  }

  const resolvedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
    const food = await Food.findById(item.food);
    if (!food) {
      throw Object.assign(new Error('One or more items are no longer on the menu.'), { statusCode: 404 });
    }
    if (food.availability === false) {
      throw Object.assign(new Error(`"${food.name}" is currently unavailable.`), { statusCode: 400 });
    }
    const linePrice = Number(food.price);
    subtotal += linePrice * qty;
    resolvedItems.push({
      food: food._id,
      name: food.name,
      price: linePrice,
      quantity: qty,
      image: food.image,
    });
  }

  subtotal = Number(subtotal.toFixed(2));
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;

  let discount = 0;
  let appliedCoupon = null;

  if (couponCode && String(couponCode).trim()) {
    const code = String(couponCode).toUpperCase().trim();
    const coupon = await Coupon.findOne({ code });
    if (!coupon || !coupon.isActive) {
      throw Object.assign(new Error('Invalid or inactive coupon code.'), { statusCode: 400 });
    }
    if (new Date(coupon.expiryDate).getTime() < Date.now()) {
      throw Object.assign(new Error('This coupon has expired.'), { statusCode: 400 });
    }
    if ((coupon.usedCount || 0) >= (coupon.usageLimit || 100)) {
      throw Object.assign(new Error('Coupon usage limit has been reached.'), { statusCode: 400 });
    }
    if (subtotal < (coupon.minimumOrder || 0)) {
      throw Object.assign(
        new Error(`Minimum order of $${Number(coupon.minimumOrder).toFixed(2)} required for ${code}.`),
        { statusCode: 400 }
      );
    }

    if (coupon.discountType === 'percentage') {
      discount = Number(((subtotal * Number(coupon.discountValue)) / 100).toFixed(2));
    } else {
      discount = Math.min(subtotal, Number(coupon.discountValue));
    }
    appliedCoupon = coupon;
  }

  const totalAmount = Number(Math.max(0, subtotal + deliveryFee - discount).toFixed(2));

  return {
    resolvedItems,
    subtotal,
    deliveryFee,
    discount,
    totalAmount,
    appliedCoupon,
  };
}

export async function createStripeIntent(req, res, next) {
  try {
    const { items, couponCode = '' } = req.body;
    const totals = await calculateServerOrderTotals(items, couponCode);
    const intent = await createPaymentIntent({
      amountUsd: totals.totalAmount,
      userId: req.user._id,
      metadata: { couponCode: totals.appliedCoupon?.code || '' },
    });

    return res.status(200).json({
      success: true,
      ...intent,
      totals: {
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        discount: totals.discount,
        totalAmount: totals.totalAmount,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createOrder(req, res, next) {
  try {
    const {
      items,
      deliveryAddress,
      phone,
      notes = '',
      couponCode = '',
      paymentMethod,
      paymentIntentId = '',
      cardLast4 = '',
      idempotencyKey = '',
    } = req.body;

    if (idempotencyKey) {
      const existingTime = recentSubmissionTokens.get(idempotencyKey);
      if (existingTime && Date.now() - existingTime < 30000) {
        return res.status(409).json({
          success: false,
          message: 'Duplicate order submission detected. Please wait.',
        });
      }
      recentSubmissionTokens.set(idempotencyKey, Date.now());
    }

    const {
      resolvedItems,
      subtotal,
      deliveryFee,
      discount,
      totalAmount,
      appliedCoupon,
    } = await calculateServerOrderTotals(items, couponCode);

    let paymentStatus = 'pending';
    let transactionId = `COD_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

    if (paymentMethod === 'stripe') {
      const verification = await verifyStripePayment({
        paymentIntentId,
        expectedAmountUsd: totalAmount,
        cardLast4,
      });
      if (!verification.verified) {
        if (idempotencyKey) recentSubmissionTokens.delete(idempotencyKey);
        return res.status(402).json({
          success: false,
          message: verification.reason || 'Stripe payment verification failed.',
        });
      }
      paymentStatus = 'paid';
      transactionId = verification.transactionId;
    }

    const orderNumber = `RP-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      items: resolvedItems,
      deliveryAddress: String(deliveryAddress).trim(),
      phone: String(phone).trim(),
      notes: String(notes).trim(),
      subtotal,
      deliveryFee,
      discount,
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      totalAmount,
      paymentMethod,
      paymentStatus,
      orderStatus: paymentStatus === 'paid' ? 'Confirmed' : 'Pending',
      statusHistory: [
        {
          status: paymentStatus === 'paid' ? 'Confirmed' : 'Pending',
          timestamp: new Date().toISOString(),
          updatedBy: req.user.name,
        },
      ],
    });

    await Payment.create({
      user: req.user._id,
      order: order._id,
      amount: totalAmount,
      currency: 'usd',
      transactionId,
      paymentMethod,
      paymentStatus,
    });

    // Update food popularity counts and coupon usage
    for (const item of resolvedItems) {
      await Food.findByIdAndUpdate(item.food, { $inc: { orderCount: item.quantity } });
    }
    if (appliedCoupon) {
      await Coupon.findByIdAndUpdate(appliedCoupon._id, { $inc: { usedCount: 1 } });
    }

    const populated = await Order.findById(order._id).populate('user', 'name email phone');
    emitOrderCreated(populated);

    return res.status(201).json({
      success: true,
      order: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const { page = 1, limit = 15 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));

    const [orders, total] = await Promise.all([
      Order.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Order.countDocuments({ user: req.user._id }),
    ]);

    return res.status(200).json({
      success: true,
      orders,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getOrderById(req, res, next) {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const ownerId = String(typeof order.user === 'object' ? order.user?._id : order.user);
    if (req.user.role === 'customer' && ownerId !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You cannot view another customer order.' });
    }

    return res.status(200).json({ success: true, order });
  } catch (err) {
    return next(err);
  }
}

export async function getAllOrders(req, res, next) {
  try {
    const { status = '', search = '', date = '', page = 1, limit = 20 } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.orderStatus = status;
    }
    if (search) {
      query.$or = [
        { orderNumber: { $regex: String(search), $options: 'i' } },
        { phone: { $regex: String(search), $options: 'i' } },
        { deliveryAddress: { $regex: String(search), $options: 'i' } },
      ];
    }
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      if (!Number.isNaN(start.getTime())) {
        query.createdAt = { $gte: start.toISOString(), $lte: end.toISOString() };
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('user', 'name email phone')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Order.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      orders,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    return next(err);
  }
}

const VALID_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export async function updateOrderStatus(req, res, next) {
  try {
    const { orderStatus, priority } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const updates = {};
    if (orderStatus) {
      if (!VALID_STATUSES.includes(orderStatus)) {
        return res.status(400).json({ success: false, message: 'Invalid order status.' });
      }
      updates.orderStatus = orderStatus;
      if (orderStatus === 'Delivered' && order.paymentMethod === 'cod') {
        updates.paymentStatus = 'paid';
      }
      const nextHistory = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
      nextHistory.push({
        status: orderStatus,
        timestamp: new Date().toISOString(),
        updatedBy: req.user.name,
      });
      updates.statusHistory = nextHistory;
    }

    if (typeof priority === 'boolean') {
      updates.priority = priority;
    }

    await Order.findByIdAndUpdate(order._id, updates, { new: true });
    const populated = await Order.findById(order._id).populate('user', 'name email phone');

    emitOrderStatusUpdated(populated);

    return res.status(200).json({
      success: true,
      order: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function cancelOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const ownerId = String(typeof order.user === 'object' ? order.user?._id : order.user);
    if (req.user.role === 'customer') {
      if (ownerId !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: 'You cannot cancel another customer order.' });
      }
      if (!['Pending', 'Confirmed'].includes(order.orderStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Orders already being prepared cannot be cancelled online.',
        });
      }
    }

    const nextHistory = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
    nextHistory.push({
      status: 'Cancelled',
      timestamp: new Date().toISOString(),
      updatedBy: req.user.name,
    });

    await Order.findByIdAndUpdate(
      order._id,
      {
        orderStatus: 'Cancelled',
        paymentStatus: order.paymentStatus === 'paid' ? 'refunded' : order.paymentStatus,
        statusHistory: nextHistory,
      },
      { new: true }
    );

    const populated = await Order.findById(order._id).populate('user', 'name email phone');
    emitOrderStatusUpdated(populated);

    return res.status(200).json({
      success: true,
      order: populated,
    });
  } catch (err) {
    return next(err);
  }
}
