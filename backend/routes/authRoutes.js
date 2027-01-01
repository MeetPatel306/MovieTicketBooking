const express = require('express');
const router = express.Router();
const LoginData = require('../models/LoginData');
const SignupData = require('../models/SignupData');
const { signToken, requireAuth } = require('../middleware/auth');

// Only these user fields are ever sent back to the browser.
function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    signupTime: user.signupTime,
    createdAt: user.createdAt,
    lastLogin: user.lastLogin,
    isVerified: user.isVerified,
    profileImage: user.profileImage
  };
}

// Request values must be plain strings (blocks things like {"$ne": null}).
function asString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Signup Route
router.post('/signup', async (req, res) => {
  try {
    const name = asString(req.body.name);
    const email = asString(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required: name, email, password'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    const existingUser = await SignupData.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Any "otp" or "isVerified" sent by the browser is ignored:
    // the server has not checked the email address, so the account is not verified.
    const newUser = new SignupData({ name, email, password });
    await newUser.save();

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      user: publicUser(newUser),
      token: signToken(newUser)
    });

  } catch (error) {
    console.error('Signup error:', error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error during signup'
    });
  }
});

// Login Route
router.post('/login', async (req, res) => {
  try {
    const email = asString(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    const user = await SignupData.findOne({ email });
    // Same message whether the email or the password is wrong,
    // so the login form cannot be used to find out who has an account.
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Keep a simple login log. The password is NOT saved.
    const loginRecord = await LoginData.create({
      email,
      loginTime: new Date(),
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      isSuccessful: true
    });

    user.lastLogin = new Date();
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Login successful',
      user: publicUser(user),
      token: signToken(user),
      loginId: loginRecord._id
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
});

// The logged-in user's own profile.
// (The old open routes /login-records, /users and /profile/:email were removed:
// they let anyone on the internet list every user and login.)
router.get('/profile', requireAuth, async (req, res) => {
  try {
    const user = await SignupData.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({ success: true, user: publicUser(user) });

  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
