import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { Product } from '../src/models/product.model.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongod;
let server;
let baseUrl;
let adminToken;

describe('Suppliers & Purchase Orders Phase 3', () => {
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

  it('creates supplier, records partial purchase, updates product stock/costPrice, and pays due', async () => {
    // 1. Create Supplier
    const supRes = await fetch(`${baseUrl}/purchases/suppliers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Karim Wholesale',
        companyName: 'Karim Traders BD',
        phone: '01755555555',
      }),
    });
    assert.equal(supRes.status, 201);
    const supplier = (await supRes.json()).data.supplier;

    const prod = await Product.findOne();
    const initialStock = Number(prod.totalStock || 0);

    // 2. Get default finance account
    const accRes = await fetch(`${baseUrl}/finance/accounts`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const cashAcc = (await accRes.json()).data.accounts[0];

    // 3. Create Purchase Order (10 qty * 500 = 5000, paid 2000, due 3000)
    const poRes = await fetch(`${baseUrl}/purchases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        supplierId: supplier._id,
        items: [
          {
            productId: prod._id,
            titleSnapshot: prod.title,
            quantity: 10,
            unitCost: 500,
          },
        ],
        paidAmount: 2000,
        accountId: cashAcc._id,
        paymentMethod: 'CASH',
      }),
    });
    assert.equal(poRes.status, 201);
    const po = (await poRes.json()).data.purchase;
    assert.equal(po.totalAmount, 5000);
    assert.equal(po.dueAmount, 3000);
    assert.equal(po.paymentStatus, 'PARTIAL');

    // Verify Product totalStock & costPrice updated
    const updatedProd = await Product.findById(prod._id);
    assert.equal(updatedProd.totalStock, initialStock + 10);
    assert.equal(updatedProd.costPrice, 500);

    // 4. Pay remaining due 3000
    const payRes = await fetch(`${baseUrl}/purchases/${po._id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        amount: 3000,
        accountId: cashAcc._id,
        paymentMethod: 'CASH',
        notes: 'Final settlement',
      }),
    });
    assert.equal(payRes.status, 200);
    const paidPo = (await payRes.json()).data.purchase;
    assert.equal(paidPo.dueAmount, 0);
    assert.equal(paidPo.paymentStatus, 'PAID');

    // Verify Supplier currentDue is 0
    const supListRes = await fetch(`${baseUrl}/purchases/suppliers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const supData = (await supListRes.json()).data;
    assert.equal(supData.totalPayable, 0);
  });
});
