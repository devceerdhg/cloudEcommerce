import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongoServer;
let httpServer;
let baseUrl;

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
});

after(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('eCommerce Core API Suite', () => {
  it('GET /health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
  });

  it('GET /products returns seeded products with pagination', async () => {
    const res = await fetch(`${baseUrl}/products`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.data.products.length > 0);
    assert.ok(body.data.pagination.total >= 8);
  });

  it('Blocks unauthenticated access to admin analytics (401)', async () => {
    const res = await fetch(`${baseUrl}/admin/analytics`);
    assert.equal(res.status, 401);
  });

  it('Enforces RBAC on admin routes for CUSTOMER (403) and allows ADMIN (200)', async () => {
    const custLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nadia@example.com', password: 'customer123' }),
    });
    assert.equal(custLogin.status, 200);
    const custToken = (await custLogin.json()).data.accessToken;

    const denied = await fetch(`${baseUrl}/admin/analytics`, {
      headers: { Authorization: `Bearer ${custToken}` },
    });
    assert.equal(denied.status, 403);

    const adminLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@shopbd.com', password: 'admin1234' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = (await adminLogin.json()).data.accessToken;

    const allowed = await fetch(`${baseUrl}/admin/analytics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(allowed.status, 200);
    const analytics = await allowed.json();
    assert.ok(analytics.data.kpis.totalRevenue > 0);
  });

  it('Completes Cart -> Coupon -> Atomic Order -> Cancel Stock Restore flow', async () => {
    const login = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nadia@example.com', password: 'customer123' }),
    });
    const token = (await login.json()).data.accessToken;
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const prodList = await (await fetch(`${baseUrl}/products?limit=1`)).json();
    const prod = prodList.data.products[0];
    const initialStock = prod.totalStock;
    const variantId = prod.variants?.[0]?._id || null;

    const addCart = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ productId: prod._id, variantId, quantity: 1 }),
    });
    assert.equal(addCart.status, 200);

    const applyCoupon = await fetch(`${baseUrl}/cart/coupon`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ code: 'ROSE10' }),
    });
    assert.equal(applyCoupon.status, 200);

    const createOrder = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Nadia Rahman',
          phone: '01712345678',
          street: 'House 14, Banani',
          city: 'Dhaka',
        },
        deliveryMethod: 'STANDARD',
        paymentMethod: 'COD',
      }),
    });
    assert.equal(createOrder.status, 201);
    const orderData = (await createOrder.json()).data.order;

    const afterOrderProd = await (await fetch(`${baseUrl}/products/${prod.slug}`)).json();
    assert.equal(afterOrderProd.data.product.totalStock, initialStock - 1);

    const cancelOrder = await fetch(`${baseUrl}/orders/${orderData._id}/cancel`, {
      method: 'PATCH',
      headers: authHeaders,
    });
    assert.equal(cancelOrder.status, 200);

    const afterCancelProd = await (await fetch(`${baseUrl}/products/${prod.slug}`)).json();
    assert.equal(afterCancelProd.data.product.totalStock, initialStock);
  });

  it('Places Quick Order via directItem without clearing existing Cart items', async () => {
    const login = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nadia@example.com', password: 'customer123' }),
    });
    const token = (await login.json()).data.accessToken;
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const prodList = await (await fetch(`${baseUrl}/products?limit=2`)).json();
    const cartProd = prodList.data.products[0];
    const quickProd = prodList.data.products[1];

    // Put item 1 into Cart
    await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        productId: cartProd._id,
        variantId: cartProd.variants?.[0]?._id || null,
        quantity: 1,
      }),
    });

    // Quick Order item 2 directly
    const quickRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: authHeaders,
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
          productId: quickProd._id,
          variantId: quickProd.variants?.[0]?._id || null,
          quantity: 1,
        },
      }),
    });
    assert.equal(quickRes.status, 201);
    const quickOrder = (await quickRes.json()).data.order;
    assert.equal(quickOrder.items.length, 1);
    assert.equal(quickOrder.items[0].product, quickProd._id);

    // Verify Cart still contains item 1 untouched
    const cartCheck = await (await fetch(`${baseUrl}/cart`, { headers: authHeaders })).json();
    assert.equal(cartCheck.data.items.length, 1);
    assert.equal(cartCheck.data.items[0].productId, cartProd._id);
  });
});
