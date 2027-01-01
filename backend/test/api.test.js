// Needs a MongoDB to talk to. Uses a throwaway database and drops it at the end.
// Default: mongodb://127.0.0.1:27017. Override with TEST_MONGO_URL (no database name).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import app from '../app.js';
import BookingData from '../models/BookingData.js';
import PaymentData from '../models/PaymentData.js';
import { bookingDates, isBookable, isCancellable, showStart } from '../shared/shows.js';

process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-0123456789';
console.log = () => {};

const CARD = { cardNumber: '4111 1111 1111 1111', expiry: '12/40', cvv: '123' };
const show = { moviename: 'King', theater: 'PVR Cinemas SG Highway', date: bookingDates()[2], time: '7:00 PM' };
let server, base, asha, ravi;

async function call(method, path, body, token) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
}
const book = (token, seats, extra = {}) =>
  call('POST', '/api/create-booking', { ...show, selectedseatname: seats, paymentMethod: 'card', paymentDetails: CARD, ...extra }, token);
const taken = async () => (await call('POST', '/api/get-show-bookings', show)).bookedSeats;

before(async () => {
  const url = process.env.TEST_MONGO_URL || 'mongodb://127.0.0.1:27017';
  await mongoose.connect(url, { dbName: `quickshow_test_${process.pid}_${Date.now()}` });
  await BookingData.init();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  asha = (await call('POST', '/api/signup', { name: 'Asha', email: 'Asha@Example.com', password: 'password-1' })).token;
  ravi = (await call('POST', '/api/signup', { name: 'Ravi', email: 'ravi@example.com', password: 'password-2' })).token;
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('show times are Indian time', () => {
  assert.equal(showStart('2027-01-05', '7:00 PM').toISOString(), '2027-01-05T13:30:00.000Z');
  assert.equal(showStart('2027-01-05', '12:00 PM').toISOString(), '2027-01-05T06:30:00.000Z');
  assert.equal(showStart('2027-01-05', '12:30 AM').toISOString(), '2027-01-04T19:00:00.000Z');
  assert.equal(showStart('2027-13-45', '7:00 PM'), null);
  // 8 pm UTC on the 4th is already the 5th in India
  assert.equal(bookingDates(Date.parse('2027-01-04T20:00:00Z'))[0], '2027-01-05');
  const at = (t) => Date.parse(`2027-01-05T${t}:00+05:30`);
  assert.equal(isBookable('2027-01-05', '7:00 PM', at('18:29')), true);
  assert.equal(isBookable('2027-01-05', '7:00 PM', at('18:30')), false);
  assert.equal(isCancellable('2027-01-05', '7:00 PM', at('16:59')), true);
  assert.equal(isCancellable('2027-01-05', '7:00 PM', at('17:00')), false);
});

test('signup and login', async () => {
  const signup = (body) => call('POST', '/api/signup', { name: 'X', email: 'x@example.com', password: 'password-3', ...body });
  assert.equal((await signup({ email: 'ASHA@example.com' })).status, 409);
  assert.equal((await signup({ email: 'nope' })).status, 400);
  assert.equal((await signup({ password: 'short' })).status, 400);
  assert.equal((await call('POST', '/api/signup')).status, 400);

  const ok = await call('POST', '/api/login', { email: 'asha@example.com', password: 'password-1' });
  assert.equal(ok.status, 200);
  assert.deepEqual(Object.keys(ok.user).sort(), ['_id', 'createdAt', 'email', 'name']);
  assert.equal((await call('POST', '/api/login', { email: { $ne: null }, password: 'x' })).status, 400);
});

test('repeated wrong passwords are blocked', async () => {
  const guess = () => call('POST', '/api/login', { email: 'ravi@example.com', password: 'wrong' });
  for (let i = 0; i < 10; i++) assert.equal((await guess()).status, 400);
  assert.equal((await guess()).status, 429);
});

test('rename updates the token too', async () => {
  const res = await call('PATCH', '/api/profile', { name: 'Asha P' }, asha);
  assert.equal(res.user.name, 'Asha P');
  assert.equal((await call('GET', '/api/user-bookings', null, res.token)).status, 200);
  assert.equal((await call('PATCH', '/api/profile', { name: ' ' }, asha)).status, 400);
});

test('two people cannot get the same seat, even at the same moment', async () => {
  const results = await Promise.all(Array.from({ length: 12 }, (_, i) => book(i % 2 ? asha : ravi, ['A1', `B${(i % 10) + 1}`])));
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.equal(results.filter((r) => r.status === 409).length, 11);
  assert.equal((await taken()).filter((s) => s === 'A1').length, 1);
  assert.equal(await PaymentData.countDocuments(), await BookingData.countDocuments());
});

test('same seat at another time is a different seat', async () => {
  assert.equal((await book(asha, ['C1'])).status, 201);
  assert.equal((await book(ravi, ['C1'], { time: '10:00 PM' })).status, 201);
});

test('bad bookings are refused', async () => {
  const refused = async (seats, extra) => assert.equal((await book(asha, seats, extra)).status, 400, JSON.stringify([seats, extra]));
  await refused([]);
  await refused(['Z1']);
  await refused(['A11']);
  await refused(['D1', 'D1']);
  await refused(['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9']);
  await refused(['D1'], { moviename: 'Nope' });
  await refused(['D1'], { time: '3:33 AM' });
  await refused(['D1'], { moviename: 'Spider-Man: Beyond the Spider-Verse' }); // not out yet (releases June 2027)
  await refused(['D1'], { date: '2026-12-25' });
  await refused(['D1'], { date: '2099-01-01' });
  await refused(['D1'], { paymentDetails: { ...CARD, expiry: '01/20' } });
  await refused(['D1'], { paymentDetails: { ...CARD, cardNumber: '1' } });
  await refused(['D1'], { paymentMethod: 'upi', paymentDetails: { upiId: 'nope' } });
  await refused(['D1'], { paymentDetails: null });
  assert.equal((await book(null, ['D1'])).status, 401);
  assert.ok(!(await taken()).includes('D1'));
});

test('card details are never stored and the server sets the price', async () => {
  const { bookingId } = await book(asha, ['E1', 'E2'], { totalamount: 1 });
  const payment = await PaymentData.findOne({ bookingId }).lean();
  assert.equal(payment.totalamount, 1000);
  assert.equal(payment.cardLast4, '1111');
  assert.ok(!JSON.stringify(payment).includes('41111111'));
});

test('cancelling frees the seat, once, and only for its owner', async () => {
  const { bookingId } = await book(asha, ['F1'], { paymentMethod: 'upi', paymentDetails: { upiId: 'asha@upi' } });
  const cancel = (token) => call('PATCH', `/api/cancel-booking/${bookingId}`, null, token);
  assert.equal((await cancel(ravi)).status, 404);
  assert.equal((await cancel(asha)).status, 200);
  assert.equal((await cancel(asha)).status, 400);
  assert.ok(!(await taken()).includes('F1'));
  assert.equal((await book(ravi, ['F1'])).status, 201);
  const mine = (await call('GET', '/api/user-bookings', null, asha)).data.find((b) => b.bookingId === bookingId);
  assert.equal(mine.status, 'cancelled');
});

test('unknown routes and broken JSON get a clean answer', async () => {
  assert.equal((await call('GET', '/api/nope')).status, 404);
  const res = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(res.status, 400);
});
