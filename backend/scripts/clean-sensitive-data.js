/*
 * One-time clean-up of sensitive data saved by older versions of this app.
 *
 *   node scripts/clean-sensitive-data.js           -> only COUNTS what would change (safe)
 *   node scripts/clean-sensitive-data.js --apply   -> makes the changes
 *
 * What it changes:
 *   payments : removes full card number, expiry date and CVV; keeps only the last 4 digits
 *   bookings : removes the "password" field
 *   login    : removes the "password" and "otp" fields from the login log
 *   signup   : removes the "otp" field (passwords there are already hashed and are kept)
 *
 * It never prints any stored value. It uses MONGO_URI from backend/.env.
 */
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const APPLY = process.argv.includes('--apply');

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not set (put it in backend/.env)');
  }

  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  console.log(`Connected to database "${db.databaseName}". Mode: ${APPLY ? 'APPLY (changing data)' : 'DRY RUN (nothing is changed)'}\n`);

  // 1. Payments: keep only the last 4 card digits
  const payments = db.collection('paymentdatas');
  const cardFilter = { $or: [{ cardnumber: { $exists: true } }, { cvv: { $exists: true } }, { expirydate: { $exists: true } }] };
  const cardCount = await payments.countDocuments(cardFilter);
  console.log(`payments with card number / expiry / CVV stored: ${cardCount}`);

  if (APPLY && cardCount > 0) {
    const cursor = payments.find(cardFilter, { projection: { cardnumber: 1 } });
    let done = 0;
    for await (const doc of cursor) {
      const digits = String(doc.cardnumber || '').replace(/\D/g, '');
      const update = { $unset: { cardnumber: '', cvv: '', expirydate: '' } };
      if (digits.length >= 4) update.$set = { cardLast4: digits.slice(-4) };
      await payments.updateOne({ _id: doc._id }, update);
      done += 1;
    }
    console.log(`  -> cleaned ${done}`);
  }

  // 2-4. Remove fields that should never have been stored
  const fieldJobs = [
    { collection: 'bookingdatas', fields: ['password'] },
    { collection: 'login', fields: ['password', 'otp', 'otpVerifiedAt'] },
    { collection: 'signup', fields: ['otp', 'otpVerifiedAt'] }
  ];

  for (const job of fieldJobs) {
    const coll = db.collection(job.collection);
    const filter = { $or: job.fields.map(f => ({ [f]: { $exists: true } })) };
    const count = await coll.countDocuments(filter);
    console.log(`${job.collection} with ${job.fields.join(' / ')} stored: ${count}`);

    if (APPLY && count > 0) {
      const unset = Object.fromEntries(job.fields.map(f => [f, '']));
      const result = await coll.updateMany(filter, { $unset: unset });
      console.log(`  -> cleaned ${result.modifiedCount}`);
    }
  }

  if (!APPLY) {
    console.log('\nNothing was changed. Run again with --apply to clean the data.');
  }
}

main()
  .catch(error => {
    console.error('Clean-up failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
