import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { disconnectRedis } from '../config/redis.js';
import { Product } from '../models/product.model.js';
import { Category } from '../models/category.model.js';
import { Order } from '../models/order.model.js';
import { Review } from '../models/review.model.js';
import { Campaign } from '../models/campaign.model.js';
import { TrackingConfig } from '../models/trackingConfig.model.js';
import { TrackingEventLog } from '../models/trackingEventLog.model.js';
import { AuditLog } from '../models/auditLog.model.js';
import { StaffRole } from '../models/staffRole.model.js';

/** Run once after deploys that change indexes: npm run sync-indexes */
await mongoose.connect(env.mongoUri);
for (const model of [Product, Category, Order, Review, Campaign, TrackingConfig, TrackingEventLog, AuditLog, StaffRole]) {
  await model.syncIndexes();
  console.log(`Indexes synced: ${model.modelName}`);
}
await Promise.all([mongoose.disconnect(), disconnectRedis()]);
process.exit(0);
