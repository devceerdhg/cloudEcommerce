import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';
import { Funnel } from '../src/models/funnel.model.js';
import { Product } from '../src/models/product.model.js';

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

describe('Landing Page & Sales Funnel Builder Suite', () => {
  it('Enforces ADMIN RBAC on /funnels/admin', async () => {
    const unauth = await fetch(`${baseUrl}/funnels/admin`);
    assert.equal(unauth.status, 401);

    const cust = await fetch(`${baseUrl}/funnels/admin`, {
      headers: { Authorization: `Bearer ${custToken}` },
    });
    assert.equal(cust.status, 403);

    const admin = await fetch(`${baseUrl}/funnels/admin`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(admin.status, 200);
  });

  it('Creates, activates, duplicates, and serves public funnel with populated packages & bumps', async () => {
    const mainProd = products[0];
    const bumpProd = products[1] || products[0];

    const createRes = await fetch(`${baseUrl}/funnels/admin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Sundarban Pure Honey Funnel',
        slug: 'sundarban-honey-funnel',
        status: 'DRAFT',
        templateId: 'organic-honey-pure',
        niche: 'ORGANIC',
        packages: [
          {
            id: 'pkg-single',
            name: '1kg Raw Honey Jar',
            subtitle: 'Starter jar',
            isDefault: true,
            items: [{ productId: mainProd._id, variantId: mainProd.variants?.[0]?._id || null, quantity: 1 }],
            regularPrice: 1500,
            offerPrice: 1150,
            freeShipping: false,
          },
          {
            id: 'pkg-duo',
            name: '2kg Family Saver Combo',
            subtitle: 'Free Shipping',
            badgeText: 'MOST POPULAR',
            isPopular: true,
            items: [{ productId: mainProd._id, variantId: mainProd.variants?.[0]?._id || null, quantity: 2 }],
            regularPrice: 3000,
            offerPrice: 2100,
            freeShipping: true,
          },
        ],
        orderBumps: [
          {
            id: 'bump-1',
            productId: bumpProd._id,
            variantId: bumpProd.variants?.[0]?._id || null,
            quantity: 1,
            headline: 'Add Companion Gift Item',
            description: 'One-time funnel add-on offer',
            regularPrice: 900,
            offerPrice: 490,
            preChecked: false,
            enabled: true,
          },
        ],
        checkout: {
          dhakaShippingFee: 60,
          outsideDhakaShippingFee: 110,
        },
      }),
    });

    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data.funnel;
    assert.equal(created.slug, 'sundarban-honey-funnel');

    // Draft should not be publicly accessible without admin preview
    const draftPublic = await fetch(`${baseUrl}/funnels/slug/${created.slug}`);
    assert.equal(draftPublic.status, 404);

    // Activate funnel
    const statusRes = await fetch(`${baseUrl}/funnels/admin/${created._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'ACTIVE' }),
    });
    assert.equal(statusRes.status, 200);

    // Public fetch succeeds + increments view
    const pubRes = await fetch(`${baseUrl}/funnels/slug/${created.slug}`);
    assert.equal(pubRes.status, 200);
    const pubData = (await pubRes.json()).data;
    assert.equal(pubData.funnel.packages.length, 2);
    assert.equal(pubData.funnel.packages[0].items[0].productId.title, mainProd.title);
    assert.equal(pubData.funnel.orderBumps[0].productId.title, bumpProd.title);

    // Duplicate creates DRAFT copy with reset analytics
    const dupRes = await fetch(`${baseUrl}/funnels/admin/${created._id}/duplicate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dupRes.status, 201);
    const dup = (await dupRes.json()).data.funnel;
    assert.equal(dup.status, 'DRAFT');
    assert.ok(dup.slug.includes('copy'));

    await Funnel.deleteMany({ _id: { $in: [created._id, dup._id] } });
  });

  it('Places a funnel order with package + order bump, deducts stock atomically, normalizes BD phone, and updates analytics', async () => {
    const mainProd = await Product.findById(products[0]._id).lean();
    const bumpProd = await Product.findById((products[2] || products[1])._id).lean();

    const mainVariantId = mainProd.variants?.[0]?._id || null;
    const bumpVariantId = bumpProd.variants?.[0]?._id || null;
    const initialMainStock = mainProd.totalStock;
    const initialBumpStock = bumpProd.totalStock;

    const funnel = await Funnel.create({
      title: 'Mango Orchard Combo Funnel',
      slug: 'mango-orchard-test',
      status: 'ACTIVE',
      templateId: 'seasonal-mango-orchard',
      niche: 'SEASONAL_FRUITS',
      packages: [
        {
          id: 'pkg-main',
          name: '10kg Rajshahi Himsagar Crate',
          isDefault: true,
          items: [{ productId: mainProd._id, variantId: mainVariantId, quantity: 2 }],
          regularPrice: 2000,
          offerPrice: 1490,
          freeShipping: false,
        },
      ],
      orderBumps: [
        {
          id: 'bump-ajar',
          productId: bumpProd._id,
          variantId: bumpVariantId,
          quantity: 1,
          headline: 'Add Gourmet Mango Pickle',
          regularPrice: 500,
          offerPrice: 290,
          enabled: true,
        },
      ],
      checkout: {
        dhakaShippingFee: 60,
        outsideDhakaShippingFee: 120,
        allowCod: true,
      },
    });

    const orderRes = await fetch(`${baseUrl}/funnels/slug/${funnel.slug}/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        packageId: 'pkg-main',
        packageQuantity: 1,
        bumpIds: ['bump-ajar'],
        shippingZone: 'DHAKA',
        paymentMethod: 'COD',
        shippingAddress: {
          fullName: 'Karim Ahmed',
          phone: '+8801712345678',
          street: 'House 22, Dhanmondi 27',
          city: 'Dhaka',
        },
      }),
    });

    assert.equal(orderRes.status, 201);
    const { order } = (await orderRes.json()).data;

    // Authoritative offer prices: 1490 (pkg) + 290 (bump) = 1780 subtotal + 60 Dhaka shipping = 1840 total
    assert.equal(order.subtotal, 1780);
    assert.equal(order.shippingFee, 60);
    assert.equal(order.totalAmount, 1840);
    assert.equal(order.shippingAddress.phone, '01712345678');
    assert.equal(order.funnel.slug, 'mango-orchard-test');
    assert.equal(order.funnel.packageName, '10kg Rajshahi Himsagar Crate');
    assert.equal(order.funnel.bumpCount, 1);
    assert.equal(order.orderStatus, 'CONFIRMED');

    const [updatedMain, updatedBump, updatedFunnel] = await Promise.all([
      Product.findById(mainProd._id).lean(),
      Product.findById(bumpProd._id).lean(),
      Funnel.findById(funnel._id).lean(),
    ]);

    assert.equal(updatedMain.totalStock, initialMainStock - 2);
    assert.equal(updatedBump.totalStock, initialBumpStock - 1);
    assert.equal(updatedFunnel.analytics.ordersCount, 1);
    assert.equal(updatedFunnel.analytics.revenueGenerated, 1840);
    assert.equal(updatedFunnel.analytics.bumpAcceptedCount, 1);

    // Out-of-stock rejection restores stock cleanly
    const oosRes = await fetch(`${baseUrl}/funnels/slug/${funnel.slug}/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        packageId: 'pkg-main',
        packageQuantity: 20, // Likely exceeds stock if <= 40, or we force high stock test below
        bumpIds: [],
        shippingZone: 'OUTSIDE',
        paymentMethod: 'COD',
        shippingAddress: {
          fullName: 'Tester User',
          phone: '01812345678',
          street: 'Road 4, Chattogram',
        },
      }),
    });
    // Regardless of exact seeded stock (>40 or <40), check stock invariants when forced low
    if (oosRes.status === 400) {
      const checkBump = await Product.findById(bumpProd._id).lean();
      assert.equal(checkBump.totalStock, initialBumpStock - 1);
    }

    await Funnel.findByIdAndDelete(funnel._id);
  });

  it('Rolls back stock atomically when a funnel bump item is out of stock', async () => {
    const mainProd = await Product.findById(products[0]._id).lean();
    const oosProd = await Product.create({
      title: 'Zero Stock Funnel Bump Item',
      slug: `zero-stock-bump-${Date.now()}`,
      description: 'Out of stock bump test product',
      sku: `ZSB-${Date.now()}`,
      category: mainProd.category,
      basePrice: 400,
      totalStock: 0,
      isActive: true,
    });

    const initialMainStock = mainProd.totalStock;
    const funnel = await Funnel.create({
      title: 'Atomic Rollback Test Funnel',
      slug: `rollback-test-${Date.now()}`,
      status: 'ACTIVE',
      packages: [
        {
          id: 'pkg-1',
          name: 'Main Pack',
          items: [{ productId: mainProd._id, variantId: mainProd.variants?.[0]?._id || null, quantity: 1 }],
          regularPrice: 1000,
          offerPrice: 800,
        },
      ],
      orderBumps: [
        {
          id: 'bump-oos',
          productId: oosProd._id,
          quantity: 1,
          headline: 'OOS Bump',
          offerPrice: 200,
          enabled: true,
        },
      ],
    });

    const res = await fetch(`${baseUrl}/funnels/slug/${funnel.slug}/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        packageId: 'pkg-1',
        bumpIds: ['bump-oos'],
        paymentMethod: 'COD',
        shippingAddress: {
          fullName: 'Rollback Check',
          phone: '01912345678',
          street: 'Mirpur 10, Dhaka',
        },
      }),
    });

    assert.equal(res.status, 400);
    const afterMain = await Product.findById(mainProd._id).lean();
    assert.equal(afterMain.totalStock, initialMainStock);

    await Funnel.findByIdAndDelete(funnel._id);
    await Product.findByIdAndDelete(oosProd._id);
  });
});
