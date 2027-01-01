import { movies } from '../../backend/shared/catalog.js';
import { bookingDates, isReleased, today } from '../../backend/shared/shows.js';

const byDate = (a, b) => a.releaseDate.localeCompare(b.releaseDate);

export const nowShowing = movies.filter((m) => isReleased(m)).sort((a, b) => byDate(b, a));
export const comingSoon = movies.filter((m) => !isReleased(m)).sort(byDate);
export const findMovie = (id) => movies.find((m) => m.id === id);

export const isOut = (movie) => isReleased(movie);

// Advance booking opens as soon as a release falls inside the 7-day booking window.
export const canBook = (movie) => isReleased(movie, bookingDates().at(-1));

export const daysUntil = (date) => Math.round((Date.parse(date) - Date.parse(today())) / 86_400_000);

// Pictures of the official trailer from YouTube, always 16:9.
export const still = (movie, size = 'maxresdefault') => `https://i.ytimg.com/vi/${movie.trailer}/${size}.jpg`;

export const runtime = (minutes) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

export const rupees = (amount) => `₹${amount.toLocaleString('en-IN')}`;

// Show dates are plain calendar days, so format them in UTC or they shift in some time zones.
export const formatDay = (date, options = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(date).toLocaleDateString('en-IN', { ...options, timeZone: 'UTC' });
