import jwt from 'jsonwebtoken';
import { HttpError } from './errors.js';

const TOKEN_LIFETIME = '7d';

export function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random string of at least 32 characters');
  }
  return secret;
}

// Create a signed login token for a user document.
export function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), email: user.email, name: user.name },
    getSecret(),
    { expiresIn: TOKEN_LIFETIME }
  );
}

// Express middleware: only lets the request through with a valid
// "Authorization: Bearer <token>" header, and sets req.user.
export function requireAuth(req, res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Please log in');
  }

  let payload;
  try {
    payload = jwt.verify(token, getSecret());
  } catch {
    throw new HttpError(401, 'Session expired. Please log in again');
  }
  req.user = { id: payload.sub, email: payload.email, name: payload.name };
  next();
}
