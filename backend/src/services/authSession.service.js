import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getClientIp } from '../utils/clientIp.js';

export { getClientIp };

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
  if (env.nodeEnv === 'production' && env.cookieSameSite !== 'none') {
    const legacyOpts = { httpOnly: true, secure: true, sameSite: 'none', path: '/' };
    res.clearCookie('accessToken', legacyOpts);
    res.clearCookie('refreshToken', legacyOpts);
  }
};

/** Sets auth cookies (rotating the refresh token) and returns the tokens. */
export const setSessionCookies = async (res, user) => {
  const { accessToken, refreshToken } = generateTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });

  res.cookie('accessToken', accessToken, getCookieOptions(parseDurationMs(env.jwtAccessExpiresIn, 15 * 60 * 1000)));
  res.cookie('refreshToken', refreshToken, getCookieOptions(parseDurationMs(env.jwtRefreshExpiresIn, 7 * 86_400_000)));
  return { accessToken, refreshToken };
};

export const issueSession = async (res, user, statusCode, message) => {
  await setSessionCookies(res, user);
  return res.status(statusCode).json(new ApiResponse(statusCode, { user: user.toSafeObject() }, message));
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
