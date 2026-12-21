import dns from 'dns/promises';
import net from 'net';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { sanitizeRawHtmlDocument, sanitizeRawHtmlFragment } from '../utils/htmlSanitizer.js';
import { getOmnichannelConfig } from './omnichannel.service.js';
import { recordAiUsage } from './aiUsage.service.js';
import { renderPageWithBrowser } from './browserRender.service.js';
import {
  SECTION_REFINE_SYSTEM_PROMPT,
  SECTION_SYSTEM_PROMPT,
  assembleSectionedDocument,
  buildSectionFallbackFragment,
  buildSectionRefinePrompt,
  buildSectionUserPrompt,
  extractStyleAndMarkup,
  normalizeOrderLinks,
} from './sectionHtmlCloner.service.js';
import { mirrorExternalImagesInHtml, mirrorImageUrlsBatch } from './imageMirror.service.js';
import {
  BUILDER_SECTION_REFINE_SYSTEM_PROMPT,
  BUILDER_SECTION_SYSTEM_PROMPT,
  assessSectionComplexity,
  buildBuilderSectionRefinePrompt,
  buildBuilderSectionUserPrompt,
  buildDeterministicBuilderSectionFallback,
  buildHybridHtmlBuilderSection,
  collectSnapshotImageUrls,
  extractGoogleFontNames,
  remapSectionSnapshotUrls,
} from './sectionBuilderCloner.service.js';

const rrCursor = { gemini: 0, groq: 0 };

// 90s circuit breaker for overloaded/rate-limited models (per worker)
const modelCooldownUntil = new Map();
const MODEL_COOLDOWN_MS = 90_000;

let jobTtlIndexEnsured = false;

export const ALLOWED_WIDGET_TYPES = new Set([
  'HEADING',
  'ANIMATED_HEADLINE',
  'RICH_TEXT',
  'IMAGE',
  'IMAGE_GALLERY',
  'BUTTON',
  'ICON',
  'ICON_BOX',
  'ICON_LIST',
  'VIDEO',
  'HTML',
  'SPACER',
  'DIVIDER',
  'INNER_ROW',
  'SIDEBAR',
  'OFF_CANVAS',
  'BREADCRUMB',
  'TOC',
  'HERO_SLIDER',
  'CTA',
  'COUNTDOWN',
  'COUNTER',
  'PROGRESS_BAR',
  'FAQ',
  'TABS',
  'TESTIMONIAL',
  'TESTIMONIAL_CAROUSEL',
  'REVIEWS_DISPLAY',
  'PRICING',
  'COMPARISON_TABLE',
  'BEFORE_AFTER',
  'HOTSPOT_IMAGE',
  'MARQUEE',
  'COUPON_BOX',
  'ALERT_NOTICE',
  'CHARTS',
  'SOCIAL_ICONS',
  'SHARE_BUTTONS',
  'FACEBOOK_EMBED',
  'MAP',
  'WHATSAPP_CHAT',
  'STICKY_MOBILE_BAR',
  'FUNNEL_CHECKOUT',
  'PRODUCT_GRID',
  'PRODUCT_CAROUSEL',
  'CATEGORY_GRID',
  'PRODUCT_SPOTLIGHT',
  'PRODUCT_GALLERY',
  'ADD_TO_CART',
  'CART_ICON',
  'QUICK_ORDER',
  'ORDER_TRACKING',
  'POSTS_GRID',
  'SEARCH_BAR',
  'NAV_MENU',
  'LOGIN_BOX',
  'FORM',
  'TRUST_STRIP',
]);

const CURATED_IMAGES = {
  pet: [
    'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=1000&q=80',
  ],
  honey: [
    'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1471943311424-646960669fbc?auto=format&fit=crop&w=1000&q=80',
  ],
  food: [
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1000&q=80',
  ],
  fruit: [
    'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=1000&q=80',
  ],
  jewelry: [
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1000&q=80',
  ],
  fashion: [
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1000&q=80',
  ],
  beauty: [
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
  ],
  perfume: [
    'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1000&q=80',
  ],
  watch: [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1000&q=80',
  ],
  electronics: [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1000&q=80',
  ],
  fitness: [
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80',
  ],
  home: [
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80',
  ],
  book: [
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=1000&q=80',
  ],
  kids: [
    'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=1000&q=80',
  ],
  general: [
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=80',
  ],
};

function makeId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ─────────────────────────── ASYNC JOB STORE (PM2 CLUSTER SAFE) ─────────────────────────── */

async function getJobsCollection() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Database connection is not ready');
  }
  const col = mongoose.connection.db.collection('ai_clone_jobs');
  if (!jobTtlIndexEnsured) {
    jobTtlIndexEnsured = true;
    col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch(() => {});
  }
  return col;
}

async function updateJobProgress(jobId, { progressPct, stage, logLine }) {
  if (!jobId || mongoose.connection.readyState !== 1) return;
  try {
    const col = await getJobsCollection();
    const update = {
      $set: {
        ...(typeof progressPct === 'number' ? { progressPct } : {}),
        ...(stage ? { stage } : {}),
        updatedAt: new Date(),
      },
    };
    if (logLine) {
      update.$push = {
        logs: {
          at: new Date().toISOString(),
          text: String(logLine).slice(0, 240),
        },
      };
    }
    await col.updateOne({ jobId }, update);
  } catch {
    // Non-fatal
  }
}

export async function startAiCloneJob(params) {
  const col = await getJobsCollection();
  const jobId = makeId('aiclone');
  const now = new Date();
  const initialStage =
    params.mode === 'screenshot'
      ? 'Preparing high-resolution screenshot slices...'
      : params.mode === 'html'
      ? 'Parsing HTML containers, styles & palette...'
      : 'Fetching reference URL & page stylesheets...';

  await col.insertOne({
    jobId,
    status: 'RUNNING',
    progressPct: 8,
    stage: initialStage,
    logs: [{ at: now.toISOString(), text: initialStage }],
    result: null,
    error: null,
    statusCode: null,
    createdBy: params.userId ? String(params.userId) : null,
    createdAt: now,
    updatedAt: now,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });

  setImmediate(async () => {
    try {
      const result = await generateFunnelFromReference({
        ...params,
        onProgress: (patch) => updateJobProgress(jobId, patch),
      });
      await col.updateOne(
        { jobId },
        {
          $set: {
            status: 'COMPLETED',
            progressPct: 100,
            stage: `Generated ${result.builderData?.sections?.length || 0} sections via ${result.aiMeta?.model || 'AI'}`,
            result,
            updatedAt: new Date(),
          },
          $push: {
            logs: {
              at: new Date().toISOString(),
              text: `Completed: ${result.builderData?.sections?.length || 0} Visual Builder sections ready.`,
            },
          },
        }
      );
    } catch (err) {
      await col.updateOne(
        { jobId },
        {
          $set: {
            status: 'FAILED',
            stage: 'Generation failed',
            error: err.message || 'AI failed to generate design',
            statusCode: err.statusCode || 500,
            updatedAt: new Date(),
          },
          $push: {
            logs: {
              at: new Date().toISOString(),
              text: `Error: ${err.message || 'Unknown failure'}`,
            },
          },
        }
      );
    }
  });

  return {
    jobId,
    status: 'RUNNING',
    progressPct: 8,
    stage: initialStage,
  };
}

export async function getAiCloneJob(jobId) {
  const col = await getJobsCollection();
  const doc = await col.findOne(
    { jobId: String(jobId || '').trim() },
    { projection: { _id: 0, expiresAt: 0 } }
  );
  if (!doc) {
    throw new ApiError(404, 'AI clone job not found or expired');
  }
  return doc;
}

/* ─────────────────────────── SSRF PROTECTION ─────────────────────────── */

function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) return true;
  if (lower.startsWith('::ffff:')) {
    return isPrivateIp(lower.replace('::ffff:', ''));
  }
  return false;
}

async function assertPublicHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new ApiError(400, 'Please enter a valid http/https URL');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new ApiError(400, 'Only http:// and https:// URLs are supported');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new ApiError(400, 'Private or local URLs are not allowed');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new ApiError(400, 'Private IP addresses are not allowed');
    return parsed.toString();
  }
  let records;
  try {
    records = await dns.lookup(host, { all: true });
  } catch {
    throw new ApiError(400, `Could not resolve hostname "${host}"`);
  }
  if (!records?.length || records.some((r) => isPrivateIp(r.address))) {
    throw new ApiError(400, 'Target URL resolves to a restricted network address');
  }
  return parsed.toString();
}

/* ─────────────────────────── EXTERNAL CSS + MODERN DOM EXTRACTOR ─────────────────────────── */

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16) || 32))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) || 32))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractPublicEmbedVideos(html = '') {
  const embeds = new Set();
  const iframeRegex = /<iframe\b[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = iframeRegex.exec(html)) !== null && embeds.size < 4) {
    const src = m[1];
    if (/youtube\.com\/embed\/|player\.vimeo\.com\/video\//i.test(src)) {
      embeds.add(src.startsWith('//') ? `https:${src}` : src);
    }
  }
  const ytWatchRegex =
    /https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/gi;
  while ((m = ytWatchRegex.exec(html)) !== null && embeds.size < 4) {
    embeds.add(`https://www.youtube.com/embed/${m[1]}`);
  }
  return [...embeds];
}

function extractNavLinksSummary(html = '') {
  const navMatch = html.match(/<(?:nav|header)\b[^>]*>([\s\S]*?)<\/(?:nav|header)>/i);
  if (!navMatch) return [];
  const aRegex = /<a\b[^>]*>([\s\S]*?)<\/a>/gi;
  const labels = [];
  let m;
  while ((m = aRegex.exec(navMatch[1])) !== null && labels.length < 14) {
    const txt = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' '));
    if (txt && txt.length >= 2 && txt.length <= 32 && !labels.includes(txt)) {
      labels.push(txt);
    }
  }
  return labels;
}

/**
 * Fetches page-specific external stylesheets (like Elementor's post-XXXX.css, custom theme CSS)
 * so we capture real button colors (#FC4A1A), section background colors/images, and fonts!
 */
async function fetchPageStylesheets(html = '', baseUrl = '') {
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) return '';
  const linkRegex = /<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi;
  const candidates = [];
  let m;
  while ((m = linkRegex.exec(html)) !== null) {
    const hrefMatch = m[0].match(/\bhref=["']([^"']+)["']/i);
    if (!hrefMatch) continue;
    let resolved;
    try {
      resolved = new URL(decodeHtmlEntities(hrefMatch[1]), baseUrl).toString();
    } catch {
      continue;
    }
    // Skip icon fonts, generic WooCommerce/WP block resets, & Google Font CSS declarations
    if (
      /font-awesome|fontawesome|eicons|dashicons|google-fonts|woocommerce-smallscreen|wp-block-library|normalize/i.test(
        resolved
      )
    ) {
      continue;
    }
    let priority = 1;
    if (/elementor\/css\/post-\d+\.css/i.test(resolved)) priority = 10;
    else if (/custom|landing|funnel|page|Child|theme|main|app/i.test(resolved)) priority = 5;
    candidates.push({ url: resolved, priority });
  }

  const picked = candidates
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 4);

  if (!picked.length) return '';

  const cssChunks = await Promise.all(
    picked.map(async (item) => {
      try {
        const safeCssUrl = await assertPublicHttpUrl(item.url);
        const r = await fetch(safeCssUrl, {
          method: 'GET',
          signal: AbortSignal.timeout(4500),
          headers: { Accept: 'text/css,*/*;q=0.1' },
        });
        if (!r.ok) return '';
        const txt = await r.text();
        return `/* SOURCE_PRIORITY_${item.priority} */\n${txt.slice(0, 140_000)}`;
      } catch {
        return '';
      }
    })
  );

  return cssChunks.filter(Boolean).join('\n');
}

function parseElementorCssMap(cssText = '') {
  const map = new Map();
  if (!cssText) return map;

  const ruleRegex = /\.elementor-element-([a-z0-9]+)([^{]*)\{([^}]*)\}/gi;
  let m;
  while ((m = ruleRegex.exec(cssText)) !== null) {
    const id = m[1];
    const subSel = m[2] || '';
    const body = m[3] || '';
    const entry = map.get(id) || {};

    const bgColor = body.match(/background-color\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/i);
    if (bgColor && !/button/i.test(subSel)) entry.bg = bgColor[1];

    if (/background-image\s*:\s*url\(/i.test(body)) entry.hasBgImage = true;
    if (/background-image\s*:\s*linear-gradient/i.test(body)) entry.hasGradient = true;

    if (/button/i.test(subSel) && bgColor) entry.buttonBg = bgColor[1];

    const txtColor = body.match(/(?:^|;)\s*color\s*:\s*(#[0-9a-fA-F]{3,6})/i);
    if (txtColor) {
      if (/heading-title/i.test(subSel)) entry.headingColor = txtColor[1];
      else if (/button/i.test(subSel)) entry.buttonText = txtColor[1];
      else entry.textColor = txtColor[1];
    }

    const fSize = body.match(/font-size\s*:\s*(\d+(?:\.\d+)?px)/i);
    if (fSize && !entry.fontSize) entry.fontSize = fSize[1];

    const padTop = body.match(/--padding-top\s*:\s*([^;]+)/i);
    const padBottom = body.match(/--padding-bottom\s*:\s*([^;]+)/i);
    if (padTop || padBottom) {
      entry.vPad = `${padTop?.[1]?.trim() || '40px'}/${padBottom?.[1]?.trim() || '40px'}`;
    }

    map.set(id, entry);
  }
  return map;
}

function extractPagePaletteColors(externalCss = '', inlineHtml = '') {
  // Prioritize high-priority page CSS (e.g. post-52536.css) over WP presets!
  const freq = new Map();
  const ignoreSet = new Set([
    '#FFF',
    '#FFFFFF',
    '#000',
    '#000000',
    // WordPress Gutenberg default preset palette tokens (noise!)
    '#ABB8C3',
    '#F78DA7',
    '#CF2E2E',
    '#FF6900',
    '#FCB900',
    '#7BDCB5',
    '#00D084',
    '#8ED1FC',
    '#0693E3',
    '#9B51E0',
  ]);

  const scan = (src, weight) => {
    const matches = src.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [];
    for (const raw of matches) {
      const hex = raw.toUpperCase();
      if (ignoreSet.has(hex)) continue;
      freq.set(hex, (freq.get(hex) || 0) + weight);
    }
  };

  scan(externalCss, 5);
  const inlineStyles = (inlineHtml.match(/<style\b[^>]*>([\s\S]*?)<\/style>/gi) || []).join('\n');
  scan(inlineStyles, 1);

  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([c]) => c);
}

function extractPageDigest(html = '', sourceUrl = '', externalCss = '') {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);

  const topColors = extractPagePaletteColors(externalCss, html);
  const elCssMap = parseElementorCssMap(externalCss);

  // Extract button colors specifically from CSS
  const btnColors = [];
  for (const v of elCssMap.values()) {
    if (v.buttonBg && !btnColors.includes(v.buttonBg)) btnColors.push(v.buttonBg);
  }

  // Extract Google Fonts used on the page
  const fontMatches = [
    ...html.matchAll(/google-fonts\/css\/([a-z0-9-]+)\.css/gi),
    ...html.matchAll(/fonts\.googleapis\.com\/css2?\?family=([^&"']+)/gi),
  ]
    .map((m) => decodeURIComponent(m[1]).replace(/\+/g, ' ').split(':')[0])
    .filter(Boolean);
  const detectedFonts = [...new Set(fontMatches)].slice(0, 4);

  const detectedTech = [];
  if (/<canvas\b/i.test(html)) detectedTech.push('Interactive <canvas> / WebGL graphics');
  if (/lottie|bodymovin/i.test(html)) detectedTech.push('Lottie JSON vector animations');
  if (/three\.min\.js|gsap|scrolltrigger/i.test(html)) {
    detectedTech.push('GSAP / Scroll-triggered custom JS animations');
  }

  const embedVideos = extractPublicEmbedVideos(html);
  const navLabels = extractNavLinksSummary(html);

  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const imageUrls = [];
  const seenImgUrls = new Set();
  const imgHints = imgTags
    .map((tag) => {
      const alt = tag.match(/\balt=["']([^"']{2,80})["']/i)?.[1];
      const rawSrc =
        tag.match(/\b(?:data-src|data-lazy-src|src)=["']([^"']+)["']/i)?.[1] || '';
      if (rawSrc && !/^data:/i.test(rawSrc) && sourceUrl && sourceUrl !== 'pasted-html') {
        try {
          const abs = new URL(rawSrc, sourceUrl).toString();
          if (/^https?:\/\//i.test(abs) && !seenImgUrls.has(abs) && imageUrls.length < 16) {
            seenImgUrls.add(abs);
            imageUrls.push(abs);
          }
        } catch {
          // ignore invalid URL
        }
      }
      const srcFile = rawSrc
        .match(/\/([^/"'?#]+)\.(?:jpg|jpeg|png|webp)/i)?.[1]
        ?.replace(/[-_]+/g, ' ');
      return decodeHtmlEntities(alt || srcFile || '');
    })
    .filter((s) => s.length >= 3)
    .slice(0, 18);

  let body = html;
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) body = bodyMatch[1];

  // Clean scripts/styles/svg noise (but note shape-bottom wave dividers BEFORE stripping SVGs!)
  const withWaveHints = body.replace(
    /<div[^>]+class=["'][^"']*elementor-shape-bottom[^"']*["'][^>]*>[\s\S]*?<\/div>/gi,
    '<h6>[SHAPE_DIVIDER: bottom=wave]</h6>'
  );

  const cleaned = withWaveHints
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|head)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  // Mark BOTH standard <section|header|footer> AND Elementor/Gutenberg/Shopify top-level containers!
  let secCounter = 0;
  const withSectionMarkers = cleaned
    .replace(
      /<(section|header|footer)\b([^>]*)>/gi,
      (_, tag, attrs) => {
        secCounter += 1;
        const idMatch = attrs.match(/data-id=["']([a-z0-9]+)["']/i);
        const cssInfo = idMatch ? elCssMap.get(idMatch[1]) : null;
        const bgInline = attrs.match(/#[0-9a-fA-F]{3,6}/)?.[0];
        const styleCue = [
          cssInfo?.bg ? `bg=${cssInfo.bg}` : bgInline ? `bg=${bgInline}` : '',
          cssInfo?.hasBgImage ? 'hasHeroBackgroundImage=true' : '',
          cssInfo?.hasGradient ? 'hasGradient=true' : '',
          cssInfo?.vPad ? `pad=${cssInfo.vPad}` : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<h5>=== SECTION #${secCounter} (${tag.toUpperCase()} ${styleCue}) ===</h5>`;
      }
    )
    .replace(
      /<div\b([^>]*class=["'][^"']*(?:\be-parent\b|\belementor-top-section\b|\bshopify-section\b|\bwp-block-cover\b)[^"']*["'][^>]*)>/gi,
      (_, attrs) => {
        secCounter += 1;
        const idMatch = attrs.match(/data-id=["']([a-z0-9]+)["']/i);
        const cssInfo = idMatch ? elCssMap.get(idMatch[1]) : null;
        const isBoxed = /\be-con-boxed\b/i.test(attrs);
        const styleCue = [
          isBoxed ? 'fullBleedBgWithCenteredContent' : 'fullBleed',
          cssInfo?.bg ? `bg=${cssInfo.bg}` : '',
          cssInfo?.hasBgImage ? 'hasBackgroundImage=true' : '',
          cssInfo?.hasGradient ? 'hasGradient=true' : '',
          cssInfo?.vPad ? `pad=${cssInfo.vPad}` : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<h5>=== SECTION #${secCounter} (CONTAINER ${styleCue}) ===</h5>`;
      }
    )
    // Annotate Elementor widget wrappers so AI sees exact widget types (testimonial, image-box, star-rating, icon-list, image-carousel, button)!
    .replace(
      /<div\b([^>]*data-widget_type=["']([^."']+)\.[^"']+["'][^>]*)>/gi,
      (_, attrs, wType) => {
        const idMatch = attrs.match(/data-id=["']([a-z0-9]+)["']/i);
        const cssInfo = idMatch ? elCssMap.get(idMatch[1]) : null;
        const cue = [
          cssInfo?.headingColor ? `color=${cssInfo.headingColor}` : '',
          cssInfo?.buttonBg ? `btnBg=${cssInfo.buttonBg}` : '',
          cssInfo?.fontSize ? `size=${cssInfo.fontSize}` : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<h6>[WIDGET:${wType.toUpperCase()}${cue ? ` ${cue}` : ''}]</h6>`;
      }
    )
    // Also convert leaf Elementor text divs (heading-title, testimonial-content, image-box-title, image-box-description) into semantic tags so none are lost!
    .replace(
      /<div\b[^>]*class=["'][^"']*elementor-(heading-title|testimonial-content|testimonial-name|testimonial-job|image-box-title|image-box-description)[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi,
      (_, kind, inner) => `<p>[${kind.toUpperCase()}] ${inner}</p>`
    )
    .replace(/<img\b([^>]*)>/gi, (_, attrs) => {
      const alt = attrs.match(/\balt=["']([^"']{1,70})["']/i)?.[1] || '';
      const file =
        attrs
          .match(/\bsrc=["'][^"']*\/([^/"'?#]+)\.(?:jpg|jpeg|png|webp|svg)/i)?.[1]
          ?.replace(/[-_]+/g, ' ') || '';
      const hint = decodeHtmlEntities(alt || file).slice(0, 60);
      return hint ? `<p>[IMAGE: ${hint}]</p>` : '<p>[IMAGE]</p>';
    });

  const blockRegex =
    /<(h1|h2|h3|h4|h5|h6|p|li|button|a|blockquote|summary|th|td|span)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const blocks = [];
  let match;
  while ((match = blockRegex.exec(withSectionMarkers)) !== null && blocks.length < 320) {
    const tag = match[1].toLowerCase();
    const text = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ' '));
    if (!text || text.length < 2) continue;
    if (tag === 'span' && text.length < 8) continue;
    if (blocks.length > 0 && blocks[blocks.length - 1].text === text) continue;
    blocks.push({ tag, text: text.slice(0, 280) });
  }

  const outline = blocks
    .map((b) =>
      b.tag === 'h5' || b.tag === 'h6' ? b.text : `[${b.tag.toUpperCase()}] ${b.text}`
    )
    .join('\n');

  // Extract CSS visual effects: background images, gradients, shadows, backdrop-filter, radii, font links, inline SVGs
  const combinedCss = `${externalCss || ''}\n${(html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/gi) || []).join('\n')}`;
  const cssBgImages = [];
  const seenBg = new Set();
  for (const bm of combinedCss.matchAll(/background(?:-image)?\s*:[^;{}]*url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    const rawBg = bm[1]?.trim();
    if (!rawBg || /^data:/i.test(rawBg)) continue;
    let absBg = rawBg;
    if (!/^https?:\/\//i.test(rawBg) && sourceUrl && sourceUrl !== 'pasted-html') {
      try {
        absBg = new URL(rawBg, sourceUrl).toString();
      } catch {
        continue;
      }
    }
    if (/^https?:\/\//i.test(absBg) && !seenBg.has(absBg) && cssBgImages.length < 12) {
      seenBg.add(absBg);
      cssBgImages.push(absBg);
    }
  }
  const cssGradients = [...new Set(
    [...combinedCss.matchAll(/(?:linear|radial|conic)-gradient\([^;{}]{10,200}\)/gi)].map((m) => m[0].trim())
  )].slice(0, 10);
  const cssShadows = [...new Set(
    [...combinedCss.matchAll(/box-shadow\s*:\s*([^;{}]{4,140})/gi)]
      .map((m) => m[1].trim())
      .filter((s) => s !== 'none')
  )].slice(0, 8);
  const cssBackdropFilters = [...new Set(
    [...combinedCss.matchAll(/backdrop-filter\s*:\s*([^;{}]{4,80})/gi)]
      .map((m) => m[1].trim())
      .filter((s) => s !== 'none')
  )].slice(0, 5);
  const cssBorderRadii = [...new Set(
    [...combinedCss.matchAll(/border-radius\s*:\s*([^;{}]{2,40})/gi)]
      .map((m) => m[1].trim())
      .filter((s) => s !== '0' && s !== '0px')
  )].slice(0, 8);
  const fontLinks = [...new Set(
    [...html.matchAll(/<link[^>]+href=["'](https:\/\/(?:fonts\.googleapis\.com|fonts\.bunny\.net|cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome|use\.fontawesome\.com)[^"']+)["'][^>]*>/gi)].map(
      (m) => m[1]
    )
  )].slice(0, 6);
  const svgIcons = [...new Set(
    (html.match(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi) || [])
      .map((s) => s.trim())
      .filter((s) => s.length >= 40 && s.length <= 1600)
  )].slice(0, 8);

  return {
    sourceUrl,
    title: decodeHtmlEntities(titleMatch?.[1] || ''),
    description: decodeHtmlEntities(descMatch?.[1] || ''),
    topColors,
    buttonColors: btnColors.slice(0, 6),
    detectedFonts,
    fontLinks,
    cssBgImages,
    cssGradients,
    cssShadows,
    cssBackdropFilters,
    cssBorderRadii,
    svgIcons,
    navLabels,
    embedVideos,
    imageCount: imgTags.length,
    imageUrls,
    imageAlts: imgHints,
    detectedTech,
    outline: outline.slice(0, 48000),
    isLikelyBlocked:
      blocks.filter((b) => b.tag !== 'h5' && b.tag !== 'h6').length < 3 ||
      /just a moment|cloudflare|enable javascript and cookies to continue|verify you are human|attention required/i.test(
        `${titleMatch?.[1] || ''} ${outline.slice(0, 600)}`
      ),
  };
}

async function fetchUrlDigest(rawUrl, { onProgress } = {}) {
  const safeUrl = await assertPublicHttpUrl(rawUrl);

  // Try optional headless Chromium rendering first for JS-heavy pages (React/Elementor/Next)
  await onProgress?.({
    progressPct: 16,
    stage: 'Rendering page with headless browser (if available)...',
    logLine: `Attempting JS-rendered capture for ${safeUrl}...`,
  });
  const browserRes = await renderPageWithBrowser(safeUrl, { timeoutMs: 18000 });
  if (browserRes?.blocked) {
    throw new ApiError(
      422,
      `${browserRes.reason || 'This website uses anti-bot protection.'} Switch to "Screenshot(s)" or "Paste HTML" tab!`
    );
  }
  if (browserRes?.usedBrowser && browserRes.html) {
    const digest = extractPageDigest(
      browserRes.html,
      browserRes.finalUrl || safeUrl,
      browserRes.externalCss || ''
    );
    digest.usedBrowser = true;
    const vt = browserRes.visualTokens;
    if (vt) {
      digest.cssBgImages = [...new Set([...(vt.bgImages || []), ...(digest.cssBgImages || [])])].slice(0, 16);
      digest.cssGradients = [...new Set([...(vt.gradients || []), ...(digest.cssGradients || [])])].slice(0, 12);
      digest.cssShadows = [...new Set([...(vt.shadows || []), ...(digest.cssShadows || [])])].slice(0, 10);
      digest.cssTextShadows = (vt.textShadows || []).slice(0, 6);
      digest.cssBackdropFilters = [...new Set([...(vt.backdropFilters || []), ...(digest.cssBackdropFilters || [])])].slice(0, 6);
      digest.cssBorderRadii = [...new Set([...(vt.borderRadii || []), ...(digest.cssBorderRadii || [])])].slice(0, 8);
      digest.detectedFonts = [...new Set([...(vt.fontFamilies || []), ...(digest.detectedFonts || [])])].slice(0, 6);
      digest.headingFont = vt.headingFont || '';
      digest.bodyFont = vt.bodyFont || '';
      digest.fontLinks = [...new Set([...(vt.fontLinks || []), ...(digest.fontLinks || [])])].slice(0, 8);
      digest.imageUrls = [...new Set([...(vt.imageUrls || []), ...(digest.imageUrls || [])])].slice(0, 24);
      digest.svgIcons = [...new Set([...(vt.svgIcons || []), ...(digest.svgIcons || [])])].slice(0, 10);
    }
    if (browserRes.screenshotBuffer) {
      digest.browserScreenshotBuffer = browserRes.screenshotBuffer;
    }
    if (Array.isArray(browserRes.sectionSnapshots) && browserRes.sectionSnapshots.length > 0) {
      digest.sectionSnapshots = browserRes.sectionSnapshots;
    }
    return digest;
  }

  // Fast HTTP fallback if Playwright/Chromium is unavailable or failed
  let resp;
  try {
    resp = await fetch(safeUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8',
      },
    });
  } catch (err) {
    throw new ApiError(
      400,
      `Could not reach "${safeUrl}" (${err.name === 'TimeoutError' ? 'site timed out after 12s' : err.message}). Try uploading a screenshot or pasting HTML code instead.`
    );
  }

  if (resp.url && resp.url !== safeUrl) {
    await assertPublicHttpUrl(resp.url);
  }
  if (!resp.ok) {
    throw new ApiError(
      400,
      `Target site returned HTTP ${resp.status}. Upload a screenshot or paste the HTML source instead.`
    );
  }

  const reader = resp.body?.getReader?.();
  let html = '';
  if (reader) {
    const chunks = [];
    let totalBytes = 0;
    const maxBytes = 2.5 * 1024 * 1024;
    while (totalBytes < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      totalBytes += value.byteLength;
    }
    html = Buffer.concat(chunks).toString('utf8');
  } else {
    html = (await resp.text()).slice(0, 2.5 * 1024 * 1024);
  }

  const finalUrl = resp.url || safeUrl;
  const externalCss = await fetchPageStylesheets(html, finalUrl);
  const digest = extractPageDigest(html, finalUrl, externalCss);

  if (digest.isLikelyBlocked) {
    throw new ApiError(
      422,
      'This website uses Cloudflare / anti-bot protection so its layout cannot be fetched by URL. Switch to "Screenshot(s)" or "Paste HTML" tab!'
    );
  }
  return digest;
}

/* ─────────────────────────── MULTI-API AI CALLERS & JSON REPAIR ─────────────────────────── */

function getOrderedKeys(rawKeys = [], provider) {
  const enabled = (Array.isArray(rawKeys) ? rawKeys : []).filter(
    (k) => k?.enabled !== false && k?.key && !String(k.key).includes('••••')
  );
  if (enabled.length <= 1) return enabled;
  const start = rrCursor[provider] % enabled.length;
  rrCursor[provider] = (rrCursor[provider] + 1) % enabled.length;
  return [...enabled.slice(start), ...enabled.slice(0, start)];
}

function tryRepairTruncatedJson(jsonStr) {
  let s = jsonStr.trim();
  const stack = [];
  let inString = false;
  let escaped = false;
  let lastValidEnd = 0;

  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{' || ch === '[') stack.push(ch);
    else if (ch === '}' || ch === ']') {
      stack.pop();
      if (stack.length <= 3) lastValidEnd = i + 1;
    }
  }

  if (lastValidEnd > 20 && (inString || stack.length > 0)) {
    s = s.slice(0, lastValidEnd).replace(/,\s*$/, '');
    const rebuildStack = [];
    let str = false;
    let esc = false;
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if (str) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') str = false;
        continue;
      }
      if (ch === '"') str = true;
      else if (ch === '{') rebuildStack.push('}');
      else if (ch === '[') rebuildStack.push(']');
      else if (ch === '}' || ch === ']') rebuildStack.pop();
    }
    s += rebuildStack.reverse().join('');
  }
  return JSON.parse(s);
}

function parseJsonFromAiText(raw = '') {
  let text = String(raw || '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) text = fenced[1].trim();
  const firstBrace = text.indexOf('{');
  if (firstBrace >= 0) {
    const lastBrace = text.lastIndexOf('}');
    text = lastBrace > firstBrace ? text.slice(firstBrace, lastBrace + 1) : text.slice(firstBrace);
  }
  try {
    return JSON.parse(text);
  } catch {
    return tryRepairTruncatedJson(text);
  }
}

function sanitizeGeminiModelName(m = '') {
  const trimmed = String(m || '').trim();
  if (!trimmed) return '';
  // Google retired gemini-2.5-* for new API keys -> transparently upgrade to 3.5-flash-lite
  if (/^gemini-2\.5/i.test(trimmed)) return 'gemini-3.5-flash-lite';
  return trimmed;
}

function getModelTimeoutMs(modelName = '') {
  // Fast 3.x lite models generate full JSON reliably in 5–18s; give 32s headroom
  if (/lite/i.test(modelName)) return 32_000;
  // Non-lite 3.x models frequently queue/hang on free tier -> fail over fast in 9s!
  return 9_000;
}

function isModelInCooldown(cooldownKey) {
  const until = modelCooldownUntil.get(cooldownKey) || 0;
  if (until > Date.now()) return true;
  if (until) modelCooldownUntil.delete(cooldownKey);
  return false;
}

function markModelCooldown(cooldownKey) {
  modelCooldownUntil.set(cooldownKey, Date.now() + MODEL_COOLDOWN_MS);
}

async function callGeminiJson({
  apiKey,
  keyItem,
  model,
  fallbackModels = [],
  systemPrompt,
  userPrompt,
  images = [],
  expectJson = true,
  onProgress,
}) {
  const candidateModels = Array.from(
    new Set(
      [
        sanitizeGeminiModelName(model) || 'gemini-3.5-flash-lite',
        ...(Array.isArray(fallbackModels) ? fallbackModels.map(sanitizeGeminiModelName) : []),
        'gemini-3.5-flash-lite',
        'gemini-flash-lite-latest',
        'gemini-3.1-flash-lite',
      ].filter(Boolean)
    )
  );

  const keyId = String(keyItem?.id || keyItem?.label || 'gem');
  const activeCandidates = candidateModels.filter((m) => !isModelInCooldown(`${keyId}:${m}`));
  const cooledCandidates = candidateModels.filter((m) => isModelInCooldown(`${keyId}:${m}`));
  const orderedModels = [...activeCandidates, ...cooledCandidates];

  const fallbacksUsed = [];
  let lastErrMsg = '';

  for (let idx = 0; idx < orderedModels.length; idx += 1) {
    const targetModel = orderedModels[idx];
    const timeoutMs = getModelTimeoutMs(targetModel);
    const cooldownKey = `${keyId}:${targetModel}`;

    await onProgress?.({
      progressPct: Math.min(76, 30 + idx * 14),
      stage:
        idx === 0
          ? `Generating full page layout with ${targetModel}...`
          : `Fallback #${idx}: Switching to ${targetModel}...`,
      logLine:
        idx === 0
          ? `Calling ${targetModel} (${Math.round(timeoutMs / 1000)}s budget)...`
          : `Switched to ${targetModel} (${lastErrMsg || 'previous model busy'})`,
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      targetModel
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const parts = [{ text: userPrompt }];
    for (const img of images) {
      if (img.label) parts.push({ text: img.label });
      parts.push({
        inlineData: {
          mimeType: img.mimeType || 'image/jpeg',
          data: img.data,
        },
      });
    }

    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: expectJson ? 0.2 : 0.35,
            maxOutputTokens: expectJson ? 12288 : 24576,
            ...(expectJson ? { responseMimeType: 'application/json' } : {}),
          },
        }),
      });

      const data = await resp.json().catch(() => ({}));

      if (!resp.ok || data?.error) {
        const errMsg = data?.error?.message || `Gemini HTTP ${resp.status}`;
        lastErrMsg = `${targetModel}: ${errMsg}`;
        recordAiUsage({
          provider: 'gemini',
          keyItem,
          model: targetModel,
          statusCode: resp.status || 500,
          ok: false,
          errorMsg: errMsg,
        });

        const isInvalidApiKey =
          resp.status === 400 && /API key not valid|API_KEY_INVALID/i.test(errMsg);
        if (isInvalidApiKey || resp.status === 403) {
          throw new Error(errMsg);
        }

        if (!/lite/i.test(targetModel) && [429, 500, 502, 503, 504].includes(resp.status)) {
          markModelCooldown(cooldownKey);
        } else if (resp.status === 503) {
          await sleep(900);
        }
        fallbacksUsed.push({ model: targetModel, reason: `HTTP ${resp.status}` });
        continue;
      }

      const text = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || '')
        .join('')
        .trim();
      if (!text) {
        lastErrMsg = `${targetModel}: returned empty output`;
        recordAiUsage({
          provider: 'gemini',
          keyItem,
          model: targetModel,
          statusCode: 502,
          ok: false,
          errorMsg: 'Empty candidate output',
        });
        fallbacksUsed.push({ model: targetModel, reason: 'Empty output' });
        continue;
      }

      if (!expectJson) {
        recordAiUsage({
          provider: 'gemini',
          keyItem,
          model: targetModel,
          statusCode: 200,
          ok: true,
        });
        return {
          rawText: text,
          provider: 'gemini',
          model: targetModel,
          fallbacksUsed,
        };
      }

      const parsed = parseJsonFromAiText(text);
      if (
        !parsed ||
        !Array.isArray(parsed?.builderData?.sections) ||
        parsed.builderData.sections.length === 0
      ) {
        lastErrMsg = `${targetModel}: returned incomplete builder sections`;
        recordAiUsage({
          provider: 'gemini',
          keyItem,
          model: targetModel,
          statusCode: 502,
          ok: false,
          errorMsg: 'Incomplete JSON sections',
        });
        fallbacksUsed.push({ model: targetModel, reason: 'Incomplete JSON' });
        continue;
      }

      recordAiUsage({
        provider: 'gemini',
        keyItem,
        model: targetModel,
        statusCode: 200,
        ok: true,
      });

      return {
        parsed,
        provider: 'gemini',
        model: targetModel,
        fallbacksUsed,
      };
    } catch (err) {
      const isTimeout =
        err.name === 'TimeoutError' ||
        err.name === 'AbortError' ||
        /timeout|aborted/i.test(err.message);
      const statusCode = isTimeout ? 503 : /429/.test(err.message) ? 429 : 500;
      const reason = isTimeout ? `Timed out (${Math.round(timeoutMs / 1000)}s)` : err.message;
      lastErrMsg = `${targetModel}: ${reason}`;

      recordAiUsage({
        provider: 'gemini',
        keyItem,
        model: targetModel,
        statusCode,
        ok: false,
        errorMsg: reason,
      });

      if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(err.message)) {
        throw err;
      }

      if (isTimeout && !/lite/i.test(targetModel)) {
        markModelCooldown(cooldownKey);
      }
      fallbacksUsed.push({ model: targetModel, reason });
    }
  }

  throw new Error(lastErrMsg || 'All Gemini fallback models failed');
}

async function callGroqJson({
  apiKey,
  keyItem,
  model,
  systemPrompt,
  userPrompt,
  expectJson = true,
  onProgress,
}) {
  const normalized =
    model && !/^llama-3\.3-70b-versatile$/i.test(String(model).trim())
      ? String(model).trim()
      : 'qwen/qwen3.8-27b';
  const candidates = Array.from(
    new Set([normalized, 'qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])
  );

  let lastErr = null;
  const fallbacksUsed = [];
  for (let i = 0; i < candidates.length; i += 1) {
    const chosenModel = candidates[i];
    await onProgress?.({
      progressPct: 72,
      stage: `Generating layout with Groq (${chosenModel})...`,
      logLine: `Calling Groq model ${chosenModel}...`,
    });

    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          model: chosenModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.25,
          max_tokens: expectJson ? 7500 : 12000,
          ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data?.error) {
        const msg = data?.error?.message || `Groq HTTP ${resp.status}`;
        recordAiUsage({
          provider: 'groq',
          keyItem,
          model: chosenModel,
          statusCode: resp.status || 500,
          ok: false,
          errorMsg: msg,
        });
        lastErr = new Error(msg);
        if ([400, 404, 429, 500, 502, 503, 504].includes(resp.status) && i < candidates.length - 1) {
          fallbacksUsed.push(`${chosenModel} (${resp.status})`);
          continue;
        }
        throw lastErr;
      }

      const text = data?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('Groq returned empty response');

      if (!expectJson) {
        recordAiUsage({
          provider: 'groq',
          keyItem,
          model: chosenModel,
          statusCode: 200,
          ok: true,
        });
        return { rawText: text, provider: 'groq', model: chosenModel, fallbacksUsed };
      }

      const parsed = parseJsonFromAiText(text);
      recordAiUsage({
        provider: 'groq',
        keyItem,
        model: chosenModel,
        statusCode: 200,
        ok: true,
      });
      return { parsed, provider: 'groq', model: chosenModel, fallbacksUsed };
    } catch (err) {
      if (!/Groq HTTP/.test(err.message)) {
        recordAiUsage({
          provider: 'groq',
          keyItem,
          model: chosenModel,
          statusCode: err.name === 'TimeoutError' ? 503 : 500,
          ok: false,
          errorMsg: err.message,
        });
      }
      lastErr = err;
      if (i < candidates.length - 1) {
        fallbacksUsed.push(`${chosenModel} (error)`);
        continue;
      }
    }
  }
  throw lastErr || new Error('All Groq models failed');
}

export async function invokeBuilderAi({
  systemPrompt,
  userPrompt,
  images = [],
  preferredProvider = 'auto',
  preferredModel = '',
  expectJson = true,
  onProgress,
}) {
  const hasImages = Array.isArray(images) && images.length > 0;
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const errors = [];

  const tryGroq = async () => {
    const groqKeys = getOrderedKeys(cfg.aiGroqKeys, 'groq');
    for (const keyItem of groqKeys) {
      try {
        const res = await callGroqJson({
          apiKey: keyItem.key,
          keyItem,
          model:
            (preferredProvider === 'groq' && preferredModel) ||
            cfg.aiGroqModel ||
            'qwen/qwen3.8-27b',
          systemPrompt,
          userPrompt,
          expectJson,
          onProgress,
        });
        return { ...res, keyLabel: keyItem.label || 'Groq' };
      } catch (err) {
        errors.push(`groq(${keyItem.label || 'key'}): ${err.message}`);
      }
    }
    return null;
  };

  const tryGemini = async () => {
    const geminiKeys = getOrderedKeys(cfg.aiGeminiKeys, 'gemini');
    for (const keyItem of geminiKeys) {
      try {
        const res = await callGeminiJson({
          apiKey: keyItem.key,
          keyItem,
          model:
            (preferredProvider === 'gemini' && preferredModel) ||
            cfg.aiFunnelGeminiModel ||
            cfg.aiGeminiModel ||
            'gemini-3.5-flash-lite',
          fallbackModels: Array.isArray(cfg.aiFunnelFallbackModels)
            ? cfg.aiFunnelFallbackModels
            : ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite'],
          systemPrompt,
          userPrompt,
          images,
          expectJson,
          onProgress,
        });
        return { ...res, keyLabel: keyItem.label || 'Gemini' };
      } catch (err) {
        errors.push(`gemini(${keyItem.label || 'key'}): ${err.message}`);
      }
    }
    return null;
  };

  // Groq's active models don't support Vision/images, so route image jobs through Gemini.
  if (hasImages) {
    if (preferredProvider === 'groq') {
      await onProgress?.({
        progressPct: 35,
        stage: 'Screenshots require Vision — switching to Gemini Vision...',
        logLine: 'Groq active models are text-only; routing screenshot analysis to Gemini Vision.',
      });
    }
    const gemRes = await tryGemini();
    if (gemRes) return gemRes;
    throw new ApiError(
      400,
      errors.length > 0
        ? `Screenshot analysis failed across configured Gemini models: ${errors.join(' | ')}`
        : 'No enabled Gemini API key found. Add a Gemini API key in Inbox & AI Settings to analyze screenshots.'
    );
  }

  const groqFirst =
    preferredProvider === 'groq' ||
    (preferredProvider === 'auto' && cfg.aiPrimaryProvider === 'groq');

  if (groqFirst) {
    const groqRes = await tryGroq();
    if (groqRes) return groqRes;
    const gemRes = await tryGemini();
    if (gemRes) return gemRes;
  } else {
    const gemRes = await tryGemini();
    if (gemRes) return gemRes;
    const groqRes = await tryGroq();
    if (groqRes) return groqRes;
  }

  throw new ApiError(
    502,
    errors.length > 0
      ? `All configured AI keys failed: ${errors.join(' | ')}`
      : 'No enabled Gemini or Groq API keys configured. Add API keys in Inbox & AI Settings.'
  );
}

/* ─────────────────────────── SYSTEM PROMPT ─────────────────────────── */

function buildClonerSystemPrompt({ storeName, isFunnelTarget }) {
  const ctaRule = isFunnelTarget
    ? 'For buy/order/checkout buttons set url to "#funnel-checkout". ALWAYS include a final section containing a "FUNNEL_CHECKOUT" widget!'
    : 'This is a standard Storefront Page (NOT a funnel). Do NOT include "FUNNEL_CHECKOUT"; route shop/buy CTA buttons to "/shop" or "/campaigns".';

  return `You are a Pixel-Faithful Senior Visual Page & Funnel Architect for "${storeName}".
Inspect the provided screenshot slice(s) and/or extracted DOM + CSS blueprint VERY carefully and recreate EVERY SINGLE horizontal section in EXACT top-to-bottom sequence!

HIGH-FIDELITY VISUAL MATCHING RULES:
1. FULL-BLEED LANDING SECTIONS: Set section settings "boxed": false and "borderRadius": "0px" so section backgrounds span 100% edge-to-edge while inner columns stay centered at 1240px!
2. EXACT COLORS & HERO BACKGROUNDS:
   - Match the exact section background hex colors, button background hex colors (e.g. #FC4A1A orange, #2E7D32 green, #122A1E dark), and heading colors from the CSS hints or screenshot!
   - When a Hero/Banner section has a full-bleed background photo ("hasBackgroundImage=true" or visible in screenshot), set section settings.background to:
     { "type": "image", "color": "#1A1E23", "imageKeyword": "pet|honey|food|jewelry|fashion|beauty|watch|electronics|home|general", "overlay": "rgba(255,255,255,0.82)" (if dark text) OR "rgba(15,23,42,0.58)" (if white text) }!
   - When a section has a wave/curve shape divider ("bottom=wave"), set section settings "bottomDivider": "wave" and "dividerColor": "<next section bg hex>".
3. MULTI-COLUMN GRIDS & CARDS:
   - 4 side-by-side image-box / feature cards (e.g. 4 ingredients or 4 pillars) -> emit a separate header section ("100") followed by a "25-25-25-25" 4-column section where EACH column has an IMAGE + HEADING + RICH_TEXT (or ICON_BOX) and column settings { "background": { "type": "color", "color": "#FFFFFF" }, "padding": { "desktop": "24px" }, "borderRadius": "16px" }!
   - 3 side-by-side feature/review cards -> use "33-33-33" 3-column section!
   - 2-column split (text + image, or image + testimonial + checklist) -> use "50-50" (or "60-40" via widthPct: 55 / 45)!
   - Photo showcase / carousel row -> use IMAGE_GALLERY with columns: 4!
4. DO NOT SKIP ANY WIDGETS OR SECTIONS! Recreate every Hero, Rating + Testimonial quote, Checkmark Icon-List, 4-Card Ingredient/Benefit Grid, Photo Gallery/Carousel, 3-Card Why-Choose-Us Grid, Final Callout Banner, and Checkout/Footer!
5. NEVER copy external/competitor image URLs or brand logos! Always specify descriptive "imageKeyword" ("pet", "honey", "food", "fruit", "jewelry", "fashion", "beauty", "perfume", "watch", "electronics", "fitness", "home", "book", "kids", "general").
6. NEVER copy external links! ${ctaRule}
7. Keep the exact language of the target page (Bangla stays Bangla, English stays English). However, replace meaningless "Lorem ipsum / Sit autem aptent" dummy Latin text with natural, persuasive copy matching the page topic!

Widget content shapes (ONLY use listed widgetType values):
- NAV_MENU: { brandText, brandSubtext?, showLogo: true, showSearch: false, showCart: false, ctaLabel?, ctaUrl?, accentColor?, items: [{ label, url, children?: [{ label, url }] }] }
- MARQUEE: { text }
- HERO_SLIDER: { slides: [{ heading, subtitle, buttonLabel, buttonUrl, image: "" }], imageKeyword }
- HEADING: { text, tag ("h1"-"h4"), eyebrow?, skin?: "editorial"|"gradient"|"accent-bar" }
- RICH_TEXT: { html }
- IMAGE: { src: "", alt, caption?, imageKeyword, link?, aspectRatio?: "16/9"|"4/3"|"1/1" }
- IMAGE_GALLERY: { columns: 2|3|4, aspectRatio: "4/3"|"1/1", images: [], imageKeyword }
- VIDEO: { url: "https://www.youtube.com/embed/...", title, aspectRatio: "16/9" }
- BUTTON: { label, url, variant: "SOLID"|"OUTLINE", size: "LG"|"MD", icon?: "ShoppingBag" }
- ICON_BOX: { icon: "ShieldCheck"|"Truck"|"Sparkles"|"Heart"|"Award"|"Check"|"Zap"|"Gift", title, description, skin?: "top"|"left"|"center" }
- ICON_LIST: { icon: "Check"|"ShieldCheck"|"AlertTriangle", skin?: "classic"|"cards", items: ["..."] }
- PRODUCT_GRID: { eyebrow?, title?, subtitle?, limit: 4|8, columns: 2|3|4, filter: "FEATURED"|"NEWEST"|"TOP_RATED"|"PRICE_LOW", showTabs: true|false, tabStyle: "pills"|"underline"|"boxed", tabs?: [{ label, filter: "NEWEST"|"FEATURED"|"TOP_RATED"|"PRICE_LOW", category: "" }] }
- PRODUCT_CAROUSEL: { title, limit: 8 }
- CATEGORY_GRID: { eyebrow?, title?, limit: 4|6, columns: 4|6, skin?: "circle"|"card"|"minimal" }
- POSTS_GRID: { title, limit: 3 }
- PRICING: { title, price, period, features: ["..."], buttonLabel, buttonUrl, featured: true }
- COUNTDOWN: { title, targetDate: "" }
- COUNTER: { target: number, suffix: "+", label, subtitle }
- PROGRESS_BAR: { label, percent: number, note }
- CTA: { eyebrow?, title, subtitle, primaryLabel, primaryUrl, secondaryLabel?, secondaryUrl?, skin?: "centered"|"split"|"framed" }
- COMPARISON_TABLE: { colA, colB, rows: [{ feature, a, b }] }
- TESTIMONIAL: { quote, author, role, rating: 5 }
- TESTIMONIAL_CAROUSEL: { items: [{ quote, author, role }] }
- REVIEWS_DISPLAY: { rating: 4.9, totalReviews: 320 }
- FAQ: { items: [{ q, a }] }
- TABS: { tabs: [{ label, content }] }
- TRUST_STRIP: { skin: "bar"|"tiles"|"dark", items: [{ title, desc }] }
- BEFORE_AFTER: { beforeLabel, afterLabel, aspectRatio: "16/10", imageKeyword }
- COUPON_BOX: { label, title, code, expiry }
- ALERT_NOTICE: { tone: "INFO"|"WARNING"|"SUCCESS", title, message, actionLabel?, actionUrl? }
${isFunnelTarget ? '- FUNNEL_CHECKOUT: { layoutVariant: "clean-two-column"|"cartflows-vsl-longform"|"bento-modular"|"obsidian-cyber-tech", heading, subheading, ctaText, guaranteeText }' : ''}

OUTPUT FORMAT (STRICT JSON ONLY):
{
  "title": "Suggested page/funnel title",
  "niche": "ORGANIC|SEASONAL_FRUITS|FOOD|ELECTRONICS|FASHION|BEAUTY|HOME|BOOKS|KIDS|COMBO",
  "imageCategory": "pet|honey|food|fruit|jewelry|fashion|beauty|perfume|watch|electronics|fitness|home|book|kids|general",
  "style": {
    "primaryColor": "#FC4A1A",
    "accentColor": "#FC4A1A",
    "bgColor": "#FFFFFF",
    "surfaceColor": "#FFF8F5",
    "textColor": "#1A1E23",
    "buttonRadius": "pill|rounded|sharp"
  },
  "builderData": {
    "version": 2,
    "pageSettings": {
      "layoutMode": "${isFunnelTarget ? 'CANVAS' : 'DEFAULT'}",
      "maxWidth": "1240px",
      "background": "#FFFFFF",
      "flushSections": true,
      "customCss": ""
    },
    "sections": [
      {
        "label": "Short section name",
        "settings": {
          "boxed": false,
          "maxWidth": "1240px",
          "gap": "28px",
          "columnsLayout": "100|50-50|33-33-33|25-25-25-25|25-75|75-25",
          "background": { "type": "color|image|gradient", "color": "#FFFFFF", "imageKeyword": "", "overlay": "" },
          "padding": { "desktop": "64px 24px", "tablet": "44px 20px", "mobile": "32px 16px" },
          "borderRadius": "0px",
          "bottomDivider": "none|wave|curve",
          "dividerColor": "#FFFFFF"
        },
        "columns": [
          {
            "widthPct": 100,
            "settings": {
              "background": { "type": "none", "color": "" },
              "padding": { "desktop": "" },
              "borderRadius": ""
            },
            "widgets": [
              {
                "widgetType": "HEADING",
                "content": { "text": "...", "tag": "h1", "eyebrow": "..." },
                "style": { "align": { "desktop": "left", "mobile": "center" }, "color": "#1A1E23", "backgroundColor": "", "fontSize": { "desktop": "48px", "mobile": "30px" }, "fontWeight": "800", "borderRadius": "" }
              }
            ]
          }
        ]
      }
    ]
  },
  "warnings": []
}`;
}

/* ─────────────────────────── SANITIZER, CONTRAST FIX & REPLACERS ─────────────────────────── */

function isDarkHexColor(hex = '') {
  const clean = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.32;
}

function detectImagePoolKey(keyword = '', fallbackCategory = 'general') {
  const k = String(keyword || '').toLowerCase();
  if (/pet|dog|puppy|cat|kitten|paw|vet|kibble/.test(k)) return 'pet';
  if (/honey|ghee|oil|organic|spice|tea|coffee/.test(k)) return 'honey';
  if (/mango|fruit|apple|berry|orange|date/.test(k)) return 'fruit';
  if (/food|snack|cake|burger|meal|kitchen|sweet|biryani|recipe/.test(k)) return 'food';
  if (/jewel|ring|earring|pin|necklace|bangle|gold|silver|pearl/.test(k)) return 'jewelry';
  if (/saree|panjabi|dress|cloth|shirt|fashion|apparel|shoe|bag/.test(k)) return 'fashion';
  if (/perfume|attar|fragrance|scent|oud/.test(k)) return 'perfume';
  if (/cream|serum|skin|beauty|makeup|hair|cosmetic|soap/.test(k)) return 'beauty';
  if (/watch|smartwatch|wearable|band/.test(k)) return 'watch';
  if (/phone|earbud|headphone|tech|gadget|electronic|charger|speaker/.test(k)) {
    return 'electronics';
  }
  if (/gym|fitness|workout|protein|health/.test(k)) return 'fitness';
  if (/home|decor|sofa|lamp|bed|furniture|curtain/.test(k)) return 'home';
  if (/book|course|ebook|kit|pen|notebook|academy/.test(k)) return 'book';
  if (/kid|baby|toy|child/.test(k)) return 'kids';
  return CURATED_IMAGES[fallbackCategory] ? fallbackCategory : 'general';
}

function createImagePicker(fallbackCategory = 'general', storeImages = []) {
  const counters = new Map();
  const usedStoreIdx = { val: 0 };

  return (keyword = '', preferStore = false) => {
    if (preferStore && storeImages.length > 0 && usedStoreIdx.val < storeImages.length) {
      const img = storeImages[usedStoreIdx.val % storeImages.length];
      usedStoreIdx.val += 1;
      return img;
    }
    const poolKey = detectImagePoolKey(keyword, fallbackCategory);
    const pool = CURATED_IMAGES[poolKey] || CURATED_IMAGES.general;
    const idx = counters.get(poolKey) || 0;
    counters.set(poolKey, idx + 1);
    return pool[idx % pool.length];
  };
}

function sanitizeLink(rawUrl, stats, isFunnelTarget = true) {
  const u = String(rawUrl || '').trim();
  const defaultCta = isFunnelTarget ? '#funnel-checkout' : '/shop';
  if (!u) return '/shop';
  if (u === '#funnel-checkout') return isFunnelTarget ? '#funnel-checkout' : '/shop';
  if (u.startsWith('#')) return defaultCta;
  if (['/shop', '/', '/campaigns', '/contact', '/cart', '/orders/track'].includes(u)) {
    return u;
  }
  stats.replacedLinksCount += 1;
  return '/shop';
}

function sanitizeVideoUrl(rawUrl = '', embedVideos = []) {
  const u = String(rawUrl || '').trim();
  if (/^https:\/\/(?:www\.)?(?:youtube\.com\/embed\/|player\.vimeo\.com\/video\/)/i.test(u)) {
    return u;
  }
  const ytMatch = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  if (embedVideos.length > 0) return embedVideos[0];
  return 'https://www.youtube.com/embed/dQw4w9WgXcQ';
}

const isLocalMirroredUrl = (url = '') =>
  /^\/uploads\/[A-Za-z0-9._-]+$/i.test(String(url || '').trim());

function sanitizeBuilderOutput(
  rawResult,
  {
    detectedTech = [],
    embedVideos = [],
    storeImages = [],
    fallbackTitle = 'Cloned Funnel',
    isFunnelTarget = true,
  }
) {
  const warnings = Array.isArray(rawResult?.warnings)
    ? rawResult.warnings
        .filter((w) => w && (w.feature || w.reason))
        .map((w) => ({
          feature: String(w.feature || 'Layout Note').slice(0, 120),
          reason: String(w.reason || '').slice(0, 260),
          workaround: String(w.workaround || '').slice(0, 260),
        }))
    : [];

  const category = detectImagePoolKey(
    `${rawResult?.imageCategory || ''} ${rawResult?.title || ''} ${fallbackTitle} ${rawResult?.niche || ''}`
  );
  const pickImage = createImagePicker(category, storeImages);
  const stats = {
    replacedImagesCount: 0,
    replacedLinksCount: 0,
    fallbackWidgetsCount: 0,
  };

  const rawSections = Array.isArray(rawResult?.builderData?.sections)
    ? rawResult.builderData.sections
    : [];

  let hasCheckoutWidget = false;

  const sections = rawSections
    .slice(0, 26)
    .map((sec, secIdx) => {
      const rawBg = sec?.settings?.background || {};
      let normalizedBg;
      if (rawBg.type === 'image') {
        const keepLocalBg = isLocalMirroredUrl(rawBg.image);
        if (!keepLocalBg) stats.replacedImagesCount += 1;
        normalizedBg = {
          type: 'image',
          color: rawBg.color || '#1F171A',
          image: keepLocalBg ? rawBg.image : pickImage(rawBg.imageKeyword || category, true),
          overlay: rawBg.overlay !== undefined ? rawBg.overlay : 'rgba(255,255,255,0.22)',
          size: rawBg.size || 'cover',
          position: rawBg.position || 'center',
        };
      } else if (rawBg.type === 'gradient') {
        normalizedBg = {
          type: 'gradient',
          gradientAngle: Number(rawBg.gradientAngle) || 135,
          gradientFrom: rawBg.gradientFrom || rawBg.color || '#1F171A',
          gradientTo: rawBg.gradientTo || '#C25972',
        };
      } else {
        normalizedBg = {
          type: 'color',
          color: rawBg.color || '#FFFFFF',
          image: '',
          overlay: '',
        };
      }

      const secIsDark =
        normalizedBg.type === 'image'
          ? /rgba\(\s*(?:0|1\d|2\d|3\d)\b/.test(normalizedBg.overlay || '')
          : isDarkHexColor(normalizedBg.color || normalizedBg.gradientFrom || '#FFFFFF');

      const rawCols =
        Array.isArray(sec?.columns) && sec.columns.length > 0
          ? sec.columns
          : [{ widthPct: 100, widgets: [] }];

      const columns = rawCols.slice(0, 5).map((col) => {
        const colBgHex = col?.settings?.background?.color || '';
        const colIsDark = colBgHex ? isDarkHexColor(colBgHex) : secIsDark;

        const rawWidgets = Array.isArray(col?.widgets) ? col.widgets : [];
        const widgets = [];

        for (const w of rawWidgets.slice(0, 14)) {
          let type = String(w?.widgetType || 'RICH_TEXT').toUpperCase();

          if (!isFunnelTarget && type === 'FUNNEL_CHECKOUT') {
            continue;
          }

          if (!ALLOWED_WIDGET_TYPES.has(type)) {
            stats.fallbackWidgetsCount += 1;
            warnings.push({
              feature: `Unsupported Widget (${type})`,
              reason: `Our Visual Builder does not yet include a "${type}" widget.`,
              workaround: 'Converted to a Rich Text block so you can edit or replace it manually.',
            });
            type = 'RICH_TEXT';
          }
          if (type === 'FUNNEL_CHECKOUT') hasCheckoutWidget = true;

          const content = { ...(w?.content && typeof w.content === 'object' ? w.content : {}) };
          const kw = content.imageKeyword || category;
          delete content.imageKeyword;

          if (type === 'HTML') {
            content.html = sanitizeRawHtmlFragment(String(content.html || ''));
          } else if (type === 'IMAGE') {
            if (!isLocalMirroredUrl(content.src)) {
              content.src = pickImage(kw, true);
              stats.replacedImagesCount += 1;
            }
            if (content.link) content.link = sanitizeLink(content.link, stats, isFunnelTarget);
          } else if (type === 'TESTIMONIAL') {
            if (content.avatar && !isLocalMirroredUrl(content.avatar)) {
              delete content.avatar;
            }
          } else if (type === 'ICON_BOX') {
            if (content.customIconUrl && !isLocalMirroredUrl(content.customIconUrl)) {
              delete content.customIconUrl;
            }
          } else if (type === 'INNER_ROW') {
            const rawInnerCols = Array.isArray(content.columns) ? content.columns : [];
            content.columns = rawInnerCols.slice(0, 4).map((icol) => ({
              id: icol?.id || makeId('icol'),
              widthPct: Number(icol?.widthPct) || Number((100 / Math.max(1, rawInnerCols.length)).toFixed(2)),
              widgets: (Array.isArray(icol?.widgets) ? icol.widgets : []).slice(0, 8).map((cw) => {
                const cType = String(cw?.widgetType || 'RICH_TEXT').toUpperCase();
                const cContent = { ...(cw?.content && typeof cw.content === 'object' ? cw.content : {}) };
                delete cContent.imageKeyword;
                if (cType === 'IMAGE' && !isLocalMirroredUrl(cContent.src)) {
                  cContent.src = pickImage(category, true);
                  stats.replacedImagesCount += 1;
                }
                if (cType === 'BUTTON') {
                  cContent.url = sanitizeLink(
                    cContent.url || (isFunnelTarget ? '#funnel-checkout' : '/shop'),
                    stats,
                    isFunnelTarget
                  );
                }
                if (cType === 'IMAGE' && cContent.link) {
                  cContent.link = sanitizeLink(cContent.link, stats, isFunnelTarget);
                }
                return {
                  id: cw?.id || makeId('iw'),
                  widgetType: ALLOWED_WIDGET_TYPES.has(cType) && cType !== 'INNER_ROW' ? cType : 'RICH_TEXT',
                  content: cContent,
                  style: cw?.style && typeof cw.style === 'object' ? cw.style : {},
                  advanced: cw?.advanced && typeof cw.advanced === 'object' ? cw.advanced : { margin: '0 0 8px 0' },
                };
              }),
            }));
          } else if (type === 'IMAGE_GALLERY') {
            const count = Math.min(4, Math.max(2, Number(content.columns) || 4));
            content.columns = count;
            content.images = Array.from({ length: count }, () => pickImage(kw, false));
            stats.replacedImagesCount += count;
          } else if (type === 'BEFORE_AFTER') {
            content.beforeImage = pickImage(kw, false);
            content.afterImage = pickImage(kw, true);
            stats.replacedImagesCount += 2;
          } else if (type === 'HERO_SLIDER') {
            const rawSlides =
              Array.isArray(content.slides) && content.slides.length > 0
                ? content.slides
                : [
                    {
                      heading: rawResult?.title || fallbackTitle,
                      subtitle: 'Order today with fast nationwide delivery.',
                      buttonLabel: isFunnelTarget ? 'Order Now' : 'Shop Now',
                    },
                  ];
            content.slides = rawSlides.slice(0, 5).map((s) => {
              stats.replacedImagesCount += 1;
              return {
                ...s,
                image: pickImage(kw, true),
                buttonUrl: s.buttonUrl
                  ? sanitizeLink(s.buttonUrl, stats, isFunnelTarget)
                  : isFunnelTarget
                  ? '#funnel-checkout'
                  : '/shop',
              };
            });
          } else if (type === 'VIDEO') {
            content.url = sanitizeVideoUrl(content.url, embedVideos);
          } else if (type === 'CTA') {
            if (content.bgImage) {
              content.bgImage = pickImage(kw, false);
              stats.replacedImagesCount += 1;
            }
            content.primaryUrl = sanitizeLink(
              content.primaryUrl || (isFunnelTarget ? '#funnel-checkout' : '/shop'),
              stats,
              isFunnelTarget
            );
            if (content.secondaryUrl) {
              content.secondaryUrl = sanitizeLink(content.secondaryUrl, stats, isFunnelTarget);
            }
          } else if (type === 'BUTTON') {
            const labelLower = String(content.label || '').toLowerCase();
            const isOrderBtn = /order|buy|checkout|shop|get|claim|অর্ডার|কিনুন|সংগ্রহ/.test(
              labelLower
            );
            content.url = isOrderBtn
              ? isFunnelTarget
                ? '#funnel-checkout'
                : '/shop'
              : sanitizeLink(content.url, stats, isFunnelTarget);
          } else if (type === 'HEADING' && content.link) {
            content.link = sanitizeLink(content.link, stats, isFunnelTarget);
          } else if (type === 'NAV_MENU' && Array.isArray(content.items)) {
            content.items = content.items.map((it) => ({
              id: makeId('nav'),
              label: String(it?.label || 'Link').slice(0, 40),
              url: sanitizeLink(it?.url || '/', stats, isFunnelTarget),
              children: Array.isArray(it?.children)
                ? it.children.map((ch) => ({
                    id: makeId('sub'),
                    label: String(ch?.label || 'Item').slice(0, 40),
                    url: sanitizeLink(ch?.url || '/shop', stats, isFunnelTarget),
                  }))
                : [],
            }));
            if (content.ctaUrl) {
              content.ctaUrl = sanitizeLink(content.ctaUrl, stats, isFunnelTarget);
            }
          } else if (type === 'FAQ') {
            content.items = (Array.isArray(content.items) ? content.items : [])
              .map((it) => ({
                q: String(it?.q || it?.question || 'Question').trim(),
                a: String(it?.a || it?.answer || 'Answer details here.').trim(),
              }))
              .filter((it) => it.q);
          } else if (type === 'COMPARISON_TABLE') {
            content.colA = content.colA || 'Our Official Quality';
            content.colB = content.colB || 'Regular Market Option';
            content.rows = (Array.isArray(content.rows) ? content.rows : []).map((r) => ({
              feature: String(r?.feature || 'Feature'),
              a: String(r?.a ?? r?.ours ?? 'Yes'),
              b: String(r?.b ?? r?.others ?? 'No'),
            }));
          } else if (type === 'COUNTDOWN' && !content.targetDate) {
            content.targetDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
              .toISOString()
              .slice(0, 16);
          } else if (type === 'FUNNEL_CHECKOUT') {
            content.layoutVariant = [
              'clean-two-column',
              'cartflows-vsl-longform',
              'bento-modular',
              'obsidian-cyber-tech',
            ].includes(content.layoutVariant)
              ? content.layoutVariant
              : 'clean-two-column';
          }

          for (const key of Object.keys(content)) {
            if (
              /^(url|link|href|buttonUrl|primaryUrl|secondaryUrl|actionUrl)$/i.test(key) &&
              typeof content[key] === 'string' &&
              type !== 'VIDEO'
            ) {
              content[key] = sanitizeLink(content[key], stats, isFunnelTarget);
            }
          }

          const style =
            w?.style && typeof w.style === 'object'
              ? { ...w.style }
              : { align: { desktop: 'left', mobile: 'left' } };

          if (
            colIsDark &&
            ['HEADING', 'RICH_TEXT', 'ICON_LIST', 'NAV_MENU', 'COUNTER'].includes(type) &&
            !style.backgroundColor &&
            (!style.color || isDarkHexColor(style.color))
          ) {
            style.color = type === 'RICH_TEXT' ? '#E5E7EB' : '#FAF7F5';
          }

          widgets.push({
            id: makeId('w'),
            widgetType: type,
            content,
            style,
            advanced: {
              margin: '0 0 12px 0',
              cssClass: '',
              customCss: '',
              ...(w?.advanced && typeof w.advanced === 'object' ? w.advanced : {}),
            },
          });
        }

        const colSettings =
          col?.settings && typeof col.settings === 'object'
            ? {
                background:
                  col.settings.background?.color
                    ? { type: 'color', color: col.settings.background.color }
                    : undefined,
                padding: col.settings.padding || undefined,
                borderRadius: col.settings.borderRadius || undefined,
                boxShadow: col.settings.boxShadow || (col.settings.background?.color ? 'sm' : undefined),
              }
            : undefined;

        return {
          id: makeId('col'),
          widthPct: Number(col?.widthPct) || Number((100 / rawCols.length).toFixed(2)),
          ...(colSettings ? { settings: colSettings } : {}),
          widgets,
        };
      });

      const firstWidget = columns.flatMap((c) => c.widgets)[0];
      const sectionLabel =
        String(sec?.label || '').trim() ||
        (firstWidget?.widgetType === 'FUNNEL_CHECKOUT'
          ? 'Funnel Checkout'
          : firstWidget?.content?.text ||
            firstWidget?.content?.title ||
            `Section #${secIdx + 1}`);

      const bottomDivider = ['wave', 'curve', 'tilt', 'triangle', 'mountains', 'zigzag'].includes(
        sec?.settings?.bottomDivider
      )
        ? sec.settings.bottomDivider
        : 'none';

      return {
        id: makeId('sec'),
        label: String(sectionLabel).slice(0, 64),
        type: 'SECTION',
        settings: {
          boxed: sec?.settings?.boxed === true ? true : false,
          maxWidth: sec?.settings?.maxWidth || '1240px',
          gap: sec?.settings?.gap || '28px',
          columnsLayout:
            sec?.settings?.columnsLayout ||
            (columns.length === 2
              ? '50-50'
              : columns.length === 3
              ? '33-33-33'
              : columns.length === 4
              ? '25-25-25-25'
              : columns.length === 5
              ? '20-20-20-20-20'
              : '100'),
          background: normalizedBg,
          padding: sec?.settings?.padding || {
            desktop: '56px 24px',
            tablet: '40px 20px',
            mobile: '28px 16px',
          },
          borderRadius: sec?.settings?.boxed === true ? sec?.settings?.borderRadius || '20px' : '0px',
          ...(bottomDivider !== 'none'
            ? {
                bottomDivider,
                dividerColor: sec?.settings?.dividerColor || '#FFFFFF',
              }
            : {}),
          ...(sec?.settings?.watermark?.enabled
            ? {
                watermark: {
                  ...sec.settings.watermark,
                  image: isLocalMirroredUrl(sec.settings.watermark.image)
                    ? sec.settings.watermark.image
                    : '',
                },
              }
            : {}),
          ...(sec?.settings?.overflow ? { overflow: sec.settings.overflow } : {}),
          ...(sec?.settings?.fullWidthContent ? { fullWidthContent: true } : {}),
          visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
          animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
        },
        columns,
      };
    })
    .filter((sec) => sec.columns.some((c) => c.widgets.length > 0));

  if (isFunnelTarget && !hasCheckoutWidget) {
    sections.push({
      id: makeId('sec'),
      label: 'Funnel Order Checkout',
      type: 'SECTION',
      settings: {
        boxed: false,
        maxWidth: '1240px',
        gap: '24px',
        columnsLayout: '100',
        background: {
          type: 'color',
          color: rawResult?.style?.surfaceColor || '#FAF7F5',
          image: '',
          overlay: '',
        },
        padding: { desktop: '56px 24px', tablet: '40px 20px', mobile: '28px 14px' },
        borderRadius: '0px',
        visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
        animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
      },
      columns: [
        {
          id: makeId('col'),
          widthPct: 100,
          widgets: [
            {
              id: makeId('w'),
              widgetType: 'FUNNEL_CHECKOUT',
              content: {
                layoutVariant: 'clean-two-column',
                heading: 'Complete Your Order',
                subheading: 'Select your package and confirm delivery details below.',
                ctaText: 'Confirm Order Now',
                guaranteeText: '100% Authentic Product · Cash on Delivery Available',
              },
              style: {
                backgroundColor: rawResult?.style?.primaryColor || '#1F171A',
                color: rawResult?.style?.textColor || '#1F171A',
              },
              advanced: { margin: '0', cssClass: '', customCss: '' },
            },
          ],
        },
      ],
    });
  }

  for (const tech of detectedTech) {
    if (!warnings.some((w) => w.feature.toLowerCase().includes(tech.split(' ')[0].toLowerCase()))) {
      warnings.push({
        feature: tech,
        reason: 'Detected on the source page; custom third-party scripts/animations cannot be copied directly.',
        workaround: 'Recreated using closest native Visual Builder widgets.',
      });
    }
  }

  const VALID_NICHES = new Set([
    'ORGANIC',
    'SEASONAL_FRUITS',
    'FOOD',
    'ELECTRONICS',
    'FASHION',
    'BEAUTY',
    'HOME',
    'BOOKS',
    'KIDS',
    'COMBO',
  ]);
  const safeNiche = VALID_NICHES.has(String(rawResult?.niche || '').toUpperCase())
    ? String(rawResult.niche).toUpperCase()
    : 'COMBO';

  const pageBg =
    rawResult?.builderData?.pageSettings?.background ||
    rawResult?.style?.bgColor ||
    '#FFFFFF';

  return {
    title: String(rawResult?.title || fallbackTitle).slice(0, 140),
    niche: safeNiche,
    targetContext: isFunnelTarget ? 'FUNNEL' : 'PAGE',
    style: {
      primaryColor: rawResult?.style?.primaryColor || '#1F171A',
      accentColor: rawResult?.style?.accentColor || '#C25972',
      bgColor: pageBg,
      surfaceColor: rawResult?.style?.surfaceColor || '#FAF7F5',
      textColor: rawResult?.style?.textColor || '#1F171A',
      buttonRadius: ['rounded', 'pill', 'sharp'].includes(rawResult?.style?.buttonRadius)
        ? rawResult.style.buttonRadius
        : 'rounded',
    },
    builderData: {
      version: 2,
      pageSettings: {
        layoutMode: isFunnelTarget ? 'CANVAS' : 'DEFAULT',
        maxWidth: '1240px',
        background: pageBg,
        flushSections: true,
        customCss: '',
        googleFonts: Array.isArray(rawResult?.builderData?.pageSettings?.googleFonts)
          ? rawResult.builderData.pageSettings.googleFonts
              .map((f) => String(f || '').trim())
              .filter(Boolean)
              .slice(0, 8)
          : [],
      },
      sections,
    },
    warnings,
    stats,
  };
}

/* ─────────────────────────── SCREENSHOT SLICER ─────────────────────────── */

async function prepareScreenshotImages(buffers = []) {
  const validBuffers = (Array.isArray(buffers) ? buffers : []).filter(
    (b) => Buffer.isBuffer(b) && b.length > 0
  );
  if (validBuffers.length === 0) return [];

  if (validBuffers.length > 1) {
    const out = [];
    for (let i = 0; i < Math.min(4, validBuffers.length); i += 1) {
      const compressed = await sharp(validBuffers[i])
        .resize({ width: 1180, height: 2200, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82 })
        .toBuffer();
      out.push({
        label: `SCREENSHOT PART ${i + 1} OF ${Math.min(4, validBuffers.length)}:`,
        mimeType: 'image/jpeg',
        data: compressed.toString('base64'),
      });
    }
    return out;
  }

  const normalizedImg = sharp(validBuffers[0]).resize({
    width: 1180,
    withoutEnlargement: true,
  });
  const resizedBuf = await normalizedImg.jpeg({ quality: 84 }).toBuffer();
  const resizedMeta = await sharp(resizedBuf).metadata();
  const totalW = resizedMeta.width || 1180;
  const totalH = resizedMeta.height || 1200;

  if (totalH <= 2200) {
    return [
      {
        label: 'FULL SCREENSHOT (top to bottom):',
        mimeType: 'image/jpeg',
        data: resizedBuf.toString('base64'),
      },
    ];
  }

  const maxSlices = totalH > 4200 ? 3 : 2;
  const overlap = 140;
  const sliceH = Math.ceil((totalH + overlap * (maxSlices - 1)) / maxSlices);
  const images = [];

  for (let i = 0; i < maxSlices; i += 1) {
    const top = Math.max(0, Math.min(totalH - 100, i * (sliceH - overlap)));
    const height = Math.min(sliceH, totalH - top);
    if (height <= 80) continue;
    const tileBuf = await sharp(resizedBuf)
      .extract({ left: 0, top, width: totalW, height })
      .jpeg({ quality: 82 })
      .toBuffer();
    images.push({
      label: `SCREENSHOT SLICE ${i + 1} OF ${maxSlices} (vertical band ${top}px–${top + height}px):`,
      mimeType: 'image/jpeg',
      data: tileBuf.toString('base64'),
    });
  }
  return images;
}

/* ─────────────────────────── PUBLIC EXPORT ─────────────────────────── */

function buildRawHtmlSystemPrompt({ isFunnelTarget }) {
  return [
    'You are a world-class senior frontend engineer and pixel-accurate web designer.',
    'Generate a SINGLE, COMPLETE, SELF-CONTAINED, RESPONSIVE HTML5 document (starting with <!DOCTYPE html> and ending with </html>) that faithfully recreates the reference website/landing page design as closely as possible.',
    'STRICT OUTPUT RULES:',
    '- Output ONLY raw HTML code. Do NOT include markdown fences (```html), explanations, or commentary.',
    '- Include a complete <style> block inside <head> with modern CSS (Flexbox, Grid, custom properties, gradients, box-shadows, text-shadows, backdrop-filter blur/glassmorphism, border-radius, smooth hover transitions, and @media responsive breakpoints for desktop/tablet/mobile).',
    '- FONTS: Include the exact Google Fonts / Font Awesome <link rel="stylesheet" href="..."> tags provided in the prompt inside <head>, and apply the exact heading and body font-family + weights.',
    '- BACKGROUND IMAGES & EFFECTS: Recreate EVERY hero/section background image using background-image: url("...") with background-size: cover; background-position: center; and any dark/light gradient overlay, CSS gradients, subtle textures, soft/elevated box-shadows, and glassmorphism (backdrop-filter: blur(...)).',
    '- ICONS & GRAPHICS: Preserve real inline <svg> icons, logos, checkmarks, stars, feature badges, and wave/curve SVG section dividers (use the provided reference SVG icons or clean crisp Lucide-style inline SVGs — NEVER drop icons or replace them with raw plain text!).',
    '- Match the EXACT color palette, button colors, typography hierarchy, section backgrounds, wave/curve SVG dividers, spacing, cards, icon lists, testimonials, photo galleries, and visual proportions of the reference page.',
    '- COPY EXACT CONTENT VERBATIM: Keep ALL visible headings, subheadings, paragraphs, bullet points, button labels, prices, testimonials, badges, FAQ items, and section titles EXACTLY as they appear on the reference page or screenshot. Do NOT rewrite, summarize, or invent substitute copy (the admin will customize it later).',
    '- Prefer reusing exact Reference Source Image URLs provided in the prompt (our server mirrors them locally); only fall back to crisp royalty-free https://images.unsplash.com/photo-... URLs when no source image URL is provided. Never use broken relative paths or placeholder gray boxes.',
    '- Use inline SVGs for small icons, checkmarks, stars, and wave/curve section dividers.',
    '- Do NOT include <script> tags or inline JS event handlers (like onclick). Keep everything pure HTML + CSS.',
    isFunnelTarget
      ? '- For buy/order CTA buttons, link them to "#funnel-checkout". Where the order/checkout form belongs in the page layout, insert the exact placeholder marker: <!-- FUNNEL_CHECKOUT --> (do NOT build a fake static checkout form).'
      : '- Route shop/buy navigation links to "/shop" or section anchors (#features, #reviews, #faq).',
  ].join('\n');
}

function sanitizeRawHtmlOutput(rawText = '') {
  return sanitizeRawHtmlDocument(legacyExtractRawHtml(rawText));
}

function legacyExtractRawHtml(rawText = '') {
  let html = String(rawText || '').trim();
  html = html.replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const doctypeIdx = html.search(/<!doctype\s+html/i);
  const htmlIdx = html.search(/<html[\s>]/i);
  if (doctypeIdx > 0) {
    html = html.slice(doctypeIdx);
  } else if (doctypeIdx === -1 && htmlIdx > 0) {
    html = html.slice(htmlIdx);
  }
  const closeIdx = html.toLowerCase().lastIndexOf('</html>');
  if (closeIdx !== -1) {
    html = html.slice(0, closeIdx + '</html>'.length);
  }
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  if (!/<html[\s>]/i.test(html)) {
    html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head><body style="margin:0;font-family:system-ui,sans-serif;">${html}</body></html>`;
  }
  return html.trim();
}

export async function generateFunnelFromReference({
  mode = 'url',
  url = '',
  htmlSource = '',
  screenshotBuffer = null,
  screenshotBuffers = [],
  notes = '',
  productId = null,
  targetContext = 'FUNNEL',
  outputMode = 'builder',
  preferredProvider = 'auto',
  preferredModel = '',
  onProgress = null,
}) {
  const isFunnelTarget = String(targetContext || 'FUNNEL').toUpperCase() !== 'PAGE';
  const isRawHtmlMode = String(outputMode || 'builder').toLowerCase() === 'raw_html';

  let storeImages = [];
  let storeProductTitle = '';
  if (productId) {
    const prod = await Product.findById(productId).select('title images variants').lean();
    if (prod) {
      storeProductTitle = prod.title || '';
      storeImages = (prod.images || [])
        .map((img) => (typeof img === 'string' ? img : img?.url))
        .filter(Boolean);
    }
  }

  const allBuffers = [
    ...(Array.isArray(screenshotBuffers) ? screenshotBuffers : []),
    ...(screenshotBuffer ? [screenshotBuffer] : []),
  ].filter((b) => Buffer.isBuffer(b) && b.length > 0);

  const systemPrompt = isRawHtmlMode
    ? buildRawHtmlSystemPrompt({ isFunnelTarget })
    : buildClonerSystemPrompt({
        storeName: 'Our Store',
        isFunnelTarget,
      });

  let digest = null;
  let images = [];

  if (allBuffers.length > 0) {
    await onProgress?.({
      progressPct: 16,
      stage: `Optimizing ${allBuffers.length} screenshot(s) for AI Vision...`,
      logLine: `Prepared ${allBuffers.length} uploaded screenshot(s).`,
    });
    images = await prepareScreenshotImages(allBuffers);
  }

  if (mode === 'screenshot') {
    if (images.length === 0) {
      throw new ApiError(400, 'Please upload or paste at least one screenshot image');
    }
  } else if (mode === 'html') {
    if (!htmlSource || String(htmlSource).trim().length < 30) {
      throw new ApiError(400, 'Please paste the HTML source code of the target page');
    }
    await onProgress?.({
      progressPct: 18,
      stage: 'Extracting containers, Elementor widgets & colors from HTML...',
      logLine: 'Parsed pasted HTML source code.',
    });
    digest = extractPageDigest(String(htmlSource), 'pasted-html');
  } else {
    if (!url?.trim()) {
      throw new ApiError(400, 'Please enter a valid page URL');
    }
    await onProgress?.({
      progressPct: 14,
      stage: 'Fetching target URL & external page stylesheets...',
      logLine: `Fetching ${url.trim()} + page CSS...`,
    });
    digest = await fetchUrlDigest(url.trim(), { onProgress });
    // If Playwright captured a real rendered screenshot and user didn't upload one, feed it to Vision AI!
    if (images.length === 0 && digest?.browserScreenshotBuffer && preferredProvider !== 'groq') {
      try {
        const sliced = await prepareScreenshotImages([digest.browserScreenshotBuffer]);
        if (sliced.length > 0) {
          images = sliced.slice(0, 3);
        }
      } catch {
        // non-fatal
      }
    }
    await onProgress?.({
      progressPct: 26,
      stage: digest.usedBrowser
        ? `JS-rendered capture complete (${digest.topColors.length} palette colors)...`
        : `Extracted ${digest.topColors.length} CSS palette colors & widget tree...`,
      logLine: `Extracted blueprint${digest.usedBrowser ? ' via Playwright' : ' via HTTP'} ("${digest.title || url.trim()}" · colors: ${digest.topColors.slice(0, 4).join(', ')}).`,
    });
  }

  const promptLines = [];
  if (images.length > 0) {
    promptLines.push(
      `I am providing ${images.length} high-resolution visual slice(s)/screenshot(s) in top-to-bottom order.`
    );
  }
  if (digest) {
    promptLines.push(
      `Source: ${digest.sourceUrl}`,
      `Page Title: ${digest.title}`,
      `Meta Description: ${digest.description}`,
      `Page CSS Hex Palette (most frequent first): ${digest.topColors.join(', ') || 'None detected'}`,
      digest.buttonColors?.length
        ? `Exact CTA Button Colors from CSS: ${digest.buttonColors.join(', ')}`
        : '',
      digest.detectedFonts?.length
        ? `Detected Typography Fonts: ${digest.detectedFonts.join(', ')}`
        : '',
      digest.navLabels?.length
        ? `Detected Header Menu Links: ${digest.navLabels.join(' | ')}`
        : '',
      digest.embedVideos?.length
        ? `Detected Public Video Embeds: ${digest.embedVideos.join(', ')}`
        : '',
      `Detected Images Count: ${digest.imageCount} (Image cues: ${digest.imageAlts.join(' | ') || 'none'})`,
      `Detected Special Scripts: ${digest.detectedTech.join(', ') || 'None'}`
    );
  }
  promptLines.push(
    'Recreate EVERY horizontal section & multi-column card row in exact top-to-bottom order, matching the exact CSS button colors, hero background image/overlay, wave dividers, testimonials, checklists, 3/4-column image-box grids, photo gallery, and typography hierarchy!',
    'Use full-bleed sections ("boxed": false, "borderRadius": "0px") and replace any dummy Latin lorem ipsum with natural, persuasive sales copy matching the topic.',
    storeProductTitle ? `Target product for our store: "${storeProductTitle}"` : '',
    notes?.trim() ? `Extra admin instructions: ${notes.trim()}` : ''
  );
  if (digest?.outline) {
    promptLines.push('', 'Complete DOM & Widget Blueprint (in exact reading order):', digest.outline);
  }

  if (isRawHtmlMode) {
    const rawWarnings = [];
    let workingHtml = '';
    let usedProvider = preferredProvider;
    let usedModel = preferredModel;
    let usedKeyLabel = '';
    let usedFallbacks = [];
    let continuationCount = 0;
    let sectionsClonedCount = 0;

    const sectionSnapshots = Array.isArray(digest?.sectionSnapshots)
      ? digest.sectionSnapshots
      : [];

    // ── Path A: Exact Section-by-Section Cloning (URL + Playwright section snapshots) ──
    if (sectionSnapshots.length >= 2) {
      const total = sectionSnapshots.length;
      const sectionChunks = [];

      await onProgress?.({
        progressPct: 30,
        stage: `Captured ${total} sections — designing each section carefully...`,
        logLine: `Exact section-by-section mode active: cloning ${total} section(s) individually with exact computed CSS & cropped screenshots.`,
      });

      for (let i = 0; i < total; i += 1) {
        const sec = sectionSnapshots[i];
        const secNum = i + 1;
        const pct = Math.round(30 + (i / total) * 56);
        const label = String(sec.label || `Section ${secNum}`).slice(0, 46);

        await onProgress?.({
          progressPct: pct,
          stage: `Designing section ${secNum}/${total}: ${label}...`,
          logLine: `[${secNum}/${total}] Building "${label}" (${sec.images?.length || 0} images, ${sec.buttons?.length || 0} buttons)...`,
        });

        const secImages = [];
        if (sec.screenshotBuffer && preferredProvider !== 'groq') {
          secImages.push({
            label: `EXACT SCREENSHOT CROP OF SECTION ${secNum} OF ${total}:`,
            mimeType: 'image/jpeg',
            data: sec.screenshotBuffer.toString('base64'),
          });
        }

        const userPrompt = buildSectionUserPrompt({
          sec,
          index: i,
          total,
          digest,
          hasSectionImage: secImages.length > 0,
          storeProductTitle,
          notes,
        });

        let chunk = null;
        let lastSectionError = '';
        for (let attempt = 1; attempt <= 2; attempt += 1) {
          try {
            const secRes = await invokeBuilderAi({
              systemPrompt: SECTION_SYSTEM_PROMPT,
              userPrompt,
              images: secImages,
              preferredProvider,
              preferredModel,
              expectJson: false,
            });
            usedProvider = secRes.provider || usedProvider;
            usedModel = secRes.model || usedModel;
            usedKeyLabel = secRes.keyLabel || usedKeyLabel;
            if (Array.isArray(secRes.fallbacksUsed) && secRes.fallbacksUsed.length) {
              usedFallbacks = [...new Set([...usedFallbacks, ...secRes.fallbacksUsed])];
            }
            const parsed = extractStyleAndMarkup(secRes.rawText, secNum);
            if (parsed.html && parsed.html.length >= 60) {
              chunk = parsed;
              break;
            }
            lastSectionError = 'AI returned empty or too-short markup';
          } catch (err) {
            lastSectionError = err?.message || 'AI request failed';
            if (attempt === 2) {
              await onProgress?.({
                progressPct: pct + 1,
                stage: `Section ${secNum}/${total} AI failed — using exact DOM fallback...`,
                logLine: `[${secNum}/${total}] AI failed (${lastSectionError}); preserved exact section via deterministic fallback.`,
              });
            }
          }
        }

        if (!chunk) {
          chunk = buildSectionFallbackFragment(sec, secNum);
          rawWarnings.push({
            feature: `Section ${secNum} (${label}) fallback used`,
            reason: lastSectionError || 'AI response failed or returned empty markup for this section.',
            workaround: 'Exact text, background, images, and buttons were preserved deterministically.',
          });
        } else {
          // ── Pass 2: Careful Visual Refine (fixes negative margins, positioning, overlaps & missed backgrounds) ──
          await onProgress?.({
            progressPct: Math.min(88, Math.round(30 + ((i + 0.55) / total) * 56)),
            stage: `Polishing section ${secNum}/${total} (backgrounds, overlaps & positioning)...`,
            logLine: `[${secNum}/${total}] Pass 2 audit: verifying ${sec.innerBackgrounds?.length || 0} inner bg(s), ${sec.overlapsAndPositions?.length || 0} positioned/negative-margin element(s)...`,
          });
          try {
            const refineRes = await invokeBuilderAi({
              systemPrompt: SECTION_REFINE_SYSTEM_PROMPT,
              userPrompt: buildSectionRefinePrompt({
                sec,
                index: i,
                total,
                draftCss: chunk.css,
                draftHtml: chunk.html,
                hasSectionImage: secImages.length > 0,
              }),
              images: secImages,
              preferredProvider: usedProvider || preferredProvider,
              preferredModel: usedModel || preferredModel,
              expectJson: false,
            });
            const refined = extractStyleAndMarkup(refineRes.rawText, secNum);
            if (refined.html && refined.html.length >= Math.max(80, chunk.html.length * 0.55)) {
              chunk = refined;
            }
          } catch {
            // Keep Pass 1 chunk safely if Pass 2 times out
          }
        }

        sectionChunks.push(chunk);
      }
      sectionsClonedCount = sectionChunks.length;

      workingHtml = assembleSectionedDocument({
        title: storeProductTitle || digest?.title || (isFunnelTarget ? 'AI Cloned Funnel' : 'AI Cloned Page'),
        digest,
        sectionChunks,
        isFunnelTarget,
      });

      await onProgress?.({
        progressPct: 89,
        stage: 'Assembled all sections — mirroring images locally & sanitizing...',
        logLine: `Stitched ${sectionChunks.length}/${total} sections (${workingHtml.length} chars) via ${String(usedProvider || 'ai').toUpperCase()} (${usedModel || 'default'}).`,
      });
    }
    // ── Path B: Multi-Slice Screenshot Section-by-Section Mode ──
    else if (mode === 'screenshot' && images.length >= 2) {
      const total = images.length;
      const sectionChunks = [];

      await onProgress?.({
        progressPct: 30,
        stage: `Designing ${total} screenshot bands one by one...`,
        logLine: `Screenshot band-by-band mode active: cloning ${total} horizontal slice(s) individually.`,
      });

      for (let i = 0; i < total; i += 1) {
        const secNum = i + 1;
        const pct = Math.round(30 + (i / total) * 56);
        await onProgress?.({
          progressPct: pct,
          stage: `Designing visual band ${secNum}/${total}...`,
          logLine: `[${secNum}/${total}] Cloning screenshot slice ${secNum}...`,
        });

        const bandPrompt = [
          `Study the attached screenshot slice (${secNum} of ${total}, top-to-bottom order) and recreate EVERY visible element PIXEL-CLOSELY.`,
          `Prefix EVERY custom CSS class with "s${secNum}-" and wrap the markup in a root element with class="sec-${secNum}".`,
          'Match exact colors, background gradients, fonts, shadows, card grids, badges, testimonials, icons, and exact verbatim text.',
          'Point any Order Now / Buy Now CTA buttons to href="#funnel-checkout".',
          storeProductTitle ? `Target product context: "${storeProductTitle}"` : '',
          notes?.trim() ? `Extra admin instructions: ${notes.trim()}` : '',
        ].filter(Boolean).join('\n');

        try {
          const bandRes = await invokeBuilderAi({
            systemPrompt: SECTION_SYSTEM_PROMPT,
            userPrompt: bandPrompt,
            images: [images[i]],
            preferredProvider,
            preferredModel,
            expectJson: false,
          });
          usedProvider = bandRes.provider || usedProvider;
          usedModel = bandRes.model || usedModel;
          usedKeyLabel = bandRes.keyLabel || usedKeyLabel;
          if (Array.isArray(bandRes.fallbacksUsed) && bandRes.fallbacksUsed.length) {
            usedFallbacks = [...new Set([...usedFallbacks, ...bandRes.fallbacksUsed])];
          }
          const parsed = extractStyleAndMarkup(bandRes.rawText, secNum);
          sectionChunks.push(parsed);
        } catch (err) {
          rawWarnings.push({
            feature: `Screenshot band ${secNum} failed`,
            reason: err.message,
            workaround: 'Try regenerating or editing this band manually in HTML Studio.',
          });
        }
      }

      workingHtml = assembleSectionedDocument({
        title: storeProductTitle || (isFunnelTarget ? 'AI Cloned Funnel' : 'AI Cloned Page'),
        digest: digest || {},
        sectionChunks,
        isFunnelTarget,
      });
    }
    // ── Path C: Single-shot fallback (tiny screenshot / pasted HTML / HTTP-only URL) ──
    else {
      const rawPromptLines = [
        images.length > 0
          ? `I am providing ${images.length} high-resolution screenshot(s) in top-to-bottom order. Recreate this design PIXEL-CLOSELY as a complete, standalone HTML5 + CSS document.`
          : 'Recreate EVERY section, color, font, card, button, wave divider, testimonial, gallery, and layout proportion of the reference page PIXEL-CLOSELY as a complete, standalone HTML5 + CSS document.',
        digest ? `Source: ${digest.sourceUrl}` : '',
        digest?.title ? `Page Title: ${digest.title}` : '',
        digest?.description ? `Meta Description: ${digest.description}` : '',
        digest?.topColors?.length ? `Exact CSS Color Palette: ${digest.topColors.join(', ')}` : '',
        digest?.buttonColors?.length ? `Exact CTA Button Colors: ${digest.buttonColors.join(', ')}` : '',
        digest?.detectedFonts?.length ? `Detected Typography Fonts: ${digest.detectedFonts.join(', ')}` : '',
        digest?.headingFont ? `Computed Heading font-family: ${digest.headingFont}` : '',
        digest?.bodyFont ? `Computed Body font-family: ${digest.bodyFont}` : '',
        digest?.fontLinks?.length
          ? `Exact Font & Icon CSS Links to include in <head>:\n${digest.fontLinks.join('\n')}`
          : '',
        digest?.cssBgImages?.length
          ? `Exact Section/Hero Background Image URLs (apply via CSS background-image: url(...) with cover/center!):\n${digest.cssBgImages.join('\n')}`
          : '',
        digest?.cssGradients?.length
          ? `Exact CSS Gradients:\n${digest.cssGradients.slice(0, 8).join('\n')}`
          : '',
        digest?.cssShadows?.length
          ? `Exact Box Shadows (apply to cards/buttons/elevated blocks):\n${digest.cssShadows.slice(0, 8).join('\n')}`
          : '',
        digest?.cssTextShadows?.length
          ? `Exact Text Shadows:\n${digest.cssTextShadows.join('\n')}`
          : '',
        digest?.cssBackdropFilters?.length
          ? `Glassmorphism / Backdrop Blur Effects: ${digest.cssBackdropFilters.join(', ')}`
          : '',
        digest?.cssBorderRadii?.length
          ? `Border Radius Tokens: ${digest.cssBorderRadii.join(', ')}`
          : '',
        digest?.svgIcons?.length
          ? `Reference Inline SVG Icons & Dividers (reuse/adapt cleanly):\n${digest.svgIcons.slice(0, 6).join('\n')}`
          : '',
        digest?.navLabels?.length ? `Header Menu Links: ${digest.navLabels.join(' | ')}` : '',
        digest?.imageAlts?.length ? `Visual Image Cues: ${digest.imageAlts.join(' | ')}` : '',
        digest?.imageUrls?.length
          ? `Reference Source Image URLs (reuse exact matching ones; our server mirrors them locally):\n${digest.imageUrls.slice(0, 20).join('\n')}`
          : '',
        storeProductTitle ? `Target product for our store: "${storeProductTitle}"` : '',
        storeImages.length > 0 ? `Use these store product image URLs where appropriate: ${storeImages.slice(0, 6).join(', ')}` : '',
        notes?.trim() ? `Extra admin instructions: ${notes.trim()}` : '',
        digest?.outline ? `\nComplete Reference Blueprint:\n${digest.outline}` : '',
      ];

      const aiRes = await invokeBuilderAi({
        systemPrompt,
        userPrompt: rawPromptLines.filter(Boolean).join('\n'),
        images,
        preferredProvider,
        preferredModel,
        expectJson: false,
        onProgress,
      });
      usedProvider = aiRes.provider;
      usedModel = aiRes.model;
      usedKeyLabel = aiRes.keyLabel || usedKeyLabel;
      usedFallbacks = aiRes.fallbacksUsed || usedFallbacks;

      // If output was truncated before </html>, seamlessly request up to 2 continuations
      let combinedRaw = String(aiRes.rawText || '');
      while (
        !/<\/html>/i.test(combinedRaw) &&
        combinedRaw.length >= 400 &&
        continuationCount < 2
      ) {
        continuationCount += 1;
        await onProgress?.({
          progressPct: 84 + continuationCount * 2,
          stage: `Output truncated — continuing HTML (part ${continuationCount + 1})...`,
          logLine: `HTML stopped before </html> (${combinedRaw.length} chars). Requesting continuation #${continuationCount}...`,
        });
        try {
          const contRes = await invokeBuilderAi({
            systemPrompt:
              'You are continuing a truncated HTML5 document. Output ONLY the remaining HTML starting EXACTLY after the last characters given below. Do NOT repeat previous HTML, do NOT add markdown fences, and finish cleanly with </body></html>.',
            userPrompt: `LAST 1200 CHARACTERS GENERATED SO FAR:\n${combinedRaw.slice(-1200)}\n\nContinue seamlessly from the exact end above and finish the document through </html>.`,
            images: [],
            preferredProvider: aiRes.provider,
            preferredModel: aiRes.model,
            expectJson: false,
          });
          const chunk = String(contRes.rawText || '')
            .replace(/^```(?:html)?\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();
          if (!chunk || chunk.length < 20) break;
          combinedRaw = `${combinedRaw}\n${chunk}`;
        } catch {
          break;
        }
      }
      if (!/<\/html>/i.test(combinedRaw)) {
        rawWarnings.push({
          feature: 'Truncated HTML output',
          reason: 'The page was very long and the AI response ended before </html>.',
          workaround: 'Missing closing tags were repaired automatically; review the bottom section in HTML Studio.',
        });
      }
      workingHtml = combinedRaw;

      await onProgress?.({
        progressPct: 90,
        stage: 'Mirroring external images to local storage & sanitizing HTML...',
        logLine: `AI returned HTML via ${aiRes.provider.toUpperCase()} (${aiRes.model}). Mirroring images locally...`,
      });
    }

    workingHtml = sanitizeRawHtmlOutput(workingHtml);
    const mirrorRes = await mirrorExternalImagesInHtml(workingHtml, digest?.sourceUrl || '');
    workingHtml = mirrorRes.html;
    if (mirrorRes.failedCount > 0) {
      rawWarnings.push({
        feature: `${mirrorRes.failedCount} image(s) could not be mirrored`,
        reason: 'The source server blocked downloading or timed out on some images.',
        workaround: 'Those URLs were left as-is; you can replace any broken image in HTML Studio Click-to-Edit.',
      });
    }
    if (digest?.detectedTech?.length) {
      for (const tech of digest.detectedTech) {
        rawWarnings.push({
          feature: tech,
          reason: 'Dynamic JS/WebGL/canvas effects cannot execute inside the locked-down HTML sandbox.',
          workaround: 'Static layout and CSS styling were preserved.',
        });
      }
    }
    if (digest?.usedBrowser === false && mode === 'url') {
      rawWarnings.push({
        feature: 'HTTP-only fetch used',
        reason: 'Headless browser rendering was unavailable for this run.',
        workaround: 'If any JS-rendered section is missing, upload a screenshot or paste HTML source.',
      });
    }

    const rawHtml = workingHtml;
    const title =
      storeProductTitle || digest?.title || (isFunnelTarget ? 'AI Cloned Funnel' : 'AI Cloned Page');

    return {
      outputMode: 'raw_html',
      renderMode: 'raw_html',
      title: String(title).slice(0, 140),
      niche: 'COMBO',
      targetContext: isFunnelTarget ? 'FUNNEL' : 'PAGE',
      rawHtml,
      style: {
        primaryColor: digest?.buttonColors?.[0] || digest?.topColors?.[0] || '#1F171A',
        accentColor: digest?.buttonColors?.[1] || digest?.topColors?.[1] || '#C25972',
        bgColor: '#FFFFFF',
        surfaceColor: '#FAF7F5',
        textColor: '#1F171A',
        buttonRadius: 'rounded',
      },
      builderData: {
        version: 2,
        pageSettings: {
          layoutMode: isFunnelTarget ? 'CANVAS' : 'DEFAULT',
          maxWidth: '1240px',
          background: '#FFFFFF',
          flushSections: true,
        },
        sections: [],
      },
      warnings: rawWarnings,
      stats: {
        replacedImagesCount: storeImages.length,
        mirroredImagesCount: mirrorRes.mirroredCount,
        failedImagesCount: mirrorRes.failedCount,
        continuationsUsed: continuationCount,
        sectionsClonedCount,
        usedBrowser: Boolean(digest?.usedBrowser),
        replacedLinksCount: 0,
        fallbackWidgetsCount: 0,
        htmlBytes: Buffer.byteLength(rawHtml, 'utf8'),
      },
      sourceMode: mode,
      sourceUrl: digest?.sourceUrl || '',
      aiMeta: {
        provider: usedProvider,
        model: usedModel,
        keyLabel: usedKeyLabel,
        fallbacksUsed: usedFallbacks,
      },
    };
  }

  // ── Builder Mode: Exact Section-by-Section Cloning with Real Mirrored Images & 2-Pass Refine ──
  const builderSnapshots = Array.isArray(digest?.sectionSnapshots)
    ? digest.sectionSnapshots
    : [];
  if (builderSnapshots.length >= 2) {
    const total = builderSnapshots.length;
    await onProgress?.({
      progressPct: 28,
      stage: `Mirroring real images across ${total} sections...`,
      logLine: `Builder section-by-section mode active: mirroring real assets from ${total} section(s)...`,
    });

    const rawUrls = collectSnapshotImageUrls(builderSnapshots);
    const mirrorBatch = await mirrorImageUrlsBatch(rawUrls, digest?.sourceUrl || '');
    const remappedSnapshots = builderSnapshots.map((s) =>
      remapSectionSnapshotUrls(s, mirrorBatch.urlMap)
    );

    const clonedSections = [];
    const builderWarnings = [];
    let hybridSectionsCount = 0;
    let usedProvider = preferredProvider;
    let usedModel = preferredModel;
    let usedKeyLabel = '';
    let usedFallbacks = [];

    const buildHybridSectionFor = async (sec, i, pct, label, reasonNote) => {
      const secNum = i + 1;
      const secImages = [];
      if (builderSnapshots[i]?.screenshotBuffer && preferredProvider !== 'groq') {
        secImages.push({
          label: `EXACT SCREENSHOT CROP OF SECTION ${secNum} OF ${total}:`,
          mimeType: 'image/jpeg',
          data: builderSnapshots[i].screenshotBuffer.toString('base64'),
        });
      }
      await onProgress?.({
        progressPct: pct,
        stage: `Hybrid HTML block for section ${secNum}/${total}: ${label}...`,
        logLine: `[${secNum}/${total}] High-complexity section (${reasonNote}) — preserving exact visuals as a scoped HTML widget.`,
      });
      const hRes = await invokeBuilderAi({
        systemPrompt: SECTION_SYSTEM_PROMPT,
        userPrompt: buildSectionUserPrompt({
          sec,
          index: i,
          total,
          digest,
          hasSectionImage: secImages.length > 0,
          notes,
        }),
        images: secImages,
        preferredProvider,
        preferredModel,
        expectJson: false,
      });
      usedProvider = hRes.provider || usedProvider;
      usedModel = hRes.model || usedModel;
      usedKeyLabel = hRes.keyLabel || usedKeyLabel;
      if (Array.isArray(hRes.fallbacksUsed) && hRes.fallbacksUsed.length) {
        usedFallbacks = [...new Set([...usedFallbacks, ...hRes.fallbacksUsed])];
      }
      let parsed = extractStyleAndMarkup(hRes.rawText, secNum);
      if (parsed.html && parsed.html.length >= 60) {
        try {
          const refH = await invokeBuilderAi({
            systemPrompt: SECTION_REFINE_SYSTEM_PROMPT,
            userPrompt: buildSectionRefinePrompt({
              sec,
              index: i,
              total,
              draftCss: parsed.css,
              draftHtml: parsed.html,
              hasSectionImage: secImages.length > 0,
            }),
            images: secImages,
            preferredProvider: usedProvider || preferredProvider,
            preferredModel: usedModel || preferredModel,
            expectJson: false,
          });
          const refined = extractStyleAndMarkup(refH.rawText, secNum);
          if (refined.html && refined.html.length >= Math.max(80, parsed.html.length * 0.55)) {
            parsed = refined;
          }
        } catch {
          // keep Pass 1
        }
        hybridSectionsCount += 1;
        builderWarnings.push({
          feature: `Section ${secNum} (${label}) → Hybrid HTML Block`,
          reason: `Preserved intricate layout (${reasonNote}) as a scoped HTML widget inside the Builder.`,
          workaround: 'You can edit this block directly in the HTML widget Content tab while all other sections remain native drag-and-drop widgets.',
        });
        return buildHybridHtmlBuilderSection({
          sec,
          index: i,
          css: parsed.css,
          html: normalizeOrderLinks(parsed.html),
        });
      }
      return null;
    };

    for (let i = 0; i < total; i += 1) {
      const sec = remappedSnapshots[i];
      const secNum = i + 1;
      const pct = Math.round(32 + (i / total) * 52);
      const label = String(sec.label || `Section ${secNum}`).slice(0, 46);
      const complexity = assessSectionComplexity(sec);

      // High-complexity section → go straight to scoped Hybrid HTML widget for pixel perfection!
      if (complexity.isComplex) {
        try {
          const hybridSec = await buildHybridSectionFor(
            sec,
            i,
            pct,
            label,
            complexity.reasons.join(', ') || 'complex layered layout'
          );
          if (hybridSec) {
            clonedSections.push(hybridSec);
            continue;
          }
        } catch {
          // fall through to native Builder attempt
        }
      }

      await onProgress?.({
        progressPct: pct,
        stage: `Building section ${secNum}/${total}: ${label}...`,
        logLine: `[${secNum}/${total}] Converting "${label}" to native Builder widgets (${sec.images?.length || 0} real images)...`,
      });

      const secImages = [];
      if (builderSnapshots[i]?.screenshotBuffer && preferredProvider !== 'groq') {
        secImages.push({
          label: `EXACT SCREENSHOT CROP OF SECTION ${secNum} OF ${total}:`,
          mimeType: 'image/jpeg',
          data: builderSnapshots[i].screenshotBuffer.toString('base64'),
        });
      }

      let secJson = null;
      let lastErr = '';
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        try {
          const secRes = await invokeBuilderAi({
            systemPrompt: BUILDER_SECTION_SYSTEM_PROMPT,
            userPrompt: buildBuilderSectionUserPrompt({
              sec,
              index: i,
              total,
              digest,
              hasSectionImage: secImages.length > 0,
              notes,
            }),
            images: secImages,
            preferredProvider,
            preferredModel,
            expectJson: true,
          });
          usedProvider = secRes.provider || usedProvider;
          usedModel = secRes.model || usedModel;
          usedKeyLabel = secRes.keyLabel || usedKeyLabel;
          if (Array.isArray(secRes.fallbacksUsed) && secRes.fallbacksUsed.length) {
            usedFallbacks = [...new Set([...usedFallbacks, ...secRes.fallbacksUsed])];
          }
          if (secRes.parsed && Array.isArray(secRes.parsed.columns) && secRes.parsed.columns.length > 0) {
            secJson = secRes.parsed;
            break;
          }
          lastErr = 'AI returned empty section JSON';
        } catch (err) {
          lastErr = err?.message || 'AI request failed';
        }
      }

      if (!secJson) {
        // Try Hybrid HTML widget before dropping to deterministic basic fallback!
        try {
          const hybridFallback = await buildHybridSectionFor(
            sec,
            i,
            pct,
            label,
            'native widget JSON failed'
          );
          if (hybridFallback) {
            clonedSections.push(hybridFallback);
            continue;
          }
        } catch {
          // fall through to deterministic native fallback
        }
        secJson = buildDeterministicBuilderSectionFallback(sec, i);
        builderWarnings.push({
          feature: `Section ${secNum} (${label}) fallback used`,
          reason: lastErr || 'AI failed to generate valid JSON for this section.',
          workaround: 'Exact headings, mirrored images, background, and buttons were preserved as native widgets.',
        });
      } else {
        // Pass 2: Audit drafted Builder section JSON for missed images, overlaps, watermarks & colors
        await onProgress?.({
          progressPct: Math.min(86, Math.round(32 + ((i + 0.55) / total) * 52)),
          stage: `Refining section ${secNum}/${total} (images, watermarks & overlaps)...`,
          logLine: `[${secNum}/${total}] Pass 2 Builder JSON audit...`,
        });
        try {
          const refRes = await invokeBuilderAi({
            systemPrompt: BUILDER_SECTION_REFINE_SYSTEM_PROMPT,
            userPrompt: buildBuilderSectionRefinePrompt({
              sec,
              index: i,
              total,
              draftSection: secJson,
              hasSectionImage: secImages.length > 0,
            }),
            images: secImages,
            preferredProvider: usedProvider || preferredProvider,
            preferredModel: usedModel || preferredModel,
            expectJson: true,
          });
          if (refRes.parsed && Array.isArray(refRes.parsed.columns) && refRes.parsed.columns.length > 0) {
            secJson = refRes.parsed;
          }
        } catch {
          // Keep Pass 1 section safely
        }
      }

      clonedSections.push(secJson);
    }

    const googleFonts = extractGoogleFontNames(digest);
    const assembled = {
      title: storeProductTitle || digest?.title || (isFunnelTarget ? 'AI Cloned Funnel' : 'AI Cloned Page'),
      niche: 'COMBO',
      style: {
        primaryColor: digest?.buttonColors?.[0] || digest?.topColors?.[0] || '#1F171A',
        accentColor: digest?.buttonColors?.[1] || digest?.topColors?.[1] || '#C25972',
        bgColor: '#FFFFFF',
        surfaceColor: '#FAF7F5',
        textColor: '#1F171A',
        buttonRadius: 'rounded',
      },
      builderData: {
        version: 2,
        pageSettings: {
          layoutMode: isFunnelTarget ? 'CANVAS' : 'DEFAULT',
          maxWidth: '1240px',
          background: '#FFFFFF',
          flushSections: true,
          googleFonts,
        },
        sections: clonedSections,
      },
      warnings: builderWarnings,
    };

    const sanitized = sanitizeBuilderOutput(assembled, {
      detectedTech: digest?.detectedTech || [],
      embedVideos: digest?.embedVideos || [],
      storeImages,
      fallbackTitle: assembled.title,
      isFunnelTarget,
    });

    return {
      ...sanitized,
      stats: {
        ...sanitized.stats,
        mirroredImagesCount: mirrorBatch.mirroredCount,
        failedImagesCount: mirrorBatch.failedCount,
        sectionsClonedCount: clonedSections.length,
        hybridSectionsCount,
        usedBrowser: true,
      },
      sourceMode: mode,
      sourceUrl: digest?.sourceUrl || '',
      aiMeta: {
        provider: usedProvider,
        model: usedModel,
        keyLabel: usedKeyLabel,
        fallbacksUsed: usedFallbacks,
      },
    };
  }

  const aiRes = await invokeBuilderAi({
    systemPrompt,
    userPrompt: promptLines.filter(Boolean).join('\n'),
    images,
    preferredProvider,
    preferredModel,
    expectJson: true,
    onProgress,
  });

  await onProgress?.({
    progressPct: 88,
    stage: 'Applying full-bleed styles, safe images & widget validation...',
    logLine: `AI responded via ${aiRes.provider.toUpperCase()} (${aiRes.model}). Finalizing builder tree...`,
  });

  const sanitized = sanitizeBuilderOutput(aiRes.parsed, {
    detectedTech: digest?.detectedTech || [],
    embedVideos: digest?.embedVideos || [],
    storeImages,
    fallbackTitle:
      storeProductTitle || digest?.title || (isFunnelTarget ? 'AI Cloned Funnel' : 'AI Cloned Page'),
    isFunnelTarget,
  });

  return {
    ...sanitized,
    sourceMode: mode,
    sourceUrl: digest?.sourceUrl || '',
    aiMeta: {
      provider: aiRes.provider,
      model: aiRes.model,
      keyLabel: aiRes.keyLabel,
      fallbacksUsed: aiRes.fallbacksUsed || [],
    },
  };
}

function sanitizeHtmlFragment(rawText = '') {
  let frag = String(rawText || '').trim();
  frag = frag.replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/i, '').trim();
  frag = frag.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  frag = frag.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  return frag.trim();
}

function extractMatchingCssRules(fullHtml = '', fragments = []) {
  const cssBlocks = [];
  for (const m of String(fullHtml || '').matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    if (m[1]) cssBlocks.push(m[1]);
  }
  const allCss = cssBlocks.join('\n');
  if (!allCss.trim()) return '';

  const classSet = new Set();
  const idSet = new Set();
  for (const frag of fragments) {
    for (const m of String(frag || '').matchAll(/class=["']([^"']+)["']/gi)) {
      for (const cls of m[1].split(/\s+/)) {
        const c = cls.trim();
        if (c && !c.startsWith('data-studio-')) classSet.add(c);
      }
    }
    for (const m of String(frag || '').matchAll(/id=["']([^"']+)["']/gi)) {
      if (m[1].trim()) idSet.add(m[1].trim());
    }
  }

  const matched = [];
  for (const m of allCss.matchAll(/([^{}@]+)\{([^{}]+)\}/g)) {
    const sel = m[1].trim();
    const body = m[2].trim().replace(/\s+/g, ' ');
    if (!sel || !body) continue;
    let relevant = false;
    for (const cls of classSet) {
      if (sel.includes(`.${cls}`)) {
        relevant = true;
        break;
      }
    }
    if (!relevant) {
      for (const id of idSet) {
        if (sel.includes(`#${id}`)) {
          relevant = true;
          break;
        }
      }
    }
    if (relevant) matched.push(`${sel} { ${body} }`);
    if (matched.join('\n').length > 3500) break;
  }

  // Also grab :root CSS variables so AI understands color tokens
  const rootMatch = allCss.match(/:root\s*\{([^}]+)\}/i);
  const rootLine = rootMatch ? `:root { ${rootMatch[1].trim().replace(/\s+/g, ' ')} }` : '';

  return [rootLine, ...matched].filter(Boolean).join('\n').slice(0, 4000);
}

function normalizeRefImages(list = []) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (let i = 0; i < list.length && out.length < 4; i += 1) {
    const item = list[i];
    if (!item || typeof item !== 'object') continue;
    const rawData = String(item.data || '')
      .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
      .trim();
    if (!rawData || rawData.length > 6_000_000) continue;
    const mimeType = /^image\/(?:png|jpeg|jpg|webp)$/i.test(String(item.mimeType || ''))
      ? String(item.mimeType).toLowerCase().replace('image/jpg', 'image/jpeg')
      : 'image/jpeg';
    out.push({
      label: String(item.label || `USER ATTACHED REFERENCE IMAGE ${out.length + 1}:`).slice(0, 100),
      mimeType,
      data: rawData,
    });
  }
  return out;
}

function formatConversationHistory(history = []) {
  if (!Array.isArray(history) || history.length === 0) return '';
  const lines = history
    .slice(-10)
    .map((turn, idx) => {
      const role = turn?.role === 'assistant' ? 'ASSISTANT' : 'USER';
      const scopeTag = turn?.scope === 'selected' ? ' [selected element]' : turn?.scope === 'batch' ? ' [multiple elements]' : '';
      const text = String(turn?.text || '').trim().replace(/\s+/g, ' ').slice(0, 280);
      return text ? `${idx + 1}. ${role}${scopeTag}: ${text}` : '';
    })
    .filter(Boolean);
  return lines.length > 0
    ? `CONVERSATION HISTORY (recent edits in this session — keep track of what was changed earlier!):\n${lines.join('\n')}`
    : '';
}

export async function editRawHtmlWithAi({
  currentHtml = '',
  selectedHtml = '',
  selectedHtmls = [],
  selectedStyleContext = '',
  conversationHistory = [],
  referenceImages = [],
  referenceUrl = '',
  referenceHtml = '',
  instruction = '',
  preferredProvider = 'auto',
  preferredModel = '',
}) {
  const cleanList = (Array.isArray(selectedHtmls) ? selectedHtmls : [])
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .slice(0, 20);
  const cleanSelected = String(selectedHtml || '').trim();
  const cleanCurrent = String(currentHtml || '').trim();
  const cleanInstruction = String(instruction || '').trim();
  if (!cleanInstruction) {
    throw new ApiError(400, 'Please enter an edit instruction for AI');
  }

  const refImages = normalizeRefImages(referenceImages);
  const historyBlock = formatConversationHistory(conversationHistory);
  const cleanRefHtml = String(referenceHtml || '').trim().slice(0, 32000);
  const cleanRefUrl = String(referenceUrl || '').trim();
  let refUrlBlock = '';
  if (cleanRefUrl && /^https?:\/\//i.test(cleanRefUrl)) {
    try {
      const refDigest = await fetchUrlDigest(cleanRefUrl, {});
      if (refDigest) {
        refUrlBlock = [
          `REFERENCE URL PROVIDED BY USER: ${refDigest.sourceUrl || cleanRefUrl}`,
          refDigest.title ? `Title: ${refDigest.title}` : '',
          refDigest.topColors?.length ? `Palette: ${refDigest.topColors.slice(0, 8).join(', ')}` : '',
          refDigest.buttonColors?.length ? `Button Colors: ${refDigest.buttonColors.slice(0, 5).join(', ')}` : '',
          refDigest.detectedFonts?.length ? `Fonts: ${refDigest.detectedFonts.slice(0, 5).join(', ')}` : '',
          refDigest.imageUrls?.length ? `Image URLs: ${refDigest.imageUrls.slice(0, 8).join(', ')}` : '',
          refDigest.outline ? `Blueprint:\n${String(refDigest.outline).slice(0, 4500)}` : '',
        ]
          .filter(Boolean)
          .join('\n');
      }
    } catch {
      refUrlBlock = `REFERENCE URL PROVIDED BY USER: ${cleanRefUrl} (could not fetch live content; use URL directly if user asked to link/embed it)`;
    }
  }

  const extraRefsBlock = [
    historyBlock,
    refImages.length > 0
      ? `ATTACHED VISUAL REFERENCE: ${refImages.length} image(s) attached. Follow the visual style, colors, layout, or content shown in the image(s) as requested.`
      : '',
    refUrlBlock,
    cleanRefHtml
      ? `REFERENCE HTML/CSS CODE PROVIDED BY USER (adapt, copy, or insert as requested):\n${cleanRefHtml}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  // If user attached reference images, automatically route to Gemini Vision (Groq active models are text-only)
  const resolvedProvider = refImages.length > 0 ? 'gemini' : preferredProvider;
  const resolvedModel = refImages.length > 0 && preferredProvider === 'groq' ? '' : preferredModel;

  // Batch multi-element surgical mode (Shift+Click multiple elements!)
  if (cleanList.length >= 2) {
    const systemPrompt = [
      'You are an expert frontend engineer editing MULTIPLE selected HTML elements from a landing page in a single pass.',
      'STRICT RULES:',
      '- Apply the user edit instruction directly and visibly to EVERY provided HTML item.',
      '- For ANY visual, color, background, font, shadow, spacing, border, or layout change, apply it using inline style="..." attributes directly on the element (do NOT invent new CSS class names because <head> styles are not editable here!).',
      '- Preserve existing inline <i>/<span> Font Awesome or <svg> icons unless asked to remove/change them.',
      `- Return ONLY a valid JSON object of the exact shape {"items": ["<updated html for item 0>", "<updated html for item 1>", ...]} with EXACTLY ${cleanList.length} strings in the exact same order.`,
      '- Do NOT include <!DOCTYPE>, <html>, <head>, <body>, markdown fences (```json), or commentary.',
      '- Do NOT include <script> tags or inline JS event handlers (like onclick).',
    ].join('\n');

    const numbered = cleanList
      .map((frag, idx) => `--- ITEM ${idx} ---\n${frag}`)
      .join('\n\n');

    const userPrompt = [
      `USER EDIT INSTRUCTION (apply to all ${cleanList.length} items):\n${cleanInstruction}`,
      extraRefsBlock ? `\n${extraRefsBlock}` : '',
      '',
      `SELECTED HTML ITEMS (${cleanList.length}):`,
      numbered,
      '',
      `REMINDER: Apply "${cleanInstruction}" using inline style="..." where visual changes are requested.`,
    ]
      .filter(Boolean)
      .join('\n');

    const aiRes = await invokeBuilderAi({
      systemPrompt,
      userPrompt,
      images: refImages,
      preferredProvider: resolvedProvider,
      preferredModel: resolvedModel,
      expectJson: false,
    });

    const parsed = parseJsonFromAiText(aiRes.rawText);
    const rawItems = Array.isArray(parsed?.items) ? parsed.items : null;
    if (!rawItems || rawItems.length !== cleanList.length) {
      throw new ApiError(
        502,
        `AI returned ${rawItems ? rawItems.length : 0} items instead of ${cleanList.length}. Please retry.`
      );
    }

    const fragments = rawItems.map((item) =>
      sanitizeRawHtmlFragment(sanitizeHtmlFragment(String(item || '')))
    );

    return {
      isBatch: true,
      fragments,
      aiMeta: {
        provider: aiRes.provider,
        model: aiRes.model,
        keyLabel: aiRes.keyLabel,
        fallbacksUsed: aiRes.fallbacksUsed || [],
      },
    };
  }

  // Fast surgical fragment mode: edit ONLY the single selected element/section!
  const effectiveSingle = cleanSelected || cleanList[0] || '';
  if (effectiveSingle.length > 0) {
    const matchingCss = extractMatchingCssRules(cleanCurrent, [effectiveSingle]);
    const systemPrompt = [
      'You are an expert frontend engineer editing ONLY ONE selected HTML element/section from a landing page.',
      'The user may write commands in ENGLISH or BENGALI (বাংলা) — understand both naturally (e.g. "উপরে উঠাও" = reduce margin-top / negative margin-top, "নিচে নামাও" = increase margin-top, "বড় করো" = increase font-size/width, "ছোট করো" = decrease size, "মাঝখানে আনো" = center align/margin auto, "ডানে/বামে" = move right/left, "ব্যাকগ্রাউন্ড বদলাও" = change background, "গোল করো" = border-radius, "ফাঁকা কমাও/বাড়াও" = adjust padding/gap/margin, "ছায়া দাও" = box-shadow).',
      'STRICT RULES:',
      '- Apply the user edit instruction directly and visibly to the provided HTML fragment.',
      '- CRITICAL: For ANY color, background, gradient, font, shadow, spacing, margin, negative margin, position, z-index, size, border, alignment, or grid/flex layout change, apply it using inline style="..." attributes directly on the target element(s) so it overrides stylesheet rules cleanly. Do NOT invent new CSS class names because <head> styles are not editable in this mode!',
      '- Preserve ALL existing classes, <img> src URLs, <i> Font Awesome / <svg> icons, and child content unless asked to remove/change them.',
      '- Return ONLY the updated HTML fragment for that single element/section (no <!DOCTYPE html>, no <html>, no <head>, no <body>, no markdown fences ```html, no explanation).',
      '- Do NOT include <script> tags or inline JS event handlers (like onclick).',
    ].join('\n');

    const runFragAttempt = async (extraWarning = '') => {
      const userPrompt = [
        `USER EDIT INSTRUCTION (MUST APPLY FULLY):\n${cleanInstruction}`,
        extraWarning ? `\nIMPORTANT CORRECTION:\n${extraWarning}` : '',
        extraRefsBlock ? `\n${extraRefsBlock}` : '',
        selectedStyleContext ? `\nCURRENT LIVE COMPUTED STYLES OF SELECTED ELEMENT:\n${selectedStyleContext}` : '',
        matchingCss ? `\nCURRENT PAGE CSS RULES AFFECTING THIS ELEMENT (reference so you know existing margin/position/colors/layout!):\n${matchingCss}` : '',
        '',
        'SELECTED HTML ELEMENT/SECTION TO MODIFY:',
        effectiveSingle,
        '',
        `REMINDER: Apply "${cleanInstruction}" visibly using inline style="..." attributes (preserving existing styles you should keep). Output ONLY the modified HTML fragment.`,
      ]
        .filter(Boolean)
        .join('\n');

      const aiRes = await invokeBuilderAi({
        systemPrompt,
        userPrompt,
        images: refImages,
        preferredProvider: resolvedProvider,
        preferredModel: resolvedModel,
        expectJson: false,
      });

      const fragmentHtml = sanitizeRawHtmlFragment(sanitizeHtmlFragment(aiRes.rawText));
      const changedChars = countRoughCharDiff(effectiveSingle, fragmentHtml);
      return { aiRes, fragmentHtml, changedChars };
    };

    let fragAttempt = await runFragAttempt();
    if (fragAttempt.changedChars === 0 || !fragAttempt.fragmentHtml) {
      fragAttempt = await runFragAttempt(
        'Your previous response returned the element unchanged! You MUST modify its inline style="..." attributes and/or text/structure to fulfill the instruction visibly.'
      );
    }
    if (fragAttempt.changedChars === 0 || !fragAttempt.fragmentHtml) {
      throw new ApiError(
        422,
        'AI returned this section unchanged. Please describe the change more specifically (e.g. colors, text, columns).'
      );
    }

    return {
      isFragment: true,
      fragmentHtml: fragAttempt.fragmentHtml,
      changedChars: fragAttempt.changedChars,
      aiMeta: {
        provider: fragAttempt.aiRes.provider,
        model: fragAttempt.aiRes.model,
        keyLabel: fragAttempt.aiRes.keyLabel,
        fallbacksUsed: fragAttempt.aiRes.fallbacksUsed || [],
      },
    };
  }

function isRedesignInstruction(instruction = '') {
  return /redesign|re-design|restyle|rebrand|theme|dark\s*mode|light\s*mode|new\s+design|revamp|overhaul|modernize|layout\s+change|palette|color\s+scheme|make\s+(?:the\s+)?(?:whole|entire|full)\s+page|change\s+(?:the\s+)?(?:whole|entire|full)\s+page|রি\s*ডিজাইন|রিডিজাইন|নতুন\s*ডিজাইন|থিম|ডিজাইন\s*(?:পরিবর্তন|চেঞ্জ|বদল)|স্টাইল\s*(?:পরিবর্তন|চেঞ্জ)|সম্পূর্ণ\s*(?:পরিবর্তন|বদল|রিডিজাইন)|পুরো\s*পেজ|পুরা\s*পেজ/i.test(
    String(instruction || '')
  );
}

function normalizeForDiff(html = '') {
  return String(html || '').replace(/\s+/g, ' ').trim();
}

function countRoughCharDiff(a = '', b = '') {
  const sa = normalizeForDiff(a);
  const sb = normalizeForDiff(b);
  if (sa === sb) return 0;
  let diff = Math.abs(sa.length - sb.length);
  const len = Math.min(sa.length, sb.length);
  for (let i = 0; i < len; i += 1) {
    if (sa.charCodeAt(i) !== sb.charCodeAt(i)) diff += 1;
  }
  return diff;
}

  if (!cleanCurrent || cleanCurrent.length < 20) {
    throw new ApiError(400, 'Current HTML content is empty');
  }

  const isRedesign = isRedesignInstruction(cleanInstruction);
  const hadCheckoutMarker = /<!--\s*FUNNEL_CHECKOUT\s*-->|\{\{\s*FUNNEL_CHECKOUT\s*\}\}|data-funnel-checkout/i.test(
    cleanCurrent
  );

  // Groq free tier rejects very large (>22KB) full-HTML rewrite payloads; route straight to Gemini if auto/large
  const effectiveProvider =
    refImages.length > 0
      ? 'gemini'
      : preferredProvider === 'groq' && cleanCurrent.length > 22000
      ? 'gemini'
      : preferredProvider;
  const effectiveModel =
    refImages.length > 0 && preferredProvider === 'groq'
      ? ''
      : preferredProvider === 'groq' && cleanCurrent.length > 22000
      ? 'gemini-3.5-flash-lite'
      : resolvedModel;

  const systemPrompt = isRedesign
    ? [
        'You are an award-winning senior frontend designer & engineer COMPLETELY REDESIGNING an existing standalone HTML5 + CSS landing page.',
        'CRITICAL RULES:',
        '- You MUST apply a DRAMATIC, unmistakable visual redesign matching the user instruction! Do NOT return the original HTML or original CSS palette unchanged.',
        '- Rewrite the <style> block thoroughly: update :root CSS variables, page & section background colors, gradients, hero styling, card layouts, borders, shadows, button colors/shapes, typography hierarchy, and spacing.',
        '- Preserve the core business text, headings, product/service details, pricing, real image URLs (src="..."), and any <!-- FUNNEL_CHECKOUT --> marker (unless the instruction asks to change copy/images).',
        '- Keep CSS clean, compact, and responsive (@media for mobile).',
        '- Output ONLY the complete updated HTML5 document starting with <!DOCTYPE html> and ending with </html>. No markdown fences (```html), no commentary.',
        '- Do NOT include <script> tags or inline JS event handlers (like onclick).',
      ].join('\n')
    : [
        'You are an expert frontend engineer editing an existing standalone HTML5 + CSS landing page.',
        'STRICT RULES:',
        '- Apply EVERY change requested by the user instruction accurately and visibly.',
        '- Preserve untouched sections, layout, image URLs, fonts, and responsive CSS intact unless asked to change them.',
        '- Output ONLY the complete updated HTML5 document (starting with <!DOCTYPE html> and ending with </html>). Do NOT include markdown fences (```html) or explanations.',
        '- Do NOT include <script> tags or inline JS event handlers (like onclick).',
      ].join('\n');

  const buildFullPrompt = (extraWarning = '') =>
    [
      `USER INSTRUCTION (MUST APPLY FULLY):\n${cleanInstruction}`,
      extraWarning ? `\nIMPORTANT CORRECTION:\n${extraWarning}` : '',
      extraRefsBlock ? `\n${extraRefsBlock}` : '',
      '',
      'CURRENT HTML DOCUMENT:',
      cleanCurrent,
      '',
      `REMINDER — APPLY THIS INSTRUCTION NOW:\n${cleanInstruction}`,
      'Output ONLY the complete modified <!DOCTYPE html>...</html> document.',
    ]
      .filter(Boolean)
      .join('\n');

  const runAttempt = async (extraWarning = '') => {
    const aiRes = await invokeBuilderAi({
      systemPrompt,
      userPrompt: buildFullPrompt(extraWarning),
      images: refImages,
      preferredProvider: effectiveProvider,
      preferredModel: effectiveModel,
      expectJson: false,
    });
    let htmlOut = sanitizeRawHtmlOutput(aiRes.rawText);
    // Preserve checkout marker if the page originally had one and AI dropped it
    if (
      hadCheckoutMarker &&
      !/<!--\s*FUNNEL_CHECKOUT\s*-->|\{\{\s*FUNNEL_CHECKOUT\s*\}\}|data-funnel-checkout/i.test(htmlOut)
    ) {
      htmlOut = /<\/body>/i.test(htmlOut)
        ? htmlOut.replace(/<\/body>/i, '\n<!-- FUNNEL_CHECKOUT -->\n</body>')
        : `${htmlOut}\n<!-- FUNNEL_CHECKOUT -->`;
    }
    const changedChars = countRoughCharDiff(cleanCurrent, htmlOut);
    return { aiRes, htmlOut, changedChars };
  };

  let attempt = await runAttempt();
  const minExpectedDiff = isRedesign ? Math.max(120, Math.floor(cleanCurrent.length * 0.015)) : 1;

  if (attempt.changedChars < minExpectedDiff) {
    attempt = await runAttempt(
      'Your previous response returned the page virtually unchanged! You MUST visibly modify the <style> block (:root colors, backgrounds, buttons, card styles, typography) and/or requested HTML elements to fulfill the user instruction completely.'
    );
  }

  if (attempt.changedChars === 0) {
    throw new ApiError(
      422,
      'AI returned the page unchanged. Please give a more specific instruction (e.g. specify colors/sections) or select a specific section to edit.'
    );
  }

  return {
    isFragment: false,
    isRedesign,
    changedChars: attempt.changedChars,
    rawHtml: attempt.htmlOut,
    aiMeta: {
      provider: attempt.aiRes.provider,
      model: attempt.aiRes.model,
      keyLabel: attempt.aiRes.keyLabel,
      fallbacksUsed: attempt.aiRes.fallbacksUsed || [],
      autoSwitchedFromGroq: preferredProvider === 'groq' && cleanCurrent.length > 22000,
    },
  };
}
