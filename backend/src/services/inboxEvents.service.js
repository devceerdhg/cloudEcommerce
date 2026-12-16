import { EventEmitter } from 'events';
import Redis from 'ioredis';
import { env } from '../config/env.js';
import { getRedis } from '../config/redis.js';

const INBOX_CHANNEL = 'events:inbox:message';

const localEmitter = new EventEmitter();
localEmitter.setMaxListeners(200);

let subClient = null;
let subReady = false;

const ensureSubscriber = () => {
  if (!env.redisUrl || subClient) return;

  subClient = new Redis(env.redisUrl, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    lazyConnect: false,
    retryStrategy: (times) => Math.min(times * 500, 5000),
  });

  subClient.on('ready', () => {
    subReady = true;
    subClient.subscribe(INBOX_CHANNEL).catch(() => {});
  });

  subClient.on('message', (channel, message) => {
    if (channel !== INBOX_CHANNEL) return;
    try {
      const payload = JSON.parse(message);
      localEmitter.emit('inbox:event', payload);
    } catch {
      // ignore malformed messages
    }
  });

  subClient.on('error', () => {
    subReady = false;
  });

  subClient.on('end', () => {
    subReady = false;
  });
};

export const publishInboxEvent = (payload) => {
  try {
    if (!payload) return;
    const redis = getRedis();
    if (redis) {
      redis.publish(INBOX_CHANNEL, JSON.stringify(payload)).catch(() => {
        localEmitter.emit('inbox:event', payload);
      });
      if (!subReady && localEmitter.listenerCount('inbox:event') > 0) {
        localEmitter.emit('inbox:event', payload);
      }
      return;
    }
    localEmitter.emit('inbox:event', payload);
  } catch {
    // non-fatal
  }
};

export const subscribeToInboxEvents = (listener) => {
  ensureSubscriber();
  localEmitter.on('inbox:event', listener);
  return () => {
    localEmitter.off('inbox:event', listener);
  };
};

export const disconnectInboxEvents = async () => {
  if (subClient) {
    subReady = false;
    await subClient.quit().catch(() => {});
    subClient = null;
  }
};
