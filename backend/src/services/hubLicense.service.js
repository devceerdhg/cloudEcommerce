import crypto from 'crypto';
import { env } from '../config/env.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiError } from '../utils/ApiError.js';
import { invalidate } from '../utils/memoryCache.js';
import { safeFetch } from '../utils/safeFetch.js';

export const CLOUD_E_MODULES = [
  { key: 'funnels', name: 'Landing Page Funnels', category: 'Growth', tier: 'STARTER', description: 'High-converting single-product & combo landing pages with visual/HTML builder.' },
  { key: 'ai_cloner', name: 'AI Page Cloner', category: 'Growth', tier: 'PRO', description: 'Clone and redesign landing pages from URLs or screenshots using AI.' },
  { key: 'upsells', name: 'Upsells & Order Bumps', category: 'Growth', tier: 'STARTER', description: 'One-click post-purchase upsells and checkout order bumps.' },
  { key: 'campaigns_coupons', name: 'Campaigns, BOGO & Loyalty', category: 'Growth', tier: 'STARTER', description: 'Flash sales, BOGO rules, coupons, gift cards & loyalty points.' },
  { key: 'meta_ads_tracking', name: 'Meta Ads & CAPI Tracking', category: 'Growth', tier: 'BUSINESS', description: 'Facebook Pixel, server-side Conversions API, GA4, TikTok Events & Ads manager.' },
  { key: 'warehouses_po', name: 'Multi-Warehouse & Smart Restock', category: 'Operations', tier: 'BUSINESS', description: 'Multi-warehouse stock transfers, WAC costing, PO/GRN & restock forecasting.' },
  { key: 'couriers', name: 'Courier Automation (COD)', category: 'Operations', tier: 'STARTER', description: 'Steadfast, Pathao & RedX one-click booking, bulk manifest & webhook tracking.' },
  { key: 'print_studio', name: 'Invoice & Thermal Print Studio', category: 'Operations', tier: 'STARTER', description: 'Custom invoice, shipping label & picklist template builder.' },
  { key: 'rma_returns', name: 'Returns & Exchange (RMA)', category: 'Operations', tier: 'BUSINESS', description: 'Customer return requests, QC restocking & refund workflow.' },
  { key: 'fraud_shield', name: 'Fraud Shield & OTP Gate', category: 'Operations', tier: 'BUSINESS', description: 'Phone/IP/device fraud scoring, blocklists, courier history & checkout OTP.' },
  { key: 'omnichannel_inbox', name: 'Unified Inbox (WA/Messenger)', category: 'Communication', tier: 'BUSINESS', description: 'WhatsApp Cloud, Messenger & live webchat in one agent inbox.' },
  { key: 'ai_support_bot', name: 'AI Support Agent (Himu)', category: 'Communication', tier: 'PRO', description: 'Automated Bangla/English AI sales & support assistant with training mode.' },
  { key: 'pbx_softphone', name: 'IP PBX SIP Softphone', category: 'Communication', tier: 'PRO', description: 'Browser WebRTC calling, call recordings & CRM screen pop.' },
  { key: 'finance_pro', name: 'Finance 2.0 & Accounting', category: 'Finance', tier: 'BUSINESS', description: 'Accrual P&L, two-way cashbook, settlements & mini balance sheet.' },
  { key: 'hr_payroll', name: 'HR, Attendance & Payroll', category: 'Finance', tier: 'PRO', description: 'Staff check-in/out, leave management, salary advances & payroll.' },
  { key: 'wp_sync', name: 'WooCommerce Live Sync', category: 'Operations', tier: 'BUSINESS', description: 'Import products, categories & orders directly from WordPress/WooCommerce.' },
];

export const ALL_MODULE_KEYS = CLOUD_E_MODULES.map((m) => m.key);
const MODULE_KEY_SET = new Set(ALL_MODULE_KEYS);

const CACHE_TTL_MS = 30 * 1000;
let moduleCache = { expiresAt: 0, state: null };

export function isManagedLicenseLocked() {
  return Boolean(String(env.licenseKey || '').trim() || env.deploymentMode === 'SAAS_MANAGED');
}

export function invalidateModuleCache() {
  moduleCache = { expiresAt: 0, state: null };
}

export function maskLicenseKey(key) {
  const s = String(key || '').trim();
  if (!s) return '';
  if (s.length <= 8) return '••••';
  const head = s.slice(0, 4).replace(/-+$/, '');
  const tail = s.slice(-4).replace(/^-+/, '');
  return `${head}-••••-••••-${tail}`;
}

export function normalizeDomain(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/^www\./, '');
}

export function getStoreDomain() {
  return normalizeDomain(env.clientUrl || '');
}

function getTrustedHubOrigin() {
  const base = String(env.hubPortalUrl || 'https://ecom.cloudetech.org').trim().replace(/\/+$/, '');
  const parsed = new URL(base);
  return parsed.origin;
}

function validateHubUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ApiError(400, 'Please enter a valid Cloud E Hub URL (https://ecom.cloudetech.org)');
  }
  if (env.nodeEnv === 'production') {
    if (parsed.protocol !== 'https:') {
      throw new ApiError(400, 'Cloud E Hub URL must use https:// in production');
    }
    const trustedOrigin = getTrustedHubOrigin();
    if (parsed.origin !== trustedOrigin) {
      throw new ApiError(400, `Untrusted Cloud E Hub URL. Must match configured origin (${trustedOrigin}).`);
    }
  } else if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new ApiError(400, 'Hub URL must use http:// or https://');
  }
  return parsed.toString().replace(/\/+$/, '');
}

function isValidSpkiPem(pem) {
  const s = String(pem || '').trim();
  return s.startsWith('-----BEGIN PUBLIC KEY-----') && s.includes('-----END PUBLIC KEY-----');
}

function resolveTrustedPublicKey(incomingPem, storedPem, hubUrl) {
  // Always prefer HUB_PUBLIC_KEY pinned via .env (never overwritten by remote response)
  const envKey = String(env.hubPublicKey || '').trim();
  if (envKey) return envKey;

  const current = String(storedPem || '').trim();
  if (isValidSpkiPem(current)) return current;

  // Initial pin only allowed when connecting to the configured trusted Hub origin
  try {
    const targetOrigin = new URL(hubUrl).origin;
    const isTrusted = targetOrigin === getTrustedHubOrigin() || env.nodeEnv !== 'production';
    if (isTrusted && isValidSpkiPem(incomingPem)) {
      return String(incomingPem).trim();
    }
  } catch {
    // ignore malformed URL
  }
  return '';
}

async function hubFetch(url, options = {}) {
  const isLocalDev =
    env.nodeEnv !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(String(url));
  if (isLocalDev) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }
  return safeFetch(url, options, { maxRedirects: 2, timeoutMs: 12000 });
}

/**
 * Verifies an Ed25519-signed entitlement token issued by Cloud E Hub.
 * Enforces alg === 'EdDSA', iss === 'cloud-e-hub', optional domain & siteId binding.
 */
export function verifyHubToken(token, publicKeyPem, { expectedDomain = '', expectedSiteId = '' } = {}) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3 || !publicKeyPem) return null;
    const [headerB64, bodyB64, sigB64] = parts;

    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    if (header?.alg !== 'EdDSA') return null;

    const signingInput = `${headerB64}.${bodyB64}`;
    const ok = crypto.verify(
      null,
      Buffer.from(signingInput, 'utf8'),
      publicKeyPem,
      Buffer.from(sigB64, 'base64url')
    );
    if (!ok) return null;

    const payload = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8'));
    if (payload?.iss !== 'cloud-e-hub') return null;

    const normExpected = normalizeDomain(expectedDomain);
    if (normExpected && normExpected !== 'localhost' && normExpected !== '127.0.0.1') {
      if (normalizeDomain(payload.domain) !== normExpected) return null;
    }

    if (expectedSiteId && String(payload.siteId || '') !== String(expectedSiteId)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

async function getStoredHubConfig() {
  const doc = await StoreConfig.findOne({ key: 'default' }).lean();
  const db = doc?.hubLicense && typeof doc.hubLicense === 'object' ? doc.hubLicense : {};
  const licenseKey = String(env.licenseKey || db.licenseKey || '').trim();
  const hubUrl = String(env.hubPortalUrl || db.hubUrl || 'https://ecom.cloudetech.org')
    .trim()
    .replace(/\/+$/, '');
  const siteId = String(env.siteId || db.siteId || '').trim();
  const publicKeyPem = String(env.hubPublicKey || db.publicKeyPem || '').trim();
  return {
    licenseKey,
    hubUrl,
    siteId,
    publicKeyPem,
    entitlementToken: String(db.entitlementToken || ''),
    planSlug: String(db.planSlug || ''),
    status: String(db.status || ''),
    entitledModules: Array.isArray(db.entitledModules) ? db.entitledModules : null,
    installedModules: Array.isArray(db.installedModules) ? db.installedModules : null,
    entitledThemes: Array.isArray(db.entitledThemes) ? db.entitledThemes : null,
    expiresAt: db.expiresAt || null,
    lastSyncedAt: db.lastSyncedAt || null,
    activeTheme: String(doc?.siteThemeConfig?.activeTheme || 'default'),
  };
}

export async function getHubLicenseHeaders() {
  const cfg = await getStoredHubConfig();
  if (!cfg.licenseKey) return {};
  return {
    'x-license-key': cfg.licenseKey,
    'x-site-domain': getStoreDomain(),
  };
}

export async function getEffectiveModuleState() {
  if (moduleCache.state && moduleCache.expiresAt > Date.now()) {
    return moduleCache.state;
  }

  const cfg = await getStoredHubConfig();
  const connected = Boolean(cfg.licenseKey);

  if (!connected) {
    // Standalone mode: backward-compatible — ALL 16 modules enabled unless admin explicitly toggled them.
    const enabled = Array.isArray(cfg.installedModules)
      ? cfg.installedModules.filter((k) => MODULE_KEY_SET.has(k))
      : ALL_MODULE_KEYS;
    const state = {
      mode: 'STANDALONE',
      connected: false,
      hubUrl: cfg.hubUrl,
      siteId: cfg.siteId,
      licenseKeyMasked: '',
      planSlug: 'standalone',
      status: 'STANDALONE',
      deploymentMode: env.deploymentMode,
      disconnectLocked: isManagedLicenseLocked(),
      entitledModules: ALL_MODULE_KEYS,
      installedModules: enabled,
      enabledModules: enabled,
      entitledThemes: null,
      expiresAt: null,
      lastSyncedAt: cfg.lastSyncedAt,
      tokenValid: true,
    };
    moduleCache = { expiresAt: Date.now() + CACHE_TTL_MS, state };
    return state;
  }

  // Connected (HUB_LICENSED) mode: verify cached Ed25519 entitlement token strictly
  let decoded = null;
  if (cfg.entitlementToken && cfg.publicKeyPem) {
    decoded = verifyHubToken(cfg.entitlementToken, cfg.publicKeyPem, {
      expectedDomain: getStoreDomain(),
      expectedSiteId: cfg.siteId,
    });
  }

  const now = Date.now();
  const graceValid =
    Boolean(decoded) &&
    decoded.status !== 'SUSPENDED' &&
    (!decoded.validUntil || new Date(decoded.validUntil).getTime() >= now) &&
    (!decoded.expiresAt || new Date(decoded.expiresAt).getTime() >= now);

  // Fail-closed: NEVER fall back to unsigned DB entitledModules when token is invalid, suspended, or expired
  const entitled =
    graceValid && Array.isArray(decoded.entitledModules)
      ? decoded.entitledModules.filter((k) => MODULE_KEY_SET.has(k))
      : [];

  const installed = Array.isArray(cfg.installedModules)
    ? cfg.installedModules.filter((k) => MODULE_KEY_SET.has(k))
    : entitled;

  const entitledSet = new Set(entitled);
  const enabled = graceValid ? installed.filter((k) => entitledSet.has(k)) : [];
  const entitledThemes =
    graceValid && Array.isArray(decoded.entitledThemes) ? decoded.entitledThemes : ['default'];

  const state = {
    mode: 'HUB_LICENSED',
    connected: true,
    hubUrl: cfg.hubUrl,
    siteId: decoded?.siteId || cfg.siteId,
    licenseKeyMasked: maskLicenseKey(cfg.licenseKey),
    planSlug: decoded?.planSlug || cfg.planSlug || 'starter',
    status: graceValid ? decoded.status || 'LIVE' : decoded?.status || 'INVALID',
    deploymentMode: env.deploymentMode,
    disconnectLocked: isManagedLicenseLocked(),
    entitledModules: entitled,
    installedModules: installed,
    enabledModules: enabled,
    entitledThemes,
    expiresAt: decoded?.expiresAt || cfg.expiresAt,
    validUntil: decoded?.validUntil || null,
    lastSyncedAt: cfg.lastSyncedAt,
    tokenValid: graceValid,
  };

  moduleCache = { expiresAt: Date.now() + CACHE_TTL_MS, state };
  return state;
}

export async function isModuleEnabled(moduleKey) {
  const state = await getEffectiveModuleState();
  return state.enabledModules.includes(moduleKey);
}

export async function syncHubLicense() {
  const cfg = await getStoredHubConfig();
  if (!cfg.licenseKey) {
    throw new ApiError(400, 'No Cloud E Hub license key is configured on this store.');
  }

  const res = await hubFetch(`${cfg.hubUrl}/api/v1/marketplace/license/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-license-key': cfg.licenseKey,
      'x-site-domain': getStoreDomain(),
    },
    body: JSON.stringify({
      activeTheme: cfg.activeTheme,
      ...(Array.isArray(cfg.installedModules) ? { installedModules: cfg.installedModules } : {}),
    }),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, json?.message || `Cloud E Hub rejected sync (HTTP ${res.status})`);
  }

  const data = json?.data || {};
  const publicKeyPem = resolveTrustedPublicKey(data.publicKeyPem, cfg.publicKeyPem, cfg.hubUrl);
  const decoded = verifyHubToken(data.entitlementToken, publicKeyPem, {
    expectedDomain: getStoreDomain(),
    expectedSiteId: cfg.siteId,
  });
  if (!decoded) {
    throw new ApiError(502, 'Invalid or mismatched Ed25519 entitlement signature from Cloud E Hub.');
  }

  // Respect explicit empty array [] if admin intentionally disabled all modules
  const installedModules = Array.isArray(data.site?.installedModules)
    ? data.site.installedModules.filter((k) => MODULE_KEY_SET.has(k))
    : decoded.entitledModules || [];

  const nextHub = {
    hubUrl: cfg.hubUrl,
    licenseKey: cfg.licenseKey,
    siteId: decoded.siteId || data.site?.siteId || cfg.siteId,
    publicKeyPem,
    entitlementToken: data.entitlementToken,
    planSlug: decoded.planSlug || '',
    status: decoded.status || 'LIVE',
    entitledModules: decoded.entitledModules || [],
    installedModules,
    entitledThemes: decoded.entitledThemes || ['default'],
    expiresAt: decoded.expiresAt || null,
    lastSyncedAt: new Date().toISOString(),
  };

  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    {
      $set: {
        hubLicense: nextHub,
        themePortalUrl: `${cfg.hubUrl}/api/v1/marketplace/themes`,
      },
    },
    { upsert: true, setDefaultsOnInsert: true }
  );
  invalidateModuleCache();
  return getEffectiveModuleState();
}

export async function connectHubLicense({ hubUrl, licenseKey }) {
  if (String(env.licenseKey || '').trim()) {
    throw new ApiError(403, 'Managed Cloud E Store license is locked by server configuration.');
  }
  const validUrl = validateHubUrl(hubUrl || env.hubPortalUrl || 'https://ecom.cloudetech.org');
  const cleanedKey = String(licenseKey || '').trim().toUpperCase();
  if (!cleanedKey) throw new ApiError(400, 'License key is required');

  const prevDoc = await StoreConfig.findOne({ key: 'default' }).lean();
  const prevHub = prevDoc?.hubLicense;
  const prevPortal = prevDoc?.themePortalUrl;

  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    {
      $set: {
        hubLicense: {
          ...(prevHub && typeof prevHub === 'object' ? prevHub : {}),
          hubUrl: validUrl,
          licenseKey: cleanedKey,
        },
        themePortalUrl: `${validUrl}/api/v1/marketplace/themes`,
      },
    },
    { upsert: true, setDefaultsOnInsert: true }
  );
  invalidateModuleCache();

  try {
    return await syncHubLicense();
  } catch (err) {
    const update = prevHub !== undefined ? { $set: { hubLicense: prevHub } } : { $unset: { hubLicense: '' } };
    if (prevPortal !== undefined) {
      update.$set = { ...(update.$set || {}), themePortalUrl: prevPortal };
    } else {
      update.$unset = { ...(update.$unset || {}), themePortalUrl: '' };
    }
    await StoreConfig.findOneAndUpdate({ key: 'default' }, update);
    invalidateModuleCache();
    throw err;
  }
}

export async function disconnectHubLicense() {
  if (isManagedLicenseLocked()) {
    throw new ApiError(
      403,
      'Managed Cloud E Store license is locked by server configuration and cannot be disconnected.'
    );
  }
  await StoreConfig.findOneAndUpdate({ key: 'default' }, { $unset: { hubLicense: '' } });
  invalidateModuleCache();
  invalidate('config:');
  return getEffectiveModuleState();
}

function timingSafeStringEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  return bufA.length > 0 && bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Receives real-time Ed25519-signed entitlement pushes from Cloud E Hub
 * (instant suspension, plan upgrades, or module changes without waiting 72h).
 */
export async function receiveHubEntitlementPush({ entitlementToken, publicKeyPem, licenseKeyHeader }) {
  const cfg = await getStoredHubConfig();
  if (!cfg.licenseKey) {
    throw new ApiError(400, 'Store is not connected to Cloud E Hub');
  }
  if (!timingSafeStringEqual(licenseKeyHeader, cfg.licenseKey)) {
    throw new ApiError(401, 'Invalid X-License-Key header');
  }

  const trustedKey = resolveTrustedPublicKey(publicKeyPem, cfg.publicKeyPem, cfg.hubUrl);
  const decoded = verifyHubToken(entitlementToken, trustedKey, {
    expectedDomain: getStoreDomain(),
    expectedSiteId: cfg.siteId,
  });
  if (!decoded) {
    throw new ApiError(400, 'Invalid or mismatched Ed25519 entitlement token');
  }

  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    {
      $set: {
        'hubLicense.entitlementToken': entitlementToken,
        'hubLicense.publicKeyPem': trustedKey,
        'hubLicense.planSlug': decoded.planSlug || cfg.planSlug || '',
        'hubLicense.status': decoded.status || 'LIVE',
        'hubLicense.entitledModules': Array.isArray(decoded.entitledModules) ? decoded.entitledModules : [],
        'hubLicense.entitledThemes': Array.isArray(decoded.entitledThemes) ? decoded.entitledThemes : ['default'],
        'hubLicense.expiresAt': decoded.expiresAt || null,
        'hubLicense.lastSyncedAt': new Date().toISOString(),
      },
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  invalidateModuleCache();
  invalidate('config:');
  return getEffectiveModuleState();
}

let heartbeatTimer = null;
let heartbeatBootTimer = null;

export function startHubLicenseHeartbeat() {
  stopHubLicenseHeartbeat();
  heartbeatBootTimer = setTimeout(() => {
    getStoredHubConfig()
      .then((cfg) => {
        if (cfg.licenseKey) return syncHubLicense();
        return null;
      })
      .catch(() => {});
  }, 15 * 1000);
  heartbeatBootTimer.unref?.();

  heartbeatTimer = setInterval(() => {
    getStoredHubConfig()
      .then((cfg) => {
        if (cfg.licenseKey) return syncHubLicense();
        return null;
      })
      .catch(() => {});
  }, 6 * 3600 * 1000);
  heartbeatTimer.unref?.();
}

export function stopHubLicenseHeartbeat() {
  if (heartbeatBootTimer) {
    clearTimeout(heartbeatBootTimer);
    heartbeatBootTimer = null;
  }
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

export async function listMarketplaceModules() {
  const state = await getEffectiveModuleState();
  const cfg = await getStoredHubConfig();

  let catalogModules = CLOUD_E_MODULES.map((m) => ({ ...m, version: '2.0.0' }));
  let fallbackError = null;

  if (cfg.licenseKey) {
    try {
      const res = await hubFetch(`${cfg.hubUrl}/api/v1/marketplace/modules/catalog`, {
        headers: {
          Accept: 'application/json',
          'x-license-key': cfg.licenseKey,
          'x-site-domain': getStoreDomain(),
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.data?.modules)) {
          catalogModules = json.data.modules;
        }
      } else {
        fallbackError = `Could not reach Cloud E Hub catalog (HTTP ${res.status}). Showing cached entitlements.`;
      }
    } catch {
      fallbackError = 'Cloud E Hub is temporarily unreachable. Showing cached offline entitlements.';
    }
  }

  const entitledSet = new Set(state.entitledModules);
  const installedSet = new Set(state.installedModules);
  const enabledSet = new Set(state.enabledModules);

  const modules = catalogModules.map((m) => {
    const entitled = state.connected ? entitledSet.has(m.key) : true;
    const installed = installedSet.has(m.key);
    const enabled = enabledSet.has(m.key);
    return {
      ...m,
      entitled,
      installed,
      enabled,
      upgradeRequired: state.connected && !entitled,
    };
  });

  return {
    connection: state,
    fallbackError,
    modules,
  };
}

export async function installMarketplaceModule(moduleKey) {
  const key = String(moduleKey || '').trim();
  if (!MODULE_KEY_SET.has(key)) {
    throw new ApiError(404, `Unknown module "${key}"`);
  }

  const cfg = await getStoredHubConfig();
  if (cfg.licenseKey) {
    const res = await hubFetch(`${cfg.hubUrl}/api/v1/marketplace/modules/${encodeURIComponent(key)}/install`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-license-key': cfg.licenseKey,
        'x-site-domain': getStoreDomain(),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiError(res.status, json?.message || `Failed to install "${key}" from Cloud E Hub`);
    }
    const data = json?.data || {};
    const publicKeyPem = resolveTrustedPublicKey(data.publicKeyPem, cfg.publicKeyPem, cfg.hubUrl);
    const decoded = verifyHubToken(data.entitlementToken, publicKeyPem, {
      expectedDomain: getStoreDomain(),
      expectedSiteId: cfg.siteId,
    });
    if (!decoded) {
      throw new ApiError(502, 'Invalid signed entitlement from Cloud E Hub');
    }
    await StoreConfig.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          'hubLicense.entitlementToken': data.entitlementToken,
          'hubLicense.publicKeyPem': publicKeyPem,
          'hubLicense.entitledModules': decoded.entitledModules || [],
          'hubLicense.installedModules': Array.isArray(data.installedModules)
            ? data.installedModules
            : [...new Set([...(cfg.installedModules || []), key])],
          'hubLicense.lastSyncedAt': new Date().toISOString(),
        },
      },
      { upsert: true, setDefaultsOnInsert: true }
    );
  } else {
    const current = Array.isArray(cfg.installedModules) ? cfg.installedModules : ALL_MODULE_KEYS;
    const next = [...new Set([...current, key])];
    await StoreConfig.findOneAndUpdate(
      { key: 'default' },
      { $set: { 'hubLicense.installedModules': next } },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }

  invalidateModuleCache();
  const state = await getEffectiveModuleState();
  return { installed: true, moduleKey: key, enabledModules: state.enabledModules };
}

export async function uninstallMarketplaceModule(moduleKey) {
  const key = String(moduleKey || '').trim();
  if (!MODULE_KEY_SET.has(key)) {
    throw new ApiError(404, `Unknown module "${key}"`);
  }

  const cfg = await getStoredHubConfig();
  if (cfg.licenseKey) {
    const res = await hubFetch(`${cfg.hubUrl}/api/v1/marketplace/modules/${encodeURIComponent(key)}/uninstall`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-license-key': cfg.licenseKey,
        'x-site-domain': getStoreDomain(),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiError(res.status, json?.message || `Failed to uninstall "${key}" on Cloud E Hub`);
    }
    const data = json?.data || {};
    const publicKeyPem = resolveTrustedPublicKey(data.publicKeyPem, cfg.publicKeyPem, cfg.hubUrl);
    const decoded = verifyHubToken(data.entitlementToken, publicKeyPem, {
      expectedDomain: getStoreDomain(),
      expectedSiteId: cfg.siteId,
    });
    if (!decoded) {
      throw new ApiError(502, 'Invalid signed entitlement from Cloud E Hub');
    }
    await StoreConfig.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          'hubLicense.entitlementToken': data.entitlementToken,
          'hubLicense.publicKeyPem': publicKeyPem,
          'hubLicense.entitledModules': decoded.entitledModules || [],
          'hubLicense.installedModules': Array.isArray(data.installedModules) ? data.installedModules : [],
          'hubLicense.lastSyncedAt': new Date().toISOString(),
        },
      },
      { upsert: true, setDefaultsOnInsert: true }
    );
    invalidateModuleCache();
    const state = await getEffectiveModuleState();
    return { uninstalled: true, moduleKey: key, enabledModules: state.enabledModules };
  }

  const current = Array.isArray(cfg.installedModules) ? cfg.installedModules : ALL_MODULE_KEYS;
  const next = current.filter((k) => k !== key);
  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { 'hubLicense.installedModules': next } },
    { upsert: true, setDefaultsOnInsert: true }
  );

  invalidateModuleCache();
  const state = await getEffectiveModuleState();
  return { uninstalled: true, moduleKey: key, enabledModules: state.enabledModules };
}
