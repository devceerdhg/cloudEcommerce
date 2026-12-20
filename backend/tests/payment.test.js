import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { seedDatabase } from '../src/utils/seed.js';
import { Order } from '../src/models/order.model.js';
import { Payment } from '../src/models/payment.model.js';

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
  env.sslczStoreId = '';
  env.sslczStorePasswd = '';
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
});

const makePendingPayment = async (suffix) => {
  const order = await Order.findOne({});
  assert.ok(order, 'seed should create at least one order');
  order.paymentStatus = 'PENDING';
  order.orderStatus = order.orderStatus === 'CANCELLED' ? 'PENDING' : order.orderStatus;
  await order.save();
  const payment = await Payment.create({
    order: order._id,
    transactionId: `TXN-TEST-${suffix}-${Date.now()}`,
    gateway: 'SSLCOMMERZ',
    amount: order.totalAmount,
    currency: 'BDT',
    status: 'INITIATED',
  });
  return { order, payment };
};

/** Route only gateway calls to the stub; everything else (our own API) uses real fetch. */
const stubGateway = (handler) => {
  globalThis.fetch = async (url, opts) => {
    const href = String(url);
    if (href.includes('sslcommerz.com')) {
      const body = await handler(href);
      return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return realFetch(url, opts);
  };
};

const postForm = (path, fields) =>
  realFetch(`${baseUrl}${path}`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
  });

describe('SSLCommerz payment verification', () => {
  beforeEach(() => {
    globalThis.fetch = realFetch;
    env.sslczStoreId = 'teststore';
    env.sslczStorePasswd = 'testpass';
  });

  it('rejects a forged success callback that the gateway does not validate', async () => {
    const { order, payment } = await makePendingPayment('forged');
    stubGateway(() => ({ status: 'INVALID_TRANSACTION' }));

    const res = await postForm('/payments/sslcommerz/success', { tran_id: payment.transactionId, val_id: 'fake' });
    assert.equal(res.status, 302);
    assert.match(res.headers.get('location'), /status=failed/);

    const fresh = await Order.findById(order._id);
    assert.equal(fresh.paymentStatus, 'PENDING');
  });

  it('rejects a success callback without val_id', async () => {
    const { order, payment } = await makePendingPayment('noval');
    const res = await postForm('/payments/sslcommerz/success', { tran_id: payment.transactionId });
    assert.match(res.headers.get('location'), /missing_val_id/);
    assert.equal((await Order.findById(order._id)).paymentStatus, 'PENDING');
  });

  it('rejects when gateway amount does not match', async () => {
    const { order, payment } = await makePendingPayment('amount');
    stubGateway(() => ({
      status: 'VALID',
      tran_id: payment.transactionId,
      currency_type: 'BDT',
      currency_amount: String(payment.amount - 100),
    }));
    const res = await postForm('/payments/sslcommerz/success', { tran_id: payment.transactionId, val_id: 'v1' });
    assert.match(res.headers.get('location'), /amount_mismatch/);
    assert.equal((await Order.findById(order._id)).paymentStatus, 'PENDING');
  });

  it('marks order PAID when the gateway validates, and is idempotent with IPN', async () => {
    const { order, payment } = await makePendingPayment('valid');
    stubGateway(() => ({
      status: 'VALID',
      tran_id: payment.transactionId,
      currency_type: 'BDT',
      currency_amount: String(payment.amount),
      val_id: 'v2',
      card_type: 'BKASH-BKash',
      risk_level: '0',
    }));

    const res = await postForm('/payments/sslcommerz/success', { tran_id: payment.transactionId, val_id: 'v2' });
    assert.match(res.headers.get('location'), /payment=paid/);

    const ipn = await postForm('/payments/sslcommerz/ipn', { tran_id: payment.transactionId, val_id: 'v2', status: 'VALID' });
    assert.equal(ipn.status, 200);

    const fresh = await Order.findById(order._id);
    assert.equal(fresh.paymentStatus, 'PAID');
    const paidNotes = fresh.statusHistory.filter((h) => /Payment verified/.test(h.note || ''));
    assert.equal(paidNotes.length, 1, 'paid history entry should be written once');
    assert.equal((await Payment.findById(payment._id)).status, 'VALIDATED');
  });

  it('does not cancel an order on a forged fail callback when gateway shows it was paid', async () => {
    const { order, payment } = await makePendingPayment('forgedfail');
    stubGateway(() => ({ element: [{ status: 'VALID', tran_id: payment.transactionId }] }));
    await postForm('/payments/sslcommerz/fail', { tran_id: payment.transactionId });
    const fresh = await Order.findById(order._id);
    assert.notEqual(fresh.orderStatus, 'CANCELLED');
    assert.equal((await Payment.findById(payment._id)).status, 'INITIATED');
  });

  it('ignores IPN when no real gateway credentials are configured', async () => {
    env.sslczStoreId = '';
    env.sslczStorePasswd = '';
    const { order, payment } = await makePendingPayment('ipnmock');
    await postForm('/payments/sslcommerz/ipn', { tran_id: payment.transactionId, status: 'VALID' });
    assert.equal((await Order.findById(order._id)).paymentStatus, 'PENDING');
  });
});
