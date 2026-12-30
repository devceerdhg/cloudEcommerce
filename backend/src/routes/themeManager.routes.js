import { Router } from 'express';
import {
  activateThemeHandler,
  getInstalledThemesHandler,
  getMarketplaceThemesHandler,
  getPortalConfigHandler,
  installThemeHandler,
  uninstallThemeHandler,
  updatePortalConfigHandler,
} from '../controllers/themeManager.controller.js';
import { authorize, protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/installed', requireAnyPermission('themes.view', 'themes.activate', 'themes.customize_builder'), getInstalledThemesHandler);
router.get('/marketplace', requireAnyPermission('themes.view', 'themes.activate', 'themes.customize_builder'), getMarketplaceThemesHandler);
router.get('/portal', requireAnyPermission('themes.view', 'themes.activate', 'themes.customize_builder'), getPortalConfigHandler);
// Filesystem writes & `npm run build` execution are restricted strictly to Super Admin (ADMIN)
router.put('/portal', authorize('ADMIN'), updatePortalConfigHandler);
router.post('/install', authorize('ADMIN'), installThemeHandler);
router.post('/:themeId/activate', requirePermission('themes.activate'), activateThemeHandler);
router.delete('/:themeId', authorize('ADMIN'), uninstallThemeHandler);

export default router;
