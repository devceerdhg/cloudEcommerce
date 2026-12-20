import crypto from 'crypto';
import { env } from './env.js';
import { logger } from './logger.js';

/**
 * Lightweight optional Sentry error reporter using the Sentry Envelope HTTP API.
 * Activates automatically when SENTRY_DSN is configured — zero extra SDK overhead.
 */

const parseDsn = (dsn) => {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+/, '');
    if (!url.username || !projectId) return null;
    return {
      publicKey: url.username,
      endpoint: `${url.protocol}//${url.host}/api/${projectId}/envelope/`,
      dsn,
    };
  } catch {
    return null;
  }
};

const sentryTarget = env.sentryDsn ? parseDsn(env.sentryDsn) : null;

export function captureException(err, context = {}) {
  const error = err instanceof Error ? err : new Error(String(err));
  logger.error({ err: error.message, stack: error.stack, ...context }, 'Captured exception');

  if (!sentryTarget || env.nodeEnv === 'test') return;

  const eventId = crypto.randomUUID().replace(/-/g, '');
  const envelopeHeader = JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString(), dsn: sentryTarget.dsn });
  const itemHeader = JSON.stringify({ type: 'event' });
  const payload = JSON.stringify({
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: 'node',
    level: 'error',
    environment: env.nodeEnv,
    server_name: env.appName,
    exception: {
      values: [
        {
          type: error.name || 'Error',
          value: error.message,
          stacktrace: error.stack
            ? { frames: error.stack.split('\n').slice(1, 20).map((line) => ({ filename: line.trim() })) }
            : undefined,
        },
      ],
    },
    extra: context,
  });

  fetch(sentryTarget.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-sentry-envelope',
      'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${sentryTarget.publicKey}`,
    },
    body: `${envelopeHeader}\n${itemHeader}\n${payload}\n`,
  }).catch(() => {});
}
