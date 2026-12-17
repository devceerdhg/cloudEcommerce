import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { User } from '../src/models/user.model.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongod;
let server;
let baseUrl;
let adminToken;
let adminUser;

describe('HR & Payroll Phase 2: Attendance, Leave, Salary Profiles & Payroll', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ clearExisting: true });

    adminUser = await User.findOne({ email: 'admin@shopbd.com' });
    assert.ok(adminUser);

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

  it('handles check-in/out, leave approval, salary profile, payroll generation & payout to finance', async () => {
    // 1. Save salary profile for admin
    const profRes = await fetch(`${baseUrl}/hr/salary-profiles/${adminUser._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        designation: 'Operations Manager',
        baseSalary: 25000,
        allowances: 3000,
        overtimeHourlyRate: 200,
        perOrderBonus: 20,
        shiftStart: '10:00',
        shiftHours: 8,
      }),
    });
    assert.equal(profRes.status, 200);
    assert.equal((await profRes.json()).data.profile.baseSalary, 25000);

    // 2. Check-in & Check-out
    const ciRes = await fetch(`${baseUrl}/hr/attendance/check-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ notes: 'Morning shift' }),
    });
    assert.equal(ciRes.status, 201);

    const coRes = await fetch(`${baseUrl}/hr/attendance/check-out`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ notes: 'Evening wrap-up' }),
    });
    assert.equal(coRes.status, 200);

    // 3. Submit & approve leave for tomorrow
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const lvRes = await fetch(`${baseUrl}/hr/leaves`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        leaveType: 'CASUAL',
        fromDate: tomorrow,
        toDate: tomorrow,
        reason: 'Family event',
      }),
    });
    assert.equal(lvRes.status, 201);
    const leaveId = (await lvRes.json()).data.leave._id;

    const revRes = await fetch(`${baseUrl}/hr/leaves/${leaveId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'APPROVED', reviewNote: 'Enjoy' }),
    });
    assert.equal(revRes.status, 200);
    assert.equal((await revRes.json()).data.leave.status, 'APPROVED');

    // 4. Generate monthly payroll & add bonus
    const monthKey = new Date().toISOString().slice(0, 7);
    const genRes = await fetch(`${baseUrl}/hr/payrolls/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ monthKey }),
    });
    assert.equal(genRes.status, 201);
    const payrolls = (await genRes.json()).data.payrolls;
    const myPay = payrolls.find((p) => String(p.staffId?._id || p.staffId) === String(adminUser._id));
    assert.ok(myPay);
    assert.equal(myPay.netPayable, 28000);

    const updRes = await fetch(`${baseUrl}/hr/payrolls/${myPay._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ commissionBonus: 2000, deductions: 500 }),
    });
    assert.equal(updRes.status, 200);
    assert.equal((await updRes.json()).data.payroll.netPayable, 29500);

    // 5. Pay payroll -> auto-posts to Finance Expense & Cashbook!
    const accRes = await fetch(`${baseUrl}/finance/accounts`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const cashAcc = (await accRes.json()).data.accounts[0];

    const payRes = await fetch(`${baseUrl}/hr/payrolls/${myPay._id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ accountId: cashAcc._id, paymentMethod: 'CASH' }),
    });
    assert.equal(payRes.status, 200);
    const paid = (await payRes.json()).data.payroll;
    assert.equal(paid.status, 'PAID');
    assert.ok(paid.financeExpenseId);
  });
});
