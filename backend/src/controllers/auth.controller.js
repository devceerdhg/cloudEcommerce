import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
import { logActivity } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );

  const refreshToken = jwt.sign(
    { sub: user._id.toString() },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );

  return { accessToken, refreshToken };
};

const getCookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  maxAge: maxAgeMs,
});

const issueSession = async (res, user, statusCode, message) => {
  const { accessToken, refreshToken } = generateTokens(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });

  res.cookie('accessToken', accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie('refreshToken', refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));

  return res.status(statusCode).json(
    new ApiResponse(
      statusCode,
      {
        user: user.toSafeObject(),
        accessToken,
      },
      message
    )
  );
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    passwordHash: password,
    phone,
  });

  return issueSession(res, user, 201, 'Account registered successfully');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  const forwardedIp = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  user.lastLoginAt = new Date();
  user.lastLoginIp = forwardedIp || req.ip || '';
  user.loginCount = (user.loginCount || 0) + 1;

  if (['ADMIN', 'STAFF'].includes(user.role)) {
    logActivity(req, {
      actor: { id: user._id, name: user.name, email: user.email, role: user.role },
      action: 'auth.login',
      category: 'auth',
      entityType: 'staff',
      entityId: user._id,
      entityLabel: `${user.name} <${user.email}>`,
      summary: `${user.name} (${user.role}) signed in`,
    });
  }

  return issueSession(res, user, 200, 'Logged in successfully');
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

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || user.refreshTokenHash !== hashToken(incomingRefreshToken)) {
    throw new ApiError(401, 'Refresh token is invalid or revoked');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  return issueSession(res, user, 200, 'Token refreshed successfully');
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, { $unset: { refreshTokenHash: 1 } });
    if (['ADMIN', 'STAFF'].includes(req.user.role)) {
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

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  return res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

export const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json(new ApiResponse(200, { user: req.user.toSafeObject() }, 'Profile fetched'));
});
