import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { getEffectivePermissions } from '../config/permissions.js';

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: 'Home' },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    postalCode: { type: String, trim: true },
    country: { type: String, default: 'Bangladesh', trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ['CUSTOMER', 'STAFF', 'ADMIN'],
      default: 'CUSTOMER',
      index: true,
    },
    staffRoleId: { type: mongoose.Schema.Types.ObjectId, ref: 'StaffRole', default: null, index: true },
    staffRole: { type: String, trim: true, default: '' },
    staffRoleName: { type: String, trim: true, default: '' },
    permissions: { type: [String], default: [] },
    adminNotes: { type: String, trim: true, maxlength: 500, default: '' },
    lastLoginAt: { type: Date, default: null },
    lastLoginIp: { type: String, trim: true, default: '' },
    loginCount: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    addresses: [addressSchema],
    preferences: {
      orderEmails: { type: Boolean, default: true },
      orderSms: { type: Boolean, default: true },
      newsletter: { type: Boolean, default: false },
    },
    refreshTokenHash: {
      type: String,
      select: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('passwordHash')) return;
  this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.toSafeObject = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    avatar: this.avatar,
    role: this.role,
    staffRoleId: this.staffRoleId || null,
    staffRole: this.staffRole || '',
    staffRoleName: this.staffRoleName || '',
    permissions: getEffectivePermissions(this),
    addresses: this.addresses,
    preferences: {
      orderEmails: this.preferences?.orderEmails ?? true,
      orderSms: this.preferences?.orderSms ?? true,
      newsletter: this.preferences?.newsletter ?? false,
    },
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
