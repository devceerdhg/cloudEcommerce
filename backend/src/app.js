import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import { createRateLimitStore } from './config/redis.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import categoryRoutes from './routes/category.routes.js';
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
import cmsRoutes from './routes/cms.routes.js';
import metaAdsRoutes from './routes/metaAds.routes.js';
import rmaRoutes from './routes/rma.routes.js';
import abandonedCartRoutes from './routes/abandonedCart.routes.js';
import upsellRoutes from './routes/upsell.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import staffAssignmentRoutes from './routes/staffAssignment.routes.js';
import sizeChartRoutes from './routes/sizeChart.routes.js';
import operationsRoutes from './routes/operations.routes.js';
import { auditTrail } from './middlewares/auditTrail.middleware.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';

const app = express();

app.set('trust proxy', 2);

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

// Lightweight response-time header + slow-endpoint warning (>500ms)
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  const origWriteHead = res.writeHead;
  res.writeHead = function (...args) {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    if (!res.headersSent) {
      res.setHeader('X-Response-Time', `${ms.toFixed(1)}ms`);
    }
    if (ms > 500 && env.nodeEnv !== 'test') {
      console.warn(`[SLOW API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms.toFixed(0)}ms)`);
    }
    return origWriteHead.apply(this, args);
  };
  next();
});
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:api:'),
});
app.use('/api', apiLimiter);

app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(auditTrail);

if (env.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

app.use(
  '/uploads',
  express.static(path.resolve('uploads'), {
    maxAge: '365d',
    immutable: true,
    etag: true,
  })
);

app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'eCommerce API is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/admin', staffRoutes);
app.use('/api/v1/store-config', storeConfigRoutes);
app.use('/api/v1/tracking', trackingRoutes);
app.use('/api/v1/campaigns', campaignRoutes);
app.use('/api/v1/funnels', funnelRoutes);
app.use('/api/v1/couriers', courierRoutes);
app.use('/api/v1/crm', crmRoutes);
app.use('/api/v1/inbox', inboxRoutes);
app.use('/api/v1/finance', financeRoutes);
app.use('/api/v1/hr', hrRoutes);
app.use('/api/v1/purchases', purchaseRoutes);
app.use('/api/v1/cms', cmsRoutes);
app.use('/api/v1/meta-ads', metaAdsRoutes);
app.use('/api/v1/rma', rmaRoutes);
app.use('/api/v1/abandoned-carts', abandonedCartRoutes);
app.use('/api/v1/upsells', upsellRoutes);
app.use('/api/v1/catalog', catalogRoutes);
app.use('/api/v1/admin/staff-assignment', staffAssignmentRoutes);
app.use('/api/v1/size-charts', sizeChartRoutes);
app.use('/api/v1/admin/operations', operationsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
