import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  cleanupFunnelAssociatedData,
  collectFunnelUploadFilenames,
} from '../src/services/funnelCleanup.service.js';

test('collectFunnelUploadFilenames extracts unique safe upload names from all funnel fields', () => {
  const funnel = {
    seo: { ogImage: 'https://new.nakfulhouse.com/uploads/og-hero.webp?v=2' },
    rawHtml: `
      <img src="/uploads/cloned-abc123.webp" />
      <div style="background:url('/uploads/bg-main.jpg')"></div>
      <img src="/uploads/../../etc/passwd" />
    `,
    htmlRevisions: [
      { rawHtml: '<img src="/uploads/old-rev-img.webp" />' },
    ],
    builderData: {
      sections: [
        { widgets: [{ props: { imageUrl: '/uploads/widget-pic.png#hash' } }] },
      ],
    },
    content: { banner: '/uploads/content-banner.webp' },
    sections: [{ media: '/uploads/cloned-abc123.webp' }],
  };

  const result = collectFunnelUploadFilenames(funnel).sort();
  assert.deepEqual(result, [
    'bg-main.jpg',
    'cloned-abc123.webp',
    'content-banner.webp',
    'og-hero.webp',
    'old-rev-img.webp',
    'widget-pic.png',
  ]);
});

test('cleanupFunnelAssociatedData removes unreferenced files, protects shared files, and deletes orphan submissions', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'funnel-cleanup-test-'));
  try {
    await fs.writeFile(path.join(tmpDir, 'exclusive.webp'), 'x');
    await fs.writeFile(path.join(tmpDir, 'shared.webp'), 'y');
    await fs.writeFile(path.join(tmpDir, 'rev-only.webp'), 'z');

    let deletedSubmissionsFilter = null;
    const mockDb = {
      listCollections: ({ name }) => ({
        toArray: async () => (['funnels', 'products'].includes(name) ? [{ name }] : []),
      }),
      collection: (name) => {
        if (name === 'funnels') {
          return {
            find: () => ({
              async *[Symbol.asyncIterator]() {
                yield { _id: 'other-funnel', rawHtml: '' };
              },
            }),
          };
        }
        if (name === 'products') {
          return {
            find: () => ({
              async *[Symbol.asyncIterator]() {
                yield { _id: 'prod-1', images: [{ url: '/uploads/shared.webp' }] };
              },
            }),
          };
        }
        if (name === 'cmsformsubmissions') {
          return {
            deleteMany: async (filter) => {
              deletedSubmissionsFilter = filter;
              return { deletedCount: 2 };
            },
          };
        }
        return {
          find: () => ({ async *[Symbol.asyncIterator]() {} }),
        };
      },
    };

    const deletedFunnel = {
      _id: '507f1f77bcf86cd799439011',
      slug: 'promo-funnel',
      rawHtml: '<img src="/uploads/exclusive.webp" /><img src="/uploads/shared.webp" />',
      htmlRevisions: [{ rawHtml: '<img src="/uploads/rev-only.webp" />' }],
    };

    const summary = await cleanupFunnelAssociatedData(deletedFunnel, {
      uploadDir: tmpDir,
      db: mockDb,
    });

    assert.equal(summary.deletedAssetsCount, 2);
    assert.deepEqual(summary.deletedAssets.sort(), ['exclusive.webp', 'rev-only.webp']);
    assert.equal(summary.skippedSharedAssetsCount, 1);
    assert.deepEqual(summary.skippedSharedAssets, ['shared.webp']);
    assert.equal(summary.deletedFormSubmissionsCount, 2);
    assert.deepEqual(deletedSubmissionsFilter, { pageId: null, pageSlug: 'promo-funnel' });

    const remaining = await fs.readdir(tmpDir);
    assert.deepEqual(remaining, ['shared.webp']);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
