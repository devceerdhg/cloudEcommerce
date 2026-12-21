import crypto from 'crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { getRedis } from '../config/redis.js';
import { WebStatBucket } from '../models/webStatBucket.model.js';

const FLUSH_INTERVAL_MS = 15_000;
const MAX_MAP_KEYS = 40;
const MAX_RECENT_EVENTS = 60;
const LIVE_WINDOW_MS = 5 * 60 * 1000;
const MAX_LIVE_VISITORS = 500;
const REDIS_LIVE_KEY = 'webstats:live_visitors';

// In-memory minute buffers waiting to be flushed to MongoDB
const pendingBuckets = new Map();
// Visitor dedup set rotated every hour
let visitorHourKey = '';
const seenVisitors = new Set();
// Rolling ring buffer of recent notable events (4xx/5xx/slow)
const recentEvents = [];
// In-memory fallback map for active live visitors (last 5 minutes)
const liveVisitorsLocal = new Map();

function extractPagePath(url = '', referer = '', host = '') {
  // Prefer same-origin referer pathname so API calls map to the real page the visitor is viewing
  if (referer) {
    try {
      const r = new URL(referer);
      if (!host || r.host === host) {
        const rp = r.pathname || '/';
        if (!rp.startsWith('/admin') && !rp.startsWith('/api/')) {
          return rp.slice(0, 64);
        }
      }
    } catch {
      // ignore malformed referer
    }
  }
  return normalizePath(url);
}

function trackLiveVisitor({ ip, userAgent, country, device, browser, url, referer, host, now }) {
  if (device === 'Bot') return;
  const rawUrl = String(url || '');
  if (
    rawUrl.startsWith('/api/v1/admin') ||
    rawUrl.startsWith('/api/v1/orders/admin') ||
    rawUrl.startsWith('/api/v1/inbox') ||
    rawUrl.startsWith('/api/v1/meta-ads') ||
    rawUrl.startsWith('/api/v1/hr') ||
    rawUrl.startsWith('/api/v1/finance') ||
    rawUrl.startsWith('/api/v1/purchases') ||
    rawUrl.startsWith('/api/v1/staff') ||
    rawUrl.startsWith('/api/v1/health')
  ) {
    return;
  }
  if (referer) {
    try {
      if (new URL(referer).pathname.startsWith('/admin')) return;
    } catch {
      // ignore
    }
  }

  const key = crypto
    .createHash('sha1')
    .update(`live:${ip}:${userAgent.slice(0, 80)}`)
    .digest('hex')
    .slice(0, 10);
  const label = `V-${key.slice(0, 4).toUpperCase()}`;
  const currentPath = extractPagePath(rawUrl, referer, host);
  const refHost = parseReferrer(referer, host) || 'Direct';

  const prev = liveVisitorsLocal.get(key);
  const entry = {
    id: label,
    currentPath,
    country: country || 'LOCAL',
    device,
    browser,
    referrer: prev?.referrer && prev.referrer !== 'Direct' ? prev.referrer : refHost,
    hits: (prev?.hits || 0) + 1,
    firstSeenAt: prev?.firstSeenAt || now,
    lastSeenAt: now,
  };

  liveVisitorsLocal.set(key, entry);
  if (liveVisitorsLocal.size > MAX_LIVE_VISITORS) {
    const cutoff = now - LIVE_WINDOW_MS;
    for (const [k, v] of liveVisitorsLocal.entries()) {
      if (v.lastSeenAt < cutoff) liveVisitorsLocal.delete(k);
    }
    if (liveVisitorsLocal.size > MAX_LIVE_VISITORS) {
      const oldestKey = liveVisitorsLocal.keys().next().value;
      if (oldestKey) liveVisitorsLocal.delete(oldestKey);
    }
  }

  // Share across cluster workers when Redis is available (fire-and-forget)
  const redis = getRedis();
  if (redis) {
    redis.hset(REDIS_LIVE_KEY, key, JSON.stringify(entry)).catch(() => {});
    redis.expire(REDIS_LIVE_KEY, 600).catch(() => {});
  }
}

async function getLiveVisitorsSnapshot(now = Date.now()) {
  const cutoff = now - LIVE_WINDOW_MS;
  const merged = new Map();

  for (const [k, v] of liveVisitorsLocal.entries()) {
    if (v.lastSeenAt >= cutoff) merged.set(k, v);
    else liveVisitorsLocal.delete(k);
  }

  const redis = getRedis();
  if (redis) {
    try {
      const all = await redis.hgetall(REDIS_LIVE_KEY);
      const staleKeys = [];
      for (const [k, raw] of Object.entries(all || {})) {
        try {
          const parsed = JSON.parse(raw);
          if (!parsed?.lastSeenAt || parsed.lastSeenAt < cutoff) {
            staleKeys.push(k);
            continue;
          }
          const existing = merged.get(k);
          if (!existing || parsed.lastSeenAt > existing.lastSeenAt) {
            merged.set(k, parsed);
          }
        } catch {
          staleKeys.push(k);
        }
      }
      if (staleKeys.length > 0) {
        redis.hdel(REDIS_LIVE_KEY, ...staleKeys).catch(() => {});
      }
    } catch {
      // fallback to local map silently
    }
  }

  const active = [...merged.values()].sort((a, b) => b.lastSeenAt - a.lastSeenAt);
  const active1m = active.filter((v) => now - v.lastSeenAt <= 60_000).length;
  const devices = {};
  const countries = {};
  const pages = {};

  for (const v of active) {
    devices[v.device || 'Unknown'] = (devices[v.device || 'Unknown'] || 0) + 1;
    countries[v.country || 'LOCAL'] = (countries[v.country || 'LOCAL'] || 0) + 1;
    pages[v.currentPath || '/'] = (pages[v.currentPath || '/'] || 0) + 1;
  }

  return {
    activeNow: active.length,
    active1m,
    windowMinutes: 5,
    devices: topList(devices, 6, false),
    countries: topList(countries, 8, false),
    topPages: topList(pages, 8, false),
    sessions: active.slice(0, 25).map((v) => ({
      id: v.id,
      currentPath: v.currentPath,
      country: v.country,
      device: v.device,
      browser: v.browser,
      referrer: v.referrer,
      hits: v.hits,
      secondsAgo: Math.max(0, Math.round((now - v.lastSeenAt) / 1000)),
      lastSeenAt: new Date(v.lastSeenAt).toISOString(),
    })),
  };
}

let flushTimer = null;
let flushing = false;

function sanitizeKey(raw, maxLen = 64) {
  const s = String(raw || 'unknown')
    .replace(/\$/g, '')
    .replace(/\./g, '_')
    .trim();
  return (s || 'unknown').slice(0, maxLen);
}

function normalizePath(rawUrl = '') {
  const clean = String(rawUrl || '/').split('?')[0];
  // Collapse Mongo ObjectIds and long numeric/slug IDs so cardinality stays low
  const collapsed = clean
    .replace(/\/[a-f0-9]{24}(?=\/|$)/gi, '/:id')
    .replace(/\/\d{4,}(?=\/|$)/g, '/:num');
  return collapsed.slice(0, 60) || '/';
}

function parseDevice(ua = '') {
  const s = String(ua || '').toLowerCase();
  if (!s) return 'Unknown';
  if (/bot|crawl|spider|slurp|curl|wget|python|postman|monitor|health|uptime/.test(s)) return 'Bot';
  if (/ipad|tablet|playbook|silk/.test(s)) return 'Tablet';
  if (/mobile|iphone|ipod|android.*mobile|windows phone|blackberry/.test(s)) return 'Mobile';
  return 'Desktop';
}

function parseBrowser(ua = '') {
  const s = String(ua || '');
  if (!s) return 'Other';
  if (/Edg\//i.test(s)) return 'Edge';
  if (/OPR\/|Opera/i.test(s)) return 'Opera';
  if (/SamsungBrowser/i.test(s)) return 'Samsung';
  if (/Chrome\/|CriOS/i.test(s)) return 'Chrome';
  if (/Firefox\/|FxiOS/i.test(s)) return 'Firefox';
  if (/Safari\//i.test(s)) return 'Safari';
  if (/curl|wget|python|postman/i.test(s)) return 'CLI';
  return 'Other';
}

function parseReferrer(ref = '', host = '') {
  if (!ref) return '';
  try {
    const u = new URL(ref);
    if (host && u.host === host) return '';
    return u.hostname.replace(/^www\./i, '').slice(0, 48);
  } catch {
    return '';
  }
}

function getMinuteKey(ts = Date.now()) {
  const d = new Date(ts);
  d.setUTCSeconds(0, 0);
  return d.getTime();
}

function getOrCreatePending(minuteTs) {
  let b = pendingBuckets.get(minuteTs);
  if (!b) {
    b = {
      requests: 0,
      bytes: 0,
      visits: 0,
      cacheHits: 0,
      cacheMisses: 0,
      status2xx: 0,
      status3xx: 0,
      status4xx: 0,
      status5xx: 0,
      status401: 0,
      status403: 0,
      status404: 0,
      status429: 0,
      latencySum: 0,
      latencyCount: 0,
      latencyMax: 0,
      slowCount: 0,
      methods: Object.create(null),
      devices: Object.create(null),
      browsers: Object.create(null),
      countries: Object.create(null),
      cfPops: Object.create(null),
      paths: Object.create(null),
      errorPaths: Object.create(null),
      referrers: Object.create(null),
      pathLatencySum: Object.create(null),
      pathLatencyCount: Object.create(null),
      deviceBytes: Object.create(null),
      countryBytes: Object.create(null),
      methodBytes: Object.create(null),
      statusBytes: Object.create(null),
    };
    pendingBuckets.set(minuteTs, b);
  }
  return b;
}

function bumpMap(obj, key, delta = 1) {
  const k = sanitizeKey(key);
  if (obj[k] !== undefined) {
    obj[k] += delta;
  } else if (Object.keys(obj).length < MAX_MAP_KEYS) {
    obj[k] = delta;
  }
}

export function recordCacheEvent(isHit) {
  if (env.nodeEnv === 'test') return;
  const b = getOrCreatePending(getMinuteKey());
  if (isHit) b.cacheHits += 1;
  else b.cacheMisses += 1;
}

export function recordRequestStat({
  method = 'GET',
  url = '/',
  statusCode = 200,
  durationMs = 0,
  bytes = 0,
  ip = '',
  userAgent = '',
  country = '',
  cfRay = '',
  referer = '',
  host = '',
  cacheControl = '',
}) {
  if (env.nodeEnv === 'test') return;
  // Avoid polluting telemetry with internal health checks or polling this stats endpoint itself
  if (url.startsWith('/api/v1/health') || url.startsWith('/api/v1/admin/web-stats')) return;

  const now = Date.now();
  const minuteTs = getMinuteKey(now);
  const b = getOrCreatePending(minuteTs);

  const safeBytes = Math.max(0, Number(bytes) || 0);
  const safeMs = Math.max(0, Number(durationMs) || 0);
  const pathKey = normalizePath(url);
  const methodKey = String(method || 'GET').toUpperCase();
  const device = parseDevice(userAgent);
  const browser = parseBrowser(userAgent);
  const countryKey = (String(country || '').toUpperCase().slice(0, 2)) || 'LOCAL';
  const cfPop = cfRay && cfRay.includes('-') ? cfRay.split('-').pop().toUpperCase().slice(0, 5) : '';
  const statusGroup =
    statusCode >= 500
      ? '5xx'
      : statusCode >= 400
        ? '4xx'
        : statusCode >= 300
          ? '3xx'
          : '2xx';

  b.requests += 1;
  b.bytes += safeBytes;
  b.latencySum += safeMs;
  b.latencyCount += 1;
  if (safeMs > b.latencyMax) b.latencyMax = Math.round(safeMs);
  if (safeMs >= 500) b.slowCount += 1;

  if (statusCode === 304) b.cacheHits += 1;
  if (statusGroup === '2xx') b.status2xx += 1;
  else if (statusGroup === '3xx') b.status3xx += 1;
  else if (statusGroup === '4xx') b.status4xx += 1;
  else if (statusGroup === '5xx') b.status5xx += 1;

  if (statusCode === 401) b.status401 += 1;
  if (statusCode === 403) b.status403 += 1;
  if (statusCode === 404) b.status404 += 1;
  if (statusCode === 429) b.status429 += 1;

  // Hourly deduplicated visit estimate
  const hourKey = new Date(now).toISOString().slice(0, 13);
  if (hourKey !== visitorHourKey) {
    visitorHourKey = hourKey;
    seenVisitors.clear();
  }
  if (seenVisitors.size < 50_000) {
    const vHash = crypto
      .createHash('sha1')
      .update(`${hourKey}:${ip}:${userAgent.slice(0, 64)}`)
      .digest('base64')
      .slice(0, 12);
    if (!seenVisitors.has(vHash)) {
      seenVisitors.add(vHash);
      b.visits += 1;
    }
  }

  bumpMap(b.methods, methodKey, 1);
  bumpMap(b.devices, device, 1);
  bumpMap(b.browsers, browser, 1);
  bumpMap(b.countries, countryKey, 1);
  if (cfPop) bumpMap(b.cfPops, cfPop, 1);
  bumpMap(b.paths, pathKey, 1);
  bumpMap(b.pathLatencySum, pathKey, Math.round(safeMs));
  bumpMap(b.pathLatencyCount, pathKey, 1);
  bumpMap(b.deviceBytes, device, safeBytes);
  bumpMap(b.countryBytes, countryKey, safeBytes);
  bumpMap(b.methodBytes, methodKey, safeBytes);
  bumpMap(b.statusBytes, statusGroup, safeBytes);

  if (statusCode >= 400) {
    bumpMap(b.errorPaths, `${statusCode} ${pathKey}`, 1);
  }

  const refHost = parseReferrer(referer, host);
  if (refHost) bumpMap(b.referrers, refHost, 1);

  trackLiveVisitor({
    ip,
    userAgent,
    country: countryKey,
    device,
    browser,
    url,
    referer,
    host,
    now,
  });

  if (statusCode >= 400 || safeMs >= 500) {
    recentEvents.unshift({
      ts: new Date(now).toISOString(),
      method: methodKey,
      path: pathKey,
      statusCode,
      durationMs: Math.round(safeMs),
      bytes: safeBytes,
      country: countryKey,
      device,
      cfPop: cfPop || '-',
      cacheable: /public/i.test(String(cacheControl || '')),
    });
    if (recentEvents.length > MAX_RECENT_EVENTS) recentEvents.length = MAX_RECENT_EVENTS;
  }
}

export async function flushWebStats() {
  if (flushing || pendingBuckets.size === 0) return;
  if (mongoose.connection.readyState !== 1) return;

  flushing = true;
  const snapshot = new Map(pendingBuckets);
  pendingBuckets.clear();

  try {
    const ops = [];
    for (const [minuteTs, b] of snapshot.entries()) {
      const inc = {
        requests: b.requests,
        bytes: b.bytes,
        visits: b.visits,
        cacheHits: b.cacheHits,
        cacheMisses: b.cacheMisses,
        status2xx: b.status2xx,
        status3xx: b.status3xx,
        status4xx: b.status4xx,
        status5xx: b.status5xx,
        status401: b.status401,
        status403: b.status403,
        status404: b.status404,
        status429: b.status429,
        latencySum: Math.round(b.latencySum),
        latencyCount: b.latencyCount,
        slowCount: b.slowCount,
      };

      const addMap = (prefix, mapObj) => {
        for (const [k, v] of Object.entries(mapObj)) {
          if (v > 0) inc[`${prefix}.${k}`] = v;
        }
      };

      addMap('methods', b.methods);
      addMap('devices', b.devices);
      addMap('browsers', b.browsers);
      addMap('countries', b.countries);
      addMap('cfPops', b.cfPops);
      addMap('paths', b.paths);
      addMap('errorPaths', b.errorPaths);
      addMap('referrers', b.referrers);
      addMap('pathLatencySum', b.pathLatencySum);
      addMap('pathLatencyCount', b.pathLatencyCount);
      addMap('deviceBytes', b.deviceBytes);
      addMap('countryBytes', b.countryBytes);
      addMap('methodBytes', b.methodBytes);
      addMap('statusBytes', b.statusBytes);

      ops.push({
        updateOne: {
          filter: { bucket: new Date(minuteTs) },
          update: {
            $inc: inc,
            $max: { latencyMax: b.latencyMax },
          },
          upsert: true,
        },
      });
    }

    if (ops.length > 0) {
      await WebStatBucket.bulkWrite(ops, { ordered: false });
    }
  } catch {
    // Non-fatal: never crash server on telemetry flush failure
  } finally {
    flushing = false;
  }
}

export function startWebStatsCollector() {
  if (flushTimer || env.nodeEnv === 'test') return;
  flushTimer = setInterval(() => {
    flushWebStats().catch(() => {});
  }, FLUSH_INTERVAL_MS);
  if (typeof flushTimer.unref === 'function') flushTimer.unref();
}

export async function stopWebStatsCollector() {
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }
  await flushWebStats().catch(() => {});
}

function unsanitizeKey(k = '') {
  return String(k).replace(/_/g, '.');
}

function toPlainObj(val) {
  if (!val) return {};
  if (val instanceof Map) return Object.fromEntries(val.entries());
  if (typeof val === 'object') return val;
  return {};
}

function mergeCountMaps(target, src) {
  const plain = toPlainObj(src);
  for (const [k, v] of Object.entries(plain)) {
    const n = Number(v) || 0;
    if (n > 0) target[k] = (target[k] || 0) + n;
  }
}

function topList(mapObj, limit = 10, unsanitize = false) {
  return Object.entries(mapObj)
    .map(([key, value]) => ({
      key: unsanitize ? unsanitizeKey(key) : key,
      value: Number(value) || 0,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

function pctDelta(curr, prev) {
  if (!prev) return curr > 0 ? 100 : 0;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

function parseRange(range = '24h') {
  const now = Date.now();
  if (range === '1h') return { range: '1h', durationMs: 60 * 60 * 1000, stepMs: 2 * 60 * 1000, now };
  if (range === '7d') return { range: '7d', durationMs: 7 * 24 * 60 * 60 * 1000, stepMs: 4 * 60 * 60 * 1000, now };
  if (range === '30d') return { range: '30d', durationMs: 30 * 24 * 60 * 60 * 1000, stepMs: 24 * 60 * 60 * 1000, now };
  return { range: '24h', durationMs: 24 * 60 * 60 * 1000, stepMs: 30 * 60 * 1000, now };
}

function summarizeDocs(docs = []) {
  const s = {
    requests: 0,
    bytes: 0,
    visits: 0,
    cacheHits: 0,
    cacheMisses: 0,
    status2xx: 0,
    status3xx: 0,
    status4xx: 0,
    status5xx: 0,
    status401: 0,
    status403: 0,
    status404: 0,
    status429: 0,
    latencySum: 0,
    latencyCount: 0,
    latencyMax: 0,
    slowCount: 0,
    methods: {},
    devices: {},
    browsers: {},
    countries: {},
    cfPops: {},
    paths: {},
    errorPaths: {},
    referrers: {},
    pathLatencySum: {},
    pathLatencyCount: {},
    deviceBytes: {},
    countryBytes: {},
    methodBytes: {},
    statusBytes: {},
  };

  for (const d of docs) {
    s.requests += Number(d.requests) || 0;
    s.bytes += Number(d.bytes) || 0;
    s.visits += Number(d.visits) || 0;
    s.cacheHits += Number(d.cacheHits) || 0;
    s.cacheMisses += Number(d.cacheMisses) || 0;
    s.status2xx += Number(d.status2xx) || 0;
    s.status3xx += Number(d.status3xx) || 0;
    s.status4xx += Number(d.status4xx) || 0;
    s.status5xx += Number(d.status5xx) || 0;
    s.status401 += Number(d.status401) || 0;
    s.status403 += Number(d.status403) || 0;
    s.status404 += Number(d.status404) || 0;
    s.status429 += Number(d.status429) || 0;
    s.latencySum += Number(d.latencySum) || 0;
    s.latencyCount += Number(d.latencyCount) || 0;
    s.slowCount += Number(d.slowCount) || 0;
    if ((Number(d.latencyMax) || 0) > s.latencyMax) s.latencyMax = Number(d.latencyMax) || 0;

    mergeCountMaps(s.methods, d.methods);
    mergeCountMaps(s.devices, d.devices);
    mergeCountMaps(s.browsers, d.browsers);
    mergeCountMaps(s.countries, d.countries);
    mergeCountMaps(s.cfPops, d.cfPops);
    mergeCountMaps(s.paths, d.paths);
    mergeCountMaps(s.errorPaths, d.errorPaths);
    mergeCountMaps(s.referrers, d.referrers);
    mergeCountMaps(s.pathLatencySum, d.pathLatencySum);
    mergeCountMaps(s.pathLatencyCount, d.pathLatencyCount);
    mergeCountMaps(s.deviceBytes, d.deviceBytes);
    mergeCountMaps(s.countryBytes, d.countryBytes);
    mergeCountMaps(s.methodBytes, d.methodBytes);
    mergeCountMaps(s.statusBytes, d.statusBytes);
  }

  const totalCacheOps = s.cacheHits + s.cacheMisses;
  s.cacheHitRate = totalCacheOps > 0 ? Number(((s.cacheHits / totalCacheOps) * 100).toFixed(2)) : 0;
  s.error5xxRate = s.requests > 0 ? Number(((s.status5xx / s.requests) * 100).toFixed(2)) : 0;
  s.error4xxRate = s.requests > 0 ? Number(((s.status4xx / s.requests) * 100).toFixed(2)) : 0;
  s.avgLatencyMs = s.latencyCount > 0 ? Number((s.latencySum / s.latencyCount).toFixed(1)) : 0;

  return s;
}

function getBucketSliceMetric(doc, filter) {
  let reqs = Number(doc.requests) || 0;
  let bytes = Number(doc.bytes) || 0;
  let visits = Number(doc.visits) || 0;

  if (!filter || (!filter.status && !filter.method && !filter.device && !filter.country && !filter.path)) {
    return { reqs, bytes, visits };
  }

  if (filter.status) {
    const map = toPlainObj(doc.statusBytes);
    const key = `status${filter.status}`;
    reqs = Number(doc[key]) || 0;
    bytes = Number(map[filter.status]) || 0;
    visits = doc.requests ? Math.round((reqs / doc.requests) * visits) : 0;
  } else if (filter.method) {
    const m = toPlainObj(doc.methods);
    const mb = toPlainObj(doc.methodBytes);
    const k = String(filter.method).toUpperCase();
    reqs = Number(m[k]) || 0;
    bytes = Number(mb[k]) || 0;
    visits = doc.requests ? Math.round((reqs / doc.requests) * visits) : 0;
  } else if (filter.device) {
    const d = toPlainObj(doc.devices);
    const db = toPlainObj(doc.deviceBytes);
    reqs = Number(d[filter.device]) || 0;
    bytes = Number(db[filter.device]) || 0;
    visits = doc.requests ? Math.round((reqs / doc.requests) * visits) : 0;
  } else if (filter.country) {
    const c = toPlainObj(doc.countries);
    const cb = toPlainObj(doc.countryBytes);
    const k = String(filter.country).toUpperCase();
    reqs = Number(c[k]) || 0;
    bytes = Number(cb[k]) || 0;
    visits = doc.requests ? Math.round((reqs / doc.requests) * visits) : 0;
  } else if (filter.path) {
    const needle = String(filter.path).toLowerCase();
    const pMap = toPlainObj(doc.paths);
    let matched = 0;
    for (const [pk, pv] of Object.entries(pMap)) {
      if (unsanitizeKey(pk).toLowerCase().includes(needle)) matched += Number(pv) || 0;
    }
    const ratio = doc.requests > 0 ? matched / doc.requests : 0;
    reqs = matched;
    bytes = Math.round(bytes * ratio);
    visits = Math.round(visits * ratio);
  }

  return { reqs, bytes, visits };
}

export async function getWebStatsReport({ range = '24h', groupBy = 'none', filter = {} } = {}) {
  // Flush any latest in-memory data so dashboard is always fresh
  await flushWebStats().catch(() => {});

  const { durationMs, stepMs, now } = parseRange(range);
  const startTs = now - durationMs;
  const prevStartTs = startTs - durationMs;

  const [currDocs, prevDocs, liveVisitors] = await Promise.all([
    WebStatBucket.find({ bucket: { $gte: new Date(startTs), $lte: new Date(now) } })
      .sort({ bucket: 1 })
      .lean(),
    WebStatBucket.find({ bucket: { $gte: new Date(prevStartTs), $lt: new Date(startTs) } }).lean(),
    getLiveVisitorsSnapshot(now),
  ]);

  const curr = summarizeDocs(currDocs);
  const prev = summarizeDocs(prevDocs);

  // Build fixed time-series slots so chart X-axis is continuous
  const slotCount = Math.max(12, Math.min(72, Math.ceil(durationMs / stepMs)));
  const alignedStart = Math.floor(startTs / stepMs) * stepMs;
  const slots = Array.from({ length: slotCount }, (_, i) => {
    const ts = alignedStart + i * stepMs;
    return {
      ts,
      requests: 0,
      bytes: 0,
      visits: 0,
      cacheHits: 0,
      cacheMisses: 0,
      status4xx: 0,
      status5xx: 0,
      latencySum: 0,
      latencyCount: 0,
      groupsReq: {},
      groupsBytes: {},
    };
  });

  const groupKeysSet = new Set();

  for (const doc of currDocs) {
    const docTs = new Date(doc.bucket).getTime();
    const idx = Math.floor((docTs - alignedStart) / stepMs);
    if (idx < 0 || idx >= slots.length) continue;
    const slot = slots[idx];

    const sliced = getBucketSliceMetric(doc, filter);
    slot.requests += sliced.reqs;
    slot.bytes += sliced.bytes;
    slot.visits += sliced.visits;
    slot.cacheHits += Number(doc.cacheHits) || 0;
    slot.cacheMisses += Number(doc.cacheMisses) || 0;
    slot.status4xx += Number(doc.status4xx) || 0;
    slot.status5xx += Number(doc.status5xx) || 0;
    slot.latencySum += Number(doc.latencySum) || 0;
    slot.latencyCount += Number(doc.latencyCount) || 0;

    if (groupBy === 'status') {
      const sb = toPlainObj(doc.statusBytes);
      for (const st of ['2xx', '3xx', '4xx', '5xx']) {
        const val = Number(doc[`status${st}`]) || 0;
        if (val > 0) {
          slot.groupsReq[st] = (slot.groupsReq[st] || 0) + val;
          groupKeysSet.add(st);
        }
        const bv = Number(sb[st]) || 0;
        if (bv > 0) slot.groupsBytes[st] = (slot.groupsBytes[st] || 0) + bv;
      }
    } else if (groupBy === 'method') {
      mergeCountMaps(slot.groupsReq, doc.methods);
      mergeCountMaps(slot.groupsBytes, doc.methodBytes);
      Object.keys(toPlainObj(doc.methods)).forEach((k) => groupKeysSet.add(k));
    } else if (groupBy === 'device') {
      mergeCountMaps(slot.groupsReq, doc.devices);
      mergeCountMaps(slot.groupsBytes, doc.deviceBytes);
      Object.keys(toPlainObj(doc.devices)).forEach((k) => groupKeysSet.add(k));
    } else if (groupBy === 'country') {
      mergeCountMaps(slot.groupsReq, doc.countries);
      mergeCountMaps(slot.groupsBytes, doc.countryBytes);
      Object.keys(toPlainObj(doc.countries)).forEach((k) => groupKeysSet.add(k));
    }
  }

  // Pick top 5 group series by total requests
  let groupSeriesKeys = [];
  if (groupBy !== 'none' && groupKeysSet.size > 0) {
    const totals = {};
    for (const s of slots) {
      for (const [k, v] of Object.entries(s.groupsReq)) {
        totals[k] = (totals[k] || 0) + v;
      }
    }
    groupSeriesKeys = Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k]) => k);
  }

  const series = slots.map((s) => {
    const totalCache = s.cacheHits + s.cacheMisses;
    return {
      ts: new Date(s.ts).toISOString(),
      requests: s.requests,
      bytes: s.bytes,
      visits: s.visits,
      cacheHits: s.cacheHits,
      cacheMisses: s.cacheMisses,
      cacheHitRate: totalCache > 0 ? Number(((s.cacheHits / totalCache) * 100).toFixed(2)) : 0,
      error5xxRate: s.requests > 0 ? Number(((s.status5xx / s.requests) * 100).toFixed(2)) : 0,
      status4xx: s.status4xx,
      status5xx: s.status5xx,
      avgLatencyMs: s.latencyCount > 0 ? Number((s.latencySum / s.latencyCount).toFixed(1)) : 0,
      groupsReq: s.groupsReq,
      groupsBytes: s.groupsBytes,
    };
  });

  // Slowest endpoints list
  const slowestPaths = Object.entries(curr.pathLatencyCount)
    .map(([pk, count]) => {
      const cnt = Number(count) || 0;
      const sum = Number(curr.pathLatencySum[pk]) || 0;
      return {
        path: unsanitizeKey(pk),
        hits: cnt,
        avgMs: cnt > 0 ? Number((sum / cnt).toFixed(1)) : 0,
      };
    })
    .filter((x) => x.hits >= 1)
    .sort((a, b) => b.avgMs - a.avgMs)
    .slice(0, 10);

  return {
    range,
    groupBy,
    groupSeriesKeys,
    generatedAt: new Date(now).toISOString(),
    kpis: {
      totalRequests: curr.requests,
      requestsDelta: pctDelta(curr.requests, prev.requests),
      totalBytes: curr.bytes,
      bytesDelta: pctDelta(curr.bytes, prev.bytes),
      totalVisits: curr.visits,
      visitsDelta: pctDelta(curr.visits, prev.visits),
      cacheHitRate: curr.cacheHitRate,
      cacheHitRateDelta: Number((curr.cacheHitRate - prev.cacheHitRate).toFixed(2)),
      error5xxRate: curr.error5xxRate,
      error5xxRateDelta: pctDelta(curr.error5xxRate, prev.error5xxRate),
      error4xxRate: curr.error4xxRate,
      avgLatencyMs: curr.avgLatencyMs,
      maxLatencyMs: curr.latencyMax,
      slowRequests: curr.slowCount,
      status2xx: curr.status2xx,
      status3xx: curr.status3xx,
      status4xx: curr.status4xx,
      status5xx: curr.status5xx,
      status401: curr.status401,
      status403: curr.status403,
      status404: curr.status404,
      status429: curr.status429,
      cacheHits: curr.cacheHits,
      cacheMisses: curr.cacheMisses,
    },
    series,
    breakdowns: {
      topPaths: topList(curr.paths, 12, true),
      errorPaths: topList(curr.errorPaths, 12, true),
      slowestPaths,
      countries: topList(curr.countries, 10, false),
      cfPops: topList(curr.cfPops, 10, false),
      devices: topList(curr.devices, 8, false),
      browsers: topList(curr.browsers, 8, false),
      methods: topList(curr.methods, 8, false),
      referrers: topList(curr.referrers, 10, true),
      statuses: [
        { key: '2xx OK', value: curr.status2xx },
        { key: '3xx Redirect / 304', value: curr.status3xx },
        { key: '4xx Client Error', value: curr.status4xx },
        { key: '5xx Server Error', value: curr.status5xx },
      ].filter((x) => x.value > 0),
    },
    recentEvents: recentEvents.slice(0, 30),
    liveVisitors,
    dns: {
      edgeActive: Object.keys(curr.cfPops).length > 0 || Object.keys(curr.countries).some((k) => k !== 'LOCAL'),
      pops: topList(curr.cfPops, 10, false),
      countries: topList(curr.countries, 10, false),
    },
    rules: [
      { name: 'API Rate Limiter', scope: '/api/*', action: '400 requests / 15m per IP', status: 'Active' },
      { name: 'Storefront Product Cache', scope: 'GET /api/v1/products*', action: 'max-age=30s, swr=300s', status: 'Active' },
      { name: 'Store Config & Tracking Cache', scope: 'GET /store-config, /tracking/public-config', action: 'max-age=30s, swr=300s', status: 'Active' },
      { name: 'Campaigns Public Cache', scope: 'GET /api/v1/campaigns/(active|slug/*)', action: 'max-age=30s, swr=300s', status: 'Active' },
      { name: 'CMS & Size Chart Cache', scope: 'GET /cms/public/*, /size-charts/for-product', action: 'max-age=60s, swr=300s', status: 'Active' },
      { name: 'Static Asset Immutable Cache', scope: '/assets/*, /uploads/*', action: 'max-age=365d, immutable', status: 'Active' },
      { name: 'Security & Payload Protection', scope: 'All routes', action: 'Security headers & payload cap', status: 'Active' },
      { name: 'Audit Trail Logger', scope: 'Admin/Staff write actions', action: 'Immutable Before→After diff log', status: 'Active' },
    ],
  };
}
