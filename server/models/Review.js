import mongoose from 'mongoose';
import { createAdaptiveModel } from './modelFactory.js';

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    food: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Food',
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: false,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      maxlength: 600,
    },
    isApproved: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ food: 1, createdAt: -1 });
reviewSchema.index({ user: 1 });

const MongooseReview = mongoose.models.Review || mongoose.model('Review', reviewSchema);

const Review = createAdaptiveModel('reviews', MongooseReview, (doc) => ({
  isApproved: true,
  ...doc,
}));

export default Review;
