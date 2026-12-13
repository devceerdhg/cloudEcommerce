import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';
import { Campaign } from '../src/models/campaign.model.js';

let mongoServer;
let httpServer;
let baseUrl;
let adminToken;
let custToken;
let products;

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

  const prodRes = await fetch(`${baseUrl}/products?limit=20`);
  products = (await prodRes.json()).data.products;
});

after(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Campaign Builder & Logic Engine Suite', () => {
  it('Enforces ADMIN RBAC on /campaigns/admin/all', async () => {
    const unauth = await fetch(`${baseUrl}/campaigns/admin/all`);
    assert.equal(unauth.status, 401);

    const cust = await fetch(`${baseUrl}/campaigns/admin/all`, {
      headers: { Authorization: `Bearer ${custToken}` },
    });
    assert.equal(cust.status, 403);

    const admin = await fetch(`${baseUrl}/campaigns/admin/all`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(admin.status, 200);
  });

  it('Enforces minOrderAmountToCheckout rule and blocks checkout until met', async () => {
    // Pick a cheap product (< 5000)
    const cheapProd = [...products].sort(
      (a, b) => (a.discountPrice ?? a.basePrice) - (b.discountPrice ?? b.basePrice)
    )[0];
    const unitPrice = cheapProd.discountPrice ?? cheapProd.basePrice;
    const minRequired = unitPrice * 2 + 500;

    const createCamp = await fetch(`${baseUrl}/campaigns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Minimum Spend Guard Campaign',
        campaignType: 'DISCOUNT',
        status: 'ACTIVE',
        targetScope: 'SELECTED_PRODUCTS',
        productIds: [cheapProd._id],
        offer: { discountType: 'PERCENTAGE', discountValue: 10 },
        rules: {
          minOrderAmountToCheckout: minRequired,
          enforceCheckoutGlobally: false,
        },
        design: {
          themeId: 'rose-editorial',
          headline: 'Spend & Save',
          showCountdown: true,
          countdownStyle: 'CARDS',
        },
      }),
    });
    assert.equal(createCamp.status, 201);
    const camp = (await createCamp.json()).data.campaign;

    // Attempt checkout with 1 unit (below minRequired) -> must fail with 400
    const blockedOrder = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${custToken}`,
      },
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Nadia Rahman',
          phone: '01712345678',
          street: 'House 14, Banani',
          city: 'Dhaka',
        },
        deliveryMethod: 'STANDARD',
        paymentMethod: 'COD',
        directItem: {
          productId: cheapProd._id,
          variantId: cheapProd.variants?.[0]?._id || null,
          quantity: 1,
        },
      }),
    });
    assert.equal(blockedOrder.status, 400);
    const blockedBody = await blockedOrder.json();
    assert.ok(blockedBody.message.includes('Minimum order'));

    // Cleanup campaign
    await Campaign.findByIdAndDelete(camp._id);
  });

  it('Enforces NOMINAL_UNLOCK condition: blocks ৳19 item alone, unlocks & discounts when qualifying spend is met', async () => {
    const unitOf = (p) => p.variants?.[0]?.priceOverride ?? p.discountPrice ?? p.basePrice;
    const sorted = [...products].sort((a, b) => unitOf(a) - unitOf(b));
    const nominalProd = sorted[0];
    const mainProd = sorted[sorted.length - 1];
    const nominalRegular = unitOf(nominalProd);
    const mainPrice = unitOf(mainProd);

    const createCamp = await fetch(`${baseUrl}/campaigns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: '৳19 Nominal Unlock Deal',
        campaignType: 'NOMINAL_UNLOCK',
        status: 'ACTIVE',
        targetScope: 'ALL_PRODUCTS',
        offer: {
          discountType: 'NONE',
          specialProductId: nominalProd._id,
          specialPrice: 19,
          specialMaxQty: 1,
          bumpHeadline: 'Get this for ৳19!',
        },
        rules: {
          nominalMinQualifyingSpend: mainPrice,
          nominalConditionMode: 'OTHER_ITEMS_SUBTOTAL',
          enforceNominalGate: true,
        },
        design: {
          themeId: 'order-bump-studio',
          badgeText: '৳19 UNLOCK',
        },
      }),
    });
    assert.equal(createCamp.status, 201);
    const camp = (await createCamp.json()).data.campaign;

    // 1) Try checking out with ONLY the nominal product -> must be blocked!
    const blockedRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${custToken}`,
      },
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Nadia Rahman',
          phone: '01712345678',
          street: 'House 14, Banani',
          city: 'Dhaka',
        },
        deliveryMethod: 'STANDARD',
        paymentMethod: 'COD',
        guestItems: [
          {
            productId: nominalProd._id,
            variantId: nominalProd.variants?.[0]?._id || null,
            quantity: 1,
          },
        ],
      }),
    });
    // Note: authenticated user uses Cart, so let's evaluate via /campaigns/evaluate and guest checkout!
    assert.equal(blockedRes.status, 400);

    // 2) Evaluate cart with nominalProd + mainProd -> unlocked = true & discount = nominalRegular - 19
    const evalRes = await fetch(`${baseUrl}/campaigns/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            productId: nominalProd._id,
            variantId: nominalProd.variants?.[0]?._id || null,
            quantity: 1,
          },
          {
            productId: mainProd._id,
            variantId: mainProd.variants?.[0]?._id || null,
            quantity: 1,
          },
        ],
      }),
    });
    assert.equal(evalRes.status, 200);
    const evalData = (await evalRes.json()).data;
    assert.equal(evalData.checkoutBlockers.length, 0);
    assert.equal(evalData.nominalUnlocks[0].unlocked, true);
    assert.equal(evalData.campaignDiscountAmount, Math.max(0, nominalRegular - 19));

    // 3) Guest order with both items succeeds and applies the exact nominal discount
    const orderRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Guest Buyer',
          phone: '01712345678',
          street: 'House 14, Banani',
          city: 'Dhaka',
        },
        deliveryMethod: 'STANDARD',
        paymentMethod: 'COD',
        guestItems: [
          {
            productId: nominalProd._id,
            variantId: nominalProd.variants?.[0]?._id || null,
            quantity: 1,
          },
          {
            productId: mainProd._id,
            variantId: mainProd.variants?.[0]?._id || null,
            quantity: 1,
          },
        ],
      }),
    });
    assert.equal(orderRes.status, 201);
    const createdOrder = (await orderRes.json()).data.order;
    assert.equal(createdOrder.campaignDiscountAmount, Math.max(0, nominalRegular - 19));

    await Campaign.findByIdAndDelete(camp._id);
  });

  it('Evaluates BOGO Buy 1 Get 1 Free and fetches themed landing page by slug', async () => {
    const prod = products[2];
    const unitPrice = prod.variants?.[0]?.priceOverride ?? prod.discountPrice ?? prod.basePrice;

    const createCamp = await fetch(`${baseUrl}/campaigns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'BOGO Carnival Test',
        campaignType: 'BOGO',
        status: 'ACTIVE',
        targetScope: 'SELECTED_PRODUCTS',
        productIds: [prod._id],
        offer: {
          discountType: 'NONE',
          buyQty: 1,
          getQty: 1,
          getDiscountPercent: 100,
        },
        design: {
          themeId: 'bogo-carnival',
          badgeText: '1+1 FREE',
          headline: 'Buy 1 Get 1 Free',
          countdownStyle: 'PILL',
        },
      }),
    });
    assert.equal(createCamp.status, 201);
    const camp = (await createCamp.json()).data.campaign;

    const evalRes = await fetch(`${baseUrl}/campaigns/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            productId: prod._id,
            variantId: prod.variants?.[0]?._id || null,
            quantity: 2,
          },
        ],
      }),
    });
    assert.equal(evalRes.status, 200);
    const evalData = (await evalRes.json()).data;
    assert.equal(evalData.campaignDiscountAmount, unitPrice);

    const slugRes = await fetch(`${baseUrl}/campaigns/slug/${camp.slug}`);
    assert.equal(slugRes.status, 200);
    const slugData = (await slugRes.json()).data;
    assert.equal(slugData.campaign.design.themeId, 'bogo-carnival');
    assert.equal(slugData.products.length, 1);

    await Campaign.findByIdAndDelete(camp._id);
  });

  it('Persists and serves siteThemeConfig (Default vs Marketplace theme customization)', async () => {
    const saveRes = await fetch(`${baseUrl}/store-config`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        siteThemeConfig: {
          activeTheme: 'marketplace',
          marketplace: {
            presetId: 'tech-blue',
            primaryColor: '#2563EB',
            desktopColumns: 5,
            headerStyle: 'brand',
          },
        },
      }),
    });
    assert.equal(saveRes.status, 200);

    const getRes = await fetch(`${baseUrl}/store-config`);
    assert.equal(getRes.status, 200);
    const body = await getRes.json();
    assert.equal(body.data.config.siteThemeConfig.activeTheme, 'marketplace');
    assert.equal(body.data.config.siteThemeConfig.marketplace.primaryColor, '#2563EB');
    assert.equal(body.data.config.siteThemeConfig.marketplace.desktopColumns, 5);
  });
});
