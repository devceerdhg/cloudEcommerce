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
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';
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

router.get('/admin/pages', requirePermission('pages.manage'), listAdminPagesHandler);
router.post('/admin/pages', requirePermission('pages.manage'), createAdminPageHandler);
router.patch('/admin/pages/:id', requirePermission('pages.manage'), updateAdminPageHandler);
router.delete('/admin/pages/:id', requirePermission('pages.manage'), deleteAdminPageHandler);
router.post('/admin/pages/:id/revisions/:revId/restore', requirePermission('pages.manage'), restorePageRevisionHandler);
router.post('/admin/pages/:id/apply-template', requirePermission('pages.manage'), applyTemplateToPageHandler);

router.get('/admin/templates', requireAnyPermission('themes.customize_builder', 'pages.manage'), listAdminTemplatesHandler);
router.post('/admin/templates', requireAnyPermission('themes.customize_builder', 'pages.manage'), createAdminTemplateHandler);
router.patch('/admin/templates/:id', requireAnyPermission('themes.customize_builder', 'pages.manage'), updateAdminTemplateHandler);
router.delete('/admin/templates/:id', requireAnyPermission('themes.customize_builder', 'pages.manage'), deleteAdminTemplateHandler);

router.get('/admin/global-kit', requireAnyPermission('themes.customize_builder', 'pages.manage'), getAdminGlobalKitHandler);
router.put('/admin/global-kit', requireAnyPermission('themes.customize_builder', 'pages.manage'), saveAdminGlobalKitHandler);

router.get('/admin/form-submissions', requirePermission('form_leads.view'), listAdminFormSubmissionsHandler);
router.patch('/admin/form-submissions/:id', requirePermission('form_leads.export_delete'), updateAdminFormSubmissionHandler);
router.delete('/admin/form-submissions/:id', requirePermission('form_leads.export_delete'), deleteAdminFormSubmissionHandler);

router.get('/admin/posts', requirePermission('posts.manage'), listAdminPostsHandler);
router.post('/admin/posts', requirePermission('posts.manage'), createAdminPostHandler);
router.patch('/admin/posts/:id', requirePermission('posts.manage'), updateAdminPostHandler);
router.delete('/admin/posts/:id', requirePermission('posts.manage'), deleteAdminPostHandler);

router.get('/admin/menus', requirePermission('menus.manage'), listAdminMenusHandler);
router.put('/admin/menus/:location', requirePermission('menus.manage'), saveAdminMenuHandler);
router.delete('/admin/menus/:location', requirePermission('menus.manage'), deleteAdminMenuHandler);

router.post('/admin/ai/generate-page', requireAnyPermission('pages.manage', 'themes.customize_builder'), generateBuilderPageAiHandler);
router.post('/admin/ai/edit-element', requireAnyPermission('pages.manage', 'themes.customize_builder'), editBuilderElementAiHandler);

export default router;
