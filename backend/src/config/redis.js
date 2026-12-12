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
export const createRateLimitStore = (prefix = 'rl:') => {
  let windowMs = 60 * 1000;
  const fallback = new Map();

  return {
    localKeys: false,
    prefix,
    init(options) {
      windowMs = options.windowMs;
    },
    async increment(key) {
      const redis = getRedis();
      if (redis) {
        try {
          const rKey = `${prefix}${key}`;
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
        await redis.decr(`${prefix}${key}`).catch(() => {});
        return;
      }
      const hit = fallback.get(key);
      if (hit && hit.totalHits > 0) hit.totalHits -= 1;
    },
    async resetKey(key) {
      const redis = getRedis();
      if (redis) {
        await redis.del(`${prefix}${key}`).catch(() => {});
      }
      fallback.delete(key);
    },
  };
};
