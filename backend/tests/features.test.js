import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { Order } from '../src/models/order.model.js';
import { Payment } from '../src/models/payment.model.js';
import { Product } from '../src/models/product.model.js';
import { resetBkashTokenCache } from '../src/services/bkash.service.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongoServer;
let httpServer;
let baseUrl;
const realFetch = globalThis.fetch;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await seedDatabase({ clearExisting: true });
  await new Promise((resolve) => {
    httpServer = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1`;
      resolve();
    });
  });
});

after(async () => {
  globalThis.fetch = realFetch;
  env.bkashAppKey = '';
  env.bkashAppSecret = '';
  env.bkashUsername = '';
  env.bkashPassword = '';
  resetBkashTokenCache();
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Health, bKash, public order tracking, SEO feeds & stock alerts', () => {
  it('GET /health returns readiness checks including mongodb connected', async () => {
    const res = await realFetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.checks.mongodb, 'connected');
  });

  it('POST /orders/track returns safe masked tracking only when phone matches', async () => {
    const order = await Order.findOne({}).lean();
    assert.ok(order);

    const wrong = await realFetch(`${baseUrl}/orders/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber: order.orderNumber, phone: '01700000000' }),
    });
    assert.equal(wrong.status, 404);

    const right = await realFetch(`${baseUrl}/orders/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: order.orderNumber,
        phone: order.shippingAddress.phone,
      }),
    });
    assert.equal(right.status, 200);
    const body = await right.json();
    assert.equal(body.data.orderNumber, order.orderNumber);
    assert.equal(body.data.shippingAddress, undefined, 'street address must not leak');
  });

  it('serves sitemap.xml, Google XML feed, and Facebook CSV feed', async () => {
    const sitemap = await realFetch(`${baseUrl}/seo/sitemap.xml`);
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.headers.get('content-type'), /xml/);
    assert.match(await sitemap.text(), /<urlset/);

    const google = await realFetch(`${baseUrl}/seo/feed/google.xml`);
    assert.equal(google.status, 200);
    assert.match(await google.text(), /<g:price>/);

    const fb = await realFetch(`${baseUrl}/seo/feed/facebook.csv`);
    assert.equal(fb.status, 200);
    assert.match(await fb.text(), /^id,title,description,availability/);
  });

  it('creates a back-in-stock alert without duplicates', async () => {
    const product = await Product.findOne({}).lean();
    assert.ok(product);

    const first = await realFetch(`${baseUrl}/stock-alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: String(product._id), email: 'notify@example.com' }),
    });
    assert.equal(first.status, 201);

    const dup = await realFetch(`${baseUrl}/stock-alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: String(product._id), email: 'notify@example.com' }),
    });
    assert.equal(dup.status, 200);
  });

  it('verifies bKash callback server-to-server before marking order PAID', async () => {
    env.bkashAppKey = 'appkey';
    env.bkashAppSecret = 'appsecret';
    env.bkashUsername = 'user';
    env.bkashPassword = 'pw';
    resetBkashTokenCache();

    const order = await Order.findOne({});
    order.paymentStatus = 'PENDING';
    order.orderStatus = 'PENDING';
    await order.save();

    const payment = await Payment.create({
      order: order._id,
      transactionId: 'BKASH-PAY-123',
      gateway: 'BKASH',
      amount: order.totalAmount,
      currency: 'BDT',
      status: 'INITIATED',
    });

    globalThis.fetch = async (url, opts) => {
      const href = String(url);
      if (href.includes('token/grant')) {
        return new Response(JSON.stringify({ id_token: 'tok-1', expires_in: 3600 }), { status: 200 });
      }
      if (href.includes('/execute')) {
        return new Response(
          JSON.stringify({
            statusCode: '0000',
            transactionStatus: 'Completed',
            trxID: 'TRX999',
            amount: String(payment.amount),
            currency: 'BDT',
          }),
          { status: 200 }
        );
      }
      return realFetch(url, opts);
    };

    const cb = await realFetch(`${baseUrl}/payments/bkash/callback?paymentID=BKASH-PAY-123&status=success`, {
      redirect: 'manual',
    });
    assert.equal(cb.status, 302);
    assert.match(cb.headers.get('location'), /payment=paid/);
    assert.equal((await Order.findById(order._id)).paymentStatus, 'PAID');
    assert.equal((await Payment.findById(payment._id)).status, 'VALIDATED');
  });
});
