import Coupon from '../models/Coupon.js';

export async function validateCoupon(req, res, next) {
  try {
    const { code, subtotal = 0 } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Coupon code is required.' });
    }

    const normalizedCode = String(code).toUpperCase().trim();
    const coupon = await Coupon.findOne({ code: normalizedCode });

    if (!coupon || !coupon.isActive) {
      return res.status(404).json({ success: false, message: 'Invalid or inactive coupon code.' });
    }
    if (new Date(coupon.expiryDate).getTime() < Date.now()) {
      return res.status(400).json({ success: false, message: 'This coupon has expired.' });
    }
    if ((coupon.usedCount || 0) >= (coupon.usageLimit || 100)) {
      return res.status(400).json({ success: false, message: 'Coupon usage limit reached.' });
    }

    const orderSubtotal = Number(subtotal) || 0;
    if (orderSubtotal < (coupon.minimumOrder || 0)) {
      return res.status(400).json({
        success: false,
        message: `Minimum order of $${Number(coupon.minimumOrder).toFixed(2)} required for this coupon.`,
      });
    }

    const discount =
      coupon.discountType === 'percentage'
        ? Number(((orderSubtotal * Number(coupon.discountValue)) / 100).toFixed(2))
        : Math.min(orderSubtotal, Number(coupon.discountValue));

    return res.status(200).json({
      success: true,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minimumOrder: coupon.minimumOrder,
      },
      discount,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCoupons(req, res, next) {
  try {
    const coupons = await Coupon.find({}).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, coupons });
  } catch (err) {
    return next(err);
  }
}

export async function createCoupon(req, res, next) {
  try {
    const {
      code,
      discountType,
      discountValue,
      minimumOrder = 0,
      expiryDate,
      usageLimit = 100,
    } = req.body;

    const normalizedCode = String(code).toUpperCase().trim();
    const existing = await Coupon.findOne({ code: normalizedCode });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Coupon code already exists.' });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      discountType,
      discountValue: Number(discountValue),
      minimumOrder: Number(minimumOrder) || 0,
      expiryDate: expiryDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      usageLimit: Number(usageLimit) || 100,
      usedCount: 0,
      isActive: true,
    });

    return res.status(201).json({ success: true, coupon });
  } catch (err) {
    return next(err);
  }
}

export async function deleteCoupon(req, res, next) {
  try {
    const deleted = await Coupon.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Coupon not found.' });
    }
    return res.status(200).json({ success: true, message: 'Coupon deleted.' });
  } catch (err) {
    return next(err);
  }
}
