import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { sanitizeRawHtmlDocument, sanitizeRawHtmlFragment } from '../src/utils/htmlSanitizer.js';
import {
  getBrowserPoolStats,
  renderPageWithBrowser,
  runWithBrowserSlot,
} from '../src/services/browserRender.service.js';
import { mirrorExternalImagesInHtml } from '../src/services/imageMirror.service.js';
import { createFunnelSchema } from '../src/validators/funnel.validator.js';

test('sanitizeRawHtmlDocument strips dangerous tags/attrs while keeping layout & checkout marker', () => {
  const dirty = [
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">',
    '<meta http-equiv="refresh" content="0;url=http://evil.com">',
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hind+Siliguri">',
    '<link rel="stylesheet" href="https://evil.com/steal.css">',
    '<style>.hero{color:#1f171a;background:url(javascript:alert(1))}@import url("https://evil.com/x.css");</style>',
    '<script>alert(1)</script></head>',
    '<body onload="x()">',
    '<h1 class="hero" onclick="y()">Hello</h1>',
    '<a href="javascript:alert(1)">Bad Link</a>',
    '<a href="https://example.com">External</a>',
    '<a href="#funnel-checkout">Order</a>',
    '<form action="https://evil.com"><input name="pw"></form>',
    '<iframe src="https://evil.com"></iframe>',
    '<button onclick="steal()">Buy</button>',
    '<!-- FUNNEL_CHECKOUT -->',
    '<svg viewBox="0 0 24 24"><path d="M0 0L24 24" fill="#c25972"/></svg>',
    '</body></html>',
  ].join('');

  const clean = sanitizeRawHtmlDocument(dirty);

  assert.doesNotMatch(clean, /<script/i);
  assert.doesNotMatch(clean, /<form/i);
  assert.doesNotMatch(clean, /<iframe/i);
  assert.doesNotMatch(clean, /onclick|onload/i);
  assert.doesNotMatch(clean, /javascript:/i);
  assert.doesNotMatch(clean, /evil\.com\/steal\.css/i);
  assert.doesNotMatch(clean, /http-equiv/i);
  assert.doesNotMatch(clean, /@import/i);

  assert.match(clean, /fonts\.googleapis\.com/i);
  assert.match(clean, /<style>/i);
  assert.match(clean, /<!-- FUNNEL_CHECKOUT -->/);
  assert.match(clean, /viewBox="0 0 24 24"/);
  assert.match(clean, /<button type="button">Buy<\/button>/);
  assert.match(clean, /rel="noopener noreferrer"/);
  assert.match(clean, /href="#funnel-checkout"/);
});

test('sanitizeRawHtmlFragment removes document wrappers and keeps safe fragment markup', () => {
  const frag = sanitizeRawHtmlFragment(
    '<html><body><h2>Title</h2><script>bad()</script><p style="color:green">Body</p></body></html>'
  );
  assert.doesNotMatch(frag, /<html|<body|<script/i);
  assert.match(frag, /<h2>Title<\/h2>/);
  assert.match(frag, /<p style="color:green">Body<\/p>/);
});

test('runWithBrowserSlot strictly enforces max concurrency and releases slot on errors', async () => {
  let activeNow = 0;
  let peak = 0;

  const work = (ms, shouldThrow = false) =>
    runWithBrowserSlot(async () => {
      activeNow += 1;
      peak = Math.max(peak, activeNow);
      await new Promise((r) => setTimeout(r, ms));
      activeNow -= 1;
      if (shouldThrow) throw new Error('boom');
      return 'ok';
    });

  const results = await Promise.allSettled([
    work(40),
    work(40, true),
    work(40),
    work(40),
  ]);

  assert.equal(peak, 2);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 3);
  assert.equal(results.filter((r) => r.status === 'rejected').length, 1);

  const stats = getBrowserPoolStats();
  assert.equal(stats.active, 0);
  assert.equal(stats.queued, 0);
});

test('renderPageWithBrowser rejects private/localhost URLs without launching browser', async () => {
  assert.equal(await renderPageWithBrowser('http://127.0.0.1:8080/secret'), null);
  assert.equal(await renderPageWithBrowser('http://localhost/admin'), null);
  assert.equal(await renderPageWithBrowser('http://169.254.169.254/latest/meta-data/'), null);
});

test('mirrorExternalImagesInHtml skips trusted CDN and rejects private URLs safely', async () => {
  const html = [
    '<img src="https://images.unsplash.com/photo-12345" />',
    '<img src="/uploads/existing.webp" />',
    '<img src="data:image/png;base64,abc" />',
  ].join('');
  const res = await mirrorExternalImagesInHtml(html);
  assert.equal(res.mirroredCount, 0);
  assert.equal(res.failedCount, 0);
  assert.equal(res.html, html);

  const ssrfRes = await mirrorExternalImagesInHtml('<img src="http://127.0.0.1/x.png" />');
  assert.equal(ssrfRes.mirroredCount, 0);
  assert.equal(ssrfRes.failedCount, 1);
});

test('createFunnelSchema preserves renderMode raw_html and rawHtml and rejects invalid renderMode', () => {
  const valid = createFunnelSchema.parse({
    body: {
      title: 'Test HTML Funnel',
      renderMode: 'raw_html',
      rawHtml: '<!DOCTYPE html><html><body><h1>Hi</h1></body></html>',
    },
  });
  assert.equal(valid.body.renderMode, 'raw_html');
  assert.match(valid.body.rawHtml, /<h1>Hi<\/h1>/);

  assert.throws(() =>
    createFunnelSchema.parse({
      body: {
        title: 'Bad Mode',
        renderMode: 'iframe_script',
      },
    })
  );
});

test('sanitizeRawHtmlDocument auto-injects Font Awesome CSS when fa-* icons are used without a link', () => {
  const html = '<!DOCTYPE html><html><head><title>Icons</title></head><body><i class="fas fa-star"></i><i class="fas fa-truck"></i></body></html>';
  const clean = sanitizeRawHtmlDocument(html);
  assert.match(clean, /cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome\/6\.7\.2\/css\/all\.min\.css/i);
  assert.match(clean, /<i class="fas fa-star"><\/i>/);
});

test('RawHtmlFrame locks down sandbox and preserves String.raw regex escapes', async () => {
  const filePath = path.resolve('..', 'frontend', 'src', 'components', 'common', 'RawHtmlFrame.jsx');
  const src = await fs.readFile(filePath, 'utf8');
  const sandboxMatch = src.match(/sandbox="([^"]+)"/);
  assert.ok(sandboxMatch, 'sandbox attribute must be present');
  assert.equal(sandboxMatch[1], 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
  assert.doesNotMatch(sandboxMatch[1], /allow-same-origin/);
  assert.doesNotMatch(sandboxMatch[1], /allow-forms/);
  assert.match(src, /String\.raw`/);
  assert.match(src, /\/\\\{\\\{\\s\*FUNNEL_CHECKOUT\\s\*\\\}\\\}\/i/);
});
