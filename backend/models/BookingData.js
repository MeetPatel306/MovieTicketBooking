const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  // The account that owns this booking (from the login token, never from the request body)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SignupData',
    required: true,
    index: true
  },
  // Display name only. Not used to decide who can see the booking.
  login_name: {
    type: String,
    required: true,
    trim: true
  },
  moviename: {
    type: String,
    required: true,
    trim: true
  },
  selectedseatname: [{
    type: String,
    required: true
  }],
  totalseat: {
    type: Number,
    required: true,
    min: 1
  },
  ticket: {
    type: Number,
    required: true,
    min: 1
  },
  theater: {
    type: String,
    required: true,
    trim: true
  },
  time: {
    type: String,
    required: true
  },
  date: {
    type: String,
    required: true
  },
  ticketdownload: {
    type: String,
    enum: ['yes', 'no'],
    default: 'no'
  },
  bookingId: {
    type: String,
    required: true,
    unique: true
  },
  bookingDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['confirmed', 'completed', 'cancelled'],
    default: 'confirmed'
  }
}, {
  timestamps: true // This adds createdAt and updatedAt automatically
});

// Create index for faster queries
bookingSchema.index({ userId: 1, bookingDate: -1 });

const BookingData = mongoose.model('BookingData', bookingSchema);

module.exports = BookingData;