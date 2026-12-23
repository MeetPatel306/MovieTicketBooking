const mongoose = require('mongoose');

// A log of successful logins. Passwords and codes are never stored here.
const loginSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  loginTime: {
    type: Date,
    default: Date.now
  },
  ipAddress: {
    type: String,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  },
  isSuccessful: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  collection: 'login'
});

// Index for better query performance
loginSchema.index({ email: 1, loginTime: -1 });
loginSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 }); // 30 days TTL

const LoginData = mongoose.model('LoginData', loginSchema);

module.exports = LoginData;