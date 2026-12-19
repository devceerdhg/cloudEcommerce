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

    const screenshotBuffer = await page
      .screenshot({
        fullPage: true,
        type: 'jpeg',
        quality: 80,
        timeout: 12000,
      })
      .catch(() => null);

    return {
      blocked: false,
      html,
      finalUrl,
      externalCss,
      screenshotBuffer,
      usedBrowser: true,
    };
    } catch {
      return null;
    } finally {
      await browser?.close().catch(() => {});
    }
  });
}
