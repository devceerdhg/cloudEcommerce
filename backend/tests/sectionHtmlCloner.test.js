import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assembleSectionedDocument,
  buildGoogleFontsLink,
  buildSectionFallbackFragment,
  extractStyleAndMarkup,
  normalizeOrderLinks,
} from '../src/services/sectionHtmlCloner.service.js';

test('buildGoogleFontsLink extracts custom webfonts and skips system fonts', () => {
  const link = buildGoogleFontsLink({
    headingFont: 'Domine, Georgia, serif',
    bodyFont: 'Montserrat, -apple-system, Arial, sans-serif',
    detectedFonts: ['Hind Siliguri', 'Helvetica'],
  });
  assert.match(link, /family=Domine/);
  assert.match(link, /family=Montserrat/);
  assert.match(link, /family=Hind\+Siliguri/);
  assert.doesNotMatch(link, /Arial|Helvetica|Georgia|-apple-system/i);
});

test('extractStyleAndMarkup strips fences, scripts, and splits CSS from markup', () => {
  const raw = `\`\`\`html
<style>.s1-title { color: #ff887b; }</style>
<script>alert(1)</script>
<section class="sec-1"><h1 class="s1-title">Herbal Skin Crème</h1></section>
\`\`\``;
  const parsed = extractStyleAndMarkup(raw, 1);
  assert.equal(parsed.css, '.s1-title { color: #ff887b; }');
  assert.match(parsed.html, /Herbal Skin Crème/);
  assert.doesNotMatch(parsed.html, /<script|alert\(1\)|```/);
});

test('normalizeOrderLinks rewrites Order Now / #order links to #funnel-checkout', () => {
  const html = `
    <a href="https://example.com/cart">Order Now</a>
    <a href="#order">Buy Now</a>
    <a href="#faq">FAQ</a>
  `;
  const out = normalizeOrderLinks(html);
  assert.match(out, /href="#funnel-checkout">Order Now/);
  assert.match(out, /href="#funnel-checkout">Buy Now/);
  assert.match(out, /href="#faq">FAQ/);
});

test('buildSectionFallbackFragment preserves background, headings, images and CTA buttons', () => {
  const fb = buildSectionFallbackFragment(
    {
      computedStyle: {
        backgroundColor: '#f7f6f6',
        backgroundImages: ['https://example.com/bg.jpg'],
        padding: '80px 0',
      },
      headings: [{ tag: 'h2', text: 'Say Yes To Herbal!', color: '#363636' }],
      images: [{ src: 'https://example.com/bottle.png', alt: 'Bottle' }],
      buttons: [{ text: 'Order Now', backgroundColor: '#ff887b', color: '#ffffff' }],
    },
    2
  );
  assert.match(fb.css, /#f7f6f6/);
  assert.match(fb.css, /bg\.jpg/);
  assert.match(fb.html, /Say Yes To Herbal!/);
  assert.match(fb.html, /bottle\.png/);
  assert.match(fb.html, /href="#funnel-checkout"/);
});

test('assembleSectionedDocument stitches sections, styles, fonts and checkout marker', () => {
  const doc = assembleSectionedDocument({
    title: 'Herbal Crème',
    digest: { headingFont: 'Domine', bodyFont: 'Montserrat' },
    sectionChunks: [
      { css: '.s1-a { color: red; }', html: '<header class="sec-1"><a href="https://x.com">Order Now</a></header>' },
      { css: '.s2-b { color: blue; }', html: '<section class="sec-2"><h2>Features</h2></section>' },
    ],
    isFunnelTarget: true,
  });
  assert.match(doc, /<!DOCTYPE html>/i);
  assert.match(doc, /family=Domine/);
  assert.match(doc, /\.s1-a/);
  assert.match(doc, /\.s2-b/);
  assert.match(doc, /href="#funnel-checkout">Order Now/);
  assert.match(doc, /<!-- FUNNEL_CHECKOUT -->/);
});
