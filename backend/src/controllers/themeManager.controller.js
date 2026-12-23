import {
  activateTheme,
  getPortalConfig,
  installTheme,
  listInstalledThemes,
  listMarketplaceThemes,
  uninstallTheme,
  updatePortalConfig,
} from '../services/themeManager.service.js';
import { logActivity } from '../services/audit.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getInstalledThemesHandler = asyncHandler(async (_req, res) => {
  const data = await listInstalledThemes();
  return res.status(200).json(new ApiResponse(200, data, 'Installed themes fetched'));
});

export const getMarketplaceThemesHandler = asyncHandler(async (_req, res) => {
  const data = await listMarketplaceThemes();
  return res.status(200).json(new ApiResponse(200, data, 'Marketplace themes fetched'));
});

export const activateThemeHandler = asyncHandler(async (req, res) => {
  const data = await activateTheme(req.params.themeId);
  await logActivity(req, {
    action: 'theme.activated',
    category: 'settings',
    entityType: 'theme',
    entityId: data.activeTheme,
    entityLabel: data.manifest?.name || data.activeTheme,
    summary: `Activated storefront theme "${data.manifest?.name || data.activeTheme}"`,
  });
  return res.status(200).json(new ApiResponse(200, data, 'Theme activated'));
});

export const installThemeHandler = asyncHandler(async (req, res) => {
  const themeId = req.body?.themeId || req.params.themeId;
  const data = await installTheme(themeId);
  await logActivity(req, {
    action: 'theme.installed',
    category: 'settings',
    entityType: 'theme',
    entityId: data.themeId,
    entityLabel: data.manifest?.name || data.themeId,
    summary: `Installed storefront theme "${data.manifest?.name || data.themeId}"`,
  });
  return res.status(201).json(new ApiResponse(201, data, 'Theme installed and built'));
});

export const uninstallThemeHandler = asyncHandler(async (req, res) => {
  const data = await uninstallTheme(req.params.themeId);
  await logActivity(req, {
    action: 'theme.uninstalled',
    category: 'settings',
    entityType: 'theme',
    entityId: data.themeId,
    entityLabel: data.themeId,
    summary: `Uninstalled storefront theme "${data.themeId}"`,
  });
  return res.status(200).json(new ApiResponse(200, data, 'Theme uninstalled and rebuilt'));
});

export const getPortalConfigHandler = asyncHandler(async (_req, res) => {
  const data = await getPortalConfig();
  return res.status(200).json(new ApiResponse(200, data, 'Theme portal config fetched'));
});

export const updatePortalConfigHandler = asyncHandler(async (req, res) => {
  const data = await updatePortalConfig({ portalUrl: req.body?.portalUrl || '' });
  await logActivity(req, {
    action: 'theme.portal_updated',
    category: 'settings',
    entityType: 'theme_portal',
    entityId: 'default',
    entityLabel: data.portalUrl || 'Local Catalog',
    summary: data.portalUrl ? `Configured remote theme portal URL` : 'Reset theme portal to local catalog',
  });
  return res.status(200).json(new ApiResponse(200, data, 'Theme portal config updated'));
});
