import { Router } from 'express';
import {
  bulkUpdateProducts,
  createAdminReview,
  duplicateProduct,
  getAdminCategories,
  getAdminFraudConfig,
  getAdminProducts,
  getAdminReviews,
  getAdminUsers,
  getFraudAlerts,
  resolveFraudAlert,
  updateAdminFraudConfig,
  updateAdminUser,
} from '../controllers/admin.controller.js';
import {
  getAllWpOrderIds,
  getAllWpProductIds,
  importWpOrders,
  importWpOrdersPage,
  importWpSelected,
  previewWpOrders,
  previewWpSync,
} from '../controllers/wpSync.controller.js';
import { getAdminAnalytics, getGeoDeviceAnalytics } from '../controllers/analytics.controller.js';
import { getWebStats } from '../controllers/webStats.controller.js';
import {
  getPushPublicKey,
  listMyPushSubscriptions,
  sendTestPush,
  subscribePush,
  unsubscribePush,
} from '../controllers/push.controller.js';
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';
import { requireModule } from '../middlewares/moduleGate.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/analytics', requireAnyPermission('analytics.view', 'dashboard.view'), getAdminAnalytics);
router.get('/analytics/geo-device', requireAnyPermission('analytics.geo_device', 'analytics.view', 'dashboard.view'), getGeoDeviceAnalytics);
router.get('/web-stats', requireAnyPermission('web_stats.view', 'analytics.view'), getWebStats);
router.get('/products', requireAnyPermission('products.view', 'inventory.view'), getAdminProducts);
router.post('/products/bulk', requireAnyPermission('products.edit_content', 'products.edit_pricing', 'products.edit_cost', 'products.publish_toggle'), bulkUpdateProducts);
router.post('/products/:id/duplicate', requirePermission('products.create'), duplicateProduct);
router.get('/categories', requireAnyPermission('products.view', 'categories.manage'), getAdminCategories);
router.get('/users', requireAnyPermission('customers.view', 'customers.edit'), getAdminUsers);
router.patch('/users/:id', requireAnyPermission('customers.status_manage', 'customers.edit'), updateAdminUser);
router.get('/reviews', requireAnyPermission('reviews.view', 'reviews.moderate'), getAdminReviews);
router.post('/reviews', requireAnyPermission('reviews.moderate'), createAdminReview);

router.get('/push/public-key', getPushPublicKey);
router.get('/push/subscriptions', listMyPushSubscriptions);
router.post('/push/subscribe', subscribePush);
router.post('/push/unsubscribe', unsubscribePush);
router.post('/push/test', sendTestPush);
router.post('/wp-sync/preview', requireModule('wp_sync'), requirePermission('products.bulk_import_export'), previewWpSync);
router.post('/wp-sync/all-product-ids', requireModule('wp_sync'), requirePermission('products.bulk_import_export'), getAllWpProductIds);
router.post('/wp-sync/import', requireModule('wp_sync'), requirePermission('products.bulk_import_export'), importWpSelected);
router.post('/wp-sync/orders/preview', requireModule('wp_sync'), requireAnyPermission('orders.view', 'products.bulk_import_export'), previewWpOrders);
router.post('/wp-sync/orders/all-ids', requireModule('wp_sync'), requireAnyPermission('orders.view', 'products.bulk_import_export'), getAllWpOrderIds);
router.post('/wp-sync/orders/import', requireModule('wp_sync'), requirePermission('orders.create_manual'), importWpOrders);
router.post('/wp-sync/orders/import-page', requireModule('wp_sync'), requirePermission('orders.create_manual'), importWpOrdersPage);

router.get('/fraud/alerts', requireModule('fraud_shield'), requireAnyPermission('fraud.check_score', 'returns.view', 'orders.view'), getFraudAlerts);
router.patch('/fraud/alerts/:orderId', requireModule('fraud_shield'), requireAnyPermission('fraud.blocklist_manage', 'orders.status_confirm'), resolveFraudAlert);
router.get('/fraud/config', requireModule('fraud_shield'), requireAnyPermission('fraud.rules_config', 'fraud.check_score', 'orders.view'), getAdminFraudConfig);
router.put('/fraud/config', requireModule('fraud_shield'), requirePermission('fraud.rules_config'), updateAdminFraudConfig);

export default router;
