import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cached, invalidate } from '../utils/memoryCache.js';
import { ApiError } from '../utils/ApiError.js';
import { hasAnyPermission } from '../config/permissions.js';
import { logActivity } from '../services/audit.service.js';
import { getEffectiveModuleState, invalidateModuleCache, isModuleEnabled } from '../services/hubLicense.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_INDEX_PATH = path.resolve(__dirname, '../../../frontend/dist/index.html');
let cachedTemplate = { mtimeMs: 0, html: '' };

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const PUBLIC_SAFE_KEYS = [
  'shippingZones',
  'paymentGateways',
  'deliveryMethods',
  'checkoutConfig',
  'storefrontCms',
  'siteThemeConfig',
  'generalSettings',
  'orderStatuses',
  'flashSales',
  'rmaConfig',
];

const ADMIN_ONLY_KEYS = [
  'adminThemeConfig',
  'invoiceConfig',
  'warehouses',
  'rmaRequests',
  'fraudAlerts',
  'automationRules',
  'auditLogs',
  'fraudConfig',
];

const ALLOWED_KEYS = [...PUBLIC_SAFE_KEYS, ...ADMIN_ONLY_KEYS];

const SECRET_PAYMENT_FIELDS = new Set([
  'apiKey',
  'secret',
  'secretKey',
  'password',
  'storePasswd',
  'appSecret',
  'privateKey',
  'token',
  'credentials',
]);

function sanitizePublicPaymentGateways(list) {
  if (!Array.isArray(list)) return list;
  return list.map((item) => {
    if (!item || typeof item !== 'object') return item;
    const clean = { ...item };
    for (const key of Object.keys(clean)) {
      if (SECRET_PAYMENT_FIELDS.has(key)) delete clean[key];
    }
    return clean;
  });
}

async function loadPublicConfig() {
  const base = await cached('config:default', 30 * 1000, async () => {
    const doc = await StoreConfig.findOne({ key: 'default' }).lean();
    const result = {};
    if (doc) {
      for (const k of PUBLIC_SAFE_KEYS) {
        if (doc[k] !== undefined) {
          result[k] = k === 'paymentGateways' ? sanitizePublicPaymentGateways(doc[k]) : doc[k];
        }
      }
    }
    return result;
  });
  const modState = await getEffectiveModuleState().catch(() => null);
  return {
    ...base,
    ...(modState ? { enabledModules: modState.enabledModules } : {}),
  };
}

function readFrontendIndexTemplate() {
  const stat = fs.statSync(FRONTEND_INDEX_PATH);
  if (!cachedTemplate.html || cachedTemplate.mtimeMs !== stat.mtimeMs) {
    cachedTemplate = {
      mtimeMs: stat.mtimeMs,
      html: fs.readFileSync(FRONTEND_INDEX_PATH, 'utf8'),
    };
  }
  return cachedTemplate.html;
}

export const getStoreConfig = asyncHandler(async (_req, res) => {
  const config = await loadPublicConfig();
  return res.status(200).json(new ApiResponse(200, { config }, 'Store config fetched'));
});

const ADMIN_KEY_PERMISSIONS = {
  invoiceConfig: ['print.invoices_labels', 'print.templates_manage', 'orders.view'],
  warehouses: ['inventory.view', 'warehouses.manage', 'products.view'],
  rmaRequests: ['returns.view', 'returns.process', 'orders.view'],
  fraudAlerts: ['fraud.rules_config', 'fraud.check_score', 'fraud.blocklist_manage'],
  fraudConfig: ['fraud.rules_config', 'fraud.check_score', 'fraud.blocklist_manage'],
  automationRules: ['settings.sms_email', 'inbox.channels_config', 'sms_automation.templates'],
  auditLogs: ['activity.view'],
};

const WRITE_KEY_PERMISSIONS = {
  shippingZones: ['settings.shipping'],
  deliveryMethods: ['settings.shipping'],
  paymentGateways: ['settings.payments'],
  checkoutConfig: ['settings.checkout'],
  orderStatuses: ['settings.checkout'],
  generalSettings: ['settings.general', 'settings.seo'],
  storefrontCms: ['themes.customize_builder', 'themes.activate', 'pages.manage', 'posts.manage', 'menus.manage'],
  siteThemeConfig: ['themes.customize_builder', 'themes.activate', 'pages.manage', 'posts.manage', 'menus.manage'],
  flashSales: ['campaigns.manage', 'loyalty_feeds.manage'],
  rmaConfig: ['returns.refund_approve', 'returns.process', 'settings.checkout'],
  adminThemeConfig: ['settings.admin_theme'],
  invoiceConfig: ['print.templates_manage'],
  warehouses: ['warehouses.manage'],
  rmaRequests: ['returns.process', 'returns.refund_approve'],
  fraudAlerts: ['fraud.rules_config', 'fraud.blocklist_manage'],
  fraudConfig: ['fraud.rules_config', 'fraud.blocklist_manage'],
  automationRules: ['sms_automation.templates', 'inbox.channels_config', 'settings.sms_email'],
  auditLogs: ['security.manage'],
};

const MODULE_OWNED_CONFIG_KEYS = {
  warehouses: 'warehouses_po',
  invoiceConfig: 'print_studio',
  fraudConfig: 'fraud_shield',
  fraudAlerts: 'fraud_shield',
  rmaConfig: 'rma_returns',
  rmaRequests: 'rma_returns',
};

function canReadAdminConfigKey(user, key) {
  if (key === 'adminThemeConfig' || PUBLIC_SAFE_KEYS.includes(key)) return true;
  const perms = ADMIN_KEY_PERMISSIONS[key];
  if (!perms) return false;
  return hasAnyPermission(user, perms);
}

export const getAdminStoreConfig = asyncHandler(async (req, res) => {
  const doc = await StoreConfig.findOne({ key: 'default' }).lean();
  const canReadPaymentSecrets = hasAnyPermission(req.user, ['settings.payments']);
  const config = {};
  if (doc) {
    for (const k of ALLOWED_KEYS) {
      if (doc[k] === undefined) continue;
      if (!canReadAdminConfigKey(req.user, k)) continue;
      config[k] =
        k === 'paymentGateways' && !canReadPaymentSecrets
          ? sanitizePublicPaymentGateways(doc[k])
          : doc[k];
    }
  }
  return res.status(200).json(new ApiResponse(200, { config }, 'Admin store config fetched'));
});

export const getInjectedIndexHtml = asyncHandler(async (_req, res) => {
  const rawHtml = readFrontendIndexTemplate();
  const config = await loadPublicConfig().catch(() => ({}));
  const bootConfig = {};
  for (const key of ['siteThemeConfig', 'generalSettings', 'storefrontCms', 'checkoutConfig', 'enabledModules']) {
    if (config?.[key] !== undefined) bootConfig[key] = config[key];
  }
  const activeTheme = String(bootConfig.siteThemeConfig?.activeTheme || 'default').replace(
    /[^a-z0-9_-]/gi,
    ''
  ) || 'default';
  const storeName = String(bootConfig.generalSettings?.storeName || '').trim();
  const safeJson = safeJsonForScript(bootConfig);

  let html = rawHtml.replace(
    /<html([^>]*)>/i,
    (_m, attrs) => `<html${attrs} data-site-theme="${escapeHtml(activeTheme)}">`
  );
  if (storeName) {
    html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(storeName)}</title>`);
  }
  html = html.replace(
    '</head>',
    `<script>window.__INITIAL_STORE_CONFIG__=${safeJson};</script>\n  </head>`
  );

  const STOREFRONT_CSP = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https:",
    "style-src 'self' 'unsafe-inline' https:",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    "connect-src 'self' https: wss:",
    "frame-src 'self' https:",
    "media-src 'self' data: blob: https:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https:",
    "frame-ancestors 'self'",
  ].join('; ');
  res.setHeader('Content-Security-Policy', STOREFRONT_CSP);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  return res.status(200).send(html);
});

export const updateStoreConfig = asyncHandler(async (req, res) => {
  const patch = {};
  for (const k of ALLOWED_KEYS) {
    if (req.body[k] !== undefined) {
      const requiredPerms = WRITE_KEY_PERMISSIONS[k];
      if (!requiredPerms || !hasAnyPermission(req.user, requiredPerms)) {
        throw new ApiError(
          403,
          `Missing required permission to modify store configuration key "${k}".`
        );
      }
      const ownerMod = MODULE_OWNED_CONFIG_KEYS[k];
      if (ownerMod && !(await isModuleEnabled(ownerMod))) {
        throw new ApiError(
          403,
          `Cannot modify "${k}" while module "${ownerMod}" is disabled.`
        );
      }
      patch[k] = req.body[k];
    }
  }

  const doc = await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: patch },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
  ).lean();
  invalidate('config:');
  const changedKeys = Object.keys(patch);
  if (changedKeys.length > 0) {
    await logActivity(req, {
      action: 'settings.updated',
      category: 'settings',
      entityType: 'settings',
      entityId: 'default',
      entityLabel: changedKeys.join(', '),
      summary: `Updated store configuration (${changedKeys.join(', ')})`,
    });
  }
  const canReadPaymentSecrets = hasAnyPermission(req.user, ['settings.payments']);
  const config = {};
  for (const k of ALLOWED_KEYS) {
    if (doc[k] === undefined) continue;
    if (!canReadAdminConfigKey(req.user, k)) continue;
    config[k] =
      k === 'paymentGateways' && !canReadPaymentSecrets
        ? sanitizePublicPaymentGateways(doc[k])
        : doc[k];
  }

  return res.status(200).json(new ApiResponse(200, { config }, 'Store config saved'));
});

export const resetStoreConfig = asyncHandler(async (req, res) => {
  // Preserve hubLicense and themePortalUrl when resetting store configuration
  const unsetFields = Object.fromEntries(ALLOWED_KEYS.map((k) => [k, '']));
  await StoreConfig.updateOne({ key: 'default' }, { $unset: unsetFields });
  invalidate('config:');
  invalidateModuleCache();
  await logActivity(req, {
    action: 'settings.reset',
    category: 'settings',
    entityType: 'settings',
    entityId: 'default',
    entityLabel: 'StoreConfig',
    summary: 'Reset store configuration to defaults (license preserved)',
  });
  return res.status(200).json(new ApiResponse(200, { config: {} }, 'Store config reset to default'));
});
