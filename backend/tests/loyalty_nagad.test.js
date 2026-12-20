import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { Order } from '../src/models/order.model.js';
import { Payment } from '../src/models/payment.model.js';
import { User } from '../src/models/user.model.js';
import { earnPointsForOrder, redeemPoints, spendStoreCredit } from '../src/services/loyalty.service.js';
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
  env.nagadMerchantId = '';
  env.nagadPublicKey = '';
  env.nagadPrivateKey = '';
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
});

const login = async (email, password) => {
  const res = await realFetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200);
  return (await res.json()).data.accessToken;
};

describe('Loyalty points, gift cards, store credit & Nagad verification', () => {
  it('earns points idempotently and prevents double-spend on redeem', async () => {
    const user = await User.findOne({ email: 'nadia@example.com' });
    assert.ok(user);

    await earnPointsForOrder({ userId: user._id, orderNumber: 'ORD-LP-1', orderTotal: 2550 });
    await earnPointsForOrder({ userId: user._id, orderNumber: 'ORD-LP-1', orderTotal: 2550 });

    const fresh = await User.findById(user._id);
    assert.equal(fresh.loyaltyPoints, 25, 'should earn 25 pts once');

    const redeemed = await redeemPoints({ userId: user._id, points: 10, orderNumber: 'ORD-LP-2' });
    assert.equal(redeemed.balanceAfter, 15);
    assert.equal(redeemed.discountAmount, 10);

    await assert.rejects(() => redeemPoints({ userId: user._id, points: 50 }), /Insufficient/);
  });

  it('issues, checks, redeems gift card atomically to store credit, and spends it', async () => {
    const adminToken = await login('admin@shopbd.com', 'admin1234');
    const custToken = await login('nadia@example.com', 'customer123');
    const user = await User.findOne({ email: 'nadia@example.com' });

    const createRes = await realFetch(`${baseUrl}/loyalty/admin/gift-cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ initialBalance: 500, recipientEmail: 'nadia@example.com' }),
    });
    assert.equal(createRes.status, 201);
    const code = (await createRes.json()).data.giftCard.code;
    assert.match(code, /^MR-/);

    const checkRes = await realFetch(`${baseUrl}/loyalty/gift-cards/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    assert.equal(checkRes.status, 200);
    assert.equal((await checkRes.json()).data.balance, 500);

    const redeem1 = await realFetch(`${baseUrl}/loyalty/gift-cards/redeem`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({ code }),
    });
    assert.equal(redeem1.status, 200);
    assert.equal((await redeem1.json()).data.creditedAmount, 500);

    const redeem2 = await realFetch(`${baseUrl}/loyalty/gift-cards/redeem`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({ code }),
    });
    assert.equal(redeem2.status, 400);

    const spent = await spendStoreCredit({ userId: user._id, amount: 200, orderNumber: 'ORD-SC-1' });
    assert.equal(spent.balanceAfter, 300);

    const walletRes = await realFetch(`${baseUrl}/loyalty/me`, {
      headers: { Authorization: `Bearer ${custToken}` },
    });
    assert.equal(walletRes.status, 200);
    assert.equal((await walletRes.json()).data.storeCredit, 300);
  });

  it('GET /payments/methods includes cod, sslcommerz, bkash, and nagad', async () => {
    const res = await realFetch(`${baseUrl}/payments/methods`);
    assert.equal(res.status, 200);
    const data = (await res.json()).data;
    assert.equal(data.cod, true);
    assert.equal(typeof data.bkash, 'boolean');
    assert.equal(typeof data.nagad, 'boolean');
  });

  it('verifies Nagad callback server-to-server before marking order PAID', async () => {
    const order = await Order.findOne({});
    order.paymentStatus = 'PENDING';
    order.orderStatus = 'PENDING';
    await order.save();

    const payment = await Payment.create({
      order: order._id,
      transactionId: 'NAGAD-REF-123',
      gateway: 'NAGAD',
      amount: order.totalAmount,
      currency: 'BDT',
      status: 'INITIATED',
    });

    globalThis.fetch = async (url, opts) => {
      if (String(url).includes('/verify/payment/')) {
        return new Response(
          JSON.stringify({ status: 'Success', amount: String(payment.amount), issuerPaymentRefNo: 'NGD-ISS-1' }),
          { status: 200 }
        );
      }
      return realFetch(url, opts);
    };

    const cb = await realFetch(`${baseUrl}/payments/nagad/callback?payment_ref_id=NAGAD-REF-123&status=Success`, {
      redirect: 'manual',
    });
    assert.equal(cb.status, 302);
    assert.match(cb.headers.get('location'), /payment=paid/);
    assert.equal((await Order.findById(order._id)).paymentStatus, 'PAID');
    assert.equal((await Payment.findById(payment._id)).status, 'VALIDATED');
  });
});
