import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { Product } from '../src/models/product.model.js';
import { Order } from '../src/models/order.model.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongod;
let server;
let baseUrl;
let adminToken;

describe('Finance Phase 1: Accounts, Expenses, Transfers & P&L', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ clearExisting: true });

    const admin = await User.findOne({ email: 'admin@shopbd.com' });
    assert.ok(admin, 'Admin user should exist');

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

  it('seeds default accounts, records expenses/income, transfers funds, and calculates Net P&L', async () => {
    // 1. Default accounts seeded
    const accRes = await fetch(`${baseUrl}/finance/accounts`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(accRes.status, 200);
    const accounts = (await accRes.json()).data.accounts;
    assert.ok(accounts.length >= 3);
    const cashAcc = accounts.find((a) => a.type === 'CASH');
    const bankAcc = accounts.find((a) => a.type === 'BANK');
    assert.ok(cashAcc && bankAcc);

    // 2. Create new account with opening balance
    const newAccRes = await fetch(`${baseUrl}/finance/accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Nagad Business',
        type: 'MFS',
        openingBalance: 10000,
      }),
    });
    assert.equal(newAccRes.status, 201);
    const nagadAcc = (await newAccRes.json()).data.account;
    assert.equal(nagadAcc.currentBalance, 10000);

    // 3. Transfer 4000 from Nagad to Cash
    const txRes = await fetch(`${baseUrl}/finance/transfers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        fromAccountId: nagadAcc._id,
        toAccountId: cashAcc._id,
        amount: 4000,
        notes: 'Petty cash topup',
      }),
    });
    assert.equal(txRes.status, 201);
    const txData = (await txRes.json()).data;
    assert.equal(txData.fromAccount.currentBalance, 6000);
    assert.equal(txData.toAccount.currentBalance, 4000);

    // 4. Record an approved office expense (1500) & other income (500)
    const expRes = await fetch(`${baseUrl}/finance/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        entryType: 'EXPENSE',
        title: 'Internet & Electricity Bill',
        category: 'Utilities & Internet',
        amount: 1500,
        accountId: cashAcc._id,
        paymentMethod: 'CASH',
      }),
    });
    assert.equal(expRes.status, 201);

    const incRes = await fetch(`${baseUrl}/finance/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        entryType: 'INCOME',
        title: 'Packaging Scrap Sale',
        category: 'Other Income',
        amount: 500,
        accountId: cashAcc._id,
        paymentMethod: 'CASH',
      }),
    });
    assert.equal(incRes.status, 201);

    // 5. Record a pending expense and approve it
    const pendRes = await fetch(`${baseUrl}/finance/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        entryType: 'EXPENSE',
        title: 'Office Tea & Snacks',
        category: 'Food & Refreshment',
        amount: 300,
        accountId: cashAcc._id,
        status: 'PENDING',
      }),
    });
    assert.equal(pendRes.status, 201);
    const pendingExp = (await pendRes.json()).data.expense;

    const appRes = await fetch(`${baseUrl}/finance/expenses/${pendingExp._id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'APPROVED' }),
    });
    assert.equal(appRes.status, 200);

    // Cash balance should be: 4000 - 1500 + 500 - 300 = 2700
    const accAfterRes = await fetch(`${baseUrl}/finance/accounts`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const updatedCash = (await accAfterRes.json()).data.accounts.find((a) => a._id === cashAcc._id);
    assert.equal(updatedCash.currentBalance, 2700);

    // 6. Clear seeded demo orders & create a delivered order with product costPrice to verify COGS & Net P&L
    await Order.deleteMany({});
    const sampleProd = await Product.findOne();
    await Product.updateOne({ _id: sampleProd._id }, { $set: { costPrice: 400 } });
    await Order.create({
      orderNumber: 'ORD-PNL-TEST-1',
      items: [
        {
          product: sampleProd._id,
          titleSnapshot: sampleProd.title,
          unitPrice: 1200,
          quantity: 2,
          lineTotal: 2400,
        },
      ],
      shippingAddress: {
        fullName: 'P&L Customer',
        phone: '01711112222',
        street: 'Dhaka',
        city: 'Dhaka',
      },
      paymentMethod: 'COD',
      orderStatus: 'DELIVERED',
      subtotal: 2400,
      shippingFee: 60,
      totalAmount: 2460,
      tracking: { deliveryCharge: 60, codFee: 20 },
    });

    const pnlRes = await fetch(`${baseUrl}/finance/pnl`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(pnlRes.status, 200);
    const pnl = (await pnlRes.json()).data.pnl;
    assert.equal(pnl.revenue.deliveredRevenue, 2460);
    assert.equal(pnl.costs.cogs, 800); // 400 * 2
    assert.equal(pnl.costs.operatingExpenses, 1800); // 1500 + 300
    assert.equal(pnl.revenue.otherIncome, 500);
    // Gross profit: 2460 - 800 = 1660; Net: 1660 + 500 - 80 (courier) - 1800 = 280
    assert.equal(pnl.profit.grossProfit, 1660);
    assert.equal(pnl.profit.netProfit, 280);

    // 7. Cashbook transactions
    const ledgerRes = await fetch(`${baseUrl}/finance/transactions`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(ledgerRes.status, 200);
    const txs = (await ledgerRes.json()).data.transactions;
    assert.ok(txs.length >= 6);
  });
});
