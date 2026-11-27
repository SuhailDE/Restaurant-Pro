import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { config } from '../config/env.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { getCookieOptions, sendTokenCookie } from '../utils/tokenUtils.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, phone = '', address = '' } = req.body;
    const normalizedEmail = String(email).toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: String(phone).trim(),
      address: String(address).trim(),
      role: 'customer',
      isActive: true,
    });

    return sendTokenCookie(res, req, user, 201);
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Contact restaurant support.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    return sendTokenCookie(res, req, user, 200);
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res) {
  const opts = getCookieOptions(req);
  res.clearCookie('rp_token', { ...opts, maxAge: 0 });
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

export async function updateProfile(req, res, next) {
  try {
    const { name, phone, address, profileImage } = req.body;
    const updates = {};
    if (name && String(name).trim().length >= 2) updates.name = String(name).trim();
    if (phone !== undefined) updates.phone = String(phone).trim();
    if (address !== undefined) updates.address = String(address).trim();
    if (profileImage !== undefined) updates.profileImage = String(profileImage).trim();

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    return res.status(200).json({
      success: true,
      user: updated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const normalizedEmail = String(req.body.email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account matches that email, reset instructions have been generated.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expireDate = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await User.findByIdAndUpdate(user._id, {
      resetPasswordToken: hashedToken,
      resetPasswordExpire: expireDate,
    });

    const payload = {
      success: true,
      message: 'Password reset token generated. It expires in 15 minutes.',
    };

    if (config.nodeEnv !== 'production') {
      payload.demoResetToken = rawToken;
    }

    return res.status(200).json(payload);
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(String(token)).digest('hex');

    const user = await User.findOne({ resetPasswordToken: hashedToken }).select(
      '+resetPasswordToken +resetPasswordExpire'
    );

    if (!user || !user.resetPasswordExpire || new Date(user.resetPasswordExpire).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const updated = await User.findByIdAndUpdate(
      user._id,
      {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpire: null,
      },
      { new: true }
    );

    return sendTokenCookie(res, req, updated, 200);
  } catch (err) {
    return next(err);
  }
}

export async function getAllCustomers(req, res, next) {
  try {
    const { search = '', role = '', page = 1, limit = 15 } = req.query;
    const query = {};
    if (role) {
      query.role = role;
    }
    if (search) {
      query.$or = [
        { name: { $regex: String(search), $options: 'i' } },
        { email: { $regex: String(search), $options: 'i' } },
        { phone: { $regex: String(search), $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));

    const [users, total, allOrders] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      User.countDocuments(query),
      Order.find({}),
    ]);

    const statsByUser = new Map();
    for (const order of allOrders) {
      const uid = String(typeof order.user === 'object' ? order.user?._id : order.user);
      const curr = statsByUser.get(uid) || { orderCount: 0, totalSpent: 0 };
      curr.orderCount += 1;
      if (order.orderStatus !== 'Cancelled') {
        curr.totalSpent += Number(order.totalAmount) || 0;
      }
      statsByUser.set(uid, curr);
    }

    const enriched = users.map((u) => {
      const stats = statsByUser.get(String(u._id)) || { orderCount: 0, totalSpent: 0 };
      return {
        ...u,
        orderCount: stats.orderCount,
        totalSpent: Number(stats.totalSpent.toFixed(2)),
      };
    });

    return res.status(200).json({
      success: true,
      customers: enriched,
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

export async function updateCustomerAccount(req, res, next) {
  try {
    const { id } = req.params;
    const { isActive, role } = req.body;

    if (String(id) === String(req.user._id) && isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own admin account.',
      });
    }

    const updates = {};
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (role && ['customer', 'kitchen', 'admin'].includes(role)) updates.role = role;

    const updated = await User.findByIdAndUpdate(id, updates, { new: true }).select('-password');
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({ success: true, user: updated });
  } catch (err) {
    return next(err);
  }
}
