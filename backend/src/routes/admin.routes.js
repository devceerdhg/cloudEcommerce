import { Router } from 'express';
import {
  getAdminAnalytics,
  getAdminCategories,
  getAdminProducts,
  getAdminReviews,
  getAdminUsers,
  updateAdminUser,
} from '../controllers/admin.controller.js';
import { authorize, protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, authorize('ADMIN'));

router.get('/analytics', getAdminAnalytics);
router.get('/products', getAdminProducts);
router.get('/categories', getAdminCategories);
router.get('/users', getAdminUsers);
router.patch('/users/:id', updateAdminUser);
router.get('/reviews', getAdminReviews);

export default router;
