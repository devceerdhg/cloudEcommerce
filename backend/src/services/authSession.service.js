import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getClientIp } from '../utils/clientIp.js';

export { getClientIp };

export const MAX_ACTIVE_SESSIONS = 10;
export const ROTATION_GRACE_MS = 30 * 1000;

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const parseDurationMs = (value, fallbackMs) => {
  const match = /^(\d+)\s*([smhd])?$/.exec(String(value || '').trim());
  if (!match) return fallbackMs;
  const n = Number(match[1]);
  const unit = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2] || 's'];
  return n * unit;
};

export const generateTokens = (user) => {
  const accessToken = jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });
  const refreshToken = jwt.sign({ sub: user._id.toString() }, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn,
  });
  return { accessToken, refreshToken };
};

export const getCookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.cookieSameSite,
  maxAge: maxAgeMs,
  path: '/',
});

export const clearAuthCookies = (res) => {
  const opts = {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.cookieSameSite,
    path: '/',
  };
  res.clearCookie('accessToken', opts);
  res.clearCookie('refreshToken', opts);
  res.clearCookie('impersonatorToken', opts);
  if (env.nodeEnv === 'production' && env.cookieSameSite !== 'none') {
    const legacyOpts = { httpOnly: true, secure: true, sameSite: 'none', path: '/' };
    res.clearCookie('accessToken', legacyOpts);
    res.clearCookie('refreshToken', legacyOpts);
    res.clearCookie('impersonatorToken', legacyOpts);
  }
};

export const findMatchingRefreshSession = (user, incomingToken) => {
  if (!user || !incomingToken) return null;
  const incomingHash = hashToken(incomingToken);
  const nowMs = Date.now();
  const sessions = Array.isArray(user.refreshSessions) ? user.refreshSessions : [];

  for (const s of sessions) {
    if (s.expiresAt && new Date(s.expiresAt).getTime() <= nowMs) continue;
    if (s.tokenHash === incomingHash) {
      return { kind: 'current', session: s, incomingHash };
    }
  }

  for (const s of sessions) {
    if (s.expiresAt && new Date(s.expiresAt).getTime() <= nowMs) continue;
    if (
      s.previousTokenHash &&
      s.previousTokenHash === incomingHash &&
      s.rotatedAt &&
      nowMs - new Date(s.rotatedAt).getTime() <= ROTATION_GRACE_MS
    ) {
      return { kind: 'grace', session: s, incomingHash };
    }
  }

  if (user.refreshTokenHash && user.refreshTokenHash === incomingHash) {
    return { kind: 'legacy', session: null, incomingHash };
  }

  return null;
};

/** Sets auth cookies (supporting multiple devices and concurrent-tab grace) and returns the tokens. */
export const setSessionCookies = async (
  res,
  user,
  { req = null, currentRefreshToken = '', graceHit = false } = {}
) => {
  const accessMs = parseDurationMs(env.jwtAccessExpiresIn, 2 * 3_600_000);
  const refreshMs = parseDurationMs(env.jwtRefreshExpiresIn, 30 * 86_400_000);

  if (graceHit) {
    const accessToken = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      env.jwtAccessSecret,
      { expiresIn: env.jwtAccessExpiresIn }
    );
    res.cookie('accessToken', accessToken, getCookieOptions(accessMs));
    return { accessToken, refreshToken: null };
  }

  const { accessToken, refreshToken } = generateTokens(user);
  const newHash = hashToken(refreshToken);
  const now = new Date();
  const nowMs = now.getTime();
  const expiresAt = new Date(nowMs + refreshMs);
  const userAgent = String(req?.headers?.['user-agent'] || '').slice(0, 240);
  const ip = req ? getClientIp(req) : '';

  const stored = await User.findById(user._id).select('+refreshSessions').lean();
  const activeSessions = (Array.isArray(stored?.refreshSessions) ? stored.refreshSessions : [])
    .filter((s) => s?.tokenHash && (!s.expiresAt || new Date(s.expiresAt).getTime() > nowMs))
    .map((s) => ({
      tokenHash: s.tokenHash,
      previousTokenHash: s.previousTokenHash || '',
      rotatedAt: s.rotatedAt || null,
      userAgent: s.userAgent || '',
      ip: s.ip || '',
      createdAt: s.createdAt || now,
      lastUsedAt: s.lastUsedAt || now,
      expiresAt: s.expiresAt || expiresAt,
    }));

  if (currentRefreshToken) {
    const incomingHash = hashToken(currentRefreshToken);
    const idx = activeSessions.findIndex((s) => s.tokenHash === incomingHash);
    if (idx >= 0) {
      const existing = activeSessions[idx];
      activeSessions[idx] = {
        ...existing,
        previousTokenHash: incomingHash,
        tokenHash: newHash,
        rotatedAt: now,
        lastUsedAt: now,
        expiresAt,
        userAgent: userAgent || existing.userAgent,
        ip: ip || existing.ip,
      };
    } else {
      activeSessions.push({
        tokenHash: newHash,
        previousTokenHash: incomingHash,
        rotatedAt: now,
        userAgent,
        ip,
        createdAt: now,
        lastUsedAt: now,
        expiresAt,
      });
    }
  } else {
    activeSessions.push({
      tokenHash: newHash,
      previousTokenHash: '',
      rotatedAt: null,
      userAgent,
      ip,
      createdAt: now,
      lastUsedAt: now,
      expiresAt,
    });
  }

  activeSessions.sort(
    (a, b) => new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime()
  );
  const trimmed = activeSessions.slice(0, MAX_ACTIVE_SESSIONS);

  user.refreshTokenHash = newHash;
  await user.save({ validateBeforeSave: false });
  await User.updateOne(
    { _id: user._id },
    { $set: { refreshSessions: trimmed, refreshTokenHash: newHash } }
  );

  res.cookie('accessToken', accessToken, getCookieOptions(accessMs));
  res.cookie('refreshToken', refreshToken, getCookieOptions(refreshMs));
  return { accessToken, refreshToken };
};

export const issueSession = async (res, user, statusCode, message, options = {}) => {
  await setSessionCookies(res, user, options);
  return res.status(statusCode).json(new ApiResponse(statusCode, { user: user.toSafeObject() }, message));
};

export const revokeSingleSession = async (userId, rawRefreshToken) => {
  if (!userId || !rawRefreshToken) return;
  const h = hashToken(rawRefreshToken);
  await User.updateOne(
    { _id: userId },
    { $pull: { refreshSessions: { $or: [{ tokenHash: h }, { previousTokenHash: h }] } } }
  );
  await User.updateOne(
    { _id: userId, refreshTokenHash: h },
    { $unset: { refreshTokenHash: 1 } }
  );
};

export const revokeAllSessions = async (userId) => {
  if (!userId) return;
  await User.updateOne(
    { _id: userId },
    { $unset: { refreshTokenHash: 1 }, $set: { refreshSessions: [] } }
  );
};

/** Short-lived token proving the password step passed, used to complete 2FA. */
const challengeSecret = () => `${env.jwtAccessSecret}::2fa-challenge`;

export const signTwoFactorChallenge = (user) =>
  jwt.sign({ sub: user._id.toString(), purpose: '2fa' }, challengeSecret(), { expiresIn: '5m' });

export const verifyTwoFactorChallenge = (token) => {
  try {
    const decoded = jwt.verify(token, challengeSecret());
    return decoded?.purpose === '2fa' ? decoded : null;
  } catch {
    return null;
  }
};
