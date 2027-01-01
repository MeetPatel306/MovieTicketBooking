import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';

const DEFAULT_FRONTEND_URLS =
  'http://localhost:5173,http://127.0.0.1:5173,https://movie-ticket-booking-liart-beta.vercel.app';

// Only these exact sites may call the API from a browser.
const allowedOrigins = (process.env.FRONTEND_URLS || DEFAULT_FRONTEND_URLS)
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render puts one proxy in front of the app

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => {
  req.body ??= {};
  console.log(`${req.method} ${req.path}`);
  next();
});

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Movie Ticket Booking API Running' });
});

app.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ success: connected, db: connected ? 'connected' : 'disconnected' });
});

app.use('/api', authRoutes);
app.use('/api', bookingRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Express 5 also sends errors from async routes here. `next` is unused but Express needs four arguments.
app.use((err, req, res, next) => {
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Something went wrong on our side. Please try again.' : err.message,
    ...err.details,
  });
});

export default app;
