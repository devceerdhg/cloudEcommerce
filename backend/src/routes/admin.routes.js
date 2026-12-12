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
import { authorize, protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, authorize('ADMIN'));

router.get('/analytics', getAdminAnalytics);
router.get('/products', getAdminProducts);
router.post('/products/bulk', bulkUpdateProducts);
router.post('/products/:id/duplicate', duplicateProduct);
router.get('/categories', getAdminCategories);
router.get('/users', getAdminUsers);
router.patch('/users/:id', updateAdminUser);
router.get('/reviews', getAdminReviews);
router.post('/wp-sync/preview', previewWpSync);
router.post('/wp-sync/all-product-ids', getAllWpProductIds);
router.post('/wp-sync/import', importWpSelected);

export default router;

