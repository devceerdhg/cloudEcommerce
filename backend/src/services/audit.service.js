import { AuditLog } from '../models/auditLog.model.js';

const SENSITIVE_KEY = /pass(word)?|secret|token|authorization|api[_-]?key|hash|(^|[._-])(otp|pin)($|[._-])/i;
const MAX_STR = 280;

const getIp = (req) => {
  const fwd = String(req?.headers?.['x-forwarded-for'] || '')
    .split(',')[0]
    .trim();
  return fwd || req?.ip || req?.socket?.remoteAddress || '';
};

export const actorFromReq = (req) => {
  const u = req?.user;
  if (!u) return { id: null, name: 'Guest', email: '', role: 'GUEST' };
  return { id: u._id, name: u.name || '', email: u.email || '', role: u.role || '' };
};

/** Turns any value into a compact, JSON-safe, log-friendly value. */
export const compact = (value, depth = 0) => {
  if (value === undefined) return null;
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value.length > MAX_STR ? `${value.slice(0, MAX_STR)}…` : value;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value?.toHexString === 'function') return String(value);
  if (Array.isArray(value)) {
    if (depth > 2) return `[${value.length} items]`;
    return value.slice(0, 12).map((v) => compact(v, depth + 1));
  }
  if (typeof value === 'object') {
    if (depth > 2) return '{…}';
    const out = {};
    for (const [k, v] of Object.entries(typeof value.toObject === 'function' ? value.toObject() : value)) {
      if (k === '__v') continue;
      out[k] = SENSITIVE_KEY.test(k) ? '••••••' : compact(v, depth + 1);
    }
    return out;
  }
  return String(value);
};

const isEqual = (a, b) => JSON.stringify(compact(a)) === JSON.stringify(compact(b));

/**
 * Computes a field-level diff.
 * @param {object} before plain object
 * @param {object} after plain object
 * @param {Array<string|[string,string]>} fields list of field names (or [field, label] pairs). Dot paths allowed.
 */
export const diffFields = (before, after, fields) => {
  const changes = [];
  const get = (obj, path) => path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
  for (const entry of fields) {
    const [field, label] = Array.isArray(entry) ? entry : [entry, ''];
    const from = get(before, field);
    const to = get(after, field);
    if (isEqual(from, to)) continue;
    const sensitive = SENSITIVE_KEY.test(field);
    changes.push({
      field,
      label: label || '',
      from: sensitive ? '••••••' : compact(from),
      to: sensitive ? '••••••' : compact(to),
    });
  }
  return changes;
};

/** Diff every top-level key present in `after` (used for generic PATCH bodies). */
export const diffAll = (before, after, ignore = []) => {
  const keys = Object.keys(after || {}).filter((k) => !ignore.includes(k) && k !== '__v');
  return diffFields(before || {}, after || {}, keys);
};

/**
 * Persists one audit entry. Never throws and never blocks the request (fire & forget).
 */
export const logActivity = (req, entry = {}) => {
  try {
    if (req?.res?.locals) req.res.locals.auditLogged = true;
    const actor = entry.actor || actorFromReq(req);
    const doc = {
      actor,
      action: entry.action,
      category: entry.category || 'system',
      entityType: entry.entityType || '',
      entityId: entry.entityId ? String(entry.entityId) : '',
      entityLabel: entry.entityLabel || '',
      summary: entry.summary || '',
      changes: entry.changes || [],
      meta: entry.meta ? compact(entry.meta) : undefined,
      ip: entry.ip ?? getIp(req),
      userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 300),
      isSystem: Boolean(entry.isSystem),
    };
    if (!doc.action) return Promise.resolve(null);
    return AuditLog.create(doc).catch((err) => {
      console.error('[audit] failed to write log:', err.message);
      return null;
    });
  } catch (err) {
    console.error('[audit] unexpected error:', err.message);
    return Promise.resolve(null);
  }
};

/** For automated events that have no request/user (payment gateway callbacks, schedulers...). */
export const logSystemActivity = (entry = {}) =>
  logActivity(null, {
    ...entry,
    actor: { id: null, name: entry.actorName || 'System', email: '', role: 'SYSTEM' },
    ip: entry.ip || '',
    isSystem: true,
  });
