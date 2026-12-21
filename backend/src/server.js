import mongoose from 'mongoose';
import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { captureException } from './config/monitoring.js';
import { disconnectRedis } from './config/redis.js';
import { disconnectOrderEvents } from './services/orderEvents.service.js';
import { disconnectInboxEvents } from './services/inboxEvents.service.js';
import {
  startAbandonedCartScheduler,
  stopAbandonedCartScheduler,
} from './services/abandonedCart.service.js';
import {
  startWebStatsCollector,
  stopWebStatsCollector,
} from './services/webStats.service.js';
import { seedDatabase } from './utils/seed.js';

const startServer = async () => {
  const { inMemory } = await connectDB();

  if (inMemory) {
    await seedDatabase({ clearExisting: false });
  }

  const server = app.listen(env.port, () => {
    logger.info({ port: env.port, env: env.nodeEnv, storage: env.storageDriver }, 'Server running');
    startAbandonedCartScheduler();
    startWebStatsCollector();
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down gracefully');
    await Promise.allSettled([
      stopAbandonedCartScheduler(),
      stopWebStatsCollector(),
    ]);
    server.close(async () => {
      await Promise.allSettled([
        mongoose.disconnect(),
        disconnectRedis(),
        disconnectOrderEvents(),
        disconnectInboxEvents(),
      ]);
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    captureException(reason, { source: 'unhandledRejection' });
  });
  process.on('uncaughtException', (err) => {
    captureException(err, { source: 'uncaughtException' });
    setTimeout(() => process.exit(1), 250).unref();
  });
};

startServer();
