import { EventEmitter } from 'events';
import Redis from 'ioredis';
import { env } from '../config/env.js';
import { getRedis } from '../config/redis.js';
import { sendOrderPushNotification } from './pushNotification.service.js';

const ORDER_NEW_CHANNEL = 'events:orders:new';
const ORDER_READ_CHANNEL = 'events:orders:read';
const ORDER_READ_ALL_CHANNEL = 'events:orders:read_all';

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
    subClient
      .subscribe(ORDER_NEW_CHANNEL, ORDER_READ_CHANNEL, ORDER_READ_ALL_CHANNEL)
      .catch(() => {});
  });

  subClient.on('message', (channel, message) => {
    try {
      const payload = JSON.parse(message);
      if (channel === ORDER_NEW_CHANNEL) {
        localEmitter.emit('order:new', payload);
      } else if (channel === ORDER_READ_CHANNEL) {
        localEmitter.emit('order:read', payload);
      } else if (channel === ORDER_READ_ALL_CHANNEL) {
        localEmitter.emit('order:read_all', payload);
      }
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

const publishEvent = (channel, eventName, payload) => {
  try {
    if (!payload) return;
    const redis = getRedis();
    if (redis) {
      redis.publish(channel, JSON.stringify(payload)).catch(() => {
        localEmitter.emit(eventName, payload);
      });
      if (!subReady && localEmitter.listenerCount(eventName) > 0) {
        localEmitter.emit(eventName, payload);
      }
      return;
    }
    localEmitter.emit(eventName, payload);
  } catch {
    // never break checkout/order flow on notification failure
  }
};

export const publishOrderCreated = (order) => {
  const payload = order?.toObject ? order.toObject() : order;
  publishEvent(ORDER_NEW_CHANNEL, 'order:new', payload);
  sendOrderPushNotification(payload).catch(() => {});
};

export const publishOrderRead = (payload) => {
  publishEvent(ORDER_READ_CHANNEL, 'order:read', payload);
};

export const publishAllOrdersRead = (payload) => {
  publishEvent(ORDER_READ_ALL_CHANNEL, 'order:read_all', payload);
};

export const subscribeToOrderEvents = (listener) => {
  ensureSubscriber();
  localEmitter.on('order:new', listener);
  return () => {
    localEmitter.off('order:new', listener);
  };
};

export const subscribeToOrderReadEvents = (listener) => {
  ensureSubscriber();
  localEmitter.on('order:read', listener);
  return () => {
    localEmitter.off('order:read', listener);
  };
};

export const subscribeToOrderReadAllEvents = (listener) => {
  ensureSubscriber();
  localEmitter.on('order:read_all', listener);
  return () => {
    localEmitter.off('order:read_all', listener);
  };
};

export const disconnectOrderEvents = async () => {
  if (subClient) {
    subReady = false;
    await subClient.quit().catch(() => {});
    subClient = null;
  }
};
