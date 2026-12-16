import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';
import { Coupon } from '../src/models/coupon.model.js';
import { Order } from '../src/models/order.model.js';
import { Product } from '../src/models/product.model.js';
import { Category } from '../src/models/category.model.js';
import { evaluateCoupon } from '../src/services/coupon.service.js';

let mongoServer;
let httpServer;
let baseUrl;
let adminToken;
let catA;
let catB;
let prodRegularA;
let prodSaleA;
let prodB;

const futureIso = (days = 30) => new Date(Date.now() + days * 86400000).toISOString();
const pastIso = (days = 1) => new Date(Date.now() - days * 86400000).toISOString();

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

  const categories = await Category.find().limit(2).lean();
  [catA, catB] = categories;

  prodRegularA = await Product.create({
    title: 'Regular Rose Serum',
    description: 'Regular full price serum',
    category: catA._id,
    categories: [catA._id],
    basePrice: 1000,
    discountPrice: null,
    sku: `TEST-REG-${Date.now()}`,
    totalStock: 20,
    isActive: true,
  });

  prodSaleA = await Product.create({
    title: 'Sale Rose Cream',
    description: 'Discounted item',
    category: catA._id,
    categories: [catA._id],
    basePrice: 1200,
    discountPrice: 800,
    sku: `TEST-SALE-${Date.now()}`,
    totalStock: 20,
    isActive: true,
  });

  prodB = await Product.create({
    title: 'Category B Candle',
    description: 'Candle in category B',
    category: catB._id,
    categories: [catB._id],
    basePrice: 500,
    discountPrice: null,
    sku: `TEST-CATB-${Date.now()}`,
    totalStock: 20,
    isActive: true,
  });
});

after(async () => {
  if (httpServer) await new Promise((r) => httpServer.close(r));
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Conditional Coupon Engine & Admin API', () => {
  it('enforces start date schedule, expiry, and public vouchers listing', async () => {
    const scheduledRes = await fetch(`${baseUrl}/coupons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: 'FUTURE10',
        title: 'Future Promo',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        startsAt: futureIso(5),
        expiresAt: futureIso(30),
        showOnCheckout: true,
      }),
    });
    assert.equal(scheduledRes.status, 201);

    await assert.rejects(() => evaluateCoupon('FUTURE10', 2000), /activates on/i);

    const freeShipRes = await fetch(`${baseUrl}/coupons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: 'FREESHIP',
        title: 'Free Delivery Voucher',
        discountType: 'FREE_SHIPPING',
        minOrderAmount: 500,
        expiresAt: futureIso(30),
        showOnCheckout: true,
      }),
    });
    assert.equal(freeShipRes.status, 201);

    const publicRes = await fetch(`${baseUrl}/coupons/public`);
    assert.equal(publicRes.status, 200);
    const publicCodes = (await publicRes.json()).data.coupons.map((c) => c.code);
    assert.ok(publicCodes.includes('FREESHIP'));
    assert.ok(!publicCodes.includes('FUTURE10'));
  });

  it('evaluates category targeting, excludeSaleItems, minItemsCount, and maxOrderAmount', async () => {
    await Coupon.create({
      code: 'CATA20',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      maxDiscount: 300,
      minItemsCount: 2,
      minOrderAmount: 1000,
      maxOrderAmount: 5000,
      excludeSaleItems: true,
      applicableCategories: [catA._id],
      expiresAt: futureIso(30),
    });

    // Only 1 item -> rejected by minItemsCount
    await assert.rejects(
      () =>
        evaluateCoupon('CATA20', 1000, {
          items: [{ productId: String(prodRegularA._id), quantity: 1, unitPrice: 1000 }],
        }),
      /at least 2 item/i
    );

    // 2 items: prodSaleA (800, excluded by excludeSaleItems) + prodB (500, excluded by category) -> no eligible items
    await assert.rejects(
      () =>
        evaluateCoupon('CATA20', 1300, {
          items: [
            { productId: String(prodSaleA._id), quantity: 1, unitPrice: 800 },
            { productId: String(prodB._id), quantity: 1, unitPrice: 500 },
          ],
        }),
      /None of the items/i
    );

    // 2x prodRegularA = 2000 (all eligible) + 1x prodB = 500 (excluded) -> 20% of 2000 = 400 capped to maxDiscount 300
    const res = await evaluateCoupon('CATA20', 2500, {
      items: [
        { productId: String(prodRegularA._id), quantity: 2, unitPrice: 1000 },
        { productId: String(prodB._id), quantity: 1, unitPrice: 500 },
      ],
    });
    assert.equal(res.discountAmount, 300);

    // Above maxOrderAmount 5000 -> rejected
    await assert.rejects(
      () =>
        evaluateCoupon('CATA20', 6000, {
          items: [{ productId: String(prodRegularA._id), quantity: 6, unitPrice: 1000 }],
        }),
      /up to/i
    );
  });

  it('computes BUY_X_GET_Y (Buy 2 Get 1 Free) on cheapest eligible unit', async () => {
    await Coupon.create({
      code: 'B2G1FREE',
      discountType: 'BUY_X_GET_Y',
      bogo: { buyQty: 2, getQty: 1, getDiscountPercent: 100 },
      expiresAt: futureIso(30),
    });

    // 2 items is below buyQty(2)+getQty(1)=3
    await assert.rejects(
      () =>
        evaluateCoupon('B2G1FREE', 2000, {
          items: [{ productId: String(prodRegularA._id), quantity: 2, unitPrice: 1000 }],
        }),
      /at least 3 eligible/i
    );

    // 2x 1000 + 1x 500 -> cheapest item (500) becomes free
    const res = await evaluateCoupon('B2G1FREE', 2500, {
      items: [
        { productId: String(prodRegularA._id), quantity: 2, unitPrice: 1000 },
        { productId: String(prodB._id), quantity: 1, unitPrice: 500 },
      ],
    });
    assert.equal(res.discountAmount, 500);
  });

  it('enforces paymentMethod, deliveryMethod, city, VIP phones, firstOrderOnly, and perUserLimit', async () => {
    await Coupon.create({
      code: 'VIPSSL15',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      freeShipping: true,
      firstOrderOnly: true,
      perUserLimit: 1,
      allowedPhones: ['01799999999'],
      allowedPaymentMethods: ['SSLCOMMERZ'],
      allowedDeliveryMethods: ['EXPRESS'],
      allowedCities: ['Dhaka'],
      expiresAt: futureIso(30),
    });

    // Cart stage before phone/payment entered -> succeeds with pendingConditions hints
    const cartCheck = await evaluateCoupon('VIPSSL15', 1000, { stage: 'CART' });
    assert.equal(cartCheck.discountAmount, 150);
    assert.equal(cartCheck.freeShippingUnlocked, true);
    assert.ok(cartCheck.pendingConditions.length >= 3);

    // Wrong phone at checkout -> rejected
    await assert.rejects(
      () =>
        evaluateCoupon('VIPSSL15', 1000, {
          stage: 'CHECKOUT',
          phone: '01811111111',
          paymentMethod: 'SSLCOMMERZ',
          deliveryMethod: 'EXPRESS',
          city: 'Dhaka',
        }),
      /invited customers/i
    );

    // Wrong payment method -> rejected
    await assert.rejects(
      () =>
        evaluateCoupon('VIPSSL15', 1000, {
          stage: 'CHECKOUT',
          phone: '+8801799999999',
          paymentMethod: 'COD',
          deliveryMethod: 'EXPRESS',
          city: 'Dhaka',
        }),
      /SSLCOMMERZ payment/i
    );

    // Wrong city -> rejected
    await assert.rejects(
      () =>
        evaluateCoupon('VIPSSL15', 1000, {
          stage: 'CHECKOUT',
          phone: '+8801799999999',
          paymentMethod: 'SSLCOMMERZ',
          deliveryMethod: 'EXPRESS',
          city: 'Sylhet',
        }),
      /Dhaka/i
    );

    // Matching conditions -> valid
    const valid = await evaluateCoupon('VIPSSL15', 1000, {
      stage: 'CHECKOUT',
      phone: '+8801799999999',
      paymentMethod: 'SSLCOMMERZ',
      deliveryMethod: 'EXPRESS',
      city: 'dhaka',
    });
    assert.equal(valid.discountAmount, 150);
    assert.equal(valid.freeShippingUnlocked, true);

    // Create prior order for that phone -> firstOrderOnly rejects subsequent use
    await Order.create({
      orderNumber: `MR-VIP-${Date.now()}`,
      items: [
        {
          product: prodRegularA._id,
          titleSnapshot: prodRegularA.title,
          unitPrice: 1000,
          quantity: 1,
          lineTotal: 1000,
        },
      ],
      shippingAddress: {
        fullName: 'VIP Buyer',
        phone: '01799999999',
        street: 'House 12 Banani',
        city: 'Dhaka',
      },
      subtotal: 1000,
      shippingFee: 0,
      totalAmount: 1000,
      couponCode: 'VIPSSL15',
      paymentMethod: 'COD',
      orderStatus: 'DELIVERED',
    });

    await assert.rejects(
      () =>
        evaluateCoupon('VIPSSL15', 1000, {
          stage: 'CHECKOUT',
          phone: '01799999999',
          paymentMethod: 'SSLCOMMERZ',
          deliveryMethod: 'EXPRESS',
          city: 'Dhaka',
        }),
      /first-time orders only/i
    );

    // Duplicate & update via admin API
    const dupSource = await Coupon.findOne({ code: 'CATA20' }).lean();
    const dupRes = await fetch(`${baseUrl}/coupons/${dupSource._id}/duplicate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dupRes.status, 201);
    const duplicated = (await dupRes.json()).data.coupon;
    assert.equal(duplicated.code, 'CATA20-COPY');
    assert.equal(duplicated.isActive, false);

    // Expired coupon rejection
    await Coupon.create({
      code: 'EXPIRED10',
      discountType: 'FIXED',
      discountValue: 100,
      expiresAt: pastIso(2),
    });
    await assert.rejects(() => evaluateCoupon('EXPIRED10', 1000), /expired/i);
  });
});
