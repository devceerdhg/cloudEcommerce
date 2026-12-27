import { env } from '../config/env.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Server-to-server webhooks & third-party payment gateway redirects/callbacks
const EXEMPT_PREFIXES = [
  '/api/v1/payments/sslcommerz/',
  '/api/v1/payments/bkash/',
  '/api/v1/payments/nagad/',
  '/api/v1/inbox/webhooks/',
  '/api/v1/couriers/webhook',
  '/api/v1/admin/modules/hub/webhook',
  '/api/v1/admin/modules/hub/sso',
];

function extractOrigin(rawUrl) {
  try {
    return new URL(String(rawUrl || '')).origin.toLowerCase();
  } catch {
    return '';
  }
}

function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  const normalized = origin.toLowerCase();

  const host = String(req.headers.host || '').trim().toLowerCase();
  if (host && (normalized === `https://${host}` || normalized === `http://${host}`)) {
    return true;
  }

  for (const allowed of env.corsOrigins) {
    if (!allowed || allowed === '*') continue;
    if (extractOrigin(allowed) === normalized || allowed.toLowerCase().replace(/\/+$/, '') === normalized) {
      return true;
    }
  }

  return false;
}

/**
 * Defense-in-depth CSRF Origin/Referer guard for cookie-authenticated
 * state-changing API requests.
 */
export function csrfOriginGuard(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) return next();

  const hasAuthCookie = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
  if (!hasAuthCookie) return next();

  const path = req.originalUrl || req.url || '';
  if (EXEMPT_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return next();
  }

  const originHeader = req.headers.origin;
  if (originHeader) {
    if (!isAllowedOrigin(String(originHeader), req)) {
      return res.status(403).json({ success: false, message: 'Cross-site request blocked' });
    }
    return next();
  }

  const refererHeader = req.headers.referer;
  if (refererHeader) {
    const refOrigin = extractOrigin(refererHeader);
    if (refOrigin && !isAllowedOrigin(refOrigin, req)) {
      return res.status(403).json({ success: false, message: 'Cross-site request blocked' });
    }
    return next();
  }

  // Require custom header on cookie-authenticated mutations lacking both Origin and Referer
  const isHighRiskPath =
    path.startsWith('/api/v1/admin') ||
    path.startsWith('/api/v1/themes') ||
    path.startsWith('/api/v1/store-config') ||
    path.startsWith('/api/v1/updates') ||
    path.startsWith('/api/v1/auth/logout') ||
    path.startsWith('/api/v1/auth/change-password');

  if ((env.cookieSameSite === 'none' || isHighRiskPath) && !req.headers['x-requested-with']) {
    return res.status(403).json({ success: false, message: 'Missing CSRF verification header' });
  }

  return next();
}
