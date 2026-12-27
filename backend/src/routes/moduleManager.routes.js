import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createRateLimitStore } from '../config/redis.js';
import { authorize, protect, requireStaff } from '../middlewares/auth.middleware.js';
import { logActivity } from '../services/audit.service.js';
import { setSessionCookies } from '../services/authSession.service.js';
import {
  connectHubLicense,
  disconnectHubLicense,
  getEffectiveModuleState,
  installMarketplaceModule,
  listMarketplaceModules,
  receiveHubEntitlementPush,
  syncHubLicense,
  uninstallMarketplaceModule,
} from '../services/hubLicense.service.js';
import {
  fetchHubStoreData,
  verifyHubDataRequest,
  verifyHubSsoAndFindAdmin,
} from '../services/hubStoreBridge.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const hubWebhookLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:hub-webhook:'),
});

// Real-time Hub -> Store Ed25519 entitlement push webhook (authenticated via X-License-Key + Ed25519 sig)
router.post(
  '/hub/webhook',
  hubWebhookLimiter,
  asyncHandler(async (req, res) => {
    const state = await receiveHubEntitlementPush({
      entitlementToken: req.body?.entitlementToken,
      publicKeyPem: req.body?.publicKeyPem,
      licenseKeyHeader: req.headers['x-license-key'],
    });
    return res.status(200).json(new ApiResponse(200, { status: state.status, tokenValid: state.tokenValid }, 'Entitlement updated'));
  })
);

// Zero-password Super Admin SSO login from Cloud E Hub (POST body only — zero token in URL, 45s single-use Ed25519 token)
router.post(
  '/hub/sso',
  hubWebhookLimiter,
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Referrer-Policy', 'no-referrer');

    const token = String(req.body?.token || '').trim();
    const { adminUser, decoded } = await verifyHubSsoAndFindAdmin(token);
    await setSessionCookies(res, adminUser);
    adminUser.lastLoginAt = new Date();
    await adminUser.save({ validateBeforeSave: false });
    logActivity(req, {
      actor: { id: adminUser._id, name: adminUser.name, email: adminUser.email, role: adminUser.role },
      action: 'hub.sso_login',
      category: 'auth',
      entityType: 'staff',
      entityId: adminUser._id,
      entityLabel: adminUser.email,
      summary: `Super Admin SSO login via Cloud E Hub (${decoded.actorEmail || 'hub-admin'})`,
    });
    const rawNext = String(req.body?.next || '/admin').trim();
    const nextPath = rawNext.startsWith('/admin') ? rawNext : '/admin';
    return res.redirect(303, nextPath);
  })
);

// Read-only live store data bridge for Cloud E Hub (authenticated via X-License-Key + Ed25519 x-hub-token)
router.get(
  '/hub/data/:section',
  asyncHandler(async (req, res) => {
    await verifyHubDataRequest({
      licenseKeyHeader: req.headers['x-license-key'],
      hubToken: req.headers['x-hub-token'],
    });
    const data = await fetchHubStoreData(req.params.section, req.query || {});
    return res.status(200).json(new ApiResponse(200, data, 'Store data fetched'));
  })
);

router.use(protect, requireStaff);

// Lightweight status endpoint for Admin sidebar & route gating
router.get(
  '/status',
  asyncHandler(async (_req, res) => {
    const state = await getEffectiveModuleState();
    return res.status(200).json(new ApiResponse(200, state, 'Module status fetched'));
  })
);

// Super Admin only: Marketplace & Cloud E Hub License Management
router.get(
  '/marketplace',
  authorize('ADMIN'),
  asyncHandler(async (_req, res) => {
    const data = await listMarketplaceModules();
    return res.status(200).json(new ApiResponse(200, data, 'Modules marketplace loaded'));
  })
);

router.post(
  '/hub/connect',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const state = await connectHubLicense({
      hubUrl: req.body?.hubUrl,
      licenseKey: req.body?.licenseKey,
    });
    logActivity(req, {
      action: 'hub.connected',
      category: 'settings',
      entityType: 'license',
      entityId: state.siteId || 'default',
      entityLabel: state.planSlug || 'hub',
      summary: `Connected store to Cloud E Hub (${state.hubUrl})`,
    });
    return res.status(200).json(new ApiResponse(200, state, 'Connected to Cloud E Hub!'));
  })
);

router.post(
  '/hub/sync',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const state = await syncHubLicense();
    logActivity(req, {
      action: 'hub.synced',
      category: 'settings',
      entityType: 'license',
      entityId: state.siteId || 'default',
      entityLabel: state.planSlug || 'hub',
      summary: 'Synced license & module entitlements with Cloud E Hub',
    });
    return res.status(200).json(new ApiResponse(200, state, 'License synced with Cloud E Hub'));
  })
);

router.post(
  '/hub/disconnect',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const state = await disconnectHubLicense();
    logActivity(req, {
      action: 'hub.disconnected',
      category: 'settings',
      entityType: 'license',
      entityId: 'default',
      entityLabel: 'standalone',
      summary: 'Disconnected store from Cloud E Hub (switched to standalone mode)',
    });
    return res.status(200).json(new ApiResponse(200, state, 'Switched to standalone mode'));
  })
);

router.post(
  '/:moduleKey/install',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const data = await installMarketplaceModule(req.params.moduleKey);
    logActivity(req, {
      action: 'module.installed',
      category: 'settings',
      entityType: 'module',
      entityId: req.params.moduleKey,
      entityLabel: req.params.moduleKey,
      summary: `Installed & enabled module "${req.params.moduleKey}"`,
    });
    return res.status(200).json(new ApiResponse(200, data, 'Module installed'));
  })
);

router.delete(
  '/:moduleKey',
  authorize('ADMIN'),
  asyncHandler(async (req, res) => {
    const data = await uninstallMarketplaceModule(req.params.moduleKey);
    logActivity(req, {
      action: 'module.uninstalled',
      category: 'settings',
      entityType: 'module',
      entityId: req.params.moduleKey,
      entityLabel: req.params.moduleKey,
      summary: `Disabled module "${req.params.moduleKey}"`,
    });
    return res.status(200).json(new ApiResponse(200, data, 'Module uninstalled'));
  })
);

export default router;
