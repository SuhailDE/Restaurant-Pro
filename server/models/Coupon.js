import mongoose from 'mongoose';
import { createAdaptiveModel } from './modelFactory.js';

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    minimumOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    usageLimit: {
      type: Number,
      default: 100,
      min: 1,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

couponSchema.index({ code: 1 }, { unique: true });

const MongooseCoupon = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);

const Coupon = createAdaptiveModel('coupons', MongooseCoupon, (doc) => ({
  minimumOrder: 0,
  usageLimit: 100,
  usedCount: 0,
  isActive: true,
  ...doc,
  code: String(doc.code || '').toUpperCase().trim(),
}));

export default Coupon;
