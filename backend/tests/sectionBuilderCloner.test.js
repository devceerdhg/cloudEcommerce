import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDeterministicBuilderSectionFallback,
  collectSnapshotImageUrls,
  extractGoogleFontNames,
  remapSectionSnapshotUrls,
} from '../src/services/sectionBuilderCloner.service.js';

test('extractGoogleFontNames picks webfonts and ignores system fonts', () => {
  const fonts = extractGoogleFontNames({
    headingFont: 'Domine, Georgia, serif',
    bodyFont: 'Montserrat, -apple-system, Arial, sans-serif',
    sectionSnapshots: [
      { headings: [{ fontFamily: 'Hind Siliguri' }], buttons: [{ fontFamily: 'Helvetica' }] },
    ],
  });
  assert.deepEqual(fonts, ['Domine', 'Montserrat', 'Hind Siliguri']);
});

test('collectSnapshotImageUrls and remapSectionSnapshotUrls map outer, inner bg, and img URLs', () => {
  const snaps = [
    {
      computedStyle: { backgroundImages: ['https://a.com/hero.jpg'] },
      innerBackgrounds: [{ backgroundImages: ['https://a.com/lotus.png'] }],
      images: [{ src: 'https://a.com/bottle.png', alt: 'Bottle' }],
    },
  ];
  const urls = collectSnapshotImageUrls(snaps);
  assert.deepEqual(urls, ['https://a.com/hero.jpg', 'https://a.com/lotus.png', 'https://a.com/bottle.png']);

  const map = new Map([
    ['https://a.com/hero.jpg', '/uploads/cloned-1.webp'],
    ['https://a.com/lotus.png', '/uploads/cloned-2.webp'],
    ['https://a.com/bottle.png', '/uploads/cloned-3.webp'],
  ]);
  const remapped = remapSectionSnapshotUrls(snaps[0], map);
  assert.equal(remapped.computedStyle.backgroundImages[0], '/uploads/cloned-1.webp');
  assert.equal(remapped.innerBackgrounds[0].backgroundImages[0], '/uploads/cloned-2.webp');
  assert.equal(remapped.images[0].src, '/uploads/cloned-3.webp');
});

test('buildDeterministicBuilderSectionFallback keeps mirrored background, headings, images & CTA', () => {
  const fallback = buildDeterministicBuilderSectionFallback(
    {
      label: 'Hero',
      computedStyle: { backgroundColor: '#ffffff', backgroundImages: ['/uploads/cloned-hero.webp'], padding: '40px 0' },
      headings: [{ tag: 'h1', text: 'Herbal Skin Crème', color: '#000000', fontSize: '64px', fontFamily: 'Domine' }],
      images: [{ src: '/uploads/cloned-bottle.webp', alt: 'Bottle', renderedW: 300, marginTop: '-100px' }],
      buttons: [{ text: 'Order Now', backgroundColor: '#ff887b', color: '#ffffff', padding: '13px 38px', borderRadius: '30px' }],
    },
    0
  );
  assert.equal(fallback.settings.background.type, 'image');
  assert.equal(fallback.settings.background.image, '/uploads/cloned-hero.webp');
  const widgets = fallback.columns[0].widgets;
  assert.equal(widgets[0].widgetType, 'HEADING');
  assert.equal(widgets[1].widgetType, 'IMAGE');
  assert.equal(widgets[1].content.src, '/uploads/cloned-bottle.webp');
  assert.equal(widgets[2].widgetType, 'BUTTON');
  assert.equal(widgets[2].content.url, '#funnel-checkout');
});
