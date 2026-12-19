import dns from 'dns/promises';
import net from 'net';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { getOmnichannelConfig } from './omnichannel.service.js';
import { recordAiUsage } from './aiUsage.service.js';

const rrCursor = { gemini: 0, groq: 0 };

// In-memory 90s circuit breaker for overloaded/rate-limited models (per worker)
const modelCooldownUntil = new Map();
const MODEL_COOLDOWN_MS = 90_000;

let jobTtlIndexEnsured = false;

const ALLOWED_WIDGET_TYPES = new Set([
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
  honey: [
    'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1471943311424-646960669fbc?auto=format&fit=crop&w=1000&q=80',
  ],
  food: [
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1000&q=80',
  ],
  fruit: [
    'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=1000&q=80',
  ],
  jewelry: [
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1000&q=80',
  ],
  fashion: [
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1000&q=80',
  ],
  beauty: [
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=80',
  ],
  perfume: [
    'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1000&q=80',
  ],
  electronics: [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1000&q=80',
  ],
  home: [
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80',
  ],
  book: [
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=1000&q=80',
  ],
  kids: [
    'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=1000&q=80',
  ],
  general: [
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=80',
  ],
};

function makeId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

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
      ? 'Parsing pasted HTML structure & palette...'
      : 'Connecting to reference URL & extracting layout...';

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

  // Execute asynchronously in background so HTTP never times out!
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

/* ─────────────────────────── HTML DIGEST EXTRACTOR ─────────────────────────── */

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
  const ytWatchRegex = /https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/gi;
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

function extractPageDigest(html = '', sourceUrl = '') {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);

  // Detect colors from styles
  const colorMatches = html.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [];
  const colorFreq = new Map();
  for (const raw of colorMatches) {
    const hex = raw.toUpperCase();
    if (['#FFF', '#FFFFFF', '#000', '#000000'].includes(hex)) continue;
    colorFreq.set(hex, (colorFreq.get(hex) || 0) + 1);
  }
  const topColors = [...colorFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([c]) => c);

  // Detect technical features that genuinely exceed static Visual Builder widgets
  const detectedTech = [];
  if (/<canvas\b/i.test(html)) detectedTech.push('Interactive <canvas> / WebGL graphics');
  if (/lottie|bodymovin/i.test(html)) detectedTech.push('Lottie JSON vector animations');
  if (/three\.min\.js|gsap|scrolltrigger/i.test(html)) {
    detectedTech.push('GSAP / Scroll-triggered custom JS animations');
  }

  const embedVideos = extractPublicEmbedVideos(html);
  const navLabels = extractNavLinksSummary(html);

  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const imgAlts = imgTags
    .map((tag) => {
      const m = tag.match(/\balt=["']([^"']{2,80})["']/i);
      return m ? decodeHtmlEntities(m[1]) : '';
    })
    .filter(Boolean)
    .slice(0, 14);

  let body = html;
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) body = bodyMatch[1];

  // Insert section boundary markers before stripping tags so AI preserves band structure!
  const withMarkers = body
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|head)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(section|header|footer)\b([^>]*)>/gi, (_, tag, attrs) => {
      const bgMatch = attrs.match(/#[0-9a-fA-F]{3,6}/);
      const clsMatch = attrs.match(/class=["']([^"']{1,80})["']/i);
      const hint = [bgMatch?.[0], clsMatch?.[1]].filter(Boolean).join(' ').slice(0, 60);
      return `<h2>--- SECTION (${tag.toUpperCase()}${hint ? `: ${hint}` : ''}) ---</h2>`;
    });

  const blockRegex =
    /<(h1|h2|h3|h4|p|li|button|a|blockquote|summary|th|td|span)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const blocks = [];
  let match;
  while ((match = blockRegex.exec(withMarkers)) !== null && blocks.length < 220) {
    const tag = match[1].toLowerCase();
    const text = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ' '));
    if (!text || text.length < 2) continue;
    if (tag === 'span' && text.length < 10) continue;
    if (blocks.length > 0 && blocks[blocks.length - 1].text === text) continue;
    blocks.push({
      tag: text.startsWith('--- SECTION') ? 'SECTION' : tag,
      text: text.slice(0, 260),
    });
  }

  const outline = blocks.map((b) => `[${b.tag.toUpperCase()}] ${b.text}`).join('\n');

  return {
    sourceUrl,
    title: decodeHtmlEntities(titleMatch?.[1] || ''),
    description: decodeHtmlEntities(descMatch?.[1] || ''),
    topColors,
    navLabels,
    embedVideos,
    imageCount: imgTags.length,
    imageAlts: imgAlts,
    detectedTech,
    outline: outline.slice(0, 15000),
    isLikelyBlocked:
      blocks.filter((b) => b.tag !== 'SECTION').length < 3 ||
      /just a moment|cloudflare|enable javascript and cookies to continue|verify you are human|attention required/i.test(
        `${titleMatch?.[1] || ''} ${outline.slice(0, 600)}`
      ),
  };
}

async function fetchUrlDigest(rawUrl) {
  const safeUrl = await assertPublicHttpUrl(rawUrl);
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

  const digest = extractPageDigest(html, resp.url || safeUrl);
  if (digest.isLikelyBlocked) {
    throw new ApiError(
      422,
      'This website uses Cloudflare / anti-bot protection so its layout cannot be fetched by URL. Switch to "From Screenshot" or "Paste HTML Code" tab!'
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
  // Trim trailing incomplete string or comma and close open brackets/braces
  let s = jsonStr.trim();
  const stack = [];
  let inString = false;
  let escaped = false;
  let lastValidEnd = 0;

  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{' || ch === '[') {
      stack.push(ch);
    } else if (ch === '}' || ch === ']') {
      stack.pop();
      if (stack.length <= 3) {
        lastValidEnd = i + 1;
      }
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

function getModelTimeoutMs(modelName = '', isLastCandidate = false) {
  // Experimental / high-demand 3.x models fail fast (20s) so fallback kicks in smoothly!
  if (/gemini-3|preview|exp/i.test(modelName) && !isLastCandidate) {
    return 20_000;
  }
  return 36_000;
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
  onProgress,
}) {
  const candidateModels = Array.from(
    new Set(
      [
        model || 'gemini-3.8-flash',
        ...(Array.isArray(fallbackModels) ? fallbackModels : []),
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
      ].filter(Boolean)
    )
  );

  // Order non-cooled-down models first, keeping cooled-down ones only as last resort
  const keyId = String(keyItem?.id || keyItem?.label || 'gem');
  const activeCandidates = candidateModels.filter((m) => !isModelInCooldown(`${keyId}:${m}`));
  const cooledCandidates = candidateModels.filter((m) => isModelInCooldown(`${keyId}:${m}`));
  const orderedModels = [...activeCandidates, ...cooledCandidates];

  const fallbacksUsed = [];
  let lastErrMsg = '';

  for (let idx = 0; idx < orderedModels.length; idx += 1) {
    const targetModel = orderedModels[idx];
    const isLast = idx === orderedModels.length - 1;
    const timeoutMs = getModelTimeoutMs(targetModel, isLast);
    const cooldownKey = `${keyId}:${targetModel}`;

    await onProgress?.({
      progressPct: Math.min(72, 26 + idx * 16),
      stage:
        idx === 0
          ? `Generating layout with ${targetModel}...`
          : `Fallback #${idx}: Switching to ${targetModel}...`,
      logLine:
        idx === 0
          ? `Calling primary model ${targetModel} (${Math.round(timeoutMs / 1000)}s budget)...`
          : `Switched to fallback model ${targetModel} (${lastErrMsg || 'previous busy'})`,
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
            temperature: 0.2,
            maxOutputTokens: 12288,
            responseMimeType: 'application/json',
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

        const isNonRetryableKeyErr =
          resp.status === 400 && /API key not valid|API_KEY_INVALID/i.test(errMsg);
        if (isNonRetryableKeyErr || resp.status === 403) {
          throw new Error(errMsg);
        }

        if ([429, 500, 502, 503, 504].includes(resp.status)) {
          markModelCooldown(cooldownKey);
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

      const parsed = parseJsonFromAiText(text);
      if (!parsed || !Array.isArray(parsed?.builderData?.sections) || parsed.builderData.sections.length === 0) {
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
      const isTimeout = err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout|aborted/i.test(err.message);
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

      if (isTimeout) {
        markModelCooldown(cooldownKey);
      }
      fallbacksUsed.push({ model: targetModel, reason });
    }
  }

  throw new Error(lastErrMsg || 'All Gemini fallback models failed');
}

async function callGroqJson({ apiKey, keyItem, model, systemPrompt, userPrompt, onProgress }) {
  const chosenModel = model || 'llama-3.3-70b-versatile';
  await onProgress?.({
    progressPct: 68,
    stage: `Fallback: Generating layout with Groq (${chosenModel})...`,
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
        max_tokens: 7500,
        response_format: { type: 'json_object' },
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
      throw new Error(msg);
    }

    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('Groq returned empty response');

    const parsed = parseJsonFromAiText(text);
    recordAiUsage({
      provider: 'groq',
      keyItem,
      model: chosenModel,
      statusCode: 200,
      ok: true,
    });
    return { parsed, provider: 'groq', model: chosenModel, fallbacksUsed: [] };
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
    throw err;
  }
}

async function invokeBuilderAi({ systemPrompt, userPrompt, images = [], onProgress }) {
  const hasImages = Array.isArray(images) && images.length > 0;
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const errors = [];

  const geminiKeys = getOrderedKeys(cfg.aiGeminiKeys, 'gemini');
  for (const keyItem of geminiKeys) {
    try {
      const res = await callGeminiJson({
        apiKey: keyItem.key,
        keyItem,
        model: cfg.aiFunnelGeminiModel || cfg.aiGeminiModel || 'gemini-3.8-flash',
        fallbackModels: Array.isArray(cfg.aiFunnelFallbackModels)
          ? cfg.aiFunnelFallbackModels
          : ['gemini-2.5-flash', 'gemini-2.5-flash-lite'],
        systemPrompt,
        userPrompt,
        images,
        onProgress,
      });
      return { ...res, keyLabel: keyItem.label || 'Gemini' };
    } catch (err) {
      errors.push(`gemini(${keyItem.label || 'key'}): ${err.message}`);
    }
  }

  if (hasImages) {
    throw new ApiError(
      400,
      errors.length > 0
        ? `Screenshot analysis failed across configured Gemini models: ${errors.join(' | ')}`
        : 'No enabled Gemini API key found. Add a Gemini API key in Inbox & AI Settings to analyze screenshots.'
    );
  }

  // URL / HTML text modes can also fall back to Groq keys!
  const groqKeys = getOrderedKeys(cfg.aiGroqKeys, 'groq');
  for (const keyItem of groqKeys) {
    try {
      const res = await callGroqJson({
        apiKey: keyItem.key,
        keyItem,
        model: cfg.aiGroqModel || 'llama-3.3-70b-versatile',
        systemPrompt,
        userPrompt,
        onProgress,
      });
      return { ...res, keyLabel: keyItem.label || 'Groq' };
    } catch (err) {
      errors.push(`groq(${keyItem.label || 'key'}): ${err.message}`);
    }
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
Inspect the provided screenshot slice(s) and/or HTML structure VERY carefully and recreate EVERY SINGLE visible horizontal section in EXACT top-to-bottom order, matching:
- Exact background hex color of every section (light, ivory, dark charcoal, deep green, blush, etc.) and high-contrast text color
- Exact boxed vs full-bleed width and column split ("100", "50-50", "33-33-33", "25-25-25-25", "25-75", "75-25")
- Exact button colors, rounded/pill/sharp shape, text alignment, and typography sizes
- Exact number of cards/items per row (e.g. 4 benefit cards in a row -> "25-25-25-25" 4-column section!)
- Top navigation header (with dropdowns, logo, search, cart, CTA) using NAV_MENU when visible
- Interactive product showcase tabs (e.g. "All", "New Arrivals", "Best Sellers") using PRODUCT_GRID with "showTabs": true and "tabs": [...]
- Blog/post sections using POSTS_GRID, hero sliders using HERO_SLIDER, YouTube/Vimeo videos using VIDEO

CRITICAL RULES:
1. DO NOT skip, merge, or summarize sections! Emit 1 section per horizontal band in exact top-to-bottom sequence.
2. NEVER copy external/competitor image URLs or copyrighted logos! Put a short descriptive keyword in "imageKeyword" (e.g. "honey", "food", "fruit", "jewelry", "fashion", "beauty", "perfume", "electronics", "home", "book", "kids", "general").
3. NEVER copy external/private links! ${ctaRule}
4. ALWAYS keep the exact language of the target page (Bangla stays Bangla, English stays English).
5. Our builder natively supports NAV_MENU dropdowns, PRODUCT_GRID interactive filter tabs, POSTS_GRID, CATEGORY_GRID, PRODUCT_CAROUSEL, HERO_SLIDER, COMPARISON_TABLE, BEFORE_AFTER, FAQ, TABS, COUNTDOWN, COUNTER, PROGRESS_BAR, TRUST_STRIP. Do NOT list those as limitations!
6. Only list genuine unreplicable features in "warnings" (e.g. custom 3D WebGL canvas, proprietary interactive calculator, custom paid font). Keep text concise.

Widget content shapes (ONLY use listed widgetType values):
- NAV_MENU: { brandText, brandSubtext?, showLogo: true, showSearch: true, showCart: true, ctaLabel?, ctaUrl?, accentColor?, items: [{ label, url, children?: [{ label, url }] }] }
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
- PRODUCT_GRID: { eyebrow?, title?, subtitle?, limit: 4|8, columns: 2|3|4|5, filter: "FEATURED"|"NEWEST"|"TOP_RATED"|"PRICE_LOW", showTabs: true|false, tabStyle: "pills"|"underline"|"boxed", tabs?: [{ label, filter: "NEWEST"|"FEATURED"|"TOP_RATED"|"PRICE_LOW", category: "" }] }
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
  "imageCategory": "honey|food|fruit|jewelry|fashion|beauty|perfume|electronics|home|book|kids|general",
  "style": {
    "primaryColor": "#1F171A",
    "accentColor": "#C25972",
    "bgColor": "#FAF7F5",
    "surfaceColor": "#FFFFFF",
    "textColor": "#1F171A",
    "buttonRadius": "rounded|pill|sharp"
  },
  "builderData": {
    "version": 2,
    "pageSettings": {
      "layoutMode": "${isFunnelTarget ? 'CANVAS' : 'DEFAULT'}",
      "maxWidth": "1280px",
      "background": "#FAF7F5",
      "customCss": ""
    },
    "sections": [
      {
        "label": "Short human section name (e.g. Top Header, Hero Banner, 4-Col Benefits)",
        "settings": {
          "boxed": true,
          "maxWidth": "1280px",
          "gap": "24px",
          "columnsLayout": "100|50-50|33-33-33|25-25-25-25|25-75|75-25",
          "background": { "type": "color", "color": "#FFFFFF", "image": "", "overlay": "" },
          "padding": { "desktop": "48px 24px", "tablet": "32px 20px", "mobile": "24px 16px" },
          "borderRadius": "20px"
        },
        "columns": [
          {
            "widthPct": 100,
            "widgets": [
              {
                "widgetType": "HEADING",
                "content": { "text": "...", "tag": "h1", "eyebrow": "..." },
                "style": { "align": { "desktop": "left", "mobile": "center" }, "color": "#1F171A", "backgroundColor": "", "fontSize": { "desktop": "38px", "mobile": "26px" }, "fontWeight": "700", "borderRadius": "" }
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
  if (/honey|ghee|oil|organic|spice|tea|coffee/.test(k)) return 'honey';
  if (/mango|fruit|apple|berry|orange|date/.test(k)) return 'fruit';
  if (/food|snack|cake|burger|meal|kitchen|sweet|biryani/.test(k)) return 'food';
  if (/jewel|ring|earring|pin|necklace|bangle|gold|silver|pearl/.test(k)) return 'jewelry';
  if (/saree|panjabi|dress|cloth|shirt|fashion|apparel|shoe|bag/.test(k)) return 'fashion';
  if (/perfume|attar|fragrance|scent|oud/.test(k)) return 'perfume';
  if (/cream|serum|skin|beauty|makeup|hair|cosmetic|soap/.test(k)) return 'beauty';
  if (/phone|watch|earbud|headphone|tech|gadget|electronic|charger|speaker/.test(k)) {
    return 'electronics';
  }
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

  const category = detectImagePoolKey(rawResult?.imageCategory || rawResult?.niche || 'general');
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
    .slice(0, 24)
    .map((sec, secIdx) => {
      const secBgColor = sec?.settings?.background?.color || '#FFFFFF';
      const secIsDark = isDarkHexColor(secBgColor);

      const rawCols =
        Array.isArray(sec?.columns) && sec.columns.length > 0
          ? sec.columns
          : [{ widthPct: 100, widgets: [] }];

      const columns = rawCols.slice(0, 4).map((col) => {
        const rawWidgets = Array.isArray(col?.widgets) ? col.widgets : [];
        const widgets = [];

        for (const w of rawWidgets.slice(0, 14)) {
          let type = String(w?.widgetType || 'RICH_TEXT').toUpperCase();

          // Strip funnel-only checkout widget when cloning into a regular CMS Page!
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

          if (type === 'IMAGE') {
            content.src = pickImage(kw, true);
            stats.replacedImagesCount += 1;
            if (content.link) content.link = sanitizeLink(content.link, stats, isFunnelTarget);
          } else if (type === 'IMAGE_GALLERY') {
            const count = Math.min(4, Math.max(2, Number(content.columns) || 3));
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
            const isOrderBtn = /order|buy|checkout|shop|অর্ডার|কিনুন|সংগ্রহ/.test(labelLower);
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

          // Auto-fix dark-on-dark invisible text contrast!
          const style =
            w?.style && typeof w.style === 'object'
              ? { ...w.style }
              : { align: { desktop: 'left', mobile: 'left' } };

          if (
            secIsDark &&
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

        return {
          id: makeId('col'),
          widthPct: Number(col?.widthPct) || Number((100 / rawCols.length).toFixed(2)),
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

      return {
        id: makeId('sec'),
        label: String(sectionLabel).slice(0, 64),
        type: 'SECTION',
        settings: {
          boxed: sec?.settings?.boxed !== false,
          maxWidth: sec?.settings?.maxWidth || '1280px',
          gap: sec?.settings?.gap || '24px',
          columnsLayout:
            sec?.settings?.columnsLayout ||
            (columns.length === 2
              ? '50-50'
              : columns.length === 3
              ? '33-33-33'
              : columns.length === 4
              ? '25-25-25-25'
              : '100'),
          background: sec?.settings?.background || {
            type: 'color',
            color: '#FFFFFF',
            image: '',
            overlay: '',
          },
          padding: sec?.settings?.padding || {
            desktop: '44px 24px',
            tablet: '32px 20px',
            mobile: '24px 16px',
          },
          borderRadius: sec?.settings?.borderRadius ?? '20px',
          visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
          animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
        },
        columns,
      };
    })
    .filter((sec) => sec.columns.some((c) => c.widgets.length > 0));

  // Always guarantee Funnel Checkout section is present when targetContext is FUNNEL
  if (isFunnelTarget && !hasCheckoutWidget) {
    sections.push({
      id: makeId('sec'),
      label: 'Funnel Order Checkout',
      type: 'SECTION',
      settings: {
        boxed: true,
        maxWidth: '1280px',
        gap: '24px',
        columnsLayout: '100',
        background: { type: 'color', color: '#FFFFFF', image: '', overlay: '' },
        padding: { desktop: '36px 24px', tablet: '28px 20px', mobile: '20px 12px' },
        borderRadius: '20px',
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

  const pageBg =
    rawResult?.builderData?.pageSettings?.background ||
    rawResult?.style?.bgColor ||
    '#FAF7F5';

  return {
    title: String(rawResult?.title || fallbackTitle).slice(0, 140),
    niche: rawResult?.niche || 'COMBO',
    targetContext: isFunnelTarget ? 'FUNNEL' : 'PAGE',
    style: {
      primaryColor: rawResult?.style?.primaryColor || '#1F171A',
      accentColor: rawResult?.style?.accentColor || '#C25972',
      bgColor: pageBg,
      surfaceColor: rawResult?.style?.surfaceColor || '#FFFFFF',
      textColor: rawResult?.style?.textColor || '#1F171A',
      buttonRadius: ['rounded', 'pill', 'sharp'].includes(rawResult?.style?.buttonRadius)
        ? rawResult.style.buttonRadius
        : 'rounded',
    },
    builderData: {
      version: 2,
      pageSettings: {
        layoutMode: isFunnelTarget ? 'CANVAS' : 'DEFAULT',
        maxWidth: '1280px',
        background: pageBg,
        customCss: '',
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

  // Multiple separate screenshots uploaded (e.g. Top, Middle, Bottom)
  if (validBuffers.length > 1) {
    const out = [];
    for (let i = 0; i < Math.min(4, validBuffers.length); i += 1) {
      const compressed = await sharp(validBuffers[i])
        .resize({ width: 1180, height: 2200, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 80 })
        .toBuffer();
      out.push({
        label: `SCREENSHOT PART ${i + 1} OF ${Math.min(4, validBuffers.length)}:`,
        mimeType: 'image/jpeg',
        data: compressed.toString('base64'),
      });
    }
    return out;
  }

  // Single screenshot: slice vertically into up to 3 crisp overlapping bands if very tall
  const normalizedImg = sharp(validBuffers[0]).resize({
    width: 1180,
    withoutEnlargement: true,
  });
  const resizedBuf = await normalizedImg.jpeg({ quality: 82 }).toBuffer();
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
      .jpeg({ quality: 80 })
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

export async function generateFunnelFromReference({
  mode = 'url',
  url = '',
  htmlSource = '',
  screenshotBuffer = null,
  screenshotBuffers = [],
  notes = '',
  productId = null,
  targetContext = 'FUNNEL',
  onProgress = null,
}) {
  const isFunnelTarget = String(targetContext || 'FUNNEL').toUpperCase() !== 'PAGE';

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

  const systemPrompt = buildClonerSystemPrompt({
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
      stage: 'Extracting sections, colors & copy from pasted HTML...',
      logLine: 'Parsed pasted HTML source code.',
    });
    digest = extractPageDigest(String(htmlSource), 'pasted-html');
  } else {
    if (!url?.trim()) {
      throw new ApiError(400, 'Please enter a valid page URL');
    }
    await onProgress?.({
      progressPct: 15,
      stage: 'Fetching target URL & analyzing DOM structure...',
      logLine: `Fetching ${url.trim()}...`,
    });
    digest = await fetchUrlDigest(url.trim());
    await onProgress?.({
      progressPct: 24,
      stage: `Extracted ${digest.topColors.length} palette colors & page outline...`,
      logLine: `Extracted outline ("${digest.title || url.trim()}").`,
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
      `Detected Palette Hex Colors: ${digest.topColors.join(', ') || 'None detected'}`,
      digest.navLabels?.length ? `Detected Header Menu Links: ${digest.navLabels.join(' | ')}` : '',
      digest.embedVideos?.length ? `Detected Public Video Embeds: ${digest.embedVideos.join(', ')}` : '',
      `Detected Images Count: ${digest.imageCount} (Alt hints: ${digest.imageAlts.join(' | ') || 'none'})`,
      `Detected Tech/Scripts: ${digest.detectedTech.join(', ') || 'Standard HTML'}`
    );
  }
  promptLines.push(
    'Recreate EVERY horizontal section in exact top-to-bottom order with matching section background hex colors, column counts (1, 2, 3, or 4 cols), button shapes/colors, and typography hierarchy.',
    'Replace all competitor logos and images with descriptive imageKeyword values.',
    storeProductTitle ? `Target product for our store: "${storeProductTitle}"` : '',
    notes?.trim() ? `Extra admin instructions: ${notes.trim()}` : ''
  );
  if (digest?.outline) {
    promptLines.push('', 'Structured Content Outline (with section boundaries):', digest.outline);
  }

  const aiRes = await invokeBuilderAi({
    systemPrompt,
    userPrompt: promptLines.filter(Boolean).join('\n'),
    images,
    onProgress,
  });

  await onProgress?.({
    progressPct: 88,
    stage: 'Sanitizing links, replacing images & validating widgets...',
    logLine: `AI responded via ${aiRes.provider.toUpperCase()} (${aiRes.model}). Finalizing builder tree...`,
  });

  const sanitized = sanitizeBuilderOutput(aiRes.parsed, {
    detectedTech: digest?.detectedTech || [],
    embedVideos: digest?.embedVideos || [],
    storeImages,
    fallbackTitle: storeProductTitle || digest?.title || (isFunnelTarget ? 'AI Cloned Funnel' : 'AI Cloned Page'),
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
