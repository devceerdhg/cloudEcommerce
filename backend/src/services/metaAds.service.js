import { MetaAdsConfig } from '../models/metaAdsConfig.model.js';
import { Order } from '../models/order.model.js';
import { TrackingConfig } from '../models/trackingConfig.model.js';
import { ApiError } from '../utils/ApiError.js';
import { cached as sharedCached, invalidate as sharedInvalidate } from '../utils/memoryCache.js';

const CACHE_TTL_MS = 15 * 1000;
const responseCache = new Map();

function getCached(key) {
  const hit = responseCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key, value, ttlMs = CACHE_TTL_MS) {
  responseCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function clearMetaAdsCache() {
  responseCache.clear();
  sharedInvalidate('meta-ads:').catch(() => {});
}

export function normalizeAdAccountId(raw = '') {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('act_') ? trimmed : `act_${trimmed.replace(/[^0-9]/g, '')}`;
}

function maskToken(token = '') {
  const str = String(token || '').trim();
  if (!str) return '';
  if (str.length <= 10) return '••••••••';
  return `${str.slice(0, 6)}••••••••${str.slice(-4)}`;
}

export async function getOrCreateMetaAdsConfig() {
  let doc = await MetaAdsConfig.findOne({ key: 'default' });
  if (!doc) {
    const tracking = await TrackingConfig.findOne({ key: 'default' }).lean();
    doc = await MetaAdsConfig.create({
      key: 'default',
      pixelId: tracking?.facebook?.pixelId || '',
    });
  }
  return doc;
}

export function sanitizeConfigForClient(doc) {
  const obj = typeof doc?.toObject === 'function' ? doc.toObject() : { ...doc };
  const rawToken = obj.accessToken || '';
  return {
    _id: obj._id,
    enabled: Boolean(obj.enabled),
    adAccountId: obj.adAccountId || '',
    pageId: obj.pageId || '',
    pixelId: obj.pixelId || '',
    apiVersion: obj.apiVersion || 'v27.0',
    accountName: obj.accountName || '',
    accountCurrency: obj.accountCurrency || 'USD',
    accountStatus: obj.accountStatus || '',
    usdToBdtRate: Number(obj.usdToBdtRate || 120),
    lastSyncedAt: obj.lastSyncedAt || null,
    hasAccessToken: Boolean(rawToken),
    tokenPreview: maskToken(rawToken),
  };
}

export async function updateMetaAdsConfig(payload = {}) {
  const doc = await getOrCreateMetaAdsConfig();

  if (payload.enabled !== undefined) doc.enabled = Boolean(payload.enabled);
  if (payload.adAccountId !== undefined) doc.adAccountId = normalizeAdAccountId(payload.adAccountId);
  if (payload.pageId !== undefined) doc.pageId = String(payload.pageId || '').trim();
  if (payload.pixelId !== undefined) doc.pixelId = String(payload.pixelId || '').trim();
  if (payload.apiVersion !== undefined && payload.apiVersion) {
    doc.apiVersion = String(payload.apiVersion).trim();
  }
  if (payload.usdToBdtRate !== undefined) {
    const rate = Number(payload.usdToBdtRate);
    if (Number.isFinite(rate) && rate > 0) doc.usdToBdtRate = rate;
  }
  if (typeof payload.accessToken === 'string') {
    const trimmed = payload.accessToken.trim();
    if (trimmed && !trimmed.includes('••••')) {
      doc.accessToken = trimmed;
    } else if (trimmed === '') {
      doc.accessToken = '';
    }
  }

  await doc.save();
  clearMetaAdsCache();
  return doc;
}

const ACCOUNT_STATUS_MAP = {
  1: 'ACTIVE',
  2: 'DISABLED',
  3: 'UNSETTLED',
  7: 'PENDING_RISK_REVIEW',
  8: 'PENDING_SETTLEMENT',
  9: 'IN_GRACE_PERIOD',
  100: 'PENDING_CLOSURE',
  101: 'CLOSED',
  201: 'ANY_ACTIVE',
  202: 'ANY_CLOSED',
};

const VALID_DATE_PRESETS = new Set([
  'today',
  'yesterday',
  'last_3d',
  'last_7d',
  'last_14d',
  'last_30d',
  'this_month',
  'last_month',
  'maximum',
]);

function buildDateRangeQuery(datePreset = 'last_7d', since = '', until = '') {
  if (since && until) {
    return {
      time_range: JSON.stringify({ since, until }),
      presetKey: `${since}_${until}`,
    };
  }
  const safePreset = VALID_DATE_PRESETS.has(datePreset) ? datePreset : 'last_7d';
  return {
    date_preset: safePreset,
    presetKey: safePreset,
  };
}

function getLocalDateBounds(datePreset = 'last_7d', since = '', until = '', tzOffsetHours = 6) {
  const offsetMs = Number(tzOffsetHours || 6) * 3600 * 1000;

  if (since && until) {
    // Convert YYYY-MM-DD in Ad Account timezone to UTC Date bounds
    const startUtcMs = Date.parse(`${since}T00:00:00.000Z`) - offsetMs;
    const endUtcMs = Date.parse(`${until}T23:59:59.999Z`) - offsetMs;
    return { start: new Date(startUtcMs), end: new Date(endUtcMs) };
  }

  // Shift "now" into the Ad Account's local calendar date
  const shiftedNow = new Date(Date.now() + offsetMs);
  const y = shiftedNow.getUTCFullYear();
  const m = shiftedNow.getUTCMonth();
  const d = shiftedNow.getUTCDate();

  const makeUtcFromLocal = (year, month, day, endOfDay = false) => {
    const ms = Date.UTC(year, month, day, endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
    return new Date(ms - offsetMs);
  };

  switch (datePreset) {
    case 'today':
      return { start: makeUtcFromLocal(y, m, d, false), end: makeUtcFromLocal(y, m, d, true) };
    case 'yesterday':
      return { start: makeUtcFromLocal(y, m, d - 1, false), end: makeUtcFromLocal(y, m, d - 1, true) };
    case 'last_3d':
      return { start: makeUtcFromLocal(y, m, d - 2, false), end: makeUtcFromLocal(y, m, d, true) };
    case 'last_14d':
      return { start: makeUtcFromLocal(y, m, d - 13, false), end: makeUtcFromLocal(y, m, d, true) };
    case 'last_30d':
      return { start: makeUtcFromLocal(y, m, d - 29, false), end: makeUtcFromLocal(y, m, d, true) };
    case 'this_month':
      return { start: makeUtcFromLocal(y, m, 1, false), end: makeUtcFromLocal(y, m, d, true) };
    case 'last_month':
      return { start: makeUtcFromLocal(y, m - 1, 1, false), end: makeUtcFromLocal(y, m, 0, true) };
    case 'maximum':
      return { start: makeUtcFromLocal(y - 2, m, d, false), end: makeUtcFromLocal(y, m, d, true) };
    case 'last_7d':
    default:
      return { start: makeUtcFromLocal(y, m, d - 6, false), end: makeUtcFromLocal(y, m, d, true) };
  }
}

async function graphRequest(path, { method = 'GET', params = {}, body = null, token, apiVersion = 'v27.0' } = {}) {
  if (!token) {
    throw new ApiError(400, 'Meta System User Access Token is not configured yet.');
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`https://graph.facebook.com/${apiVersion}${cleanPath}`);

  if (method === 'GET') {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
      }
    });
    url.searchParams.set('access_token', token);
  }

  const options = {
    method,
    signal: AbortSignal.timeout(15000),
  };

  if (method !== 'GET') {
    const formBody = new URLSearchParams();
    Object.entries(body || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        formBody.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
      }
    });
    formBody.set('access_token', token);
    options.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    options.body = formBody.toString();
  }

  let res;
  let data;
  try {
    res = await fetch(url.toString(), options);
    data = await res.json();
  } catch (err) {
    throw new ApiError(502, `Meta Graph API request failed: ${err.message || 'Network timeout'}`);
  }

  if (!res.ok || data?.error) {
    const fbErr = data?.error || {};
    const msg =
      fbErr.error_user_msg ||
      fbErr.message ||
      `Meta API error (HTTP ${res.status})`;
    throw new ApiError(res.status >= 400 && res.status < 500 ? 400 : 502, msg);
  }

  return data;
}

function pickActionMetric(items = [], priorityOrder = []) {
  const byType = new Map();
  for (const item of items || []) {
    if (item?.action_type) {
      byType.set(item.action_type, Number(item.value || 0));
    }
  }
  for (const type of priorityOrder) {
    if (byType.has(type)) {
      return byType.get(type);
    }
  }
  return 0;
}

function extractPurchases(actions = [], actionValues = []) {
  // Prioritize Website Pixel/CAPI purchases so counts match Meta Ads Manager's "Results / Website purchases"
  // instead of mixing in onsite_conversion.purchase (omni_purchase / onsite_web_purchase).
  const priorityOrder = [
    'offsite_conversion.fb_pixel_purchase',
    'purchase',
    'web_in_store_purchase',
    'omni_purchase',
    'onsite_web_purchase',
    'onsite_web_app_purchase',
  ];

  return {
    purchases: pickActionMetric(actions, priorityOrder),
    purchaseValue: pickActionMetric(actionValues, priorityOrder),
  };
}

function extractActionValue(actions = [], types = []) {
  const set = new Set(types);
  let val = 0;
  for (const a of actions || []) {
    if (set.has(a.action_type)) {
      val = Math.max(val, Number(a.value || 0));
    }
  }
  return val;
}

function formatInsightRow(raw = {}) {
  const spend = Number(raw.spend || 0);
  const impressions = Number(raw.impressions || 0);
  const reach = Number(raw.reach || 0);
  const frequency = Number(raw.frequency || (reach > 0 ? impressions / reach : 0));
  const clicks = Number(raw.clicks || 0);
  const ctr = Number(raw.ctr || (impressions > 0 ? (clicks / impressions) * 100 : 0));
  const cpc = Number(raw.cpc || (clicks > 0 ? spend / clicks : 0));
  const cpm = Number(raw.cpm || (impressions > 0 ? (spend / impressions) * 1000 : 0));
  const { purchases, purchaseValue } = extractPurchases(raw.actions, raw.action_values);
  const linkClicks = extractActionValue(raw.actions, ['link_click']);
  const landingPageViews = extractActionValue(raw.actions, ['landing_page_view']);
  const addToCart = extractActionValue(raw.actions, ['add_to_cart', 'omni_add_to_cart', 'offsite_conversion.fb_pixel_add_to_cart']);
  const initiateCheckout = extractActionValue(raw.actions, ['initiate_checkout', 'omni_initiated_checkout', 'offsite_conversion.fb_pixel_initiate_checkout']);
  const messages = extractActionValue(raw.actions, [
    'onsite_conversion.messaging_conversation_started_7d',
    'onsite_conversion.total_messaging_connection',
  ]);
  const cpa = purchases > 0 ? spend / purchases : 0;
  const metaRoas = spend > 0 ? purchaseValue / spend : 0;

  return {
    spend,
    impressions,
    reach,
    frequency,
    clicks,
    linkClicks,
    landingPageViews,
    addToCart,
    initiateCheckout,
    messages,
    ctr,
    cpc,
    cpm,
    purchases,
    purchaseValue,
    cpa,
    metaRoas,
    dateStart: raw.date_start || '',
    dateStop: raw.date_stop || '',
  };
}

function requireConfiguredAccount(config) {
  if (!config.accessToken) {
    throw new ApiError(400, 'Please save your Meta System User Access Token first.');
  }
  if (!config.adAccountId) {
    throw new ApiError(400, 'Please select or enter a Meta Ad Account ID (act_...).');
  }
}

async function fetchAccessibleAdAccounts(config) {
  const accountsRes = await graphRequest('/me/adaccounts', {
    token: config.accessToken,
    apiVersion: config.apiVersion,
    params: { fields: 'id,name,account_status,currency,amount_spent,balance', limit: 50 },
  });
  return (accountsRes?.data || []).map((a) => ({
    id: a.id,
    name: a.name || a.id,
    status: ACCOUNT_STATUS_MAP[a.account_status] || String(a.account_status || 'UNKNOWN'),
    currency: a.currency || 'USD',
    amountSpent: Number(a.amount_spent || 0) / 100,
    balance: Number(a.balance || 0) / 100,
  }));
}

export async function listAccessibleAdAccounts() {
  const config = await getOrCreateMetaAdsConfig();
  if (!config.accessToken) {
    return { adAccounts: [], activeAdAccountId: config.adAccountId || '' };
  }
  const cacheKey = `meta-ads:adaccounts:${config.apiVersion}`;
  const adAccounts = await sharedCached(cacheKey, 5 * 60_000, () =>
    fetchAccessibleAdAccounts(config)
  );
  return { adAccounts, activeAdAccountId: config.adAccountId || '' };
}

export async function getActiveAdsIndicator() {
  const config = await getOrCreateMetaAdsConfig();
  if (!config.accessToken) {
    return { hasActiveAds: false, activeAccounts: [] };
  }

  const cacheKey = `meta-ads:active-indicator:${config.apiVersion}`;
  return sharedCached(cacheKey, 5 * 60_000, async () => {
    let accounts = await fetchAccessibleAdAccounts(config).catch(() => []);
    if (accounts.length === 0 && config.adAccountId) {
      accounts = [{ id: config.adAccountId, name: config.accountName || config.adAccountId }];
    }

    const checks = await Promise.all(
      accounts.map(async (acc) => {
        try {
          const res = await graphRequest(`/${acc.id}/ads`, {
            token: config.accessToken,
            apiVersion: config.apiVersion,
            params: {
              fields: 'id',
              effective_status: JSON.stringify(['ACTIVE']),
              limit: 1,
            },
          });
          return (res?.data || []).length > 0 ? { id: acc.id, name: acc.name } : null;
        } catch {
          return null;
        }
      })
    );

    const activeAccounts = checks.filter(Boolean);
    return {
      hasActiveAds: activeAccounts.length > 0,
      activeAccounts,
    };
  });
}

export async function switchActiveAdAccount(rawAdAccountId) {
  const config = await getOrCreateMetaAdsConfig();
  if (!config.accessToken) {
    throw new ApiError(400, 'Access Token is required before switching Ad Account.');
  }
  const adAccountId = normalizeAdAccountId(rawAdAccountId);
  if (!adAccountId) {
    throw new ApiError(400, 'Valid Meta Ad Account ID is required.');
  }

  const info = await graphRequest(`/${adAccountId}`, {
    token: config.accessToken,
    apiVersion: config.apiVersion,
    params: { fields: 'id,name,account_status,currency' },
  });

  config.adAccountId = info.id || adAccountId;
  config.accountName = info.name || config.adAccountId;
  config.accountCurrency = info.currency || config.accountCurrency || 'USD';
  config.accountStatus = ACCOUNT_STATUS_MAP[info.account_status] || 'UNKNOWN';
  config.enabled = true;
  config.lastSyncedAt = new Date();
  await config.save();
  clearMetaAdsCache();

  return sanitizeConfigForClient(config);
}

export async function testAndDiscoverMetaAssets() {
  const config = await getOrCreateMetaAdsConfig();
  if (!config.accessToken) {
    throw new ApiError(400, 'Access Token is required to test the Meta connection.');
  }

  const [adAccounts, pagesRes] = await Promise.all([
    fetchAccessibleAdAccounts(config),
    graphRequest('/me/accounts', {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: { fields: 'id,name,category', limit: 30 },
    }).catch(() => ({ data: [] })),
  ]);

  const pages = (pagesRes?.data || []).map((p) => ({
    id: p.id,
    name: p.name || p.id,
    category: p.category || '',
  }));

  if (!config.adAccountId && adAccounts.length > 0) {
    config.adAccountId = adAccounts[0].id;
  }
  if (!config.pageId && pages.length > 0) {
    config.pageId = pages[0].id;
  }

  const matchedAccount = adAccounts.find((a) => a.id === config.adAccountId);
  if (matchedAccount) {
    config.accountName = matchedAccount.name;
    config.accountCurrency = matchedAccount.currency;
    config.accountStatus = matchedAccount.status;
    config.enabled = true;
    config.lastSyncedAt = new Date();
  }
  await config.save();
  clearMetaAdsCache();

  return {
    config: sanitizeConfigForClient(config),
    adAccounts,
    pages,
  };
}

export async function getMetaAdsOverview({ datePreset = 'last_7d', since = '', until = '' } = {}) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const range = buildDateRangeQuery(datePreset, since, until);
  const cacheKey = `overview:${config.adAccountId}:${range.presetKey}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const { presetKey: _omit, ...graphDateParams } = range;

  const [accountInfo, summaryInsights, dailyInsights] = await Promise.all([
    graphRequest(`/${config.adAccountId}`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: { fields: 'id,name,account_status,currency,amount_spent,balance,spend_cap,timezone_name,timezone_offset_hours_utc' },
    }),
    graphRequest(`/${config.adAccountId}/insights`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        ...graphDateParams,
        fields: 'spend,impressions,reach,frequency,clicks,ctr,cpc,cpm,actions,action_values',
      },
    }),
    graphRequest(`/${config.adAccountId}/insights`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        ...graphDateParams,
        time_increment: 1,
        fields: 'spend,impressions,reach,clicks,ctr,cpc,actions,action_values',
        limit: 90,
      },
    }),
  ]);

  const rawSummary = summaryInsights?.data?.[0] || {};
  const tzOffset = accountInfo?.timezone_offset_hours_utc ?? 6;
  const { start, end } = getLocalDateBounds(
    datePreset,
    since || rawSummary.date_start || '',
    until || rawSummary.date_stop || '',
    tzOffset
  );
  const storeOrdersAgg = await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: start, $lte: end },
        orderStatus: { $ne: 'CANCELLED' },
      },
    },
    {
      $group: {
        _id: null,
        ordersCount: { $sum: 1 },
        revenueBdt: { $sum: '$totalAmount' },
      },
    },
  ]);

  const storeStats = storeOrdersAgg[0] || { ordersCount: 0, revenueBdt: 0 };
  const summary = formatInsightRow(summaryInsights?.data?.[0] || {});
  const accountCurrency = accountInfo?.currency || config.accountCurrency || 'USD';
  const rate = accountCurrency === 'BDT' ? 1 : Number(config.usdToBdtRate || 120);
  const spendBdt = summary.spend * rate;
  const blendedRoas = spendBdt > 0 ? storeStats.revenueBdt / spendBdt : 0;
  const costPerStoreOrderBdt = storeStats.ordersCount > 0 ? spendBdt / storeStats.ordersCount : 0;

  // Keep local account snapshot fresh
  config.accountName = accountInfo?.name || config.accountName;
  config.accountCurrency = accountCurrency;
  config.accountStatus = ACCOUNT_STATUS_MAP[accountInfo?.account_status] || config.accountStatus;
  config.lastSyncedAt = new Date();
  await config.save();

  const payload = {
    account: {
      id: accountInfo.id,
      name: accountInfo.name,
      status: ACCOUNT_STATUS_MAP[accountInfo.account_status] || 'UNKNOWN',
      currency: accountCurrency,
      balance: Number(accountInfo.balance || 0) / 100,
      amountSpent: Number(accountInfo.amount_spent || 0) / 100,
      spendCap: Number(accountInfo.spend_cap || 0) / 100,
      timezone: accountInfo.timezone_name || '',
    },
    summary: {
      ...summary,
      spendBdt,
      storeOrders: storeStats.ordersCount,
      storeRevenueBdt: storeStats.revenueBdt,
      blendedRoas,
      costPerStoreOrderBdt,
      usdToBdtRate: rate,
    },
    daily: (dailyInsights?.data || []).map(formatInsightRow),
  };

  setCached(cacheKey, payload);
  return payload;
}

export async function listMetaCampaigns({ datePreset = 'last_7d', since = '', until = '' } = {}) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const range = buildDateRangeQuery(datePreset, since, until);
  const cacheKey = `campaigns:${config.adAccountId}:${range.presetKey}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const { presetKey: _omit, ...graphDateParams } = range;
  const [res, insightsRes] = await Promise.all([
    graphRequest(`/${config.adAccountId}/campaigns`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        fields: 'id,name,status,effective_status,objective,daily_budget,lifetime_budget,budget_remaining,start_time,stop_time,created_time',
        limit: 100,
      },
    }),
    graphRequest(`/${config.adAccountId}/insights`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        ...graphDateParams,
        level: 'campaign',
        fields: 'campaign_id,spend,impressions,reach,frequency,clicks,ctr,cpc,cpm,actions,action_values',
        limit: 200,
      },
    }).catch(() => ({ data: [] })),
  ]);

  const insightsById = new Map((insightsRes?.data || []).map((row) => [row.campaign_id, row]));

  const campaigns = (res?.data || []).map((c) => ({
    id: c.id,
    name: c.name,
    status: c.status,
    effectiveStatus: c.effective_status,
    objective: c.objective,
    dailyBudget: c.daily_budget ? Number(c.daily_budget) / 100 : null,
    lifetimeBudget: c.lifetime_budget ? Number(c.lifetime_budget) / 100 : null,
    budgetRemaining: c.budget_remaining ? Number(c.budget_remaining) / 100 : null,
    createdTime: c.created_time,
    insights: formatInsightRow(insightsById.get(c.id) || {}),
  }));

  setCached(cacheKey, campaigns);
  return campaigns;
}

export async function listMetaAdSets({ campaignId = '', datePreset = 'last_7d', since = '', until = '' } = {}) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const range = buildDateRangeQuery(datePreset, since, until);
  const target = campaignId ? `/${campaignId}/adsets` : `/${config.adAccountId}/adsets`;
  const insightsTarget = campaignId ? `/${campaignId}/insights` : `/${config.adAccountId}/insights`;
  const cacheKey = `adsets:${target}:${range.presetKey}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const { presetKey: _omit, ...graphDateParams } = range;
  const [res, insightsRes] = await Promise.all([
    graphRequest(target, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        fields: 'id,name,campaign_id,status,effective_status,daily_budget,lifetime_budget,optimization_goal,billing_event',
        limit: 100,
      },
    }),
    graphRequest(insightsTarget, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        ...graphDateParams,
        level: 'adset',
        fields: 'adset_id,spend,impressions,reach,frequency,clicks,ctr,cpc,cpm,actions,action_values',
        limit: 200,
      },
    }).catch(() => ({ data: [] })),
  ]);

  const insightsById = new Map((insightsRes?.data || []).map((row) => [row.adset_id, row]));

  const adSets = (res?.data || []).map((s) => ({
    id: s.id,
    name: s.name,
    campaignId: s.campaign_id,
    status: s.status,
    effectiveStatus: s.effective_status,
    dailyBudget: s.daily_budget ? Number(s.daily_budget) / 100 : null,
    lifetimeBudget: s.lifetime_budget ? Number(s.lifetime_budget) / 100 : null,
    optimizationGoal: s.optimization_goal || '',
    billingEvent: s.billing_event || '',
    insights: formatInsightRow(insightsById.get(s.id) || {}),
  }));

  setCached(cacheKey, adSets);
  return adSets;
}

export async function listMetaAds({ campaignId = '', adSetId = '', datePreset = 'last_7d', since = '', until = '' } = {}) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const range = buildDateRangeQuery(datePreset, since, until);
  const target = adSetId
    ? `/${adSetId}/ads`
    : campaignId
      ? `/${campaignId}/ads`
      : `/${config.adAccountId}/ads`;
  const insightsTarget = adSetId
    ? `/${adSetId}/insights`
    : campaignId
      ? `/${campaignId}/insights`
      : `/${config.adAccountId}/insights`;
  const cacheKey = `ads:${target}:${range.presetKey}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const { presetKey: _omit, ...graphDateParams } = range;
  const [res, insightsRes] = await Promise.all([
    graphRequest(target, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        fields: 'id,name,adset_id,campaign_id,status,effective_status,creative{id,name,title,body,thumbnail_url,image_url,call_to_action_type,object_story_spec,effective_object_story_id}',
        limit: 100,
      },
    }),
    graphRequest(insightsTarget, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        ...graphDateParams,
        level: 'ad',
        fields: 'ad_id,spend,impressions,reach,frequency,clicks,ctr,cpc,cpm,actions,action_values',
        limit: 200,
      },
    }).catch(() => ({ data: [] })),
  ]);

  const insightsById = new Map((insightsRes?.data || []).map((row) => [row.ad_id, row]));

  const ads = (res?.data || []).map((a) => {
    const linkData = a.creative?.object_story_spec?.link_data || {};
    return {
      id: a.id,
      name: a.name,
      adSetId: a.adset_id,
      campaignId: a.campaign_id,
      status: a.status,
      effectiveStatus: a.effective_status,
      thumbnailUrl: a.creative?.thumbnail_url || a.creative?.image_url || linkData.picture || '',
      creativeId: a.creative?.id || '',
      headline: a.creative?.title || linkData.name || '',
      primaryText: a.creative?.body || linkData.message || '',
      destinationUrl: linkData.link || '',
      callToAction: a.creative?.call_to_action_type || linkData.call_to_action?.type || '',
      insights: formatInsightRow(insightsById.get(a.id) || {}),
    };
  });

  setCached(cacheKey, ads);
  return ads;
}

export async function updateMetaEntityStatus(entityId, status) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const normalizedStatus = String(status || '').toUpperCase();
  if (!['ACTIVE', 'PAUSED'].includes(normalizedStatus)) {
    throw new ApiError(400, 'Status must be ACTIVE or PAUSED');
  }

  const res = await graphRequest(`/${entityId}`, {
    method: 'POST',
    token: config.accessToken,
    apiVersion: config.apiVersion,
    body: { status: normalizedStatus },
  });

  clearMetaAdsCache();
  return res;
}

export async function updateMetaEntityBudget(entityId, { dailyBudget, lifetimeBudget } = {}) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const body = {};
  if (dailyBudget !== undefined && dailyBudget !== null && dailyBudget !== '') {
    const num = Number(dailyBudget);
    if (!Number.isFinite(num) || num <= 0) throw new ApiError(400, 'Daily budget must be positive');
    body.daily_budget = Math.round(num * 100);
  }
  if (lifetimeBudget !== undefined && lifetimeBudget !== null && lifetimeBudget !== '') {
    const num = Number(lifetimeBudget);
    if (!Number.isFinite(num) || num <= 0) throw new ApiError(400, 'Lifetime budget must be positive');
    body.lifetime_budget = Math.round(num * 100);
  }

  if (Object.keys(body).length === 0) {
    throw new ApiError(400, 'Provide dailyBudget or lifetimeBudget');
  }

  const res = await graphRequest(`/${entityId}`, {
    method: 'POST',
    token: config.accessToken,
    apiVersion: config.apiVersion,
    body,
  });

  clearMetaAdsCache();
  return res;
}

export async function getMetaEntityDetails(entityId, { entityType = 'campaigns', datePreset = 'last_7d', since = '', until = '' } = {}) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const range = buildDateRangeQuery(datePreset, since, until);
  const { presetKey: _omit, ...graphDateParams } = range;

  let fields = 'id,name,status,effective_status,created_time,updated_time';
  if (entityType === 'campaigns') {
    fields =
      'id,name,status,effective_status,objective,buying_type,bid_strategy,daily_budget,lifetime_budget,budget_remaining,start_time,stop_time,created_time,updated_time';
  } else if (entityType === 'adsets') {
    fields =
      'id,name,campaign_id,status,effective_status,daily_budget,lifetime_budget,budget_remaining,optimization_goal,billing_event,bid_strategy,start_time,end_time,targeting,created_time,updated_time';
  } else if (entityType === 'ads') {
    fields =
      'id,name,adset_id,campaign_id,status,effective_status,preview_shareable_link,created_time,updated_time,creative{id,name,title,body,thumbnail_url,image_url,call_to_action_type,url_tags,object_story_spec,effective_object_story_id}';
  }

  const [entity, insightsRes, dailyRes] = await Promise.all([
    graphRequest(`/${entityId}`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: { fields },
    }),
    graphRequest(`/${entityId}/insights`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        ...graphDateParams,
        fields: 'spend,impressions,reach,frequency,clicks,ctr,cpc,cpm,actions,action_values',
      },
    }).catch(() => ({ data: [] })),
    graphRequest(`/${entityId}/insights`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        ...graphDateParams,
        time_increment: 1,
        fields: 'spend,impressions,reach,clicks,ctr,cpc,actions,action_values',
        limit: 30,
      },
    }).catch(() => ({ data: [] })),
  ]);

  const linkData = entity.creative?.object_story_spec?.link_data || {};
  const videoData = entity.creative?.object_story_spec?.video_data || {};

  return {
    entityType,
    id: entity.id,
    name: entity.name || '',
    status: entity.status || '',
    effectiveStatus: entity.effective_status || '',
    objective: entity.objective || '',
    buyingType: entity.buying_type || '',
    bidStrategy: entity.bid_strategy || '',
    optimizationGoal: entity.optimization_goal || '',
    billingEvent: entity.billing_event || '',
    campaignId: entity.campaign_id || '',
    adSetId: entity.adset_id || '',
    dailyBudget: entity.daily_budget ? Number(entity.daily_budget) / 100 : null,
    lifetimeBudget: entity.lifetime_budget ? Number(entity.lifetime_budget) / 100 : null,
    budgetRemaining: entity.budget_remaining ? Number(entity.budget_remaining) / 100 : null,
    startTime: entity.start_time || '',
    stopTime: entity.stop_time || entity.end_time || '',
    createdTime: entity.created_time || '',
    targeting: entity.targeting
      ? {
          countries: entity.targeting.geo_locations?.countries || [],
          ageMin: entity.targeting.age_min || 18,
          ageMax: entity.targeting.age_max || 65,
          genders: entity.targeting.genders || [],
          publisherPlatforms: entity.targeting.publisher_platforms || [],
        }
      : null,
    creative: entity.creative
      ? {
          id: entity.creative.id || '',
          isVideo: Boolean(videoData.video_id),
          thumbnailUrl:
            entity.creative.thumbnail_url ||
            entity.creative.image_url ||
            linkData.picture ||
            videoData.image_url ||
            '',
          headline: entity.creative.title || linkData.name || videoData.title || '',
          description: linkData.description || videoData.link_description || '',
          primaryText: entity.creative.body || linkData.message || videoData.message || '',
          destinationUrl: linkData.link || videoData.call_to_action?.value?.link || '',
          callToAction:
            entity.creative.call_to_action_type ||
            linkData.call_to_action?.type ||
            videoData.call_to_action?.type ||
            '',
          urlTags: entity.creative.url_tags || '',
          previewUrl: entity.preview_shareable_link || '',
        }
      : null,
    insights: formatInsightRow(insightsRes?.data?.[0] || {}),
    daily: (dailyRes?.data || []).map(formatInsightRow),
  };
}

export async function updateMetaEntity(entityId, payload = {}) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const {
    entityType = 'campaigns',
    name,
    status,
    dailyBudget,
    lifetimeBudget,
    bidStrategy,
    optimizationGoal,
    startTime,
    stopTime,
    countries,
    ageMin,
    ageMax,
    genders,
    publisherPlatforms,
    headline,
    description,
    primaryText,
    destinationUrl,
    callToAction,
    imageUrl,
    urlTags,
  } = payload;

  const body = {};
  if (typeof name === 'string' && name.trim()) {
    body.name = name.trim();
  }
  if (status && ['ACTIVE', 'PAUSED'].includes(String(status).toUpperCase())) {
    body.status = String(status).toUpperCase();
  }
  if (dailyBudget !== undefined && dailyBudget !== null && dailyBudget !== '') {
    const num = Number(dailyBudget);
    if (!Number.isFinite(num) || num <= 0) throw new ApiError(400, 'Daily budget must be positive');
    body.daily_budget = Math.round(num * 100);
  }
  if (lifetimeBudget !== undefined && lifetimeBudget !== null && lifetimeBudget !== '') {
    const num = Number(lifetimeBudget);
    if (!Number.isFinite(num) || num <= 0) {
      throw new ApiError(400, 'Lifetime budget must be positive');
    }
    body.lifetime_budget = Math.round(num * 100);
  }
  if (entityType === 'campaigns' && bidStrategy) {
    body.bid_strategy = String(bidStrategy).trim();
  }
  if (entityType === 'adsets' && optimizationGoal) {
    body.optimization_goal = String(optimizationGoal).trim();
  }
  if ((entityType === 'campaigns' || entityType === 'adsets') && startTime) {
    body.start_time = new Date(startTime).toISOString();
  }
  if (entityType === 'campaigns' && stopTime) {
    body.stop_time = new Date(stopTime).toISOString();
  }
  if (entityType === 'adsets' && stopTime) {
    body.end_time = new Date(stopTime).toISOString();
  }

  if (
    entityType === 'adsets' &&
    (countries || ageMin || ageMax || genders !== undefined || publisherPlatforms !== undefined)
  ) {
    // Merge with existing AdSet targeting so Interests / Custom Audiences are preserved
    const existingAdSet = await graphRequest(`/${entityId}`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: { fields: 'id,targeting' },
    });
    const targeting = { ...(existingAdSet.targeting || {}) };

    if (Array.isArray(countries) && countries.length > 0) {
      targeting.geo_locations = {
        ...(targeting.geo_locations || {}),
        countries: countries.map((c) => String(c).trim().toUpperCase()).filter(Boolean),
      };
    }
    if (ageMin) targeting.age_min = Math.max(13, Math.min(65, Number(ageMin)));
    if (ageMax) targeting.age_max = Math.max(18, Math.min(65, Number(ageMax)));
    if (Array.isArray(genders)) {
      if (genders.length > 0) targeting.genders = genders.map(Number);
      else delete targeting.genders;
    }
    if (Array.isArray(publisherPlatforms)) {
      if (publisherPlatforms.length > 0) {
        targeting.publisher_platforms = publisherPlatforms;
      } else {
        delete targeting.publisher_platforms;
      }
    }
    body.targeting = targeting;
  }

  // Meta AdCreatives are immutable; editing creative fields or UTM tags creates a new AdCreative and attaches it to the Ad.
  const hasCreativeChanges =
    entityType === 'ads' &&
    [headline, description, primaryText, destinationUrl, callToAction, imageUrl, urlTags].some(
      (v) => v !== undefined
    );

  if (hasCreativeChanges) {
    const existingAd = await graphRequest(`/${entityId}`, {
      token: config.accessToken,
      apiVersion: config.apiVersion,
      params: {
        fields: 'id,name,creative{id,name,title,body,thumbnail_url,image_url,call_to_action_type,url_tags,object_story_spec}',
      },
    });
    const prevCreative = existingAd.creative || {};
    const prevSpec = prevCreative.object_story_spec || {};
    const pageId = prevSpec.page_id || config.pageId;

    if (!pageId) {
      throw new ApiError(
        400,
        'Facebook Page ID is required to update Ad creative (set Page ID in Connection settings).'
      );
    }

    const creativePayload = {
      name: `${(name || existingAd.name || 'Ad').trim()} Creative`,
      url_tags: urlTags !== undefined ? String(urlTags).trim() : prevCreative.url_tags || undefined,
    };

    if (prevSpec.video_data?.video_id) {
      const prevVideo = prevSpec.video_data;
      const nextUrl = (
        destinationUrl ??
        prevVideo.call_to_action?.value?.link ??
        ''
      ).trim();
      const nextCtaType = (
        callToAction ??
        prevVideo.call_to_action?.type ??
        prevCreative.call_to_action_type ??
        'SHOP_NOW'
      ).trim();
      const nextVideoData = {
        ...prevVideo,
        title: headline !== undefined ? headline.trim() : prevVideo.title || prevCreative.title || '',
        message:
          primaryText !== undefined ? primaryText.trim() : prevVideo.message || prevCreative.body || '',
        ...(description !== undefined ? { link_description: description.trim() } : {}),
        ...(imageUrl !== undefined && imageUrl.trim() ? { image_url: imageUrl.trim() } : {}),
        ...(nextUrl
          ? { call_to_action: { type: nextCtaType, value: { link: nextUrl } } }
          : {}),
      };
      creativePayload.object_story_spec = {
        page_id: pageId,
        video_data: nextVideoData,
      };
    } else {
      const prevLink = prevSpec.link_data || {};
      const nextLinkUrl = (destinationUrl ?? prevLink.link ?? '').trim();
      if (!nextLinkUrl) {
        throw new ApiError(
          400,
          'Destination URL is required to update this Ad creative.'
        );
      }

      const nextCtaType = (
        callToAction ??
        prevCreative.call_to_action_type ??
        prevLink.call_to_action?.type ??
        'SHOP_NOW'
      ).trim();
      const nextLinkData = {
        ...prevLink,
        link: nextLinkUrl,
        name: headline !== undefined ? headline.trim() : prevLink.name || prevCreative.title || '',
        message:
          primaryText !== undefined ? primaryText.trim() : prevLink.message || prevCreative.body || '',
        call_to_action: {
          type: nextCtaType,
          value: { link: nextLinkUrl },
        },
      };
      if (description !== undefined) {
        nextLinkData.description = description.trim();
      }
      if (imageUrl !== undefined && imageUrl.trim()) {
        nextLinkData.picture = imageUrl.trim();
      }

      creativePayload.object_story_spec = {
        page_id: pageId,
        link_data: nextLinkData,
      };
    }

    const newCreative = await graphRequest(`/${config.adAccountId}/adcreatives`, {
      method: 'POST',
      token: config.accessToken,
      apiVersion: config.apiVersion,
      body: creativePayload,
    });

    body.creative = { creative_id: newCreative.id };
  }

  if (Object.keys(body).length === 0) {
    throw new ApiError(400, 'No editable fields provided');
  }

  const res = await graphRequest(`/${entityId}`, {
    method: 'POST',
    token: config.accessToken,
    apiVersion: config.apiVersion,
    body,
  });

  clearMetaAdsCache();
  return res;
}

export async function createQuickMetaCampaign(payload = {}) {
  const config = await getOrCreateMetaAdsConfig();
  requireConfiguredAccount(config);

  const {
    name,
    objective = 'OUTCOME_TRAFFIC',
    status = 'PAUSED',
    dailyBudget = 5,
    adSetName,
    countryCodes = ['BD'],
    ageMin = 18,
    ageMax = 55,
    pageId = config.pageId,
    headline,
    primaryText,
    destinationUrl,
    imageUrl,
    callToAction = 'SHOP_NOW',
  } = payload;

  if (!name?.trim()) throw new ApiError(400, 'Campaign name is required');
  if (!destinationUrl?.trim()) throw new ApiError(400, 'Destination URL is required');
  if (!pageId?.trim()) {
    throw new ApiError(400, 'Facebook Page ID is required (configure it in Meta Ads Connection).');
  }

  const safeStatus = ['ACTIVE', 'PAUSED'].includes(String(status).toUpperCase())
    ? String(status).toUpperCase()
    : 'PAUSED';
  const budgetMinor = Math.max(100, Math.round(Number(dailyBudget || 5) * 100));

  // 1. Create Campaign
  const campaign = await graphRequest(`/${config.adAccountId}/campaigns`, {
    method: 'POST',
    token: config.accessToken,
    apiVersion: config.apiVersion,
    body: {
      name: name.trim(),
      objective,
      status: safeStatus,
      special_ad_categories: [],
    },
  });

  const optimizationGoal =
    objective === 'OUTCOME_SALES' && config.pixelId ? 'OFFSITE_CONVERSIONS' : 'LINK_CLICKS';

  const adSetBody = {
    name: (adSetName || `${name.trim()} - AdSet`).trim(),
    campaign_id: campaign.id,
    daily_budget: budgetMinor,
    billing_event: 'IMPRESSIONS',
    optimization_goal: optimizationGoal,
    bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
    targeting: {
      geo_locations: { countries: countryCodes.length ? countryCodes : ['BD'] },
      age_min: Number(ageMin) || 18,
      age_max: Number(ageMax) || 55,
    },
    status: safeStatus,
  };

  if (optimizationGoal === 'OFFSITE_CONVERSIONS' && config.pixelId) {
    adSetBody.promoted_object = {
      pixel_id: config.pixelId,
      custom_event_type: 'PURCHASE',
    };
  }

  // 2. Create AdSet
  const adSet = await graphRequest(`/${config.adAccountId}/adsets`, {
    method: 'POST',
    token: config.accessToken,
    apiVersion: config.apiVersion,
    body: adSetBody,
  });

  // 3. Create AdCreative
  const linkData = {
    link: destinationUrl.trim(),
    message: (primaryText || name.trim()).trim(),
    name: (headline || name.trim()).trim(),
    call_to_action: {
      type: callToAction || 'SHOP_NOW',
      value: { link: destinationUrl.trim() },
    },
  };
  if (imageUrl?.trim()) {
    linkData.picture = imageUrl.trim();
  }

  const creative = await graphRequest(`/${config.adAccountId}/adcreatives`, {
    method: 'POST',
    token: config.accessToken,
    apiVersion: config.apiVersion,
    body: {
      name: `${name.trim()} Creative`,
      object_story_spec: {
        page_id: pageId.trim(),
        link_data: linkData,
      },
    },
  });

  // 4. Create Ad
  const ad = await graphRequest(`/${config.adAccountId}/ads`, {
    method: 'POST',
    token: config.accessToken,
    apiVersion: config.apiVersion,
    body: {
      name: `${name.trim()} Ad`,
      adset_id: adSet.id,
      creative: { creative_id: creative.id },
      status: safeStatus,
    },
  });

  clearMetaAdsCache();
  return {
    campaignId: campaign.id,
    adSetId: adSet.id,
    creativeId: creative.id,
    adId: ad.id,
  };
}
