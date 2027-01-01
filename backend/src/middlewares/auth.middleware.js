import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { hasPermission } from '../config/permissions.js';
import { isIpAllowedForUser, isWithinShiftWindow, requiresTwoFactorSetup } from '../utils/rbacPolicy.js';
import { getClientIp } from '../utils/clientIp.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/** A token is stale if it was issued before the user's last password change. */
export const isTokenStale = (decoded, user) =>
  Boolean(user?.passwordChangedAt && decoded?.iat && decoded.iat * 1000 < user.passwordChangedAt.getTime());

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  const token =
    req.cookies?.accessToken ||
    (authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);

  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtAccessSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired access token');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account not found or inactive');
  }
  if (isTokenStale(decoded, user)) {
    throw new ApiError(401, 'Session expired after a password change. Please sign in again.');
  }

  req.user = user;
  req.impersonatedBy = decoded.impBy || null;
  next();
});

export const optionalProtect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  const token =
    req.cookies?.accessToken ||
    (authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret);
    const user = await User.findById(decoded.sub);
    req.user = user && user.isActive && !isTokenStale(decoded, user) ? user : null;
    req.impersonatedBy = req.user ? decoded.impBy || null : null;
  } catch {
    req.user = null;
  }

  next();
});

export const authorize = (...roles) => {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    next();
  };
};

const checkStaffAccessRules = (req) => {
  if (!isWithinShiftWindow(req.user)) {
    return new ApiError(403, 'Access restricted outside your assigned shift hours.');
  }
  if (!isIpAllowedForUser(req.user, getClientIp(req))) {
    return new ApiError(403, 'Access restricted from your current IP address.');
  }
  if (requiresTwoFactorSetup(req.user)) {
    return new ApiError(
      403,
      'Two-factor authentication (2FA) is required for your role. Please enable 2FA in security settings.'
    );
  }
  return null;
};

/** Any back-office user (Super Admin or Staff). */
export const requireStaff = (req, _res, next) => {
  if (!req.user || !['ADMIN', 'STAFF'].includes(req.user.role)) {
    return next(new ApiError(403, 'Back-office access required'));
  }
  const policyErr = checkStaffAccessRules(req);
  if (policyErr) return next(policyErr);
  next();
};

/**
 * Granular RBAC. Super Admins always pass; Staff must hold ALL listed permissions.
 * Use requireAnyPermission when any single permission is enough.
 */
export const requirePermission = (...permissions) => {
  return (req, _res, next) => {
    if (!req.user || !['ADMIN', 'STAFF'].includes(req.user.role)) {
      return next(new ApiError(403, 'Back-office access required'));
    }
    const policyErr = checkStaffAccessRules(req);
    if (policyErr) return next(policyErr);
    const allowed = permissions.every((p) => hasPermission(req.user, p));
    if (!allowed) {
      return next(
        new ApiError(403, `You do not have the "${permissions.join(', ')}" permission.`)
      );
    }
    next();
  };
};

export const requireAnyPermission = (...permissions) => {
  return (req, _res, next) => {
    if (!req.user || !['ADMIN', 'STAFF'].includes(req.user.role)) {
      return next(new ApiError(403, 'Back-office access required'));
    }
    const policyErr = checkStaffAccessRules(req);
    if (policyErr) return next(policyErr);
    if (!permissions.some((p) => hasPermission(req.user, p))) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    next();
  };
};
