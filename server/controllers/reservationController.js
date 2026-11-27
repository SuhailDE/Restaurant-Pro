import crypto from 'crypto';
import Reservation from '../models/Reservation.js';
import TableSlot from '../models/TableSlot.js';
import { emitReservationUpdated } from '../socket.js';

const DEFAULT_TIME_SLOTS = ['17:30', '18:30', '19:30', '20:30', '21:30'];

async function checkSlotAvailability(date, time, guests) {
  const [tables, existingReservations] = await Promise.all([
    TableSlot.find({ isActive: true }),
    Reservation.find({ date, time }),
  ]);

  const activeBookings = existingReservations.filter(
    (r) => !['Cancelled', 'Rejected', 'Completed'].includes(r.status)
  );

  const bookedTableNumbers = new Set(
    activeBookings.map((r) => r.tableNumber).filter(Boolean)
  );

  const suitableTables = tables
    .filter((t) => Number(t.capacity) >= Number(guests) && !bookedTableNumbers.has(t.tableNumber))
    .sort((a, b) => Number(a.capacity) - Number(b.capacity));

  // If no explicit tables configured yet, allow up to 8 concurrent reservations per slot
  if (tables.length === 0) {
    return {
      available: activeBookings.length < 8,
      suggestedTable: `T-${activeBookings.length + 1}`,
      remainingTables: Math.max(0, 8 - activeBookings.length),
    };
  }

  return {
    available: suitableTables.length > 0 && activeBookings.length < tables.length,
    suggestedTable: suitableTables[0]?.tableNumber || '',
    remainingTables: suitableTables.length,
  };
}

export async function getAvailability(req, res, next) {
  try {
    const { date, guests = 2 } = req.query;
    if (!date) {
      return res.status(400).json({ success: false, message: 'Date is required.' });
    }

    const tables = await TableSlot.find({ isActive: true });
    const allSlots = new Set(DEFAULT_TIME_SLOTS);
    for (const t of tables) {
      for (const s of t.timeSlots || []) {
        allSlots.add(s);
      }
    }

    const sortedSlots = Array.from(allSlots).sort();
    const availability = [];
    for (const time of sortedSlots) {
      const check = await checkSlotAvailability(String(date), time, Number(guests) || 2);
      availability.push({
        time,
        available: check.available,
        remainingTables: check.remainingTables,
      });
    }

    return res.status(200).json({
      success: true,
      date,
      guests: Number(guests) || 2,
      slots: availability,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createReservation(req, res, next) {
  try {
    const {
      customerName,
      email = '',
      phone,
      date,
      time,
      numberOfGuests,
      specialRequests = '',
    } = req.body;

    const availability = await checkSlotAvailability(date, time, numberOfGuests);
    if (!availability.available) {
      return res.status(409).json({
        success: false,
        message: `No tables are available for ${numberOfGuests} guests at ${time} on ${date}. Please choose another slot.`,
      });
    }

    const reservationCode = `RES-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const reservation = await Reservation.create({
      reservationCode,
      user: req.user?._id || null,
      customerName: String(customerName).trim(),
      email: String(email || req.user?.email || '').trim(),
      phone: String(phone).trim(),
      date: String(date),
      time: String(time),
      numberOfGuests: Number(numberOfGuests),
      tableNumber: availability.suggestedTable,
      specialRequests: String(specialRequests).trim(),
      status: 'Pending',
    });

    emitReservationUpdated(reservation);

    return res.status(201).json({
      success: true,
      reservation,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyReservations(req, res, next) {
  try {
    const reservations = await Reservation.find({ user: req.user._id }).sort({ date: -1, time: -1 });
    return res.status(200).json({
      success: true,
      reservations,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAllReservations(req, res, next) {
  try {
    const { status = '', date = '', search = '', page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (date) query.date = date;
    if (search) {
      query.$or = [
        { customerName: { $regex: String(search), $options: 'i' } },
        { reservationCode: { $regex: String(search), $options: 'i' } },
        { phone: { $regex: String(search), $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const [reservations, total] = await Promise.all([
      Reservation.find(query)
        .populate('user', 'name email')
        .sort({ date: -1, time: 1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Reservation.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      reservations,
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

export async function updateReservationStatus(req, res, next) {
  try {
    const { status, tableNumber } = req.body;
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found.' });
    }

    const ownerId = reservation.user ? String(typeof reservation.user === 'object' ? reservation.user._id : reservation.user) : null;
    if (req.user.role === 'customer') {
      if (!ownerId || ownerId !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: 'Cannot modify another customer reservation.' });
      }
      if (status !== 'Cancelled') {
        return res.status(403).json({ success: false, message: 'Customers can only cancel reservations.' });
      }
    }

    const allowed = ['Pending', 'Confirmed', 'Seated', 'Completed', 'Rejected', 'Cancelled'];
    if (status && !allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid reservation status.' });
    }

    const updates = {};
    if (status) updates.status = status;
    if (tableNumber !== undefined && req.user.role === 'admin') {
      updates.tableNumber = String(tableNumber).trim();
    }

    const updated = await Reservation.findByIdAndUpdate(reservation._id, updates, { new: true });
    emitReservationUpdated(updated);

    return res.status(200).json({
      success: true,
      reservation: updated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getTableSlots(req, res, next) {
  try {
    const tables = await TableSlot.find({}).sort({ tableNumber: 1 });
    return res.status(200).json({ success: true, tables });
  } catch (err) {
    return next(err);
  }
}

export async function createTableSlot(req, res, next) {
  try {
    const { tableNumber, capacity, section = 'Main Dining Room', timeSlots } = req.body;
    const table = await TableSlot.create({
      tableNumber: String(tableNumber).trim(),
      capacity: Number(capacity) || 4,
      section: String(section).trim(),
      timeSlots: Array.isArray(timeSlots) && timeSlots.length ? timeSlots : DEFAULT_TIME_SLOTS,
      isActive: true,
    });
    return res.status(201).json({ success: true, table });
  } catch (err) {
    return next(err);
  }
}

export async function updateTableSlot(req, res, next) {
  try {
    const updated = await TableSlot.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Table not found.' });
    }
    return res.status(200).json({ success: true, table: updated });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTableSlot(req, res, next) {
  try {
    const deleted = await TableSlot.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Table not found.' });
    }
    return res.status(200).json({ success: true, message: 'Table removed.' });
  } catch (err) {
    return next(err);
  }
}
