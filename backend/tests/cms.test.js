import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongod;
let server;
let baseUrl;
let adminToken;

describe('CMS: Pages, Posts/Updates & Navigation Menus', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ clearExisting: true });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@shopbd.com', password: 'admin1234' }),
    });
    assert.equal(loginRes.status, 200);
    adminToken = (await loginRes.json()).data.accessToken;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  it('manages pages, posts/updates, and navigation menus and serves public bootstrap', async () => {
    // 1. Public bootstrap seeds default pages & menus
    const bootRes = await fetch(`${baseUrl}/cms/public/bootstrap`);
    assert.equal(bootRes.status, 200);
    const boot = (await bootRes.json()).data;
    assert.ok(boot.pages.length >= 4);
    assert.ok(boot.menus.HEADER?.items?.length >= 4);

    // 2. Create & publish a custom Page
    const pageRes = await fetch(`${baseUrl}/cms/admin/pages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        title: 'Wholesale Program',
        slug: 'wholesale-program',
        content: 'Contact us for bulk B2B orders across Bangladesh.',
        status: 'PUBLISHED',
        seoTitle: 'Wholesale Program - Maison Rose',
      }),
    });
    assert.equal(pageRes.status, 201);

    const pubPageRes = await fetch(`${baseUrl}/cms/public/pages/wholesale-program`);
    assert.equal(pubPageRes.status, 200);
    assert.equal((await pubPageRes.json()).data.page.title, 'Wholesale Program');

    // 3. Create & publish a Post / Update
    const postRes = await fetch(`${baseUrl}/cms/admin/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        title: 'Eid Collection 2026 Launched',
        category: 'Updates',
        tags: ['eid', 'new-arrivals'],
        excerpt: 'Explore our latest festive collection.',
        content: 'Full details about our Eid 2026 arrivals.',
        status: 'PUBLISHED',
        isFeatured: true,
      }),
    });
    assert.equal(postRes.status, 201);
    const createdPost = (await postRes.json()).data.post;

    const pubPostRes = await fetch(`${baseUrl}/cms/public/posts/${createdPost.slug}`);
    assert.equal(pubPostRes.status, 200);
    assert.equal((await pubPostRes.json()).data.post.views, 1);

    // 4. Update HEADER menu with nested dropdown item
    const menuRes = await fetch(`${baseUrl}/cms/admin/menus/HEADER`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Main Header Navigation',
        items: [
          { id: 'h1', label: 'Home', url: '/', type: 'CUSTOM', children: [] },
          {
            id: 'h2',
            label: 'Wholesale',
            url: '/page/wholesale-program',
            type: 'PAGE',
            badge: 'New',
            children: [{ id: 'h2-1', label: 'Updates', url: '/updates' }],
          },
        ],
      }),
    });
    assert.equal(menuRes.status, 200);
    const updatedMenu = (await menuRes.json()).data.menu;
    assert.equal(updatedMenu.items.length, 2);
    assert.equal(updatedMenu.items[1].children.length, 1);
  });
});
