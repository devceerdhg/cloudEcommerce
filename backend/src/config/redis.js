import Redis from 'ioredis';
import { env } from './env.js';

let client = null;
let ready = false;

if (env.redisUrl) {
  client = new Redis(env.redisUrl, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    lazyConnect: false,
    retryStrategy: (times) => Math.min(times * 500, 5000),
  });

  client.on('ready', () => {
    ready = true;
    if (env.nodeEnv !== 'test') {
      console.log('Redis Connected');
    }
  });

  client.on('error', () => {
    ready = false;
  });

  client.on('end', () => {
    ready = false;
  });
}

export const getRedis = () => (client && ready ? client : null);

export const disconnectRedis = async () => {
  if (client) {
    ready = false;
    await client.quit().catch(() => {});
  }
};

/**
 * express-rate-limit v8 compatible store backed by Redis when available,
 * transparently falling back to per-worker memory if Redis is absent/down.
 */
const resolveRateLimitSiteNs = () => {
  const override = String(process.env.RATE_LIMIT_PREFIX || '').trim();
  if (override) return override.toLowerCase().replace(/[^a-z0-9.-]/g, '_');
  const rawUrl = env.clientUrl || env.serverUrl || '';
  try {
    if (/^https?:\/\//i.test(rawUrl)) {
      const u = new URL(rawUrl);
      if (u.hostname && u.hostname !== 'localhost' && u.hostname !== '127.0.0.1') {
        return u.hostname.toLowerCase();
      }
      return `${u.hostname}_${u.port || env.port || 5000}`;
    }
  } catch {
    // ignore URL parse error
  }
  return `port_${env.port || 5000}`;
};

const RATE_LIMIT_SITE_NS = resolveRateLimitSiteNs();

export const createRateLimitStore = (prefix = 'rl:') => {
  const scopedPrefix = `${prefix}${RATE_LIMIT_SITE_NS}:`;
  let windowMs = 60 * 1000;
  const fallback = new Map();

  return {
    localKeys: false,
    prefix: scopedPrefix,
    init(options) {
      windowMs = options.windowMs;
    },
    async increment(key) {
      const redis = getRedis();
      if (redis) {
        try {
          const rKey = `${scopedPrefix}${key}`;
          const results = await redis
            .multi()
            .incr(rKey)
            .pttl(rKey)
            .exec();
          const totalHits = results?.[0]?.[1] ?? 1;
          let ttl = results?.[1]?.[1] ?? -1;
          if (ttl < 0) {
            await redis.pexpire(rKey, windowMs);
            ttl = windowMs;
          }
          return {
            totalHits,
            resetTime: new Date(Date.now() + ttl),
          };
        } catch {
          // fall through to local memory
        }
      }

      const now = Date.now();
      const hit = fallback.get(key);
      if (!hit || hit.resetAt <= now) {
        const entry = { totalHits: 1, resetAt: now + windowMs };
        fallback.set(key, entry);
        return { totalHits: 1, resetTime: new Date(entry.resetAt) };
      }
      hit.totalHits += 1;
      return { totalHits: hit.totalHits, resetTime: new Date(hit.resetAt) };
    },
    async decrement(key) {
      const redis = getRedis();
      if (redis) {
        await redis.decr(`${scopedPrefix}${key}`).catch(() => {});
        return;
      }
      const hit = fallback.get(key);
      if (hit && hit.totalHits > 0) hit.totalHits -= 1;
    },
    async resetKey(key) {
      const redis = getRedis();
      if (redis) {
        await redis.del(`${scopedPrefix}${key}`).catch(() => {});
      }
      fallback.delete(key);
    },
  };
};
