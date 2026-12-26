import path from 'path';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import { httpLogger, logger } from './config/logger.js';
import { createRateLimitStore, getRedis } from './config/redis.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import categoryRoutes from './routes/category.routes.js';
import attributeRoutes from './routes/attribute.routes.js';
import productRoutes from './routes/product.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import cartRoutes from './routes/cart.routes.js';
import wishlistRoutes from './routes/wishlist.routes.js';
import couponRoutes from './routes/coupon.routes.js';
import reviewRoutes from './routes/review.routes.js';
import orderRoutes from './routes/order.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import adminRoutes from './routes/admin.routes.js';
import storeConfigRoutes from './routes/storeConfig.routes.js';
import trackingRoutes from './routes/tracking.routes.js';
import campaignRoutes from './routes/campaign.routes.js';
import funnelRoutes from './routes/funnel.routes.js';
import courierRoutes from './routes/courier.routes.js';
import staffRoutes from './routes/staff.routes.js';
import crmRoutes from './routes/crm.routes.js';
import inboxRoutes from './routes/inbox.routes.js';
import financeRoutes from './routes/finance.routes.js';
import hrRoutes from './routes/hr.routes.js';
import purchaseRoutes from './routes/purchase.routes.js';
import warehouseRoutes from './routes/warehouse.routes.js';
import cmsRoutes from './routes/cms.routes.js';
import metaAdsRoutes from './routes/metaAds.routes.js';
import rmaRoutes from './routes/rma.routes.js';
import abandonedCartRoutes from './routes/abandonedCart.routes.js';
import upsellRoutes from './routes/upsell.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import staffAssignmentRoutes from './routes/staffAssignment.routes.js';
import sizeChartRoutes from './routes/sizeChart.routes.js';
import operationsRoutes from './routes/operations.routes.js';
import seoRoutes from './routes/seo.routes.js';
import stockAlertRoutes from './routes/stockAlert.routes.js';
import loyaltyRoutes from './routes/loyalty.routes.js';
import appUpdateRoutes from './routes/appUpdate.routes.js';
import themeManagerRoutes from './routes/themeManager.routes.js';
import moduleManagerRoutes from './routes/moduleManager.routes.js';
import { auditTrail } from './middlewares/auditTrail.middleware.js';
import { csrfOriginGuard } from './middlewares/csrfOrigin.middleware.js';
import { requireModule } from './middlewares/moduleGate.middleware.js';
import { nosqlSanitize } from './middlewares/nosqlSanitize.middleware.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';
import { recordCacheEvent, recordRequestStat } from './services/webStats.service.js';
import { getClientIp } from './utils/clientIp.js';
import { setCacheObserver } from './utils/memoryCache.js';

setCacheObserver(recordCacheEvent);

const app = express();

app.set('trust proxy', env.trustProxy);

if (env.nodeEnv !== 'test') {
  app.use(httpLogger);
}

app.use(
  compression({
    filter: (req, res) => {
      if (req.headers.accept?.includes('text/event-stream') || req.path.endsWith('/stream')) {
        return false;
      }
      return compression.filter(req, res);
    },
  })
);

// Lightweight response-time header + slow-endpoint warning (>500ms) + web stats collector
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  let durationMs = 0;
  let bytesSent = 0;

  const origWrite = res.write;
  res.write = function (chunk, encoding, cb) {
    if (chunk) {
      bytesSent += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk, encoding);
    }
    return origWrite.call(this, chunk, encoding, cb);
  };

  const origEnd = res.end;
  res.end = function (chunk, encoding, cb) {
    if (chunk && typeof chunk !== 'function') {
      bytesSent += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk, encoding);
    }
    return origEnd.call(this, chunk, encoding, cb);
  };

  const origWriteHead = res.writeHead;
  res.writeHead = function (...args) {
    durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    if (!res.headersSent) {
      res.setHeader('X-Response-Time', `${durationMs.toFixed(1)}ms`);
    }
    if (durationMs > 500 && env.nodeEnv !== 'test') {
      logger.warn({ method: req.method, url: req.originalUrl, statusCode: res.statusCode, ms: Math.round(durationMs) }, 'Slow API request');
    }
    return origWriteHead.apply(this, args);
  };

  res.on('finish', () => {
    try {
      const ms = durationMs || Number(process.hrtime.bigint() - start) / 1e6;
      const cl = Number(res.getHeader('content-length')) || 0;
      recordRequestStat({
        method: req.method,
        url: req.originalUrl || req.url || '/',
        statusCode: res.statusCode,
        durationMs: ms,
        bytes: bytesSent || cl,
        ip: getClientIp(req),
        userAgent: req.headers['user-agent'] || '',
        country: req.headers['cf-ipcountry'] || '',
        cfRay: req.headers['cf-ray'] || '',
        referer: req.headers.referer || '',
        host: req.headers.host || '',
        cacheControl: res.getHeader('cache-control') || '',
      });
    } catch {
      // telemetry must never affect responses
    }
  });
  next();
});
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (env.nodeEnv !== 'production' && env.corsOrigins.includes('*')) {
        return cb(null, true);
      }
      if (env.corsOrigins.filter((o) => o !== '*').includes(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  })
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1500,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:api:'),
  skip: (req) => req.path === '/v1/health' || req.path === '/v1/orders/admin/stream',
});
app.use('/api', apiLimiter);

const largeJsonParser = express.json({ limit: '8mb' });
const defaultJsonParser = express.json({
  limit: '512kb',
  verify: (req, _res, buf) => {
    if (req.originalUrl && req.originalUrl.startsWith('/api/v1/inbox/webhooks/meta')) {
      req.rawBody = buf;
    }
  },
});
const LARGE_BODY_PREFIXES = [
  '/api/v1/cms',
  '/api/v1/funnels',
  '/api/v1/upload',
  '/api/v1/store-config',
  '/api/v1/campaigns',
  '/api/v1/products',
  '/api/v1/admin',
];
app.use((req, res, next) => {
  if (
    !req.path.startsWith('/api/v1/cms/public/forms/submit') &&
    LARGE_BODY_PREFIXES.some((prefix) => req.path.startsWith(prefix))
  ) {
    return largeJsonParser(req, res, next);
  }
  return defaultJsonParser(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '512kb' }));
app.use(cookieParser());
app.use(nosqlSanitize);
app.use(csrfOriginGuard);
app.use(auditTrail);

app.use(
  '/uploads',
  express.static(path.resolve('uploads'), {
    maxAge: '365d',
    immutable: true,
    etag: true,
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (/\.(pdf|html?|svg|xml|js|mjs)$/i.test(filePath)) {
        res.setHeader('Content-Disposition', 'attachment');
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      }
    },
  })
);

app.get('/api/v1/health/live', (_req, res) => {
  res.status(200).json({ success: true, status: 'alive', uptime: Math.round(process.uptime()) });
});

// Lightweight indicator so frontend knows this site is already installed.
app.get('/api/v1/install/status', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.status(200).json({ success: true, data: { setupRequired: false } });
});

app.get('/api/v1/health', async (_req, res) => {
  const mongoState = mongoose.connection.readyState; // 1 = connected
  const mongoOk = mongoState === 1;
  let redisStatus = env.redisUrl ? 'disconnected' : 'not_configured';
  const redis = getRedis();
  if (redis) {
    try {
      await redis.ping();
      redisStatus = 'connected';
    } catch {
      redisStatus = 'error';
    }
  }

  const healthy = mongoOk;
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    status: healthy ? 'ok' : 'degraded',
    message: healthy ? 'eCommerce API is running' : 'Database unavailable',
    uptime: Math.round(process.uptime()),
    checks: {
      mongodb: mongoOk ? 'connected' : 'disconnected',
      redis: redisStatus,
      storage: env.storageDriver,
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/attributes', attributeRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/admin/modules', moduleManagerRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/admin', staffRoutes);
app.use('/api/v1/store-config', storeConfigRoutes);
app.use('/api/v1/tracking', trackingRoutes);
app.use('/api/v1/campaigns', campaignRoutes);
app.use('/api/v1/funnels', funnelRoutes);
app.use('/api/v1/couriers', requireModule('couriers'), courierRoutes);
app.use('/api/v1/crm', crmRoutes);
app.use('/api/v1/inbox', inboxRoutes);
app.use('/api/v1/finance', requireModule('finance_pro'), financeRoutes);
app.use('/api/v1/hr', requireModule('hr_payroll'), hrRoutes);
app.use('/api/v1/purchases', requireModule('warehouses_po'), purchaseRoutes);
app.use('/api/v1/warehouses', requireModule('warehouses_po'), warehouseRoutes);
app.use('/api/v1/cms', cmsRoutes);
app.use('/api/v1/meta-ads', requireModule('meta_ads_tracking'), metaAdsRoutes);
app.use('/api/v1/rma', rmaRoutes);
app.use('/api/v1/abandoned-carts', abandonedCartRoutes);
app.use('/api/v1/upsells', upsellRoutes);
app.use('/api/v1/catalog', catalogRoutes);
app.use('/api/v1/admin/staff-assignment', staffAssignmentRoutes);
app.use('/api/v1/size-charts', sizeChartRoutes);
app.use('/api/v1/admin/operations', operationsRoutes);
app.use('/api/v1/seo', seoRoutes);
app.use('/api/v1/stock-alerts', stockAlertRoutes);
app.use('/api/v1/loyalty', loyaltyRoutes);
app.use('/api/v1/updates', appUpdateRoutes);
app.use('/api/v1/themes', themeManagerRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
