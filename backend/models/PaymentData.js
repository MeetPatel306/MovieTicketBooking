const mongoose = require('mongoose');

// Card numbers, expiry dates and CVVs are never stored.
// For card payments only the last 4 digits are kept, so a receipt can show "**** 1234".
const paymentSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    required: true,
    ref: 'BookingData'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SignupData',
    required: true,
    index: true
  },
  login_name: {
    type: String,
    required: true,
    trim: true
  },
  paymentMethod: {
    type: String,
    enum: ['card', 'upi'],
    required: true
  },
  cardLast4: {
    type: String,
    match: /^\d{4}$/,
    required: function() {
      return this.paymentMethod === 'card';
    }
  },
  upiid: {
    type: String,
    required: function() {
      return this.paymentMethod === 'upi';
    },
    match: [/^[\w.-]+@[\w.-]+$/, 'Invalid UPI ID format']
  },
  totalamount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'completed'
  },
  transactionId: {
    type: String,
    required: true,
    unique: true
  },
  paymentDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

paymentSchema.index({ bookingId: 1 });
paymentSchema.index({ userId: 1, paymentDate: -1 });

const PaymentData = mongoose.model('PaymentData', paymentSchema);

module.exports = PaymentData;
