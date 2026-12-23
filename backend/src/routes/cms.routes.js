import { Router } from 'express';
import {
  applyTemplateToPageHandler,
  createAdminPageHandler,
  createAdminPostHandler,
  createAdminTemplateHandler,
  deleteAdminFormSubmissionHandler,
  deleteAdminMenuHandler,
  deleteAdminPageHandler,
  deleteAdminPostHandler,
  deleteAdminTemplateHandler,
  editBuilderElementAiHandler,
  generateBuilderPageAiHandler,
  getAdminGlobalKitHandler,
  getPublicBootstrapHandler,
  getPublicGlobalKitHandler,
  getPublicHomepageHandler,
  getPublicPageHandler,
  getPublicPostHandler,
  listAdminFormSubmissionsHandler,
  listAdminMenusHandler,
  listAdminPagesHandler,
  listAdminPostsHandler,
  listAdminTemplatesHandler,
  listPublicPostsHandler,
  restorePageRevisionHandler,
  saveAdminGlobalKitHandler,
  saveAdminMenuHandler,
  submitPublicFormHandler,
  updateAdminFormSubmissionHandler,
  updateAdminPageHandler,
  updateAdminPostHandler,
  updateAdminTemplateHandler,
} from '../controllers/cms.controller.js';
import { protect, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';
import { publicCache } from '../utils/memoryCache.js';

const router = Router();

// Public Storefront CMS endpoints
router.get('/public/bootstrap', publicCache(60), getPublicBootstrapHandler);
router.get('/public/homepage', getPublicHomepageHandler);
router.get('/public/global-kit', publicCache(60), getPublicGlobalKitHandler);
router.get('/public/pages/:slug', publicCache(60), getPublicPageHandler);
router.get('/public/posts', publicCache(60), listPublicPostsHandler);
router.get('/public/posts/:slug', publicCache(60), getPublicPostHandler);
router.post('/public/forms/submit', submitPublicFormHandler);

// Admin CMS endpoints
router.use(protect, requireStaff);

router.get('/admin/pages', requirePermission('settings.manage'), listAdminPagesHandler);
router.post('/admin/pages', requirePermission('settings.manage'), createAdminPageHandler);
router.patch('/admin/pages/:id', requirePermission('settings.manage'), updateAdminPageHandler);
router.delete('/admin/pages/:id', requirePermission('settings.manage'), deleteAdminPageHandler);
router.post('/admin/pages/:id/revisions/:revId/restore', requirePermission('settings.manage'), restorePageRevisionHandler);
router.post('/admin/pages/:id/apply-template', requirePermission('settings.manage'), applyTemplateToPageHandler);

router.get('/admin/templates', requirePermission('settings.manage'), listAdminTemplatesHandler);
router.post('/admin/templates', requirePermission('settings.manage'), createAdminTemplateHandler);
router.patch('/admin/templates/:id', requirePermission('settings.manage'), updateAdminTemplateHandler);
router.delete('/admin/templates/:id', requirePermission('settings.manage'), deleteAdminTemplateHandler);

router.get('/admin/global-kit', requirePermission('settings.manage'), getAdminGlobalKitHandler);
router.put('/admin/global-kit', requirePermission('settings.manage'), saveAdminGlobalKitHandler);

router.get('/admin/form-submissions', requirePermission('settings.manage'), listAdminFormSubmissionsHandler);
router.patch('/admin/form-submissions/:id', requirePermission('settings.manage'), updateAdminFormSubmissionHandler);
router.delete('/admin/form-submissions/:id', requirePermission('settings.manage'), deleteAdminFormSubmissionHandler);

router.get('/admin/posts', requirePermission('settings.manage'), listAdminPostsHandler);
router.post('/admin/posts', requirePermission('settings.manage'), createAdminPostHandler);
router.patch('/admin/posts/:id', requirePermission('settings.manage'), updateAdminPostHandler);
router.delete('/admin/posts/:id', requirePermission('settings.manage'), deleteAdminPostHandler);

router.get('/admin/menus', requirePermission('settings.manage'), listAdminMenusHandler);
router.put('/admin/menus/:location', requirePermission('settings.manage'), saveAdminMenuHandler);
router.delete('/admin/menus/:location', requirePermission('settings.manage'), deleteAdminMenuHandler);

router.post('/admin/ai/generate-page', requirePermission('settings.manage'), generateBuilderPageAiHandler);
router.post('/admin/ai/edit-element', requirePermission('settings.manage'), editBuilderElementAiHandler);

export default router;
