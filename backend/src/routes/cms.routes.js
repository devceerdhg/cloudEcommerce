import { Router } from 'express';
import {
  createAdminPageHandler,
  createAdminPostHandler,
  deleteAdminPageHandler,
  deleteAdminPostHandler,
  getPublicBootstrapHandler,
  getPublicPageHandler,
  getPublicPostHandler,
  listAdminMenusHandler,
  listAdminPagesHandler,
  listAdminPostsHandler,
  listPublicPostsHandler,
  saveAdminMenuHandler,
  updateAdminPageHandler,
  updateAdminPostHandler,
} from '../controllers/cms.controller.js';
import { protect, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

// Public Storefront CMS endpoints
router.get('/public/bootstrap', getPublicBootstrapHandler);
router.get('/public/pages/:slug', getPublicPageHandler);
router.get('/public/posts', listPublicPostsHandler);
router.get('/public/posts/:slug', getPublicPostHandler);

// Admin CMS endpoints
router.use(protect, requireStaff);

router.get('/admin/pages', requirePermission('settings.manage'), listAdminPagesHandler);
router.post('/admin/pages', requirePermission('settings.manage'), createAdminPageHandler);
router.patch('/admin/pages/:id', requirePermission('settings.manage'), updateAdminPageHandler);
router.delete('/admin/pages/:id', requirePermission('settings.manage'), deleteAdminPageHandler);

router.get('/admin/posts', requirePermission('settings.manage'), listAdminPostsHandler);
router.post('/admin/posts', requirePermission('settings.manage'), createAdminPostHandler);
router.patch('/admin/posts/:id', requirePermission('settings.manage'), updateAdminPostHandler);
router.delete('/admin/posts/:id', requirePermission('settings.manage'), deleteAdminPostHandler);

router.get('/admin/menus', requirePermission('settings.manage'), listAdminMenusHandler);
router.put('/admin/menus/:location', requirePermission('settings.manage'), saveAdminMenuHandler);

export default router;
