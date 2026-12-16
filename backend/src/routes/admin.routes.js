import { Router } from 'express';
import {
  bulkUpdateProducts,
  duplicateProduct,
  getAdminCategories,
  getAdminProducts,
  getAdminReviews,
  getAdminUsers,
  updateAdminUser,
} from '../controllers/admin.controller.js';
import {
  getAllWpProductIds,
  importWpSelected,
  previewWpSync,
} from '../controllers/wpSync.controller.js';
import { getAdminAnalytics } from '../controllers/analytics.controller.js';
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/analytics', requireAnyPermission('analytics.view', 'dashboard.view'), getAdminAnalytics);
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

export default router;

