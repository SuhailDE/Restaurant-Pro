import mongoose from 'mongoose';
import { createAdaptiveModel } from './modelFactory.js';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      maxlength: 60,
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

categorySchema.index({ name: 1 }, { unique: true });

categorySchema.pre('save', function (next) {
  if (this.name && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

const MongooseCategory = mongoose.models.Category || mongoose.model('Category', categorySchema);

const Category = createAdaptiveModel('categories', MongooseCategory, (doc) => ({
  description: '',
  image: '',
  isActive: true,
  slug:
    doc.slug ||
    String(doc.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, ''),
  ...doc,
}));

export default Category;
