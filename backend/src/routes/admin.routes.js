import { Router } from 'express';
import {
  bulkUpdateProducts,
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
import { protect, requireAnyPermission, requireStaff } from '../middlewares/auth.middleware.js';
import { requireModule } from '../middlewares/moduleGate.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/analytics', requireAnyPermission('analytics.view', 'dashboard.view'), getAdminAnalytics);
router.get('/analytics/geo-device', requireAnyPermission('analytics.geo_device', 'analytics.view', 'dashboard.view'), getGeoDeviceAnalytics);
router.get('/web-stats', requireAnyPermission('web_stats.view', 'analytics.view'), getWebStats);
router.get('/products', requireAnyPermission('products.view', 'inventory.view'), getAdminProducts);
router.post('/products/bulk', requireAnyPermission('products.edit_content', 'products.edit_pricing', 'products.publish_toggle', 'products.edit'), bulkUpdateProducts);
router.post('/products/:id/duplicate', requireAnyPermission('products.create', 'products.edit'), duplicateProduct);
router.get('/categories', requireAnyPermission('products.view', 'categories.manage'), getAdminCategories);
router.get('/users', requireAnyPermission('customers.view', 'customers.edit'), getAdminUsers);
router.patch('/users/:id', requireAnyPermission('customers.status_manage', 'customers.edit', 'customers.manage'), updateAdminUser);
router.get('/reviews', requireAnyPermission('reviews.view', 'reviews.moderate', 'reviews.manage'), getAdminReviews);
router.post('/wp-sync/preview', requireModule('wp_sync'), requireAnyPermission('products.bulk_import_export', 'products.edit'), previewWpSync);
router.post('/wp-sync/all-product-ids', requireModule('wp_sync'), requireAnyPermission('products.bulk_import_export', 'products.edit'), getAllWpProductIds);
router.post('/wp-sync/import', requireModule('wp_sync'), requireAnyPermission('products.bulk_import_export', 'products.edit'), importWpSelected);
router.post('/wp-sync/orders/preview', requireModule('wp_sync'), requireAnyPermission('orders.view', 'products.bulk_import_export'), previewWpOrders);
router.post('/wp-sync/orders/all-ids', requireModule('wp_sync'), requireAnyPermission('orders.view', 'products.bulk_import_export'), getAllWpOrderIds);
router.post('/wp-sync/orders/import', requireModule('wp_sync'), requireAnyPermission('orders.create_manual', 'orders.edit'), importWpOrders);
router.post('/wp-sync/orders/import-page', requireModule('wp_sync'), requireAnyPermission('orders.create_manual', 'orders.edit'), importWpOrdersPage);

router.get('/fraud/alerts', requireModule('fraud_shield'), requireAnyPermission('fraud.check_score', 'returns.view', 'orders.view'), getFraudAlerts);
router.patch('/fraud/alerts/:orderId', requireModule('fraud_shield'), requireAnyPermission('fraud.blocklist_manage', 'orders.status_confirm', 'orders.status'), resolveFraudAlert);
router.get('/fraud/config', requireModule('fraud_shield'), requireAnyPermission('fraud.rules_config', 'fraud.check_score', 'orders.view'), getAdminFraudConfig);
router.put('/fraud/config', requireModule('fraud_shield'), requireAnyPermission('fraud.rules_config', 'settings.manage'), updateAdminFraudConfig);

export default router;
