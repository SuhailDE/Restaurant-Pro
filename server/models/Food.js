import mongoose from 'mongoose';
import { createAdaptiveModel } from './modelFactory.js';

const foodSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 1000,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    image: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    ingredients: {
      type: [String],
      default: [],
    },
    availability: {
      type: Boolean,
      default: true,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    orderCount: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    prepTimeMinutes: {
      type: Number,
      default: 15,
    },
    dietaryTags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

foodSchema.index({ name: 'text', description: 'text' });
foodSchema.index({ category: 1, availability: 1 });
foodSchema.index({ price: 1 });
foodSchema.index({ orderCount: -1 });

const MongooseFood = mongoose.models.Food || mongoose.model('Food', foodSchema);

const Food = createAdaptiveModel('foods', MongooseFood, (doc) => ({
  ingredients: [],
  availability: true,
  rating: 4.8,
  numReviews: 0,
  orderCount: 0,
  isFeatured: false,
  prepTimeMinutes: 15,
  dietaryTags: [],
  ...doc,
}));

export default Food;
