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

  it('supports Phase 1 builder schema, template library seeder, revisions, global kit & form submissions', async () => {
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // 1. Starter templates are auto-seeded
    const tplRes = await fetch(`${baseUrl}/cms/admin/templates`, { headers: authHeaders });
    assert.equal(tplRes.status, 200);
    const templates = (await tplRes.json()).data.templates;
    assert.ok(templates.length >= 10, `Expected at least 10 starter templates, got ${templates.length}`);
    const pageTpl = templates.find((t) => t.type === 'PAGE_TEMPLATE');
    const sectionTpl = templates.find((t) => t.type === 'SECTION_BLOCK');
    assert.ok(pageTpl, 'Expected at least one PAGE_TEMPLATE');
    assert.ok(sectionTpl, 'Expected at least one SECTION_BLOCK');

    // 2. Create a CANVAS page set as homepage
    const canvasPageRes = await fetch(`${baseUrl}/cms/admin/pages`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Landing Hero Test',
        slug: 'landing-hero-test',
        layoutMode: 'CANVAS',
        hideAnnouncementBar: true,
        isHomepage: true,
        status: 'PUBLISHED',
      }),
    });
    assert.equal(canvasPageRes.status, 201);
    const canvasPage = (await canvasPageRes.json()).data.page;
    assert.equal(canvasPage.layoutMode, 'CANVAS');
    assert.equal(canvasPage.isHomepage, true);

    // 3. /public/homepage returns the published homepage
    const homeRes = await fetch(`${baseUrl}/cms/public/homepage`);
    assert.equal(homeRes.status, 200);
    const homeData = (await homeRes.json()).data;
    assert.equal(homeData.page.slug, 'landing-hero-test');

    // 4. Apply full-page template (REPLACE)
    const applyRes = await fetch(`${baseUrl}/cms/admin/pages/${canvasPage._id}/apply-template`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ templateId: pageTpl._id, mode: 'REPLACE' }),
    });
    assert.equal(applyRes.status, 200);
    const afterApply = (await applyRes.json()).data.page;
    const sectionsAfterReplace = afterApply.builderData.sections.length;
    assert.ok(sectionsAfterReplace > 0);
    assert.ok(afterApply.revisions.length >= 1);

    // 5. Append a section block
    const appendRes = await fetch(`${baseUrl}/cms/admin/pages/${canvasPage._id}/apply-template`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ templateId: sectionTpl._id, mode: 'APPEND' }),
    });
    assert.equal(appendRes.status, 200);
    const afterAppend = (await appendRes.json()).data.page;
    assert.ok(afterAppend.builderData.sections.length > sectionsAfterReplace);

    // 6. Restore previous revision
    const revToRestore = afterAppend.revisions[afterAppend.revisions.length - 1];
    const restoreRes = await fetch(
      `${baseUrl}/cms/admin/pages/${canvasPage._id}/revisions/${revToRestore._id}/restore`,
      { method: 'POST', headers: authHeaders }
    );
    assert.equal(restoreRes.status, 200);
    const afterRestore = (await restoreRes.json()).data.page;
    assert.equal(afterRestore.builderData.sections.length, sectionsAfterReplace);

    // 7. Global Kit get & update
    const kitPutRes = await fetch(`${baseUrl}/cms/admin/global-kit`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        colors: { primary: '#9E4D5C' },
        customCss: '.hero-title { letter-spacing: -0.02em; }',
      }),
    });
    assert.equal(kitPutRes.status, 200);
    const pubKitRes = await fetch(`${baseUrl}/cms/public/global-kit`);
    assert.equal(pubKitRes.status, 200);
    const pubKit = (await pubKitRes.json()).data.globalKit;
    assert.equal(pubKit.colors.primary, '#9E4D5C');

    // 8. Public form submission & admin triage
    const subRes = await fetch(`${baseUrl}/cms/public/forms/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pageId: canvasPage._id,
        pageSlug: 'landing-hero-test',
        formId: 'hero-lead',
        formName: 'Hero Lead Form',
        fields: { name: 'Rahim', phone: '01711223344', message: 'Interested' },
      }),
    });
    assert.equal(subRes.status, 201);
    const submission = (await subRes.json()).data.submission;
    assert.equal(submission.status, 'NEW');

    const patchSubRes = await fetch(`${baseUrl}/cms/admin/form-submissions/${submission._id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status: 'CONTACTED', notes: 'Called customer' }),
    });
    assert.equal(patchSubRes.status, 200);
    assert.equal((await patchSubRes.json()).data.submission.status, 'CONTACTED');

    const delSubRes = await fetch(`${baseUrl}/cms/admin/form-submissions/${submission._id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(delSubRes.status, 200);
  });
});
