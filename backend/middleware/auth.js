const jwt = require('jsonwebtoken');

const TOKEN_LIFETIME = '7d';

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random string of at least 32 characters');
  }
  return secret;
}

// Create a signed login token for a user document.
function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), email: user.email, name: user.name },
    getSecret(),
    { expiresIn: TOKEN_LIFETIME }
  );
}

// Express middleware: only lets the request through with a valid
// "Authorization: Bearer <token>" header, and sets req.user.
function requireAuth(req, res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Please log in' });
  }

  try {
    const payload = jwt.verify(token, getSecret());
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Session expired. Please log in again' });
  }
}

module.exports = { signToken, requireAuth, getSecret };
