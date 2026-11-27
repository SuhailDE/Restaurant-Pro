import Food from '../models/Food.js';
import Review from '../models/Review.js';

async function recalculateFoodRating(foodId) {
  const approvedReviews = await Review.find({ food: foodId, isApproved: true });
  const count = approvedReviews.length;
  const avg =
    count > 0
      ? Number(
          (
            approvedReviews.reduce((sum, r) => sum + Number(r.rating), 0) / count
          ).toFixed(1)
        )
      : 4.8;

  await Food.findByIdAndUpdate(foodId, {
    rating: avg,
    numReviews: count,
  });
}

export async function createReview(req, res, next) {
  try {
    const { food, order = null, rating, comment } = req.body;
    const foodDoc = await Food.findById(food);
    if (!foodDoc) {
      return res.status(404).json({ success: false, message: 'Dish not found.' });
    }

    const review = await Review.create({
      user: req.user._id,
      food,
      order: order || null,
      rating: Number(rating),
      comment: String(comment).trim(),
      isApproved: true,
    });

    await recalculateFoodRating(food);
    const populated = await Review.findById(review._id)
      .populate('user', 'name profileImage')
      .populate('food', 'name image');

    return res.status(201).json({
      success: true,
      review: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getReviews(req, res, next) {
  try {
    const { food = '', includeHidden = 'false', page = 1, limit = 25 } = req.query;
    const query = {};
    if (food) query.food = food;
    if (!(req.user?.role === 'admin' && includeHidden === 'true')) {
      query.isApproved = true;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));

    const [reviews, total] = await Promise.all([
      Review.find(query)
        .populate('user', 'name email profileImage')
        .populate('food', 'name image')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Review.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      reviews,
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

export async function moderateReview(req, res, next) {
  try {
    const { isApproved } = req.body;
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isApproved: Boolean(isApproved) },
      { new: true }
    );
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    await recalculateFoodRating(review.food);

    return res.status(200).json({
      success: true,
      review,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteReview(req, res, next) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    const ownerId = String(typeof review.user === 'object' ? review.user?._id : review.user);
    if (req.user.role !== 'admin' && ownerId !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Cannot delete another user review.' });
    }

    const foodId = typeof review.food === 'object' ? review.food?._id : review.food;
    await Review.findByIdAndDelete(req.params.id);
    if (foodId) await recalculateFoodRating(foodId);

    return res.status(200).json({
      success: true,
      message: 'Review deleted.',
    });
  } catch (err) {
    return next(err);
  }
}
