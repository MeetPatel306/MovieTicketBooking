import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { getSecret } from './middleware/auth.js';
import BookingData from './models/BookingData.js';

const PORT = process.env.PORT || 5000;

try {
  getSecret();
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI must be set to your MongoDB connection string');
  await mongoose.connect(process.env.MONGO_URI);
  await BookingData.init(); // the unique seat index must exist before anyone can book
} catch (error) {
  console.error('Could not start:', error.message);
  process.exit(1);
}

const server = app.listen(PORT, () => console.log(`Server running on ${PORT}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => mongoose.disconnect().then(() => process.exit(0))));
}
