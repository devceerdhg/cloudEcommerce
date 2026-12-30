import { isSetupMode } from './config/installState.js';

const startServer = async () => {
  // First-time deployments without .env boot into the clean Browser Setup Wizard.
  if (isSetupMode()) {
    try {
      const { startSetupServer } = await import('./installer/setupServer.js');
      await startSetupServer();
      return;
    } catch {
      console.error('Setup files have been removed and backend/.env is missing. Please restore backend/.env.');
      process.exit(1);
    }
  }

  const [
    { default: mongoose },
    { default: app },
    { connectDB },
    { env },
    { logger },
    { captureException },
    { disconnectRedis },
    { disconnectOrderEvents },
    { disconnectInboxEvents },
    { startAbandonedCartScheduler, stopAbandonedCartScheduler },
    { startCourierSyncScheduler, stopCourierSyncScheduler },
    { startWebStatsCollector, stopWebStatsCollector },
    { startHubLicenseHeartbeat, stopHubLicenseHeartbeat },
    { seedDatabase },
  ] = await Promise.all([
    import('mongoose'),
    import('./app.js'),
    import('./config/db.js'),
    import('./config/env.js'),
    import('./config/logger.js'),
    import('./config/monitoring.js'),
    import('./config/redis.js'),
    import('./services/orderEvents.service.js'),
    import('./services/inboxEvents.service.js'),
    import('./services/abandonedCart.service.js'),
    import('./services/courier.service.js'),
    import('./services/webStats.service.js'),
    import('./services/hubLicense.service.js'),
    import('./utils/seed.js'),
  ]);

  const { inMemory } = await connectDB();

  if (inMemory) {
    await seedDatabase({ clearExisting: false });
  }

  const server = app.listen(env.port, () => {
    logger.info({ port: env.port, env: env.nodeEnv, storage: env.storageDriver }, 'Server running');
    startAbandonedCartScheduler();
    startCourierSyncScheduler();
    startWebStatsCollector();
    startHubLicenseHeartbeat();
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down gracefully');
    await Promise.allSettled([
      stopAbandonedCartScheduler(),
      Promise.resolve(stopCourierSyncScheduler()),
      stopWebStatsCollector(),
      Promise.resolve(stopHubLicenseHeartbeat()),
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
