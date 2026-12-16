import { logActivity } from '../services/audit.service.js';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SKIP_PREFIXES = [
  '/auth',
  '/health',
  '/tracking/event',
  '/cart',
  '/wishlist',
  '/users',
  '/payments',
];
const OBJECT_ID = /^[a-f0-9]{24}$/i;

const CATEGORY_BY_RESOURCE = {
  orders: 'order',
  products: 'product',
  categories: 'category',
  coupons: 'coupon',
  campaigns: 'campaign',
  funnels: 'funnel',
  couriers: 'courier',
  courier: 'courier',
  reviews: 'review',
  upload: 'media',
  media: 'media',
  'store-config': 'settings',
  tracking: 'tracking',
  'wp-sync': 'product',
  users: 'user',
  staff: 'staff',
};

const VERB_PAST = { POST: 'created', PUT: 'updated', PATCH: 'updated', DELETE: 'deleted' };

/**
 * Safety-net audit trail: every successful write performed by a back-office user is recorded,
 * even for modules that do not log rich field-level diffs. Controllers that already call
 * logActivity() flag the response so we never double-log.
 */
export const auditTrail = (req, res, next) => {
  if (!MUTATING.has(req.method)) return next();

  res.on('finish', () => {
    try {
      if (res.statusCode >= 400 || res.locals.auditLogged) return;
      const user = req.user;
      if (!user || !['ADMIN', 'STAFF'].includes(user.role)) return;

      const path = (req.originalUrl || '').split('?')[0].replace(/^\/api\/v1/, '');
      if (SKIP_PREFIXES.some((p) => path.startsWith(p))) return;

      let segments = path.split('/').filter(Boolean);
      if (segments[0] === 'admin') segments = segments.slice(1);
      if (segments.length === 0) return;

      const resource = segments[0];
      const entityId = segments.find((s) => OBJECT_ID.test(s)) || '';
      const rest = segments.slice(1).filter((s) => !OBJECT_ID.test(s) && s !== 'admin');
      const sub = rest[rest.length - 1] || '';

      const category = CATEGORY_BY_RESOURCE[resource] || resource.replace(/[^a-z0-9_-]/gi, '') || 'system';
      const verb = VERB_PAST[req.method] || 'changed';
      const action = sub ? `${category}.${sub.replace(/-/g, '_')}` : `${category}.${verb}`;

      logActivity(req, {
        action,
        category,
        entityType: category,
        entityId,
        summary: `${user.name} ${sub ? `ran "${sub.replace(/-/g, ' ')}" on` : verb} ${category}${
          entityId ? ` #${entityId.slice(-6)}` : ''
        }`,
        meta: { method: req.method, path, body: req.body },
      });
    } catch {
      // auditing must never affect the response
    }
  });

  next();
};
