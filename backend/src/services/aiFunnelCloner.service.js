import dns from 'dns/promises';
import net from 'net';
import sharp from 'sharp';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { getOmnichannelConfig } from './omnichannel.service.js';

const rrCursor = { gemini: 0, groq: 0 };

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
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n) || 32))
    .replace(/\s+/g, ' ')
    .trim();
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
    .slice(0, 8)
    .map(([c]) => c);

  // Detect technical features that may produce builder warnings
  const detectedTech = [];
  if (/<video\b/i.test(html)) detectedTech.push('Native HTML5 <video> background/player');
  if (/<canvas\b/i.test(html)) detectedTech.push('Interactive <canvas> graphics/animation');
  if (/lottie|bodymovin/i.test(html)) detectedTech.push('Lottie JSON vector animations');
  if (/@keyframes\b/i.test(html)) detectedTech.push('Custom CSS @keyframes animations');
  if (/<iframe\b/i.test(html)) detectedTech.push('Embedded <iframe> widget(s)');
  if (/swiper|slick-carousel|owl-carousel|splide/i.test(html)) {
    detectedTech.push('Custom JS carousel/slider library');
  }
  if (/countdown|flipclock/i.test(html)) detectedTech.push('Dynamic countdown timer');
  if (/woocommerce|shopify|cartflows|elementor/i.test(html)) {
    detectedTech.push('External page-builder/eCommerce widgets');
  }

  // Extract rough count of images and alt labels
  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  const imgAlts = imgTags
    .map((tag) => {
      const m = tag.match(/\balt=["']([^"']{2,80})["']/i);
      return m ? decodeHtmlEntities(m[1]) : '';
    })
    .filter(Boolean)
    .slice(0, 12);

  // Strip scripts, styles, svgs, comments for clean semantic text digest
  let body = html;
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) body = bodyMatch[1];

  const cleaned = body
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|head)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const blockRegex = /<(h1|h2|h3|h4|p|li|button|a|blockquote|th|td|span)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const blocks = [];
  let match;
  while ((match = blockRegex.exec(cleaned)) !== null && blocks.length < 180) {
    const tag = match[1].toLowerCase();
    const text = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ' '));
    if (!text || text.length < 2) continue;
    if (tag === 'span' && text.length < 10) continue;
    if (blocks.length > 0 && blocks[blocks.length - 1].text === text) continue;
    blocks.push({ tag, text: text.slice(0, 260) });
  }

  const outline = blocks.map((b) => `[${b.tag.toUpperCase()}] ${b.text}`).join('\n');

  return {
    sourceUrl,
    title: decodeHtmlEntities(titleMatch?.[1] || ''),
    description: decodeHtmlEntities(descMatch?.[1] || ''),
    topColors,
    imageCount: imgTags.length,
    imageAlts: imgAlts,
    detectedTech,
    outline: outline.slice(0, 14000),
    isLikelyBlocked:
      blocks.length < 3 ||
      /just a moment|cloudflare|enable javascript|verify you are human|attention required/i.test(
        `${titleMatch?.[1] || ''} ${outline.slice(0, 600)}`
      ),
  };
}

async function fetchUrlDigest(rawUrl) {
  const safeUrl = await assertPublicHttpUrl(rawUrl);
  const resp = await fetch(safeUrl, {
    method: 'GET',
    redirect: 'follow',
    signal: AbortSignal.timeout(15000),
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8',
    },
  });

  if (resp.url && resp.url !== safeUrl) {
    await assertPublicHttpUrl(resp.url);
  }
  if (!resp.ok) {
    throw new ApiError(
      400,
      `Target site returned HTTP ${resp.status}. Try uploading a screenshot of the page instead.`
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
      'This website uses anti-bot / JavaScript protection so its full design could not be read automatically. Please upload a screenshot of the funnel page instead!'
    );
  }
  return digest;
}

/* ─────────────────────────── MULTI-API AI CALLERS ─────────────────────────── */

function getOrderedKeys(rawKeys = [], provider) {
  const enabled = (Array.isArray(rawKeys) ? rawKeys : []).filter(
    (k) => k?.enabled !== false && k?.key && !String(k.key).includes('••••')
  );
  if (enabled.length <= 1) return enabled;
  const start = rrCursor[provider] % enabled.length;
  rrCursor[provider] = (rrCursor[provider] + 1) % enabled.length;
  return [...enabled.slice(start), ...enabled.slice(0, start)];
}

function parseJsonFromAiText(raw = '') {
  let text = String(raw || '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) text = fenced[1].trim();
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }
  return JSON.parse(text);
}

async function callGeminiJson({ apiKey, model, systemPrompt, userPrompt, imageBase64, imageMime }) {
  const send = async (targetModel) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      targetModel
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const parts = [{ text: userPrompt }];
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: imageMime || 'image/jpeg',
          data: imageBase64,
        },
      });
    }

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 8192,
          responseMimeType: 'application/json',
        },
      }),
    });

    const data = await resp.json().catch(() => ({}));
    return { resp, data, targetModel };
  };

  let chosenModel = model || 'gemini-2.5-flash';
  let { resp, data } = await send(chosenModel);

  if (resp.status === 404 && chosenModel !== 'gemini-2.0-flash') {
    chosenModel = 'gemini-2.0-flash';
    ({ resp, data } = await send(chosenModel));
  }
  if (resp.status === 404 && chosenModel !== 'gemini-1.5-flash') {
    chosenModel = 'gemini-1.5-flash';
    ({ resp, data } = await send(chosenModel));
  }

  if (!resp.ok || data?.error) {
    throw new Error(data?.error?.message || `Gemini HTTP ${resp.status}`);
  }

  const text = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p?.text || '')
    .join('')
    .trim();
  if (!text) throw new Error('Gemini returned empty response');

  return { parsed: parseJsonFromAiText(text), provider: 'gemini', model: chosenModel };
}

async function callGroqJson({ apiKey, model, systemPrompt, userPrompt }) {
  const chosenModel = model || 'llama-3.3-70b-versatile';
  const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: chosenModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 4096,
      response_format: { type: 'json_object' },
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || data?.error) {
    throw new Error(data?.error?.message || `Groq HTTP ${resp.status}`);
  }
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Groq returned empty response');
  return { parsed: parseJsonFromAiText(text), provider: 'groq', model: chosenModel };
}

async function invokeBuilderAi({ systemPrompt, userPrompt, imageBase64 = null, imageMime = null }) {
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const errors = [];

  // Gemini first (required for screenshots/vision, preferred for large structured JSON)
  const geminiKeys = getOrderedKeys(cfg.aiGeminiKeys, 'gemini');
  for (const keyItem of geminiKeys) {
    try {
      const res = await callGeminiJson({
        apiKey: keyItem.key,
        model: cfg.aiGeminiModel || 'gemini-2.5-flash',
        systemPrompt,
        userPrompt,
        imageBase64,
        imageMime,
      });
      return { ...res, keyLabel: keyItem.label || 'Gemini' };
    } catch (err) {
      errors.push(`gemini(${keyItem.label || 'key'}): ${err.message}`);
    }
  }

  if (imageBase64) {
    throw new ApiError(
      400,
      errors.length > 0
        ? `Screenshot cloning requires a working Gemini Vision API key: ${errors.join(' | ')}`
        : 'No enabled Gemini API key found. Please add a Gemini API key in Inbox & AI Settings to analyze screenshots.'
    );
  }

  // URL mode can fall back to Groq keys
  const groqKeys = getOrderedKeys(cfg.aiGroqKeys, 'groq');
  for (const keyItem of groqKeys) {
    try {
      const res = await callGroqJson({
        apiKey: keyItem.key,
        model: cfg.aiGroqModel || 'llama-3.3-70b-versatile',
        systemPrompt,
        userPrompt,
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
      : 'No enabled Gemini or Groq API keys configured. Please add API keys in Inbox & AI Settings.'
  );
}

/* ─────────────────────────── SYSTEM PROMPT ─────────────────────────── */

function buildClonerSystemPrompt({ storeName }) {
  return `You are a Senior Landing Page & Funnel Architect for "${storeName}".
Your task is to analyze a target funnel page (from either a structured HTML digest or a full-page screenshot) and recreate its layout, visual hierarchy, color palette, typography feel, and conversion sections using OUR Visual Page Builder JSON schema.

CRITICAL RULES:
1. NEVER copy external/competitor image URLs or brand logos! Leave image URLs blank or put a short keyword in "imageKeyword" (e.g. "honey", "jewelry", "fashion", "beauty", "perfume", "electronics", "food", "fruit", "home", "book", "kids", "general"). Our backend will replace EVERY image and logo slot with relevant royalty-free or store product images.
2. NEVER copy external/private/competitor links! For any order/buy/shop/checkout CTA button, set url to "#funnel-checkout". For other links, use "/shop" or "/".
3. ALWAYS match the exact language of the target page (Bangla stays Bangla, English stays English).
4. ALWAYS include a final section containing a "FUNNEL_CHECKOUT" widget so customers can place orders directly on our system!
5. ONLY use widgetType values from this allowed list:
   HEADING, ANIMATED_HEADLINE, RICH_TEXT, IMAGE, IMAGE_GALLERY, BUTTON, ICON, ICON_BOX, ICON_LIST, VIDEO, SPACER, DIVIDER, HERO_SLIDER, CTA, COUNTDOWN, COUNTER, PROGRESS_BAR, FAQ, TABS, TESTIMONIAL, TESTIMONIAL_CAROUSEL, REVIEWS_DISPLAY, PRICING, COMPARISON_TABLE, BEFORE_AFTER, HOTSPOT_IMAGE, MARQUEE, COUPON_BOX, ALERT_NOTICE, CHARTS, SOCIAL_ICONS, SHARE_BUTTONS, TRUST_STRIP, FUNNEL_CHECKOUT, WHATSAPP_CHAT.
6. Whenever the source page has ANY feature, visual effect, widget, custom animation, complex overlapping layout, slider, calculator, or interactive behavior that our Visual Page Builder CANNOT replicate identically, list it honestly in the "warnings" array so our team can improve the builder later!

OUTPUT FORMAT (STRICT JSON ONLY):
{
  "title": "Suggested funnel title",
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
      "layoutMode": "CANVAS",
      "maxWidth": "1280px",
      "background": "#FAF7F5",
      "customCss": ""
    },
    "sections": [
      {
        "settings": {
          "boxed": true,
          "maxWidth": "1280px",
          "gap": "24px",
          "columnsLayout": "100|50-50|33-33-33|25-25-25-25|25-75|75-25",
          "background": { "type": "color", "color": "#FFFFFF", "image": "", "overlay": "" },
          "padding": { "desktop": "48px 24px", "tablet": "36px 20px", "mobile": "24px 16px" },
          "borderRadius": "20px"
        },
        "columns": [
          {
            "widthPct": 100,
            "widgets": [
              {
                "widgetType": "HEADING",
                "content": { "text": "...", "tag": "h1", "eyebrow": "..." },
                "style": { "align": { "desktop": "left", "mobile": "center" }, "color": "#1F171A", "fontSize": { "desktop": "38px", "mobile": "26px" }, "fontWeight": "700" }
              }
            ]
          }
        ]
      }
    ]
  },
  "warnings": [
    {
      "feature": "Short feature name",
      "reason": "Why our Visual Builder cannot copy it identically",
      "workaround": "What we used instead or what widget to add later"
    }
  ]
}

Widget content shapes:
- HEADING: { text, tag ("h1"-"h4"), eyebrow?, skin? ("editorial"|"gradient"|"accent-bar") }
- RICH_TEXT: { html }
- IMAGE: { src: "", alt, caption?, imageKeyword, link?: "#funnel-checkout", aspectRatio?: "4/3"|"16/9"|"1/1" }
- IMAGE_GALLERY: { columns: 2|3|4, aspectRatio: "4/3"|"1/1", images: [], imageKeyword }
- BUTTON: { label, url: "#funnel-checkout", variant: "SOLID"|"OUTLINE", size: "LG"|"MD", icon?: "ShoppingBag" }
- ICON_BOX: { icon: "ShieldCheck"|"Truck"|"Sparkles"|"Heart"|"Award"|"Check"|"Zap"|"Gift", title, description, skin?: "top"|"left"|"center" }
- ICON_LIST: { icon: "Check"|"ShieldCheck"|"AlertTriangle", skin?: "classic"|"cards", items: ["..."] }
- MARQUEE: { text }
- COUNTDOWN: { title, targetDate: "" }
- COUNTER: { target: number, suffix: "+", label, subtitle }
- PROGRESS_BAR: { label, percent: number, note }
- CTA: { eyebrow, title, subtitle, primaryLabel, primaryUrl: "#funnel-checkout" }
- COMPARISON_TABLE: { colA, colB, rows: [{ feature, a, b }] }
- TESTIMONIAL: { quote, author, role, rating: 5 }
- FAQ: { items: [{ q, a }] }
- TRUST_STRIP: { skin: "bar"|"tiles"|"dark", items: [{ title, desc }] }
- BEFORE_AFTER: { beforeLabel, afterLabel, aspectRatio: "16/10" }
- FUNNEL_CHECKOUT: { layoutVariant: "clean-two-column"|"cartflows-vsl-longform"|"bento-modular"|"obsidian-cyber-tech", heading, subheading, ctaText, guaranteeText }`;
}

/* ─────────────────────────── SANITIZER & REPLACERS ─────────────────────────── */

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

function sanitizeLink(rawUrl, stats) {
  const u = String(rawUrl || '').trim();
  if (!u) return '/shop';
  if (u === '#funnel-checkout') return u;
  if (u.startsWith('#')) return '#funnel-checkout';
  if (['/shop', '/', '/campaigns', '/contact', '/cart', '/orders/track'].includes(u)) {
    return u;
  }
  stats.replacedLinksCount += 1;
  return '/shop';
}

function sanitizeBuilderOutput(rawResult, { detectedTech = [], storeImages = [], fallbackTitle = 'Cloned Funnel' }) {
  const warnings = Array.isArray(rawResult?.warnings)
    ? rawResult.warnings
        .filter((w) => w && (w.feature || w.reason))
        .map((w) => ({
          feature: String(w.feature || 'Layout Difference').slice(0, 120),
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
    .slice(0, 20)
    .map((sec) => {
      const rawCols = Array.isArray(sec?.columns) && sec.columns.length > 0 ? sec.columns : [{ widthPct: 100, widgets: [] }];
      const columns = rawCols.slice(0, 4).map((col) => {
        const rawWidgets = Array.isArray(col?.widgets) ? col.widgets : [];
        const widgets = rawWidgets.slice(0, 12).map((w) => {
          let type = String(w?.widgetType || 'RICH_TEXT').toUpperCase();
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

          // Replace ALL images & logos with relevant safe images
          if (type === 'IMAGE') {
            content.src = pickImage(kw, true);
            stats.replacedImagesCount += 1;
            if (content.link) content.link = sanitizeLink(content.link, stats);
          } else if (type === 'IMAGE_GALLERY') {
            const count = Math.min(4, Math.max(2, Number(content.columns) || 3));
            content.columns = count;
            content.images = Array.from({ length: count }, () => pickImage(kw, false));
            stats.replacedImagesCount += count;
          } else if (type === 'BEFORE_AFTER') {
            content.beforeImage = pickImage(kw, false);
            content.afterImage = pickImage(kw, true);
            stats.replacedImagesCount += 2;
          } else if (type === 'HERO_SLIDER' && Array.isArray(content.slides)) {
            content.slides = content.slides.map((s) => {
              stats.replacedImagesCount += 1;
              return {
                ...s,
                image: pickImage(kw, true),
                buttonUrl: s.buttonUrl ? sanitizeLink(s.buttonUrl, stats) : '#funnel-checkout',
              };
            });
          } else if (type === 'CTA') {
            if (content.bgImage) {
              content.bgImage = pickImage(kw, false);
              stats.replacedImagesCount += 1;
            }
            content.primaryUrl = sanitizeLink(content.primaryUrl || '#funnel-checkout', stats);
            if (content.secondaryUrl) {
              content.secondaryUrl = sanitizeLink(content.secondaryUrl, stats);
            }
          } else if (type === 'BUTTON') {
            const labelLower = String(content.label || '').toLowerCase();
            const isOrderBtn = /order|buy|checkout|shop|অর্ডার|কিনুন|সংগ্রহ/.test(labelLower);
            content.url = isOrderBtn
              ? '#funnel-checkout'
              : sanitizeLink(content.url, stats);
          } else if (type === 'HEADING' && content.link) {
            content.link = sanitizeLink(content.link, stats);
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

          // Catch any stray external URLs in content
          for (const key of Object.keys(content)) {
            if (
              /^(url|link|href|buttonUrl|primaryUrl|secondaryUrl|actionUrl)$/i.test(key) &&
              typeof content[key] === 'string' &&
              key !== 'videoUrl'
            ) {
              content[key] = sanitizeLink(content[key], stats);
            }
          }

          return {
            id: makeId('w'),
            widgetType: type,
            content,
            style: w?.style && typeof w.style === 'object' ? w.style : { align: { desktop: 'left', mobile: 'left' } },
            advanced: {
              margin: '0 0 12px 0',
              cssClass: '',
              customCss: '',
              ...(w?.advanced && typeof w.advanced === 'object' ? w.advanced : {}),
            },
          };
        });

        return {
          id: makeId('col'),
          widthPct: Number(col?.widthPct) || Number((100 / rawCols.length).toFixed(2)),
          widgets,
        };
      });

      return {
        id: makeId('sec'),
        type: 'SECTION',
        settings: {
          boxed: sec?.settings?.boxed !== false,
          maxWidth: sec?.settings?.maxWidth || '1280px',
          gap: sec?.settings?.gap || '24px',
          columnsLayout: sec?.settings?.columnsLayout || (columns.length === 2 ? '50-50' : columns.length === 3 ? '33-33-33' : columns.length === 4 ? '25-25-25-25' : '100'),
          background: sec?.settings?.background || { type: 'color', color: '#FFFFFF', image: '', overlay: '' },
          padding: sec?.settings?.padding || { desktop: '44px 24px', tablet: '32px 20px', mobile: '24px 16px' },
          borderRadius: sec?.settings?.borderRadius || '20px',
          visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
          animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
        },
        columns,
      };
    });

  // Always guarantee Funnel Checkout section is present
  if (!hasCheckoutWidget) {
    sections.push({
      id: makeId('sec'),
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

  // Add technical warnings from HTML digest
  for (const tech of detectedTech) {
    if (!warnings.some((w) => w.feature.toLowerCase().includes(tech.split(' ')[0].toLowerCase()))) {
      warnings.push({
        feature: tech,
        reason: 'Detected on the source page; custom third-party scripts/animations cannot be copied directly.',
        workaround: 'Recreated using closest native Visual Builder widgets. Review and fine-tune inside the canvas.',
      });
    }
  }

  if (stats.replacedImagesCount > 0) {
    warnings.push({
      feature: `${stats.replacedImagesCount} Logo/Image Slots Replaced`,
      reason: 'Competitor logos and external images were replaced with relevant royalty-free/store images to avoid copyright & broken links.',
      workaround: 'Click any image in the Visual Builder to upload your own product photos.',
    });
  }

  if (stats.replacedLinksCount > 0) {
    warnings.push({
      feature: `${stats.replacedLinksCount} Internal/External Links Replaced`,
      reason: 'Source page links were swapped with safe store routes (/shop or #funnel-checkout).',
      workaround: 'Review button links inside the Inspector if you want custom destinations.',
    });
  }

  const pageBg =
    rawResult?.builderData?.pageSettings?.background ||
    rawResult?.style?.bgColor ||
    '#FAF7F5';

  return {
    title: String(rawResult?.title || fallbackTitle).slice(0, 140),
    niche: rawResult?.niche || 'COMBO',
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
        layoutMode: 'CANVAS',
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

/* ─────────────────────────── PUBLIC EXPORT ─────────────────────────── */

export async function generateFunnelFromReference({
  mode = 'url',
  url = '',
  screenshotBuffer = null,
  screenshotMime = 'image/jpeg',
  notes = '',
  productId = null,
}) {
  // Fetch store product images if a product is selected (to make cloned visuals match the store!)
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

  const systemPrompt = buildClonerSystemPrompt({ storeName: 'Our Store' });
  let digest = null;
  let aiRes;

  if (mode === 'screenshot') {
    if (!screenshotBuffer || !screenshotBuffer.length) {
      throw new ApiError(400, 'Please upload a screenshot image of the funnel page');
    }
    const compressed = await sharp(screenshotBuffer)
      .resize({ width: 1280, withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();

    const userPrompt = [
      'Analyze this funnel landing page screenshot carefully from top to bottom.',
      'Recreate every visible section (announcement bar, hero, benefits, problem/solution, gallery, comparison, reviews, FAQ, checkout) in our Visual Page Builder JSON format.',
      'Replace all brand logos and photos with relevant imageKeyword hints (never copy brand names/logos verbatim if asked to adapt).',
      storeProductTitle ? `Target product for our funnel: "${storeProductTitle}"` : '',
      notes?.trim() ? `Extra admin instructions: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    aiRes = await invokeBuilderAi({
      systemPrompt,
      userPrompt,
      imageBase64: compressed.toString('base64'),
      imageMime: 'image/jpeg',
    });
  } else {
    if (!url?.trim()) {
      throw new ApiError(400, 'Please enter a valid funnel page URL');
    }
    digest = await fetchUrlDigest(url.trim());
    const userPrompt = [
      `Target URL: ${digest.sourceUrl}`,
      `Page Title: ${digest.title}`,
      `Meta Description: ${digest.description}`,
      `Detected Palette Hex Colors: ${digest.topColors.join(', ') || 'None detected'}`,
      `Detected Images Count: ${digest.imageCount} (Alt hints: ${digest.imageAlts.join(' | ') || 'none'})`,
      `Detected Tech/Scripts: ${digest.detectedTech.join(', ') || 'Standard HTML'}`,
      storeProductTitle ? `Target product for our funnel: "${storeProductTitle}"` : '',
      notes?.trim() ? `Extra admin instructions: ${notes.trim()}` : '',
      '',
      'Structured Content Outline (in reading order):',
      digest.outline,
    ]
      .filter(Boolean)
      .join('\n');

    aiRes = await invokeBuilderAi({ systemPrompt, userPrompt });
  }

  const sanitized = sanitizeBuilderOutput(aiRes.parsed, {
    detectedTech: digest?.detectedTech || [],
    storeImages,
    fallbackTitle: storeProductTitle || digest?.title || 'AI Cloned Funnel',
  });

  return {
    ...sanitized,
    sourceMode: mode,
    sourceUrl: digest?.sourceUrl || '',
    aiMeta: {
      provider: aiRes.provider,
      model: aiRes.model,
      keyLabel: aiRes.keyLabel,
    },
  };
}
