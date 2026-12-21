import { getRedis } from '../config/redis.js';

/**
 * Two-tier TTL cache (L1 short per-worker memory + L2 shared Redis when configured)
 * with in-flight promise de-duplication across concurrent requests.
 */
const store = new Map();
const inflight = new Map();
const REDIS_PREFIX = 'cache:';
const L1_MAX_WITH_REDIS_MS = 2000;
let cacheObserver = null;

export const setCacheObserver = (fn) => {
  cacheObserver = typeof fn === 'function' ? fn : null;
};

export const cached = async (key, ttlMs, loader) => {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) {
    cacheObserver?.(true);
    return hit.value;
  }
  if (inflight.has(key)) return inflight.get(key);

  const promise = (async () => {
    try {
      const redis = getRedis();
      if (redis) {
        try {
          const raw = await redis.get(`${REDIS_PREFIX}${key}`);
          if (raw !== null) {
            const parsed = JSON.parse(raw);
            store.set(key, {
              value: parsed,
              expires: Date.now() + Math.min(ttlMs, L1_MAX_WITH_REDIS_MS),
            });
            cacheObserver?.(true);
            return parsed;
          }
        } catch {
          // Redis read failed; fall through to loader
        }
      }

      cacheObserver?.(false);
      const value = await loader();
      const l1Ttl = redis ? Math.min(ttlMs, L1_MAX_WITH_REDIS_MS) : ttlMs;
      store.set(key, { value, expires: Date.now() + l1Ttl });

      if (redis && value !== undefined) {
        redis
          .set(`${REDIS_PREFIX}${key}`, JSON.stringify(value), 'PX', ttlMs)
          .catch(() => {});
      }
      return value;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  return promise;
};

export const invalidate = async (prefix = '') => {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }

  const redis = getRedis();
  if (redis) {
    try {
      let cursor = '0';
      const match = `${REDIS_PREFIX}${prefix}*`;
      do {
        const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', match, 'COUNT', 100);
        cursor = nextCursor;
        if (keys.length > 0) {
          await redis.unlink(...keys);
        }
      } while (cursor !== '0');
    } catch {
      // ignore Redis invalidation errors; short TTL bounds staleness
    }
  }
};

/** Express middleware: sets Cache-Control for public GET responses. */
export const publicCache = (seconds = 60, swr = 300) => (req, res, next) => {
  if (req.method === 'GET' && !req.headers.authorization && !req.cookies?.accessToken) {
    res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${swr}`);
  }
  next();
};
