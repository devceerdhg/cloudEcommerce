import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';
import { Order } from '../src/models/order.model.js';
import { Product } from '../src/models/product.model.js';

let mongoServer;
let httpServer;
let baseUrl;
let adminToken;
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
  sampleProduct = await Product.findOne().lean();

  // Guest orders for a risky guest customer (2 cancelled, 0 delivered -> HIGH_RISK)
  await Order.create([
    {
      orderNumber: `MR-CRM-G1-${Date.now()}`,
      items: [
        {
          product: sampleProduct._id,
          titleSnapshot: sampleProduct.title,
          unitPrice: 1200,
          quantity: 1,
          lineTotal: 1200,
        },
      ],
      shippingAddress: {
        fullName: 'Guest Risky Buyer',
        phone: '01755555555',
        street: 'Mirpur 10',
        city: 'Dhaka',
      },
      subtotal: 1200,
      shippingFee: 70,
      totalAmount: 1270,
      paymentMethod: 'COD',
      orderStatus: 'CANCELLED',
    },
    {
      orderNumber: `MR-CRM-G2-${Date.now()}`,
      items: [
        {
          product: sampleProduct._id,
          titleSnapshot: sampleProduct.title,
          unitPrice: 1200,
          quantity: 1,
          lineTotal: 1200,
        },
      ],
      shippingAddress: {
        fullName: 'Guest Risky Buyer',
        phone: '+8801755555555',
        street: 'Mirpur 10',
        city: 'Dhaka',
      },
      subtotal: 1200,
      shippingFee: 70,
      totalAmount: 1270,
      paymentMethod: 'COD',
      orderStatus: 'CANCELLED',
    },
  ]);

  // Guest VIP order (12,000 BDT delivered)
  await Order.create({
    orderNumber: `MR-CRM-VIP-${Date.now()}`,
    items: [
      {
        product: sampleProduct._id,
        titleSnapshot: sampleProduct.title,
        unitPrice: 12000,
        quantity: 1,
        lineTotal: 12000,
      },
    ],
    shippingAddress: {
      fullName: 'VIP Guest Buyer',
      phone: '01866666666',
      email: 'vipguest@example.com',
      street: 'Gulshan 2',
      city: 'Dhaka',
    },
    subtotal: 12000,
    shippingFee: 0,
    totalAmount: 12000,
    paymentMethod: 'COD',
    orderStatus: 'DELIVERED',
  });
});

after(async () => {
  if (httpServer) await new Promise((r) => httpServer.close(r));
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Unified CRM & 360 Customer Profile', () => {
  it('merges registered and guest customers, computes VIP & HIGH_RISK, supports tags, notes, bulk-tag & VIP coupon', async () => {
    const listRes = await fetch(`${baseUrl}/crm/customers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()).data;

    const risky = listData.customers.find((c) => c.phone === '01755555555');
    assert.ok(risky);
    assert.equal(risky.isRegistered, false);
    assert.equal(risky.totalOrders, 2);
    assert.equal(risky.riskLevel, 'HIGH_RISK');
    assert.equal(risky.deliverySuccessRate, 0);

    const vipGuest = listData.customers.find((c) => c.phone === '01866666666');
    assert.ok(vipGuest);
    assert.equal(vipGuest.segment, 'VIP');
    assert.equal(vipGuest.lifetimeSpend, 12000);

    // 360 details
    const detailRes = await fetch(
      `${baseUrl}/crm/customers/${encodeURIComponent(vipGuest.customerKey)}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(detailRes.status, 200);
    const detailData = (await detailRes.json()).data;
    assert.equal(detailData.orders.length, 1);

    // Update tags & risk
    const patchRes = await fetch(
      `${baseUrl}/crm/customers/${encodeURIComponent(vipGuest.customerKey)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ tags: ['VIP', 'Wholesale'], codRestricted: false }),
      }
    );
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()).data;
    assert.deepEqual(patched.customer.tags, ['VIP', 'Wholesale']);

    // Add note
    const noteRes = await fetch(
      `${baseUrl}/crm/customers/${encodeURIComponent(vipGuest.customerKey)}/notes`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ text: 'Confirmed repeat bulk order', outcome: 'CALL_CONFIRMED' }),
      }
    );
    assert.equal(noteRes.status, 201);
    const noted = (await noteRes.json()).data;
    assert.equal(noted.notes.length, 1);
    assert.equal(noted.notes[0].outcome, 'CALL_CONFIRMED');

    // Bulk tag
    const bulkRes = await fetch(`${baseUrl}/crm/customers/bulk-tag`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ customerKeys: [risky.customerKey], tag: 'Call-Verify', action: 'add' }),
    });
    assert.equal(bulkRes.status, 200);

    // 1-click VIP coupon
    const vipCouponRes = await fetch(
      `${baseUrl}/crm/customers/${encodeURIComponent(vipGuest.customerKey)}/vip-coupon`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ discountType: 'PERCENTAGE', discountValue: 15, freeShipping: true }),
      }
    );
    assert.equal(vipCouponRes.status, 201);
    const vipCoupon = (await vipCouponRes.json()).data.coupon;
    assert.ok(vipCoupon.allowedPhones.includes('01866666666'));
    assert.equal(vipCoupon.perUserLimit, 1);
  });
});
