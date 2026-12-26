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
import { authorize, protect, requirePermission } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requirePermission('settings.manage'));

router.get('/installed', getInstalledThemesHandler);
router.get('/marketplace', getMarketplaceThemesHandler);
router.get('/portal', getPortalConfigHandler);
// Filesystem writes & `npm run build` execution are restricted strictly to Super Admin (ADMIN)
router.put('/portal', authorize('ADMIN'), updatePortalConfigHandler);
router.post('/install', authorize('ADMIN'), installThemeHandler);
router.post('/:themeId/activate', activateThemeHandler);
router.delete('/:themeId', authorize('ADMIN'), uninstallThemeHandler);

export default router;
