import { Queue, Worker } from 'bullmq';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Repeatable background job runner backed by BullMQ (Redis) when REDIS_URL is set.
 * Falls back cleanly to a single-instance setInterval when Redis is not configured,
 * so local development and tests work with zero extra infrastructure.
 */

const activeQueues = [];
const activeWorkers = [];
const activeIntervals = [];

const parseRedisConnection = () => {
  if (!env.redisUrl) return null;
  try {
    const url = new URL(env.redisUrl);
    return {
      host: url.hostname,
      port: Number(url.port || 6379),
      username: url.username || undefined,
      password: url.password || undefined,
      db: url.pathname && url.pathname.length > 1 ? Number(url.pathname.slice(1)) || 0 : 0,
      maxRetriesPerRequest: null,
      tls: url.protocol === 'rediss:' ? {} : undefined,
    };
  } catch {
    return null;
  }
};

export async function registerRepeatableJob({ name, intervalMs, handler }) {
  if (env.nodeEnv === 'test') return { driver: 'disabled' };

  const connection = parseRedisConnection();
  if (connection) {
    try {
      const queue = new Queue(name, { connection });
      const worker = new Worker(
        name,
        async () => {
          await handler();
        },
        { connection, concurrency: 1 }
      );

      worker.on('failed', (job, err) => {
        logger.error({ job: name, jobId: job?.id, err: err?.message }, 'Background job failed');
      });

      await queue.upsertJobScheduler(
        `${name}-schedule`,
        { every: intervalMs },
        {
          name: `${name}-tick`,
          opts: { removeOnComplete: 50, removeOnFail: 100, attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
        }
      );

      activeQueues.push(queue);
      activeWorkers.push(worker);
      logger.info({ job: name, everyMs: intervalMs, driver: 'bullmq' }, 'Registered background job');
      return { driver: 'bullmq' };
    } catch (err) {
      logger.warn({ job: name, err: err.message }, 'BullMQ unavailable, falling back to setInterval');
    }
  }

  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await handler();
    } catch (err) {
      logger.error({ job: name, err: err?.message }, 'Background job failed');
    } finally {
      running = false;
    }
  }, intervalMs);

  if (typeof timer.unref === 'function') timer.unref();
  activeIntervals.push(timer);
  logger.info({ job: name, everyMs: intervalMs, driver: 'interval' }, 'Registered background job');
  return { driver: 'interval' };
}

export async function shutdownJobs() {
  for (const timer of activeIntervals) clearInterval(timer);
  activeIntervals.length = 0;

  await Promise.allSettled([
    ...activeWorkers.map((w) => w.close()),
    ...activeQueues.map((q) => q.close()),
  ]);
  activeWorkers.length = 0;
  activeQueues.length = 0;
}
