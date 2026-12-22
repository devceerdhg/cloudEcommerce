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
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/analytics', requireAnyPermission('analytics.view', 'dashboard.view'), getAdminAnalytics);
router.get('/analytics/geo-device', requireAnyPermission('analytics.view', 'dashboard.view'), getGeoDeviceAnalytics);
router.get('/web-stats', requireAnyPermission('analytics.view', 'dashboard.view'), getWebStats);
router.get('/products', requirePermission('products.view'), getAdminProducts);
router.post('/products/bulk', requirePermission('products.edit'), bulkUpdateProducts);
router.post('/products/:id/duplicate', requirePermission('products.edit'), duplicateProduct);
router.get('/categories', requirePermission('products.view'), getAdminCategories);
router.get('/users', requirePermission('customers.view'), getAdminUsers);
router.patch('/users/:id', requirePermission('customers.manage'), updateAdminUser);
router.get('/reviews', requirePermission('reviews.manage'), getAdminReviews);
router.post('/wp-sync/preview', requirePermission('products.edit'), previewWpSync);
router.post('/wp-sync/all-product-ids', requirePermission('products.edit'), getAllWpProductIds);
router.post('/wp-sync/import', requirePermission('products.edit'), importWpSelected);
router.post('/wp-sync/orders/preview', requirePermission('orders.view'), previewWpOrders);
router.post('/wp-sync/orders/all-ids', requirePermission('orders.view'), getAllWpOrderIds);
router.post('/wp-sync/orders/import', requirePermission('orders.edit'), importWpOrders);
router.post('/wp-sync/orders/import-page', requirePermission('orders.edit'), importWpOrdersPage);

router.get('/fraud/alerts', requirePermission('orders.view'), getFraudAlerts);
router.patch('/fraud/alerts/:orderId', requirePermission('orders.status'), resolveFraudAlert);
router.get('/fraud/config', requirePermission('orders.view'), getAdminFraudConfig);
router.put('/fraud/config', requirePermission('settings.manage'), updateAdminFraudConfig);

export default router;

