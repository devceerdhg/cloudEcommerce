import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  disableTwoFactor,
  enableTwoFactor,
  forgotPassword,
  getMe,
  getTwoFactorStatus,
  login,
  logout,
  refreshAccessToken,
  regenerateBackupCodes,
  register,
  requestPhoneLoginOtp,
  resetPassword,
  setupTwoFactor,
  stopImpersonation,
  verifyPhoneLoginOtp,
  verifyTwoFactorLogin,
} from '../controllers/auth.controller.js';
import { createRateLimitStore } from '../config/redis.js';
import { protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  forgotPasswordSchema,
  loginSchema,
  phoneOtpRequestSchema,
  phoneOtpVerifySchema,
  registerSchema,
  resetPasswordSchema,
  twoFactorCodeSchema,
  twoFactorConfirmSchema,
  twoFactorLoginSchema,
} from '../validators/auth.validator.js';

const router = Router();

const limiter = (name, { windowMs, max, skipSuccessfulRequests = false, keyBy }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    store: createRateLimitStore(`rl:auth:${name}:`),
    keyGenerator: keyBy,
    validate: { keyGeneratorIpFallback: false },
    message: { success: false, message: 'Too many attempts. Please wait a few minutes and try again.' },
  });

const ipKey = (req) => req.ip || 'unknown';
const ipAndField = (field) => (req) => `${req.ip}|${String(req.body?.[field] || '').toLowerCase().slice(0, 120)}`;

// Only failed logins count, keyed by IP + email (account lockout handles distributed attacks).
const loginLimiter = limiter('login', { windowMs: 15 * 60 * 1000, max: 10, skipSuccessfulRequests: true, keyBy: ipAndField('email') });
const loginIpLimiter = limiter('login-ip', { windowMs: 15 * 60 * 1000, max: 50, skipSuccessfulRequests: true, keyBy: ipKey });
const registerLimiter = limiter('register', { windowMs: 60 * 60 * 1000, max: 10, keyBy: ipKey });
const otpSendLimiter = limiter('otp-send', { windowMs: 60 * 60 * 1000, max: 10, keyBy: ipKey });
const otpVerifyLimiter = limiter('otp-verify', { windowMs: 15 * 60 * 1000, max: 20, skipSuccessfulRequests: true, keyBy: ipKey });

router.post('/register', registerLimiter, validate(registerSchema), register);
router.post('/login', loginIpLimiter, loginLimiter, validate(loginSchema), login);
router.post('/login/2fa', otpVerifyLimiter, validate(twoFactorLoginSchema), verifyTwoFactorLogin);
router.post('/refresh-token', refreshAccessToken);
router.post('/logout', protect, logout);
router.post('/impersonate/stop', stopImpersonation);
router.get('/me', protect, getMe);

router.post('/forgot-password', otpSendLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', otpVerifyLimiter, validate(resetPasswordSchema), resetPassword);

router.post('/otp/request', otpSendLimiter, validate(phoneOtpRequestSchema), requestPhoneLoginOtp);
router.post('/otp/verify', otpVerifyLimiter, validate(phoneOtpVerifySchema), verifyPhoneLoginOtp);

router.get('/2fa', protect, getTwoFactorStatus);
router.post('/2fa/setup', protect, setupTwoFactor);
router.post('/2fa/enable', protect, validate(twoFactorCodeSchema), enableTwoFactor);
router.post('/2fa/disable', protect, validate(twoFactorConfirmSchema), disableTwoFactor);
router.post('/2fa/backup-codes', protect, validate(twoFactorConfirmSchema), regenerateBackupCodes);

export default router;
