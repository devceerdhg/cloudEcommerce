import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { getEffectivePermissions, getEffectivePolicies } from '../config/permissions.js';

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

const refreshSessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    previousTokenHash: { type: String, default: '' },
    rotatedAt: { type: Date, default: null },
    userAgent: { type: String, default: '' },
    ip: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    lastUsedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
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
    permissionOverrides: {
      grant: { type: [String], default: [] },
      deny: { type: [String], default: [] },
    },
    assignedWarehouses: { type: [String], default: [] },
    rolePolicies: { type: mongoose.Schema.Types.Mixed, default: null },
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
    refreshSessions: {
      type: [refreshSessionSchema],
      default: [],
      select: false,
    },
    // --- Security ---
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    loyaltyPoints: { type: Number, default: 0, min: 0 },
    storeCredit: { type: Number, default: 0, min: 0 },
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, default: null, select: false },
    passwordChangedAt: { type: Date, default: null },
    twoFactor: {
      enabled: { type: Boolean, default: false },
      secretEnc: { type: String, default: '', select: false },
      pendingSecretEnc: { type: String, default: '', select: false },
      backupCodeHashes: { type: [String], default: [], select: false },
      lastUsedCounter: { type: Number, default: 0, select: false },
      enabledAt: { type: Date, default: null },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

userSchema.index({ phone: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('passwordHash')) return;
  this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
  if (!this.isNew) {
    // Invalidate access tokens issued before this moment (1s grace for same-second reissue).
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

userSchema.methods.isLocked = function () {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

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
    permissionOverrides: this.permissionOverrides || { grant: [], deny: [] },
    assignedWarehouses: Array.isArray(this.assignedWarehouses) ? this.assignedWarehouses : [],
    policies: getEffectivePolicies(this),
    addresses: this.addresses,
    emailVerified: Boolean(this.emailVerified),
    phoneVerified: Boolean(this.phoneVerified),
    twoFactorEnabled: Boolean(this.twoFactor?.enabled),
    loyaltyPoints: Number(this.loyaltyPoints || 0),
    storeCredit: Number(this.storeCredit || 0),
    preferences: {
      orderEmails: this.preferences?.orderEmails ?? true,
      orderSms: this.preferences?.orderSms ?? true,
      newsletter: this.preferences?.newsletter ?? false,
    },
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
