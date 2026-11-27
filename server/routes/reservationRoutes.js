import express from 'express';
import {
  createReservation,
  createTableSlot,
  deleteTableSlot,
  getAllReservations,
  getAvailability,
  getMyReservations,
  getTableSlots,
  updateReservationStatus,
  updateTableSlot,
} from '../controllers/reservationController.js';
import { authorize, optionalAuth, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { reservationValidator } from '../validators/schemas.js';

const router = express.Router();

router.get('/availability', getAvailability);
router.get('/tables', protect, authorize('admin'), getTableSlots);
router.post('/tables', protect, authorize('admin'), createTableSlot);
router.put('/tables/:id', protect, authorize('admin'), updateTableSlot);
router.delete('/tables/:id', protect, authorize('admin'), deleteTableSlot);

router.post('/', optionalAuth, reservationValidator, validateRequest, createReservation);
router.get('/my-reservations', protect, getMyReservations);
router.get('/', protect, authorize('admin'), getAllReservations);
router.patch('/:id/status', protect, updateReservationStatus);

export default router;
