import Category from '../models/Category.js';
import Food from '../models/Food.js';

export async function getCategories(req, res, next) {
  try {
    const [categories, foods] = await Promise.all([
      Category.find({}).sort({ name: 1 }),
      Food.find({}),
    ]);

    const counts = new Map();
    for (const f of foods) {
      const catId = String(typeof f.category === 'object' ? f.category?._id : f.category);
      counts.set(catId, (counts.get(catId) || 0) + 1);
    }

    const enriched = categories.map((c) => ({
      ...c,
      foodCount: counts.get(String(c._id)) || 0,
    }));

    return res.status(200).json({
      success: true,
      categories: enriched,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name, description = '', image = '' } = req.body;
    const trimmed = String(name).trim();
    const existing = await Category.findOne({ name: { $regex: `^${trimmed}$`, $options: 'i' } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Category with this name already exists.',
      });
    }

    const category = await Category.create({
      name: trimmed,
      slug: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      description: String(description).trim(),
      image: String(image).trim(),
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      category,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const updates = { ...req.body };
    if (updates.name) {
      updates.name = String(updates.name).trim();
      updates.slug = updates.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    const updated = await Category.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    return res.status(200).json({
      success: true,
      category: updated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const linkedFoods = await Food.countDocuments({ category: req.params.id });
    if (linkedFoods > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category while ${linkedFoods} dish(es) belong to it. Reassign dishes first.`,
      });
    }

    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Category deleted.',
    });
  } catch (err) {
    return next(err);
  }
}
