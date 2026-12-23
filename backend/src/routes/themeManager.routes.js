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
import { protect, requirePermission } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requirePermission('settings.manage'));

router.get('/installed', getInstalledThemesHandler);
router.get('/marketplace', getMarketplaceThemesHandler);
router.get('/portal', getPortalConfigHandler);
router.put('/portal', updatePortalConfigHandler);
router.post('/install', installThemeHandler);
router.post('/:themeId/activate', activateThemeHandler);
router.delete('/:themeId', uninstallThemeHandler);

export default router;
