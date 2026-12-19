import dns from 'dns/promises';
import net from 'net';

let playwrightModulePromise = null;

// Concurrency semaphore to prevent headless Chromium from exhausting VPS RAM/CPU
const MAX_CONCURRENT_BROWSERS = Math.max(1, Number(process.env.MAX_CONCURRENT_BROWSERS) || 2);
const MAX_BROWSER_QUEUE = 6;
const QUEUE_WAIT_TIMEOUT_MS = 12000;
let activeBrowsers = 0;
const waitQueue = [];

export function getBrowserPoolStats() {
  return {
    active: activeBrowsers,
    queued: waitQueue.length,
    maxConcurrent: MAX_CONCURRENT_BROWSERS,
    maxQueue: MAX_BROWSER_QUEUE,
  };
}

function acquireBrowserSlot({ maxConcurrent = MAX_CONCURRENT_BROWSERS, waitTimeoutMs = QUEUE_WAIT_TIMEOUT_MS } = {}) {
  if (activeBrowsers < maxConcurrent) {
    activeBrowsers += 1;
    return Promise.resolve(true);
  }
  if (waitQueue.length >= MAX_BROWSER_QUEUE) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const entry = { resolve, timer: null };
    entry.timer = setTimeout(() => {
      const idx = waitQueue.indexOf(entry);
      if (idx !== -1) waitQueue.splice(idx, 1);
      resolve(false);
    }, waitTimeoutMs);
    waitQueue.push(entry);
  });
}

function releaseBrowserSlot() {
  const next = waitQueue.shift();
  if (next) {
    clearTimeout(next.timer);
    next.resolve(true);
    return;
  }
  activeBrowsers = Math.max(0, activeBrowsers - 1);
}

export async function runWithBrowserSlot(fn, opts = {}) {
  const acquired = await acquireBrowserSlot(opts);
  if (!acquired) return null;
  try {
    return await fn();
  } finally {
    releaseBrowserSlot();
  }
}

function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number);
    return (
      p[0] === 10 ||
      p[0] === 127 ||
      p[0] === 0 ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
      p[0] >= 224
    );
  }
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) return true;
  if (lower.startsWith('::ffff:')) return isPrivateIp(lower.replace('::ffff:', ''));
  return false;
}

async function isUrlPublic(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }
    if (net.isIP(host)) return !isPrivateIp(host);
    const records = await dns.lookup(host, { all: true });
    return records?.length > 0 && records.every((r) => !isPrivateIp(r.address));
  } catch {
    return false;
  }
}

async function loadPlaywright() {
  if (!playwrightModulePromise) {
    playwrightModulePromise = import('playwright-core')
      .then((m) => m.chromium || m.default?.chromium || null)
      .catch(() => null);
  }
  return playwrightModulePromise;
}

/**
 * Optionally renders a public URL via headless Chromium (playwright-core)
 * to capture JS-rendered HTML, computed/loaded CSS, and a full-page screenshot.
 * Returns null gracefully if playwright-core or Chromium is unavailable.
 * Never bypasses anti-bot/CAPTCHA gates; returns { blocked: true } when gated.
 */
export async function renderPageWithBrowser(targetUrl, { timeoutMs = 18000 } = {}) {
  const chromium = await loadPlaywright();
  if (!chromium) return null;

  const isPublic = await isUrlPublic(targetUrl);
  if (!isPublic) return null;

  return runWithBrowserSlot(async () => {
    let browser = null;
    try {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      ignoreHTTPSErrors: false,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);

    // Enforce SSRF protection on every sub-request made by the browser
    await page.route('**/*', async (route) => {
      const reqUrl = route.request().url();
      if (reqUrl.startsWith('data:') || reqUrl.startsWith('blob:')) {
        return route.continue();
      }
      const allowed = await isUrlPublic(reqUrl);
      if (!allowed) return route.abort('blockedbyclient');
      return route.continue();
    });

    const response = await page.goto(targetUrl, {
      waitUntil: 'networkidle',
      timeout: timeoutMs,
    }).catch(async () =>
      page.goto(targetUrl, {
        waitUntil: 'domcontentloaded',
        timeout: Math.max(8000, Math.floor(timeoutMs * 0.6)),
      })
    );

    const status = response?.status?.() || 200;
    if (status === 403 || status === 429 || status === 503) {
      const probeText = await page.evaluate(() => (document.body?.innerText || '').slice(0, 600)).catch(() => '');
      if (/just a moment|cloudflare|verify you are human|captcha|attention required|turnstile/i.test(probeText)) {
        return { blocked: true, reason: `Site returned HTTP ${status} anti-bot challenge` };
      }
    }

    // Briefly scroll through page to trigger lazy images & CSS reveals
    await page
      .evaluate(async () => {
        const total = Math.min(document.body?.scrollHeight || 0, 9000);
        const step = 750;
        for (let y = 0; y < total; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 250));
      })
      .catch(() => {});

    const pageCheck = await page.evaluate(() => {
      const title = document.title || '';
      const snippet = (document.body?.innerText || '').slice(0, 800);
      return {
        title,
        snippet,
        hasCaptcha: Boolean(
          document.querySelector(
            'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare.com"], .cf-turnstile, #challenge-form'
          )
        ),
      };
    });

    if (
      pageCheck.hasCaptcha ||
      /just a moment|verify you are human|attention required|enable javascript and cookies/i.test(
        `${pageCheck.title} ${pageCheck.snippet}`
      )
    ) {
      return {
        blocked: true,
        reason: 'Target website is protected by a CAPTCHA or anti-bot challenge.',
      };
    }

    const html = await page.content();
    const finalUrl = page.url() || targetUrl;

    // Collect accessible stylesheet text (including dynamically injected CSS)
    const externalCss = await page
      .evaluate(() => {
        const chunks = [];
        for (const sheet of Array.from(document.styleSheets || [])) {
          try {
            const rules = sheet.cssRules;
            if (!rules) continue;
            let text = '';
            for (const rule of Array.from(rules).slice(0, 500)) {
              text += rule.cssText + '\n';
            }
            if (text) chunks.push(text);
          } catch {
            // cross-origin stylesheet
          }
        }
        return chunks.join('\n').slice(0, 220000);
      })
      .catch(() => '');

    // Collect computed visual effects, background images, shadows, icons, and font links
    const visualTokens = await page
      .evaluate(() => {
        const bgImages = new Set();
        const gradients = new Set();
        const shadows = new Set();
        const textShadows = new Set();
        const backdropFilters = new Set();
        const borderRadii = new Set();
        const fontFamilies = new Set();
        const imageUrls = new Set();
        const svgIcons = [];
        const seenSvg = new Set();

        const els = Array.from(document.querySelectorAll('body, header, main, section, footer, div, a, button, article, aside, h1, h2, h3, p')).slice(0, 700);
        for (const el of els) {
          const cs = window.getComputedStyle(el);
          const bgImg = cs.backgroundImage || '';
          if (bgImg && bgImg !== 'none') {
            for (const m of bgImg.matchAll(/url\(["']?(https?:\/\/[^"')]+)["']?\)/gi)) {
              if (bgImages.size < 16) bgImages.add(m[1]);
            }
            if (/gradient\(/i.test(bgImg) && gradients.size < 12) {
              gradients.add(bgImg.slice(0, 220));
            }
          }
          if (cs.boxShadow && cs.boxShadow !== 'none' && shadows.size < 10) {
            shadows.add(cs.boxShadow.slice(0, 140));
          }
          if (cs.textShadow && cs.textShadow !== 'none' && textShadows.size < 6) {
            textShadows.add(cs.textShadow.slice(0, 120));
          }
          const bf = cs.backdropFilter || cs.webkitBackdropFilter || '';
          if (bf && bf !== 'none' && backdropFilters.size < 6) {
            backdropFilters.add(bf);
          }
          if (cs.borderRadius && cs.borderRadius !== '0px' && borderRadii.size < 8) {
            borderRadii.add(cs.borderRadius);
          }
          if (cs.fontFamily && fontFamilies.size < 6) {
            const firstFont = cs.fontFamily.split(',')[0]?.replace(/["']/g, '').trim();
            if (firstFont) fontFamilies.add(firstFont);
          }
        }

        for (const img of Array.from(document.querySelectorAll('img')).slice(0, 30)) {
          const src = img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src') || '';
          if (/^https?:\/\//i.test(src) && imageUrls.size < 24) {
            imageUrls.add(src);
          }
        }

        const fontLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
          .map((l) => l.href || '')
          .filter((h) => /fonts\.googleapis\.com|fonts\.bunny\.net|font-?awesome|bootstrap-icons/i.test(h))
          .slice(0, 8);

        for (const svg of Array.from(document.querySelectorAll('svg')).slice(0, 25)) {
          const markup = (svg.outerHTML || '').trim();
          if (markup.length >= 40 && markup.length <= 1600 && !seenSvg.has(markup) && svgIcons.length < 10) {
            seenSvg.add(markup);
            svgIcons.push(markup);
          }
        }

        const headingFont = document.querySelector('h1, h2')
          ? window.getComputedStyle(document.querySelector('h1, h2')).fontFamily
          : '';
        const bodyFont = document.body ? window.getComputedStyle(document.body).fontFamily : '';

        return {
          bgImages: Array.from(bgImages),
          gradients: Array.from(gradients),
          shadows: Array.from(shadows),
          textShadows: Array.from(textShadows),
          backdropFilters: Array.from(backdropFilters),
          borderRadii: Array.from(borderRadii),
          fontFamilies: Array.from(fontFamilies),
          headingFont,
          bodyFont,
          fontLinks,
          imageUrls: Array.from(imageUrls),
          svgIcons,
        };
      })
      .catch(() => null);

    const screenshotBuffer = await page
      .screenshot({
        fullPage: true,
        type: 'jpeg',
        quality: 80,
        timeout: 12000,
      })
      .catch(() => null);

    // Capture structured per-section computed CSS + cropped JPEG screenshot for section-by-section cloning
    const rawSectionsMeta = await page
      .evaluate(() => {
        const selectors = [
          '.et_pb_section',
          '[data-element_type="section"]',
          '.elementor-top-section',
        ];
        let candidates = [];
        for (const sel of selectors) {
          const found = Array.from(document.querySelectorAll(sel)).filter((el) => {
            // Skip nested sections if outer wrapper already matches
            return !el.parentElement?.closest(sel);
          });
          if (found.length >= 2) {
            candidates = found;
            break;
          }
        }
        if (candidates.length < 2) {
          candidates = Array.from(
            document.querySelectorAll('header, main > section, main > div > section, body > section, footer')
          ).filter((el) => {
            return !el.parentElement?.closest('section, header, footer');
          });
        }

        const docHeight = Math.max(
          document.body?.scrollHeight || 0,
          document.documentElement?.scrollHeight || 0
        );

        const toHex = (rgbStr) => {
          if (!rgbStr || rgbStr === 'transparent' || rgbStr === 'rgba(0, 0, 0, 0)') return '';
          const m = rgbStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
          if (!m) return rgbStr;
          const a = m[4] !== undefined ? Number(m[4]) : 1;
          if (a === 0) return '';
          if (a < 0.99) return rgbStr;
          const h = (n) => Number(n).toString(16).padStart(2, '0');
          return `#${h(m[1])}${h(m[2])}${h(m[3])}`;
        };

        const results = [];
        for (const el of candidates) {
          const rect = el.getBoundingClientRect();
          const top = Math.max(0, Math.round(rect.top + window.scrollY));
          const height = Math.round(rect.height);
          const width = Math.round(rect.width);
          const text = (el.innerText || '').trim().replace(/\s+/g, ' ');
          if (height < 48 || width < 300) continue;
          // Skip CartFlows / WP admin test-mode notice banners
          if (/test mode is currently enabled/i.test(text) && height < 90) continue;
          if (top >= docHeight) continue;

          const cs = window.getComputedStyle(el);
          const bgImgUrls = [];
          const bgImg = cs.backgroundImage || '';
          if (bgImg && bgImg !== 'none') {
            for (const m of bgImg.matchAll(/url\(["']?(https?:\/\/[^"')]+)["']?\)/gi)) {
              bgImgUrls.push(m[1]);
            }
          }

          const headings = Array.from(el.querySelectorAll('h1, h2, h3, h4, h5'))
            .filter((h) => {
              const hr = h.getBoundingClientRect();
              return hr.width > 0 && hr.height > 0 && (h.innerText || '').trim();
            })
            .slice(0, 14)
            .map((h) => {
              const hc = window.getComputedStyle(h);
              return {
                tag: h.tagName.toLowerCase(),
                text: (h.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 180),
                color: toHex(hc.color) || hc.color,
                fontFamily: hc.fontFamily.split(',')[0]?.replace(/["']/g, '').trim(),
                fontSize: hc.fontSize,
                fontWeight: hc.fontWeight,
                fontStyle: hc.fontStyle !== 'normal' ? hc.fontStyle : undefined,
                textTransform: hc.textTransform !== 'none' ? hc.textTransform : undefined,
                letterSpacing: hc.letterSpacing !== 'normal' ? hc.letterSpacing : undefined,
                lineHeight: hc.lineHeight,
                textAlign: hc.textAlign,
                margin: `${hc.marginTop} ${hc.marginRight} ${hc.marginBottom} ${hc.marginLeft}`,
                position: hc.position !== 'static' ? hc.position : undefined,
                zIndex: hc.zIndex !== 'auto' ? hc.zIndex : undefined,
                opacity: hc.opacity !== '1' ? hc.opacity : undefined,
              };
            });

          const buttons = Array.from(el.querySelectorAll('a, button'))
            .filter((b) => {
              const br = b.getBoundingClientRect();
              const bc = window.getComputedStyle(b);
              const bt = (b.innerText || '').trim();
              if (!bt || br.width < 40 || br.height < 20) return false;
              const bg = toHex(bc.backgroundColor);
              const isStyled = Boolean(bg) || /button|btn/i.test(b.className || '');
              return isStyled;
            })
            .slice(0, 6)
            .map((b) => {
              const bc = window.getComputedStyle(b);
              return {
                text: (b.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60),
                href: b.getAttribute('href') || '',
                color: toHex(bc.color) || bc.color,
                backgroundColor: toHex(bc.backgroundColor) || bc.backgroundColor,
                fontFamily: bc.fontFamily.split(',')[0]?.replace(/["']/g, '').trim(),
                fontSize: bc.fontSize,
                fontWeight: bc.fontWeight,
                padding: `${bc.paddingTop} ${bc.paddingRight} ${bc.paddingBottom} ${bc.paddingLeft}`,
                borderRadius: bc.borderRadius,
                boxShadow: bc.boxShadow !== 'none' ? bc.boxShadow : undefined,
              };
            });

          const hasNegMargin = (csObj) => {
            const vals = [csObj.marginTop, csObj.marginRight, csObj.marginBottom, csObj.marginLeft];
            return vals.some((v) => parseFloat(v) < -1);
          };

          const images = Array.from(el.querySelectorAll('img'))
            .filter((img) => {
              const ir = img.getBoundingClientRect();
              return ir.width > 0 && ir.height > 0;
            })
            .slice(0, 14)
            .map((img) => {
              const ir = img.getBoundingClientRect();
              const ic = window.getComputedStyle(img);
              const p1 = img.parentElement;
              const p1c = p1 && p1 !== el ? window.getComputedStyle(p1) : null;
              const p2 = p1?.parentElement;
              const p2c = p2 && p2 !== el ? window.getComputedStyle(p2) : null;
              const negSource = hasNegMargin(ic)
                ? ic
                : p1c && hasNegMargin(p1c)
                  ? p1c
                  : p2c && hasNegMargin(p2c)
                    ? p2c
                    : null;
              return {
                src: img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src') || '',
                alt: (img.getAttribute('alt') || '').slice(0, 80),
                renderedW: Math.round(ir.width),
                renderedH: Math.round(ir.height),
                marginTop: negSource ? negSource.marginTop : (ic.marginTop !== '0px' ? ic.marginTop : undefined),
                marginRight: negSource && parseFloat(negSource.marginRight) < -1 ? negSource.marginRight : undefined,
                marginBottom: negSource && parseFloat(negSource.marginBottom) < -1 ? negSource.marginBottom : undefined,
                marginLeft: negSource && parseFloat(negSource.marginLeft) < -1 ? negSource.marginLeft : undefined,
                position: ic.position !== 'static' ? ic.position : (p1c?.position === 'absolute' ? 'absolute' : undefined),
                zIndex: ic.zIndex !== 'auto' ? ic.zIndex : (p1c?.zIndex !== 'auto' ? p1c?.zIndex : undefined),
                transform: ic.transform !== 'none' ? ic.transform : (p1c?.transform !== 'none' ? p1c?.transform : undefined),
                opacity: ic.opacity !== '1' ? ic.opacity : undefined,
                borderRadius: ic.borderRadius !== '0px' ? ic.borderRadius : undefined,
                objectFit: ic.objectFit !== 'fill' ? ic.objectFit : undefined,
              };
            })
            .filter((i) => /^https?:\/\//i.test(i.src));

          // Capture ALL nested background images, gradients, sizes, and positions inside this section
          const innerBackgrounds = [];
          const seenBgKeys = new Set();
          for (const node of Array.from(el.querySelectorAll('*')).slice(0, 260)) {
            const nc = window.getComputedStyle(node);
            const nBg = nc.backgroundImage || '';
            if (!nBg || nBg === 'none') continue;
            const urls = [];
            for (const m of nBg.matchAll(/url\(["']?(https?:\/\/[^"')]+)["']?\)/gi)) {
              urls.push(m[1]);
            }
            const hasGrad = /gradient\(/i.test(nBg);
            if (!urls.length && !hasGrad) continue;
            const key = `${urls.join(',')}|${hasGrad ? nBg.slice(0, 80) : ''}`;
            if (seenBgKeys.has(key)) continue;
            seenBgKeys.add(key);
            const nr = node.getBoundingClientRect();
            innerBackgrounds.push({
              tag: node.tagName.toLowerCase(),
              classHint: String(node.className || '').split(/\s+/).slice(0, 3).join(' ').slice(0, 60),
              textHint: (node.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60),
              size: `${Math.round(nr.width)}x${Math.round(nr.height)}px`,
              backgroundImages: urls.slice(0, 3),
              gradient: hasGrad ? nBg.slice(0, 200) : undefined,
              backgroundSize: nc.backgroundSize,
              backgroundPosition: nc.backgroundPosition,
              backgroundRepeat: nc.backgroundRepeat,
              opacity: nc.opacity !== '1' ? nc.opacity : undefined,
              position: nc.position !== 'static' ? nc.position : undefined,
              zIndex: nc.zIndex !== 'auto' ? nc.zIndex : undefined,
            });
            if (innerBackgrounds.length >= 10) break;
          }

          // Capture ALL negative margins, absolute/relative offsets, transforms, and overlapping layers
          const overlapsAndPositions = [];
          for (const node of Array.from(el.querySelectorAll('*')).slice(0, 260)) {
            const nc = window.getComputedStyle(node);
            const mt = parseFloat(nc.marginTop) || 0;
            const mr = parseFloat(nc.marginRight) || 0;
            const mb = parseFloat(nc.marginBottom) || 0;
            const ml = parseFloat(nc.marginLeft) || 0;
            const hasNeg = mt < -2 || mr < -2 || mb < -2 || ml < -2;
            const isAbs = nc.position === 'absolute';
            const hasOffset =
              nc.position !== 'static' &&
              [nc.top, nc.right, nc.bottom, nc.left].some((v) => v && v !== 'auto' && v !== '0px');
            const hasTransform = nc.transform && nc.transform !== 'none';
            const isWatermarkOpacity = parseFloat(nc.opacity) < 0.85 && parseFloat(nc.opacity) > 0;
            if (!hasNeg && !isAbs && !hasOffset && !hasTransform && !isWatermarkOpacity) continue;

            const hint =
              (node.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 48) ||
              node.getAttribute('alt') ||
              (node.querySelector('img')?.getAttribute('src') || '').split('/').pop() ||
              String(node.className || '').split(/\s+/).slice(0, 2).join(' ').slice(0, 40);
            if (!hint) continue;

            overlapsAndPositions.push({
              tag: node.tagName.toLowerCase(),
              hint: String(hint).slice(0, 56),
              position: nc.position,
              ...(nc.top !== 'auto' && nc.top !== '0px' ? { top: nc.top } : {}),
              ...(nc.right !== 'auto' && nc.right !== '0px' ? { right: nc.right } : {}),
              ...(nc.bottom !== 'auto' && nc.bottom !== '0px' ? { bottom: nc.bottom } : {}),
              ...(nc.left !== 'auto' && nc.left !== '0px' ? { left: nc.left } : {}),
              ...(hasNeg ? { margin: `${nc.marginTop} ${nc.marginRight} ${nc.marginBottom} ${nc.marginLeft}` } : {}),
              ...(nc.zIndex !== 'auto' ? { zIndex: nc.zIndex } : {}),
              ...(hasTransform ? { transform: nc.transform.slice(0, 90) } : {}),
              ...(isWatermarkOpacity ? { opacity: nc.opacity } : {}),
            });
            if (overlapsAndPositions.length >= 16) break;
          }

          // Inspect subtle card surfaces inside this section
          const cards = Array.from(el.querySelectorAll('.et_pb_column, .elementor-column, article, [class*="card"], [class*="testimonial"]'))
            .filter((c) => {
              const cc = window.getComputedStyle(c);
              const bg = toHex(cc.backgroundColor);
              return (bg && bg !== toHex(cs.backgroundColor)) || (cc.boxShadow && cc.boxShadow !== 'none');
            })
            .slice(0, 4)
            .map((c) => {
              const cc = window.getComputedStyle(c);
              return {
                backgroundColor: toHex(cc.backgroundColor) || cc.backgroundColor,
                padding: `${cc.paddingTop} ${cc.paddingRight} ${cc.paddingBottom} ${cc.paddingLeft}`,
                borderRadius: cc.borderRadius !== '0px' ? cc.borderRadius : undefined,
                boxShadow: cc.boxShadow !== 'none' ? cc.boxShadow.slice(0, 120) : undefined,
              };
            });

          results.push({
            index: results.length,
            tag: el.tagName.toLowerCase(),
            rect: {
              top,
              height: Math.min(height, Math.max(1, docHeight - top)),
              width: Math.min(width, 1440),
            },
            label:
              headings[0]?.text?.slice(0, 48) ||
              text.slice(0, 48) ||
              `Section ${results.length + 1}`,
            computedStyle: {
              backgroundColor: toHex(cs.backgroundColor) || cs.backgroundColor,
              backgroundImages: bgImgUrls.slice(0, 4),
              backgroundGradient: /gradient\(/i.test(bgImg) ? bgImg.slice(0, 200) : undefined,
              backgroundSize: cs.backgroundSize,
              backgroundPosition: cs.backgroundPosition,
              backgroundRepeat: cs.backgroundRepeat,
              color: toHex(cs.color) || cs.color,
              fontFamily: cs.fontFamily,
              padding: `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`,
              margin: `${cs.marginTop} ${cs.marginRight} ${cs.marginBottom} ${cs.marginLeft}`,
              position: cs.position !== 'static' ? cs.position : undefined,
              zIndex: cs.zIndex !== 'auto' ? cs.zIndex : undefined,
              overflow: cs.overflow !== 'visible' ? cs.overflow : undefined,
            },
            innerBackgrounds,
            overlapsAndPositions,
            headings,
            buttons,
            images,
            cards,
            textSample: text.slice(0, 2600),
            htmlSnippet: (el.innerHTML || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\s{2,}/g, ' ').slice(0, 4800),
          });
          if (results.length >= 12) break;
        }
        return { docHeight, sections: results };
      })
      .catch(() => ({ docHeight: 0, sections: [] }));

    // Take crisp per-section cropped JPEG screenshots using exact document clip
    const sectionSnapshots = [];
    const maxDocH = Math.max(rawSectionsMeta?.docHeight || 0, 1);
    for (const sec of rawSectionsMeta?.sections || []) {
      let sectionScreenshot = null;
      const clipTop = Math.max(0, sec.rect.top);
      const clipHeight = Math.min(sec.rect.height, Math.max(0, maxDocH - clipTop), 1800);
      if (clipHeight >= 40 && clipTop < maxDocH) {
        sectionScreenshot = await page
          .screenshot({
            type: 'jpeg',
            quality: 80,
            fullPage: true,
            clip: { x: 0, y: clipTop, width: 1440, height: clipHeight },
            timeout: 8000,
          })
          .catch(() => null);
      }
      sectionSnapshots.push({
        ...sec,
        screenshotBuffer: sectionScreenshot,
      });
    }

    return {
      blocked: false,
      html,
      finalUrl,
      externalCss,
      visualTokens,
      screenshotBuffer,
      sectionSnapshots,
      usedBrowser: true,
    };
    } catch {
      return null;
    } finally {
      await browser?.close().catch(() => {});
    }
  });
}
