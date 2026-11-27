import mongoose from 'mongoose';
import { createAdaptiveModel } from './modelFactory.js';

const reservationSchema = new mongoose.Schema(
  {
    reservationCode: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
    },
    date: {
      type: String,
      required: [true, 'Reservation date is required'],
    },
    time: {
      type: String,
      required: [true, 'Reservation time is required'],
    },
    numberOfGuests: {
      type: Number,
      required: [true, 'Guest count is required'],
      min: 1,
      max: 20,
    },
    tableNumber: {
      type: String,
      default: '',
    },
    specialRequests: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Seated', 'Completed', 'Rejected', 'Cancelled'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

reservationSchema.index({ date: 1, time: 1 });
reservationSchema.index({ user: 1, createdAt: -1 });

const MongooseReservation =
  mongoose.models.Reservation || mongoose.model('Reservation', reservationSchema);

const Reservation = createAdaptiveModel('reservations', MongooseReservation, (doc) => ({
  email: '',
  tableNumber: '',
  specialRequests: '',
  status: 'Pending',
  ...doc,
}));

export default Reservation;
