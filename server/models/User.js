import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    passwordChangedAt: { type: Date, default: null },
    // a forgotten password: only a fingerprint of the emailed link is kept
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    phone: { type: String, default: '', trim: true },
    homeCity: { type: String, default: '', trim: true },
    profilePhoto: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Place' }],

    // Soft delete fields
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    deletedEmail: { type: String, default: '' }, // the address a deleted account had
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

// A deleted account keeps its record but frees its address for a new one
userSchema.methods.releaseEmail = function () {
  if (this.email.endsWith('@deleted.invalid')) return;
  this.deletedEmail = this.email;
  this.email = `deleted-${this._id}@deleted.invalid`;
};

export default mongoose.model('User', userSchema);
