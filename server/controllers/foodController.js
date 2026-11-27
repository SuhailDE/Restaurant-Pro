import Food from '../models/Food.js';
import Review from '../models/Review.js';

export async function getFoods(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      minPrice,
      maxPrice,
      availableOnly,
      featured,
      sort = 'popular',
      page = 1,
      limit = 24,
    } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: String(search), $options: 'i' } },
        { description: { $regex: String(search), $options: 'i' } },
      ];
    }
    if (category && category !== 'all') {
      query.category = category;
    }
    if (availableOnly === 'true') {
      query.availability = true;
    }
    if (featured === 'true') {
      query.isFeatured = true;
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && minPrice !== '') query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') query.price.$lte = Number(maxPrice);
    }

    let sortObj = { orderCount: -1, rating: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { rating: -1, numReviews: -1 };
    else if (sort === 'newest') sortObj = { createdAt: -1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));

    const [foods, total] = await Promise.all([
      Food.find(query)
        .populate('category', 'name slug')
        .sort(sortObj)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Food.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      foods,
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

export async function getFoodById(req, res, next) {
  try {
    const food = await Food.findById(req.params.id).populate('category', 'name slug description');
    if (!food) {
      return res.status(404).json({
        success: false,
        message: 'Dish not found.',
      });
    }

    const reviews = await Review.find({ food: req.params.id, isApproved: true })
      .populate('user', 'name profileImage')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      food,
      reviews,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createFood(req, res, next) {
  try {
    const {
      name,
      description,
      price,
      category,
      image,
      ingredients = [],
      availability = true,
      isFeatured = false,
      prepTimeMinutes = 15,
      dietaryTags = [],
    } = req.body;

    const normalizedIngredients = Array.isArray(ingredients)
      ? ingredients
      : String(ingredients)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const food = await Food.create({
      name: String(name).trim(),
      description: String(description).trim(),
      price: Number(price),
      category,
      image: String(image).trim(),
      ingredients: normalizedIngredients,
      availability: Boolean(availability),
      isFeatured: Boolean(isFeatured),
      prepTimeMinutes: Number(prepTimeMinutes) || 15,
      dietaryTags: Array.isArray(dietaryTags) ? dietaryTags : [],
    });

    const populated = await Food.findById(food._id).populate('category', 'name slug');

    return res.status(201).json({
      success: true,
      food: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateFood(req, res, next) {
  try {
    const updates = { ...req.body };
    if (updates.price !== undefined) updates.price = Number(updates.price);
    if (updates.prepTimeMinutes !== undefined) updates.prepTimeMinutes = Number(updates.prepTimeMinutes);
    if (typeof updates.ingredients === 'string') {
      updates.ingredients = updates.ingredients
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    const updated = await Food.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Dish not found.' });
    }

    const populated = await Food.findById(updated._id).populate('category', 'name slug');
    return res.status(200).json({
      success: true,
      food: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteFood(req, res, next) {
  try {
    const deleted = await Food.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Dish not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Dish deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}
