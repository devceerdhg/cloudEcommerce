const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DEPTH = 20;

/**
 * Recursively strips MongoDB operator keys (`$...`), dotted keys (except
 * Meta webhook `hub.*` keys when `allowHubKeys` is true), and prototype
 * pollution keys from parsed JSON / query objects.
 */
export function sanitizeNoSqlObject(value, { allowHubKeys = false, depth = 0 } = {}) {
  if (depth > MAX_DEPTH || value === null || typeof value !== 'object') {
    return value;
  }
  if (Buffer.isBuffer(value) || value instanceof Date) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeNoSqlObject(item, { allowHubKeys, depth: depth + 1 }));
  }

  const clean = {};
  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    if (key.startsWith('$')) continue;
    if (key.includes('.') && !(allowHubKeys && key.startsWith('hub.'))) continue;
    clean[key] = sanitizeNoSqlObject(value[key], { allowHubKeys, depth: depth + 1 });
  }
  return clean;
}

/**
 * Express 5-safe global NoSQL operator injection sanitizer.
 * Uses Object.defineProperty for `req.query` because Express 5 exposes it as a getter.
 */
export function nosqlSanitize(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeNoSqlObject(req.body);
  }

  if (req.params && typeof req.params === 'object') {
    for (const key of Object.keys(req.params)) {
      if (DANGEROUS_KEYS.has(key) || key.startsWith('$')) {
        delete req.params[key];
      }
    }
  }

  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizeNoSqlObject(req.query, { allowHubKeys: true });
    Object.defineProperty(req, 'query', {
      value: sanitizedQuery,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }

  return next();
}
