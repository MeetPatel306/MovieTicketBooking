import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { requireAuth, signToken } from '../middleware/auth.js';
import { asString, HttpError } from '../middleware/errors.js';
import LoginData from '../models/LoginData.js';
import SignupData from '../models/SignupData.js';

const router = express.Router();

const tooMany = (message) => ({ success: false, message });

// Ten wrong passwords for one account from one address, then a 15-minute pause.
const loginLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${asString(req.body.email).toLowerCase()}`,
  message: tooMany('Too many failed logins. Wait 15 minutes and try again.'),
});

const signupLimit = rateLimit({
  windowMs: 60 * 60_000,
  limit: 30,
  message: tooMany('Too many new accounts from this network. Try again in an hour.'),
});

// Only these user fields are ever sent back to the browser.
const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

const session = (user) => ({ success: true, user: publicUser(user), token: signToken(user) });

function readName(value) {
  const name = asString(value);
  if (!name || name.length > 60) throw new HttpError(400, 'Enter a name of up to 60 characters');
  return name;
}

router.post('/signup', signupLimit, async (req, res) => {
  const name = readName(req.body.name);
  const email = asString(req.body.email).toLowerCase();
  const { password } = req.body;

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Enter a valid email address');
  }
  // bcrypt ignores everything after 72 bytes
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, 'Use a password of 8 to 72 characters');
  }

  try {
    const user = await SignupData.create({ name, email, password });
    res.status(201).json(session(user));
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'An account with this email already exists. Log in instead.');
    throw error;
  }
});

router.post('/login', loginLimit, async (req, res) => {
  const email = asString(req.body.email).toLowerCase();
  const { password } = req.body;
  if (!email || typeof password !== 'string' || !password) {
    throw new HttpError(400, 'Enter your email and password');
  }

  const user = await SignupData.findOne({ email });
  // Same message for a wrong email and a wrong password, so this form does not reveal who has an account.
  if (!user || !(await user.comparePassword(password))) {
    throw new HttpError(400, 'Wrong email or password');
  }

  await LoginData.create({ email, ipAddress: req.ip, userAgent: req.get('User-Agent') });
  await SignupData.updateOne({ _id: user._id }, { lastLogin: new Date() });
  res.json(session(user));
});

// Renames the logged-in user. The token holds the name, so a new one is sent back.
router.patch('/profile', requireAuth, async (req, res) => {
  const user = await SignupData.findByIdAndUpdate(
    req.user.id,
    { name: readName(req.body.name) },
    { returnDocument: 'after' }
  );
  if (!user) throw new HttpError(404, 'Account not found');
  res.json(session(user));
});

export default router;
