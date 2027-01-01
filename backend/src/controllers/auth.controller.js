import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
import { logActivity } from '../services/audit.service.js';
import { issueAuthOtp, verifyAuthOtpCode, verifyAuthOtpToken } from '../services/authOtp.service.js';
import { removeUserPushSubscriptions } from '../services/pushNotification.service.js';
import {
  clearAuthCookies,
  findMatchingRefreshSession,
  getClientIp,
  issueSession,
  revokeSingleSession,
  signTwoFactorChallenge,
  verifyTwoFactorChallenge,
} from '../services/authSession.service.js';
import {
  isValidBdPhone,
  normalizePhone,
  sendLoginOtpSms,
  sendPasswordResetEmail,
  sendPasswordResetSms,
  sendSecurityAlertEmail,
} from '../services/notification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  buildOtpAuthUrl,
  decryptSecret,
  encryptSecret,
  generateBackupCodes,
  generateTotpSecret,
  verifyTotp,
} from '../utils/totp.js';

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const isBackOffice = (user) => ['ADMIN', 'STAFF'].includes(user?.role);
const twoFactorKey = () => env.twoFactorEncKey || env.jwtAccessSecret;
const sha256 = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');

const auditAuth = (req, user, action, summary) => {
  if (!isBackOffice(user)) return;
  logActivity(req, {
    actor: { id: user._id, name: user.name, email: user.email, role: user.role },
    action,
    category: 'auth',
    entityType: 'staff',
    entityId: user._id,
    entityLabel: `${user.name} <${user.email}>`,
    summary,
  });
};

const recordSuccessfulLogin = (req, user) => {
  user.lastLoginAt = new Date();
  user.lastLoginIp = getClientIp(req);
  user.loginCount = (user.loginCount || 0) + 1;
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
};

/** Completes login: either issues a session, or returns a 2FA challenge. */
const finishPasswordLogin = async (req, res, user, { message = 'Logged in successfully' } = {}) => {
  if (user.twoFactor?.enabled) {
    await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: 0, lockUntil: null } });
    return res.status(200).json(
      new ApiResponse(200, { requiresTwoFactor: true, challengeToken: signTwoFactorChallenge(user) }, 'Two-factor code required')
    );
  }
  recordSuccessfulLogin(req, user);
  auditAuth(req, user, 'auth.login', `${user.name} (${user.role}) signed in`);
  return issueSession(res, user, 200, message, { req });
};

// ---------------------------------------------------------------------------
// Registration & password login
// ---------------------------------------------------------------------------

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const phone = req.body.phone ? normalizePhone(req.body.phone) : '';

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }
  if (phone) {
    if (!isValidBdPhone(phone)) throw new ApiError(400, 'Enter a valid Bangladeshi mobile number');
    if (await User.exists({ phone })) {
      throw new ApiError(409, 'An account with this phone number already exists');
    }
  }

  const user = await User.create({ name, email, passwordHash: password, phone: phone || undefined });
  return issueSession(res, user, 201, 'Account registered successfully', { req });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash +failedLoginAttempts +lockUntil');

  if (user?.isLocked()) {
    const minutes = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
    throw new ApiError(423, `Too many failed attempts. Try again in ${minutes} minute(s) or reset your password.`);
  }

  if (!user || !(await user.comparePassword(password))) {
    if (user) {
      const attempts = (user.failedLoginAttempts || 0) + 1;
      const update = { failedLoginAttempts: attempts };
      if (attempts >= MAX_FAILED_LOGINS) {
        update.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        update.failedLoginAttempts = 0;
        auditAuth(req, user, 'auth.locked', `${user.name} locked out after ${MAX_FAILED_LOGINS} failed sign-in attempts`);
        sendSecurityAlertEmail({
          email: user.email,
          name: user.name,
          message: `Your account was temporarily locked for ${LOCK_MINUTES} minutes after ${MAX_FAILED_LOGINS} failed sign-in attempts from IP ${getClientIp(req)}.`,
        }).catch(() => {});
      }
      await User.updateOne({ _id: user._id }, { $set: update });
    }
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  return finishPasswordLogin(req, res, user);
});

export const verifyTwoFactorLogin = asyncHandler(async (req, res) => {
  const { challengeToken, code } = req.body;
  const decoded = verifyTwoFactorChallenge(challengeToken);
  if (!decoded) throw new ApiError(401, 'Your sign-in session expired. Please sign in again.');

  const user = await User.findById(decoded.sub).select(
    '+twoFactor.secretEnc +twoFactor.backupCodeHashes +twoFactor.lastUsedCounter +failedLoginAttempts +lockUntil'
  );
  if (!user || !user.isActive || !user.twoFactor?.enabled) throw new ApiError(401, 'Invalid sign-in session');
  if (user.isLocked()) throw new ApiError(423, 'Too many failed attempts. Try again later.');

  const cleaned = String(code || '').trim().toUpperCase();
  let ok = false;

  if (/^\d{6}$/.test(cleaned)) {
    const secret = decryptSecret(user.twoFactor.secretEnc, twoFactorKey());
    const counter = verifyTotp(secret, cleaned);
    if (counter > 0 && counter > (user.twoFactor.lastUsedCounter || 0)) {
      user.twoFactor.lastUsedCounter = counter;
      ok = true;
    }
  } else if (cleaned) {
    const hash = sha256(cleaned.replace(/\s+/g, ''));
    const idx = (user.twoFactor.backupCodeHashes || []).indexOf(hash);
    if (idx >= 0) {
      user.twoFactor.backupCodeHashes.splice(idx, 1);
      ok = true;
      auditAuth(req, user, 'auth.2fa_backup_used', `${user.name} used a 2FA backup code (${user.twoFactor.backupCodeHashes.length} left)`);
    }
  }

  if (!ok) {
    const attempts = (user.failedLoginAttempts || 0) + 1;
    const update = { failedLoginAttempts: attempts };
    if (attempts >= MAX_FAILED_LOGINS) {
      update.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
      update.failedLoginAttempts = 0;
    }
    await User.updateOne({ _id: user._id }, { $set: update });
    throw new ApiError(401, 'Invalid verification code');
  }

  recordSuccessfulLogin(req, user);
  auditAuth(req, user, 'auth.login', `${user.name} (${user.role}) signed in with 2FA`);
  return issueSession(res, user, 200, 'Logged in successfully', { req });
});

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken;
  if (!incomingRefreshToken) {
    throw new ApiError(401, 'Refresh token is missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(incomingRefreshToken, env.jwtRefreshSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash +refreshSessions');
  const match = user ? findMatchingRefreshSession(user, incomingRefreshToken) : null;
  if (!user || !match) {
    throw new ApiError(401, 'Refresh token is invalid or revoked');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  return issueSession(res, user, 200, 'Token refreshed successfully', {
    req,
    currentRefreshToken: incomingRefreshToken,
    graceHit: match.kind === 'grace',
  });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await revokeSingleSession(req.user._id, req.cookies?.refreshToken);
    if (isBackOffice(req.user)) {
      logActivity(req, {
        action: 'auth.logout',
        category: 'auth',
        entityType: 'staff',
        entityId: req.user._id,
        entityLabel: `${req.user.name} <${req.user.email}>`,
        summary: `${req.user.name} signed out`,
      });
    }
  }

  clearAuthCookies(res);
  return res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

export const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        user: req.user.toSafeObject(),
        impersonation: req.impersonatedBy
          ? { active: true, adminId: String(req.impersonatedBy) }
          : { active: false },
      },
      'Profile fetched'
    )
  );
});

export const stopImpersonation = asyncHandler(async (req, res) => {
  const impToken = req.cookies?.impersonatorToken;
  if (!impToken) {
    throw new ApiError(400, 'No active impersonation session found');
  }

  let decoded;
  try {
    decoded = jwt.verify(impToken, env.jwtAccessSecret);
  } catch {
    clearAuthCookies(res);
    throw new ApiError(401, 'Impersonation session expired. Please sign in again.');
  }

  if (!decoded?.imp || decoded.role !== 'ADMIN' || !decoded.sub) {
    clearAuthCookies(res);
    throw new ApiError(403, 'Invalid impersonation token');
  }

  const admin = await User.findById(decoded.sub);
  if (!admin || !admin.isActive || admin.role !== 'ADMIN') {
    clearAuthCookies(res);
    throw new ApiError(403, 'Admin account is no longer active');
  }

  // Clear impersonation cookie before issuing fresh normal admin session
  res.clearCookie('impersonatorToken', {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.cookieSameSite,
    path: '/',
  });

  logActivity(req, {
    actor: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    action: 'auth.impersonate_stop',
    category: 'auth',
    entityType: 'staff',
    entityId: req.user?._id || admin._id,
    entityLabel: `${admin.name} returned to Admin`,
    summary: `${admin.name} exited impersonation mode`,
  });

  return issueSession(res, admin, 200, 'Returned to Admin account', { req });
});

// ---------------------------------------------------------------------------
// Forgot / reset password (email link + code, or SMS code)
// ---------------------------------------------------------------------------

const GENERIC_RESET_MESSAGE = 'If an account exists for that email or phone, a reset code has been sent.';

const findUserByIdentifier = async (identifier) => {
  const value = String(identifier || '').trim();
  if (value.includes('@')) {
    return { user: await User.findOne({ email: value.toLowerCase() }), channel: 'EMAIL', target: value.toLowerCase() };
  }
  const phone = normalizePhone(value);
  if (!isValidBdPhone(phone)) return { user: null, channel: 'SMS', target: phone, invalid: true };
  const user = await User.findOne({ phone, isActive: true }).sort({ lastLoginAt: -1 });
  return { user, channel: 'SMS', target: phone };
};

export const forgotPassword = asyncHandler(async (req, res) => {
  const { identifier } = req.body;
  const { user, channel, target, invalid } = await findUserByIdentifier(identifier);
  if (invalid) throw new ApiError(400, 'Enter a valid email or Bangladeshi mobile number');

  if (user && user.isActive) {
    const issued = await issueAuthOtp({
      purpose: 'PASSWORD_RESET',
      channel,
      target,
      userId: user._id,
      ip: getClientIp(req),
      expiryMinutes: 30,
      withToken: channel === 'EMAIL',
    });

    if (issued.throttled) {
      throw new ApiError(429, `Please wait ${issued.retryAfterSeconds}s before requesting another code.`);
    }

    if (channel === 'EMAIL') {
      const resetUrl = `${env.clientUrl}/reset-password?token=${issued.token}&email=${encodeURIComponent(target)}`;
      sendPasswordResetEmail({ email: target, name: user.name, resetUrl, code: issued.code, expiryMinutes: 30 }).catch(() => {});
    } else {
      sendPasswordResetSms({ phone: target, code: issued.code, expiryMinutes: 30 }).catch(() => {});
    }
    auditAuth(req, user, 'auth.password_reset_requested', `${user.name} requested a password reset via ${channel}`);
  }

  return res.status(200).json(new ApiResponse(200, { channel }, GENERIC_RESET_MESSAGE));
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, identifier, code, password } = req.body;

  let verification;
  if (token) {
    verification = await verifyAuthOtpToken({ purpose: 'PASSWORD_RESET', token });
  } else {
    const { target } = await findUserByIdentifier(identifier);
    verification = await verifyAuthOtpCode({ purpose: 'PASSWORD_RESET', target, code });
  }

  if (!verification.ok) {
    const msg =
      verification.reason === 'too_many_attempts'
        ? 'Too many wrong attempts. Request a new code.'
        : verification.reason === 'invalid'
        ? `Invalid code${verification.attemptsLeft !== undefined ? ` (${verification.attemptsLeft} attempt(s) left)` : ''}`
        : 'This reset code or link has expired. Request a new one.';
    throw new ApiError(400, msg);
  }

  const user = await User.findById(verification.otp.user).select('+passwordHash +refreshTokenHash +refreshSessions');
  if (!user || !user.isActive) throw new ApiError(400, 'Account not available');

  user.passwordHash = password;
  user.refreshTokenHash = undefined; // sign out every device
  user.refreshSessions = [];
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  if (verification.otp.channel === 'EMAIL') user.emailVerified = true;
  if (verification.otp.channel === 'SMS') user.phoneVerified = true;
  await user.save();
  removeUserPushSubscriptions(user._id).catch(() => {});

  auditAuth(req, user, 'auth.password_reset', `${user.name} reset their password`);
  sendSecurityAlertEmail({
    email: user.email,
    name: user.name,
    message: 'Your password was just changed and all devices were signed out.',
  }).catch(() => {});

  clearAuthCookies(res);
  return res.status(200).json(new ApiResponse(200, null, 'Password updated. Please sign in with your new password.'));
});

// ---------------------------------------------------------------------------
// Phone OTP login (passwordless)
// ---------------------------------------------------------------------------

export const requestPhoneLoginOtp = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!isValidBdPhone(phone)) throw new ApiError(400, 'Enter a valid Bangladeshi mobile number');

  const user = await User.findOne({ phone, isActive: true }).sort({ lastLoginAt: -1 });
  if (user) {
    const issued = await issueAuthOtp({
      purpose: 'PHONE_LOGIN',
      channel: 'SMS',
      target: phone,
      userId: user._id,
      ip: getClientIp(req),
    });
    if (issued.throttled) {
      throw new ApiError(429, `Please wait ${issued.retryAfterSeconds}s before requesting another code.`);
    }
    sendLoginOtpSms({ phone, code: issued.code, expiryMinutes: issued.expiryMinutes }).catch(() => {});
  }

  // Same response whether or not the account exists (prevents phone enumeration)
  return res.status(200).json(new ApiResponse(200, { phone }, 'If this number is registered, a login code has been sent.'));
});

export const verifyPhoneLoginOtp = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const verification = await verifyAuthOtpCode({ purpose: 'PHONE_LOGIN', target: phone, code: req.body.code });
  if (!verification.ok) {
    throw new ApiError(401, verification.reason === 'invalid' ? 'Invalid code' : 'Code expired. Request a new one.');
  }

  const user = await User.findById(verification.otp.user).select('+failedLoginAttempts +lockUntil');
  if (!user || !user.isActive) throw new ApiError(401, 'Account not available');
  if (user.isLocked()) throw new ApiError(423, 'Account temporarily locked. Try again later.');

  user.phoneVerified = true;
  // Back-office accounts with 2FA still need their authenticator code.
  return finishPasswordLogin(req, res, user);
});

// ---------------------------------------------------------------------------
// Two-factor authentication management (authenticated)
// ---------------------------------------------------------------------------

export const getTwoFactorStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+twoFactor.backupCodeHashes');
  return res.status(200).json(
    new ApiResponse(200, {
      enabled: Boolean(user.twoFactor?.enabled),
      enabledAt: user.twoFactor?.enabledAt || null,
      backupCodesRemaining: user.twoFactor?.backupCodeHashes?.length || 0,
    })
  );
});

export const setupTwoFactor = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+twoFactor.pendingSecretEnc');
  if (user.twoFactor?.enabled) throw new ApiError(400, 'Two-factor authentication is already enabled');

  const secret = generateTotpSecret();
  user.twoFactor.pendingSecretEnc = encryptSecret(secret, twoFactorKey());
  await user.save({ validateBeforeSave: false });

  const otpauthUrl = buildOtpAuthUrl({ secret, accountName: user.email, issuer: env.appName });
  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 220 });

  return res.status(200).json(new ApiResponse(200, { secret, otpauthUrl, qrCodeDataUrl }, 'Scan the QR code with your authenticator app'));
});

export const enableTwoFactor = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+twoFactor.pendingSecretEnc +twoFactor.lastUsedCounter');
  if (user.twoFactor?.enabled) throw new ApiError(400, 'Two-factor authentication is already enabled');
  const secret = decryptSecret(user.twoFactor?.pendingSecretEnc, twoFactorKey());
  if (!secret) throw new ApiError(400, 'Start the setup first');

  const counter = verifyTotp(secret, req.body.code);
  if (counter < 0) throw new ApiError(400, 'Invalid code. Check your authenticator app time and try again.');

  const backupCodes = generateBackupCodes();
  user.twoFactor.enabled = true;
  user.twoFactor.secretEnc = encryptSecret(secret, twoFactorKey());
  user.twoFactor.pendingSecretEnc = '';
  user.twoFactor.backupCodeHashes = backupCodes.map((c) => sha256(c));
  user.twoFactor.lastUsedCounter = counter;
  user.twoFactor.enabledAt = new Date();
  await user.save({ validateBeforeSave: false });

  auditAuth(req, user, 'auth.2fa_enabled', `${user.name} enabled two-factor authentication`);
  return res.status(200).json(new ApiResponse(200, { backupCodes, user: user.toSafeObject() }, 'Two-factor authentication enabled'));
});

const assertPasswordAndCode = async (req, user) => {
  if (!(await user.comparePassword(req.body.password || ''))) throw new ApiError(400, 'Password is incorrect');
  const secret = decryptSecret(user.twoFactor.secretEnc, twoFactorKey());
  if (verifyTotp(secret, req.body.code) < 0) throw new ApiError(400, 'Invalid authenticator code');
};

export const disableTwoFactor = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash +twoFactor.secretEnc');
  if (!user.twoFactor?.enabled) throw new ApiError(400, 'Two-factor authentication is not enabled');
  await assertPasswordAndCode(req, user);

  user.twoFactor = { enabled: false, secretEnc: '', pendingSecretEnc: '', backupCodeHashes: [], lastUsedCounter: 0, enabledAt: null };
  await user.save({ validateBeforeSave: false });

  auditAuth(req, user, 'auth.2fa_disabled', `${user.name} disabled two-factor authentication`);
  sendSecurityAlertEmail({ email: user.email, name: user.name, message: 'Two-factor authentication was turned off on your account.' }).catch(() => {});
  return res.status(200).json(new ApiResponse(200, { user: user.toSafeObject() }, 'Two-factor authentication disabled'));
});

export const regenerateBackupCodes = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash +twoFactor.secretEnc +twoFactor.backupCodeHashes');
  if (!user.twoFactor?.enabled) throw new ApiError(400, 'Two-factor authentication is not enabled');
  await assertPasswordAndCode(req, user);

  const backupCodes = generateBackupCodes();
  user.twoFactor.backupCodeHashes = backupCodes.map((c) => sha256(c));
  await user.save({ validateBeforeSave: false });
  auditAuth(req, user, 'auth.2fa_backup_regenerated', `${user.name} regenerated 2FA backup codes`);
  return res.status(200).json(new ApiResponse(200, { backupCodes }, 'New backup codes generated'));
});
