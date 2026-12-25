/**
 * Normalizes an IP address by trimming whitespace and stripping the
 * IPv4-mapped IPv6 prefix (`::ffff:`).
 */
export function normalizeIp(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.toLowerCase().startsWith('::ffff:')) {
    return s.slice(7);
  }
  return s;
}

/**
 * Returns the trusted client IP derived strictly from Express's `trust proxy`
 * configuration (`req.ip` / socket address). Never trusts raw client-spoofable
 * `X-Forwarded-For` headers directly.
 */
export function getClientIp(req) {
  return normalizeIp(req?.ip || req?.socket?.remoteAddress || '');
}
