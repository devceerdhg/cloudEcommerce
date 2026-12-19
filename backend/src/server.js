import mongoose from 'mongoose';
import app from './app.js';
import { connectDB } from './config/db.js';
import { disconnectRedis } from './config/redis.js';
import { disconnectOrderEvents } from './services/orderEvents.service.js';
import { disconnectInboxEvents } from './services/inboxEvents.service.js';
import {
  startAbandonedCartScheduler,
  stopAbandonedCartScheduler,
} from './services/abandonedCart.service.js';
import { env } from './config/env.js';
import { seedDatabase } from './utils/seed.js';

const startServer = async () => {
  const { inMemory } = await connectDB();

  if (inMemory) {
    await seedDatabase({ clearExisting: false });
  }

  const server = app.listen(env.port, () => {
    console.log(`Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
    startAbandonedCartScheduler();
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    stopAbandonedCartScheduler();
    server.close(async () => {
      await Promise.all([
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
};

startServer();
