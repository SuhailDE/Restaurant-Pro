import mongoose from 'mongoose';
import { createAdaptiveModel } from './modelFactory.js';

const tableSlotSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    section: {
      type: String,
      default: 'Main Dining Room',
    },
    timeSlots: {
      type: [String],
      default: ['17:30', '18:30', '19:30', '20:30', '21:30'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const MongooseTableSlot =
  mongoose.models.TableSlot || mongoose.model('TableSlot', tableSlotSchema);

const TableSlot = createAdaptiveModel('tableslots', MongooseTableSlot, (doc) => ({
  section: 'Main Dining Room',
  timeSlots: ['17:30', '18:30', '19:30', '20:30', '21:30'],
  isActive: true,
  ...doc,
}));

export default TableSlot;
