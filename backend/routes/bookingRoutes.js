const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const router = express.Router();
const BookingData = require('../models/BookingData');
const PaymentData = require('../models/PaymentData');
const { requireAuth } = require('../middleware/auth');

// Price is decided by the server, not by the browser.
const TICKET_PRICE = 500;
const MAX_SEATS_PER_BOOKING = 8;
const SEAT_PATTERN = /^[A-H](10|[1-9])$/;

// Only these booking fields are ever sent back to the browser.
const BOOKING_FIELDS =
  'bookingId login_name moviename selectedseatname totalseat ticket theater time date ticketdownload bookingDate status createdAt';

// Request values must be plain strings (blocks things like {"$ne": null}).
function asString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function showFrom(body) {
  return {
    moviename: asString(body.moviename),
    theater: asString(body.theater),
    date: asString(body.date),
    time: asString(body.time)
  };
}

function hasFullShow(show) {
  return Boolean(show.moviename && show.theater && show.date && show.time);
}

async function bookedSeatsFor(show) {
  const bookings = await BookingData.find({ ...show, status: 'confirmed' }).select('selectedseatname');
  return bookings.flatMap(b => (Array.isArray(b.selectedseatname) ? b.selectedseatname : []));
}

// Checks the card or UPI details and returns only what may be stored.
// Full card number, expiry date and CVV are checked here and then thrown away.
function safePaymentFields(paymentMethod, details = {}) {
  if (paymentMethod === 'card') {
    const cardNumber = asString(details.cardNumber).replace(/[\s-]/g, '');
    const expiry = asString(details.expiry);
    const cvv = asString(details.cvv);

    if (!/^\d{16}$/.test(cardNumber)) return { error: 'Card number must be 16 digits' };
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return { error: 'Expiry date must be in MM/YY format' };
    if (!/^\d{3}$/.test(cvv)) return { error: 'CVV must be 3 digits' };

    return { fields: { cardLast4: cardNumber.slice(-4) } };
  }

  if (paymentMethod === 'upi') {
    const upiid = asString(details.upiId);
    if (!/^[\w.-]+@[\w.-]+$/.test(upiid)) return { error: 'Invalid UPI ID format' };
    return { fields: { upiid } };
  }

  return { error: 'Payment method must be card or upi' };
}

function maskedPayment(payment) {
  if (!payment) return null;

  const safe = {
    transactionId: payment.transactionId,
    paymentMethod: payment.paymentMethod,
    totalamount: payment.totalamount,
    currency: payment.currency,
    paymentStatus: payment.paymentStatus,
    paymentDate: payment.paymentDate
  };

  if (payment.paymentMethod === 'card' && payment.cardLast4) {
    safe.cardnumber = '**** **** **** ' + payment.cardLast4;
  }

  if (payment.paymentMethod === 'upi' && payment.upiid) {
    const [name, bank] = payment.upiid.split('@');
    safe.upiid = name.slice(0, 3) + '***@' + bank;
  }

  return safe;
}

// Finds a booking only if it belongs to the logged-in user.
function findOwnBooking(req) {
  return BookingData.findOne({ bookingId: asString(req.params.bookingId), userId: req.user.id });
}

/* ------------------------------------------------------------------ */
/* Public: seat availability. Returns seat names only, never who booked */
/* them or their booking IDs.                                          */
/* ------------------------------------------------------------------ */

router.post('/get-show-bookings', async (req, res) => {
  try {
    const show = showFrom(req.body);
    if (!hasFullShow(show)) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: moviename, theater, date, time'
      });
    }

    const bookings = await BookingData.find({ ...show, status: 'confirmed' }).select('selectedseatname -_id');

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
      show
    });

  } catch (error) {
    console.error('Get show bookings error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch show bookings' });
  }
});

router.post('/check-seat-availability', async (req, res) => {
  try {
    const show = showFrom(req.body);
    if (!hasFullShow(show)) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: moviename, theater, date, time'
      });
    }

    const bookedSeats = await bookedSeatsFor(show);
    const requested = Array.isArray(req.body.requestedSeats) ? req.body.requestedSeats : [];
    const unavailableSeats = requested.filter(seat => bookedSeats.includes(seat));

    res.status(200).json({
      success: true,
      data: {
        bookedSeats,
        unavailableSeats,
        isAvailable: unavailableSeats.length === 0,
        totalBookedSeats: bookedSeats.length,
        show
      }
    });

  } catch (error) {
    console.error('Check seat availability error:', error);
    res.status(500).json({ success: false, message: 'Failed to check seat availability' });
  }
});

/* ------------------------------------------------------------------ */
/* Everything below needs a logged-in user and only touches that       */
/* user's own bookings.                                                */
/* ------------------------------------------------------------------ */

router.post('/create-booking', requireAuth, async (req, res) => {
  try {
    const show = showFrom(req.body);
    const seats = Array.isArray(req.body.selectedseatname) ? req.body.selectedseatname : [];
    const { paymentMethod, paymentDetails } = req.body;

    if (!hasFullShow(show)) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: moviename, theater, date, time'
      });
    }

    const uniqueSeats = [...new Set(seats)];
    if (
      uniqueSeats.length === 0 ||
      uniqueSeats.length !== seats.length ||
      uniqueSeats.length > MAX_SEATS_PER_BOOKING ||
      !uniqueSeats.every(seat => typeof seat === 'string' && SEAT_PATTERN.test(seat))
    ) {
      return res.status(400).json({
        success: false,
        message: `Choose between 1 and ${MAX_SEATS_PER_BOOKING} valid seats`
      });
    }

    // Check the payment details first, so a bad card never leaves a half-made booking.
    const payment = safePaymentFields(paymentMethod, paymentDetails);
    if (payment.error) {
      return res.status(400).json({ success: false, message: payment.error });
    }

    const bookedSeats = await bookedSeatsFor(show);
    const conflictSeats = uniqueSeats.filter(seat => bookedSeats.includes(seat));
    if (conflictSeats.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Seats already booked: ${conflictSeats.join(', ')}. Please select different seats.`,
        conflictSeats
      });
    }

    const randomPart = () => crypto.randomBytes(4).toString('hex').toUpperCase();
    const bookingId = 'BK' + Date.now() + randomPart();
    const transactionId = 'TXN' + Date.now() + randomPart();
    const totalamount = uniqueSeats.length * TICKET_PRICE;

    const savedBooking = await BookingData.create({
      userId: req.user.id,
      login_name: req.user.name,
      ...show,
      selectedseatname: uniqueSeats,
      totalseat: uniqueSeats.length,
      ticket: uniqueSeats.length,
      bookingId,
      ticketdownload: 'no',
      status: 'confirmed'
    });

    const savedPayment = await PaymentData.create({
      bookingId,
      userId: req.user.id,
      login_name: req.user.name,
      paymentMethod,
      ...payment.fields,
      totalamount,
      transactionId,
      paymentStatus: 'completed'
    });

    const booking = await BookingData.findById(savedBooking._id).select(BOOKING_FIELDS);

    res.status(201).json({
      success: true,
      message: 'Booking and payment created successfully',
      data: {
        booking,
        payment: maskedPayment(savedPayment)
      }
    });

  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({ success: false, message: 'Failed to create booking' });
  }
});

// The logged-in user's bookings (newest first).
router.get('/user-bookings', requireAuth, async (req, res) => {
  try {
    const bookings = await BookingData.find({ userId: req.user.id })
      .select(BOOKING_FIELDS)
      .sort({ bookingDate: -1 })
      .limit(50)
      .lean();

    const payments = await PaymentData.find({
      userId: req.user.id,
      bookingId: { $in: bookings.map(b => b.bookingId) }
    }).select('bookingId totalamount paymentMethod').lean();

    const paymentByBooking = new Map(payments.map(p => [p.bookingId, p]));
    const data = bookings.map(b => ({
      ...b,
      totalamount: paymentByBooking.get(b.bookingId)?.totalamount,
      paymentMethod: paymentByBooking.get(b.bookingId)?.paymentMethod
    }));

    res.status(200).json({ success: true, count: data.length, data });

  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch bookings' });
  }
});

router.get('/booking-details/:bookingId', requireAuth, async (req, res) => {
  try {
    const booking = await findOwnBooking(req).select(BOOKING_FIELDS);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const payment = await PaymentData.findOne({ bookingId: booking.bookingId, userId: req.user.id });

    res.status(200).json({
      success: true,
      data: { booking, payment: maskedPayment(payment) }
    });

  } catch (error) {
    console.error('Get booking details error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch booking details' });
  }
});

router.patch('/update-download-status/:bookingId', requireAuth, async (req, res) => {
  try {
    const updatedBooking = await BookingData.findOneAndUpdate(
      { bookingId: asString(req.params.bookingId), userId: req.user.id },
      { ticketdownload: 'yes' },
      { new: true }
    ).select(BOOKING_FIELDS);

    if (!updatedBooking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Download status updated successfully',
      data: updatedBooking
    });

  } catch (error) {
    console.error('Update download status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update download status' });
  }
});

router.get('/payment-details/:bookingId', requireAuth, async (req, res) => {
  try {
    const payment = await PaymentData.findOne({
      bookingId: asString(req.params.bookingId),
      userId: req.user.id
    });

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment details not found' });
    }

    res.status(200).json({ success: true, data: maskedPayment(payment) });

  } catch (error) {
    console.error('Get payment details error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payment details' });
  }
});

router.get('/booking-stats', requireAuth, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const totalBookings = await BookingData.countDocuments({ userId });

    const totalTicketsResult = await BookingData.aggregate([
      { $match: { userId } },
      { $group: { _id: null, totalTickets: { $sum: '$ticket' } } }
    ]);

    const totalAmountResult = await PaymentData.aggregate([
      { $match: { userId } },
      { $group: { _id: null, totalAmount: { $sum: '$totalamount' } } }
    ]);

    const recentBookings = await BookingData.find({ userId })
      .select(BOOKING_FIELDS)
      .sort({ bookingDate: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        totalBookings,
        totalTickets: totalTicketsResult[0]?.totalTickets || 0,
        totalAmount: totalAmountResult[0]?.totalAmount || 0,
        recentBookings
      }
    });

  } catch (error) {
    console.error('Get booking stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch booking statistics' });
  }
});

router.patch('/cancel-booking/:bookingId', requireAuth, async (req, res) => {
  try {
    const booking = await findOwnBooking(req);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Booking is already cancelled' });
    }

    // Cannot cancel within 2 hours of the show
    const showDateTime = new Date(`${booking.date} ${booking.time}`);
    const hoursLeft = (showDateTime - new Date()) / (1000 * 60 * 60);
    if (hoursLeft < 2) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel booking within 2 hours of show time'
      });
    }

    booking.status = 'cancelled';
    await booking.save();

    await PaymentData.findOneAndUpdate(
      { bookingId: booking.bookingId, userId: req.user.id },
      { paymentStatus: 'refunded' }
    );

    const updatedBooking = await BookingData.findById(booking._id).select(BOOKING_FIELDS);

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: updatedBooking
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel booking' });
  }
});

module.exports = router;
