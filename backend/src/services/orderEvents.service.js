import { EventEmitter } from 'events';
import Redis from 'ioredis';
import { env } from '../config/env.js';
import { getRedis } from '../config/redis.js';

const ORDER_NEW_CHANNEL = 'events:orders:new';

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
    subClient.subscribe(ORDER_NEW_CHANNEL).catch(() => {});
  });

  subClient.on('message', (channel, message) => {
    if (channel !== ORDER_NEW_CHANNEL) return;
    try {
      const payload = JSON.parse(message);
      localEmitter.emit('order:new', payload);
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

export const publishOrderCreated = (order) => {
  try {
    const payload = order?.toObject ? order.toObject() : order;
    if (!payload) return;

    const redis = getRedis();
    if (redis) {
      redis.publish(ORDER_NEW_CHANNEL, JSON.stringify(payload)).catch(() => {
        localEmitter.emit('order:new', payload);
      });
      if (!subReady && localEmitter.listenerCount('order:new') > 0) {
        localEmitter.emit('order:new', payload);
      }
      return;
    }

    localEmitter.emit('order:new', payload);
  } catch {
    // never break checkout flow on notification failure
  }
};

export const subscribeToOrderEvents = (listener) => {
  ensureSubscriber();
  localEmitter.on('order:new', listener);
  return () => {
    localEmitter.off('order:new', listener);
  };
};

export const disconnectOrderEvents = async () => {
  if (subClient) {
    subReady = false;
    await subClient.quit().catch(() => {});
    subClient = null;
  }
};
