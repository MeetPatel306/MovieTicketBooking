import crypto from 'node:crypto';
import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asString, HttpError } from '../middleware/errors.js';
import BookingData from '../models/BookingData.js';
import PaymentData from '../models/PaymentData.js';
import { MAX_SEATS, movies, SEAT_ROWS, SEATS_PER_ROW, theaters, TICKET_PRICE } from '../shared/catalog.js';
import { bookingDates, isBookable, isCancellable, isReleased, showStart } from '../shared/shows.js';

const router = express.Router();

const SEATS = new Set(SEAT_ROWS.flatMap((row) => Array.from({ length: SEATS_PER_ROW }, (_, i) => `${row}${i + 1}`)));

// Only these booking fields are ever sent back to the browser.
const BOOKING_FIELDS =
  '-_id bookingId moviename selectedseatname theater time date bookingDate status';

// The show must really exist: a film that is out, at a cinema that runs that time.
function readShow(body) {
  const show = {
    moviename: asString(body.moviename),
    theater: asString(body.theater),
    date: asString(body.date),
    time: asString(body.time),
  };
  const movie = movies.find((m) => m.title === show.moviename);
  const theater = theaters.find((t) => t.name === show.theater);
  if (!movie || !isReleased(movie, show.date) || !theater?.showtimes.includes(show.time) || !showStart(show.date, show.time)) {
    throw new HttpError(400, 'This show does not exist. Choose another film, cinema, date or time.');
  }
  return show;
}

async function bookedSeats(show) {
  const bookings = await BookingData.find({ ...show, status: 'confirmed' }).select('selectedseatname').lean();
  return bookings.flatMap((b) => b.selectedseatname);
}

// Checks the card or UPI details and returns only what may be stored.
// Full card number, expiry date and CVV are checked here and then thrown away.
function readPayment(method, details) {
  if (method === 'card') {
    const cardNumber = asString(details?.cardNumber).replace(/[\s-]/g, '');
    const expiry = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(asString(details?.expiry));
    if (!/^\d{16}$/.test(cardNumber)) throw new HttpError(400, 'Card number must be 16 digits');
    if (!expiry) throw new HttpError(400, 'Expiry date must look like 08/29');
    // A card is good through its expiry month; Date.UTC months start at 0, so this is the 1st of the month after.
    if (Date.UTC(2000 + Number(expiry[2]), Number(expiry[1]), 1) <= Date.now()) {
      throw new HttpError(400, 'This card has expired');
    }
    if (!/^\d{3}$/.test(asString(details?.cvv))) throw new HttpError(400, 'CVV must be 3 digits');
    return { paymentMethod: 'card', cardLast4: cardNumber.slice(-4) };
  }
  if (method === 'upi') {
    const upiid = asString(details?.upiId);
    if (upiid.length > 100 || !/^[\w.-]+@[\w.-]+$/.test(upiid)) throw new HttpError(400, 'UPI ID must look like name@bank');
    return { paymentMethod: 'upi', upiid };
  }
  throw new HttpError(400, 'Choose card or UPI');
}

const seatsTaken = (seats) =>
  new HttpError(409, `Just booked by someone else: ${seats.join(', ')}. Choose other seats.`, { conflictSeats: seats });

// Public: seat names only, never who booked them.
router.post('/get-show-bookings', async (req, res) => {
  res.json({ success: true, bookedSeats: await bookedSeats(readShow(req.body)) });
});

router.post('/create-booking', requireAuth, async (req, res) => {
  const show = readShow(req.body);
  if (!bookingDates().includes(show.date)) throw new HttpError(400, 'Booking is open for the next 7 days only');
  if (!isBookable(show.date, show.time)) throw new HttpError(400, 'Booking for this show has closed. Choose a later one.');

  const seats = Array.isArray(req.body.selectedseatname) ? req.body.selectedseatname : [];
  if (!seats.length || seats.length > MAX_SEATS || new Set(seats).size !== seats.length || !seats.every((s) => SEATS.has(s))) {
    throw new HttpError(400, `Choose between 1 and ${MAX_SEATS} seats`);
  }
  const payment = readPayment(req.body.paymentMethod, req.body.paymentDetails);

  const takenSeats = async () => {
    const taken = await bookedSeats(show);
    return seats.filter((seat) => taken.includes(seat));
  };
  const conflicts = await takenSeats();
  if (conflicts.length) throw seatsTaken(conflicts);

  const code = () => Date.now() + crypto.randomBytes(4).toString('hex').toUpperCase();
  const owner = { userId: req.user.id, login_name: req.user.name, bookingId: `BK${code()}` };
  let booking;
  try {
    booking = await BookingData.create({
      ...owner,
      ...show,
      showAt: showStart(show.date, show.time),
      selectedseatname: seats,
      totalseat: seats.length,
      ticket: seats.length,
    });
  } catch (error) {
    // Someone took a seat between the check above and this save; the unique index caught it.
    if (error.code === 11000) {
      const taken = await takenSeats();
      throw seatsTaken(taken.length ? taken : seats);
    }
    throw error;
  }

  try {
    await PaymentData.create({
      ...owner,
      ...payment,
      totalamount: seats.length * TICKET_PRICE,
      transactionId: `TXN${code()}`,
    });
  } catch (error) {
    await BookingData.deleteOne({ _id: booking._id }); // never keep seats without a payment
    throw error;
  }

  res.status(201).json({ success: true, bookingId: booking.bookingId });
});

router.get('/user-bookings', requireAuth, async (req, res) => {
  const bookings = await BookingData.find({ userId: req.user.id })
    .select(BOOKING_FIELDS)
    .sort({ bookingDate: -1 })
    .limit(50)
    .lean();
  const payments = await PaymentData.find({ bookingId: { $in: bookings.map((b) => b.bookingId) } })
    .select('bookingId totalamount')
    .lean();
  const paid = new Map(payments.map((p) => [p.bookingId, p.totalamount]));

  res.json({ success: true, data: bookings.map((b) => ({ ...b, totalamount: paid.get(b.bookingId) ?? 0 })) });
});

router.patch('/cancel-booking/:bookingId', requireAuth, async (req, res) => {
  const own = { bookingId: req.params.bookingId, userId: req.user.id };
  const booking = await BookingData.findOne(own);
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.status !== 'confirmed') throw new HttpError(400, 'This booking is already cancelled');
  if (!isCancellable(booking.date, booking.time)) {
    throw new HttpError(400, 'Bookings can be cancelled up to 2 hours before the show');
  }

  await BookingData.updateOne(own, { status: 'cancelled' });
  await PaymentData.updateOne(own, { paymentStatus: 'refunded' });
  res.json({ success: true });
});

export default router;
