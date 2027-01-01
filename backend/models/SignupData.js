import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const signupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  signupTime: {
    type: Date,
    default: Date.now
  },
  // Stays false until the server itself has checked the email address
  // (there is no email sending yet, so nothing sets it to true).
  isVerified: {
    type: Boolean,
    default: false
  },
  profileImage: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  collection: 'signup'
});

// Hash password before saving
signupSchema.pre('save', async function() {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10);
});

// Method to compare passwords
signupSchema.methods.comparePassword = function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Index for better query performance
signupSchema.index({ createdAt: -1 });

const SignupData = mongoose.model('SignupData', signupSchema);

export default SignupData;
