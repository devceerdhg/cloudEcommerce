import crypto from 'crypto';
import { AuthOtp } from '../models/authOtp.model.js';

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

export const OTP_EXPIRY_MINUTES = 10;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_REQUESTS_PER_HOUR = 5;

const generateNumericCode = (digits = 6) => String(crypto.randomInt(0, 10 ** digits)).padStart(digits, '0');

/**
 * Issue a new code for (purpose, target). Previous unconsumed codes for the same target are invalidated.
 * Returns { code, token, expiresAt } or throws { status: 429 } style error object.
 */
export async function issueAuthOtp({ purpose, channel, target, userId = null, ip = '', expiryMinutes = OTP_EXPIRY_MINUTES, withToken = false }) {
  const normalizedTarget = String(target).trim().toLowerCase();
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const recent = await AuthOtp.find({ purpose, target: normalizedTarget, createdAt: { $gte: hourAgo } })
    .sort({ createdAt: -1 })
    .select('createdAt')
    .lean();

  if (recent.length >= MAX_REQUESTS_PER_HOUR) {
    return { throttled: true, retryAfterSeconds: 60 * 60 };
  }
  if (recent[0] && Date.now() - new Date(recent[0].createdAt).getTime() < RESEND_COOLDOWN_MS) {
    const wait = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(recent[0].createdAt).getTime())) / 1000);
    return { throttled: true, retryAfterSeconds: wait };
  }

  await AuthOtp.updateMany(
    { purpose, target: normalizedTarget, consumedAt: null },
    { $set: { consumedAt: new Date() } }
  );

  const code = generateNumericCode();
  const token = withToken ? crypto.randomBytes(32).toString('hex') : '';
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  await AuthOtp.create({
    purpose,
    channel,
    target: normalizedTarget,
    user: userId,
    codeHash: sha256(`${purpose}:${normalizedTarget}:${code}`),
    tokenHash: token ? sha256(token) : '',
    expiresAt,
    requestIp: ip,
  });

  return { code, token, expiresAt, expiryMinutes };
}

/**
 * Verify a numeric code for (purpose, target). Consumes it on success.
 * Wrong attempts are counted; after maxAttempts the code is burned.
 */
export async function verifyAuthOtpCode({ purpose, target, code, consume = true }) {
  const normalizedTarget = String(target || '').trim().toLowerCase();
  const otp = await AuthOtp.findOne({
    purpose,
    target: normalizedTarget,
    consumedAt: null,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!otp) return { ok: false, reason: 'expired' };
  if (otp.attempts >= otp.maxAttempts) return { ok: false, reason: 'too_many_attempts' };

  const expected = Buffer.from(otp.codeHash);
  const actual = Buffer.from(sha256(`${purpose}:${normalizedTarget}:${String(code || '').trim()}`));
  const match = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!match) {
    otp.attempts += 1;
    if (otp.attempts >= otp.maxAttempts) otp.consumedAt = new Date();
    await otp.save();
    return { ok: false, reason: 'invalid', attemptsLeft: Math.max(0, otp.maxAttempts - otp.attempts) };
  }

  if (consume) {
    otp.consumedAt = new Date();
    await otp.save();
  }
  return { ok: true, otp };
}

/** Verify a long link token (e.g. from a password-reset email link). */
export async function verifyAuthOtpToken({ purpose, token, consume = true }) {
  if (!token || typeof token !== 'string') return { ok: false, reason: 'invalid' };
  const otp = await AuthOtp.findOne({
    purpose,
    tokenHash: sha256(token),
    consumedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!otp) return { ok: false, reason: 'expired' };
  if (consume) {
    otp.consumedAt = new Date();
    await otp.save();
  }
  return { ok: true, otp };
}
