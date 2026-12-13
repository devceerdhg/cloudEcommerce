import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';
import { normalizePhoneDigits, sha256 } from '../src/services/tracking.service.js';

let mongoServer;
let httpServer;
let baseUrl;
let adminToken;
let custToken;
let sampleProduct;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await seedDatabase({ clearExisting: true });

  await new Promise((resolve) => {
    httpServer = app.listen(0, () => {
      const { port } = httpServer.address();
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      resolve();
    });
  });

  const adminLogin = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@shopbd.com', password: 'admin1234' }),
  });
  adminToken = (await adminLogin.json()).data.accessToken;

  const custLogin = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'nadia@example.com', password: 'customer123' }),
  });
  custToken = (await custLogin.json()).data.accessToken;

  const prodRes = await fetch(`${baseUrl}/products?limit=1`);
  sampleProduct = (await prodRes.json()).data.products[0];
});

after(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Multi-Platform Conversion Tracking & Attribution Suite', () => {
  it('Normalizes BD phone numbers to E.164 digits and SHA-256 hashes PII', () => {
    assert.equal(normalizePhoneDigits('01712345678'), '8801712345678');
    assert.equal(normalizePhoneDigits('+880 1812-345678'), '8801812345678');
    assert.equal(sha256('  Nadia@Example.com '), sha256('nadia@example.com'));
  });

  it('Enforces ADMIN RBAC on tracking configuration and strips secrets from public-config', async () => {
    const unauth = await fetch(`${baseUrl}/tracking/admin/config`);
    assert.equal(unauth.status, 401);

    const cust = await fetch(`${baseUrl}/tracking/admin/config`, {
      headers: { Authorization: `Bearer ${custToken}` },
    });
    assert.equal(cust.status, 403);

    const saveRes = await fetch(`${baseUrl}/tracking/admin/config`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        currency: 'BDT',
        purchaseTriggerMode: 'SMART',
        facebook: {
          enabled: true,
          pixelId: 'FB_PIX_12345',
          capiEnabled: false,
          accessToken: 'EAA_SUPER_SECRET_FB_TOKEN',
        },
        google: {
          ga4Enabled: true,
          measurementId: 'G-TESTGA4999',
          mpEnabled: false,
          apiSecret: 'GA4_SUPER_SECRET_KEY',
          googleAdsEnabled: true,
          googleAdsId: 'AW-99887766',
          googleAdsPurchaseLabel: 'PURCHASE_LBL',
          gtmEnabled: true,
          gtmContainerId: 'GTM-ABC1234',
        },
        tiktok: {
          enabled: true,
          pixelId: 'TT_PIX_98765',
          eventsApiEnabled: false,
          accessToken: 'TT_SUPER_SECRET_TOKEN',
        },
      }),
    });
    assert.equal(saveRes.status, 200);

    const pubRes = await fetch(`${baseUrl}/tracking/public-config`);
    assert.equal(pubRes.status, 200);
    const pubJson = await pubRes.json();
    const pubCfg = pubJson.data.config;

    assert.equal(pubCfg.facebook.pixelId, 'FB_PIX_12345');
    assert.equal(pubCfg.google.measurementId, 'G-TESTGA4999');
    assert.equal(pubCfg.google.googleAdsId, 'AW-99887766');
    assert.equal(pubCfg.tiktok.pixelId, 'TT_PIX_98765');

    // Critical security check: secret tokens MUST NEVER leak to public endpoint
    assert.equal(pubCfg.facebook.accessToken, undefined);
    assert.equal(pubCfg.google.apiSecret, undefined);
    assert.equal(pubCfg.tiktok.accessToken, undefined);
    assert.ok(!JSON.stringify(pubCfg).includes('SUPER_SECRET'));
  });

  it('Captures UTM & Click-ID attribution on orders and aggregates source/campaign revenue', async () => {
    const orderRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Tariq Hasan',
          phone: '01712345678',
          email: 'tariq@example.com',
          street: 'Road 11, Banani',
          city: 'Dhaka',
        },
        deliveryMethod: 'STANDARD',
        paymentMethod: 'COD',
        directItem: {
          productId: sampleProduct._id,
          variantId: sampleProduct.variants?.[0]?._id || null,
          quantity: 1,
        },
        attribution: {
          utmSource: 'facebook',
          utmMedium: 'paid_social',
          utmCampaign: 'winter_fest_2026',
          utmContent: 'video_reel_01',
          fbclid: 'IwAR123456789',
          fbc: 'fb.1.1700000000.IwAR123456789',
          fbp: 'fb.1.1700000000.99887766',
        },
      }),
    });
    assert.equal(orderRes.status, 201);
    const createdOrder = (await orderRes.json()).data.order;
    assert.equal(createdOrder.attribution.utmSource, 'facebook');
    assert.equal(createdOrder.attribution.utmCampaign, 'winter_fest_2026');
    assert.equal(createdOrder.attribution.purchaseEventId, `purchase_${createdOrder.orderNumber}`);

    const analyticsRes = await fetch(`${baseUrl}/tracking/admin/analytics?days=30`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(analyticsRes.status, 200);
    const analytics = (await analyticsRes.json()).data;

    const fbSource = analytics.sourceAttribution.find((r) => r.source === 'facebook');
    assert.ok(fbSource, 'Expected facebook in sourceAttribution');
    assert.equal(fbSource.orders, 1);
    assert.equal(fbSource.revenue, createdOrder.totalAmount);

    const campRow = analytics.campaignAttribution.find((r) => r.campaign === 'winter_fest_2026');
    assert.ok(campRow, 'Expected winter_fest_2026 in campaignAttribution');
    assert.equal(campRow.orders, 1);
  });
});
