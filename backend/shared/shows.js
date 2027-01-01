// Show dates and times are always Indian time, whatever clock the server or the browser uses.
// (Render runs on UTC, so parsing "2027-01-05 7:00 PM" directly would be 5.5 hours off.)

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const IST_OFFSET = 330 * MINUTE;

export const BOOKING_DAYS = 7;
export const BOOKING_CUTOFF_MINUTES = 30;
export const CANCEL_CUTOFF_MINUTES = 120;

const isoDay = (ms) => new Date(ms + IST_OFFSET).toISOString().slice(0, 10);

export const today = (now = Date.now()) => isoDay(now);

export const bookingDates = (now = Date.now()) =>
  Array.from({ length: BOOKING_DAYS }, (_, i) => isoDay(now + i * DAY));

// "2027-01-05" + "7:00 PM" -> Date, or null if either is malformed
export function showStart(date, time) {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(time);
  if (!match || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const hours = (Number(match[1]) % 12) + (match[3] === 'PM' ? 12 : 0);
  const start = new Date(`${date}T${String(hours).padStart(2, '0')}:${match[2]}:00+05:30`);
  return Number.isNaN(start.getTime()) ? null : start;
}

const minutesUntil = (date, time, now) => (showStart(date, time) - now) / MINUTE;

export const isBookable = (date, time, now = Date.now()) =>
  minutesUntil(date, time, now) > BOOKING_CUTOFF_MINUTES;

export const isCancellable = (date, time, now = Date.now()) =>
  minutesUntil(date, time, now) > CANCEL_CUTOFF_MINUTES;

export const isReleased = (movie, date = today()) => movie.releaseDate <= date;
