import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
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

// External same-origin bootstrap script (CSP script-src 'self' compliant) that resets
// stale guest session hints in localStorage before initiating a clean same-origin navigation to /admin.
router.get('/hub/sso-boot.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.send(
    [
      'try {',
      "  localStorage.setItem('maison_has_session', '1');",
      "  sessionStorage.setItem('__app_installed', '1');",
      '} catch (e) {}',
      "var el = document.getElementById('ces-sso-handoff');",
      "var nextPath = (el && el.getAttribute('data-next')) || '/admin';",
      "if (nextPath.indexOf('/admin') !== 0) nextPath = '/admin';",
      'window.location.replace(nextPath);',
    ].join('\n')
  );
});

function escapeHtmlAttr(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Zero-password Super Admin SSO login from Cloud E Hub (POST body only — zero token in URL, 45s single-use Ed25519 token)
router.post(
  '/hub/sso',
  hubWebhookLimiter,
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Referrer-Policy', 'no-referrer');

    let adminUser;
    let decoded;
    try {
      const token = String(req.body?.token || '').trim();
      ({ adminUser, decoded } = await verifyHubSsoAndFindAdmin(token));
    } catch (err) {
      const msg = escapeHtmlAttr(err?.message || 'SSO link expired or invalid. Please sign in again from Cloud E Hub.');
      return res
        .status(err?.statusCode || 401)
        .type('html')
        .send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="referrer" content="no-referrer" />
  <title>SSO Session Expired</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F7F5EE;color:#1D1D1F;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:16px}
    .box{background:#fff;border:1px solid rgba(29,29,31,.08);border-radius:24px;padding:32px 34px;text-align:center;box-shadow:0 18px 42px -18px rgba(24,24,27,.12);max-width:380px}
    h1{margin:0;font-size:18px;font-weight:700;color:#DC2626}
    p{margin:10px 0 20px;font-size:13px;line-height:1.5;color:#52525B}
    a{display:inline-block;background:#1D1D1F;color:#fff;text-decoration:none;font-size:12px;font-weight:600;padding:10px 20px;border-radius:999px}
  </style>
</head>
<body>
  <div class="box">
    <h1>SSO Session Expired</h1>
    <p>${msg}</p>
    <a href="https://ecom.cloudetech.org/stores">Return to Cloud E Hub</a>
  </div>
</body>
</html>`);
    }

    await setSessionCookies(res, adminUser);
    res.cookie('maison_sso_hint', '1', {
      httpOnly: false,
      secure: env.nodeEnv === 'production',
      sameSite: env.cookieSameSite,
      maxAge: 2 * 60 * 1000,
      path: '/',
    });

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
    const safeNext = escapeHtmlAttr(nextPath);

    return res
      .status(200)
      .type('html')
      .send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="referrer" content="no-referrer" />
  <title>Signing in to Admin Panel...</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F7F5EE;color:#1D1D1F;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
    .box{background:#fff;border:1px solid rgba(29,29,31,.08);border-radius:24px;padding:32px 36px;text-align:center;box-shadow:0 18px 42px -18px rgba(24,24,27,.12);max-width:340px}
    .spin{width:34px;height:34px;margin:0 auto 14px;border-radius:50%;border:3px solid #E5E7EB;border-top-color:#6F73E8;animation:s .75s linear infinite}
    @keyframes s{to{transform:rotate(360deg)}}
    h1{margin:0;font-size:17px;font-weight:700}
    p{margin:6px 0 0;font-size:12px;color:#6E6E73}
  </style>
  <noscript><meta http-equiv="refresh" content="0;url=${safeNext}" /></noscript>
</head>
<body>
  <div id="ces-sso-handoff" class="box" data-next="${safeNext}">
    <div class="spin"></div>
    <h1>Opening Super Admin...</h1>
    <p>Authenticated securely via Cloud E Hub</p>
  </div>
  <script src="/api/v1/admin/modules/hub/sso-boot.js"></script>
</body>
</html>`);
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
