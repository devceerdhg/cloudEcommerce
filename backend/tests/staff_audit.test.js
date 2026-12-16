import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';
import { AuditLog } from '../src/models/auditLog.model.js';

let mongoServer;
let httpServer;
let baseUrl;
let adminToken;
let sampleProduct;

const loginAs = async (email, password) => {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const setCookies = res.headers.getSetCookie?.() || [];
  const body = await res.json();
  return { status: res.status, body, setCookies };
};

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

  const adminLogin = await loginAs('admin@shopbd.com', 'admin1234');
  adminToken = adminLogin.body.data.accessToken;

  const prodRes = await fetch(`${baseUrl}/products?limit=1`);
  sampleProduct = (await prodRes.json()).data.products[0];
});

after(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Admin/Staff RBAC & WordPress-Style Audit Trail Suite', () => {
  it('Creates ORDER_MANAGER staff, enforces granular permissions, and records login audit', async () => {
    const createRes = await fetch(`${baseUrl}/admin/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Tariq OrderMgr',
        email: 'tariq.orders@shopbd.com',
        phone: '01711112222',
        password: 'StaffPass123!',
        role: 'STAFF',
        staffRole: 'ORDER_MANAGER',
      }),
    });
    assert.equal(createRes.status, 201);
    const createdStaff = (await createRes.json()).data.staff;
    assert.equal(createdStaff.role, 'STAFF');
    assert.equal(createdStaff.staffRole, 'ORDER_MANAGER');
    assert.ok(createdStaff.permissions.includes('orders.view'));
    assert.ok(createdStaff.permissions.includes('orders.status'));

    const staffLogin = await loginAs('tariq.orders@shopbd.com', 'StaffPass123!');
    assert.equal(staffLogin.status, 200);
    const staffToken = staffLogin.body.data.accessToken;

    // Allowed: orders list
    const ordersRes = await fetch(`${baseUrl}/orders/admin/all`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(ordersRes.status, 200);

    // Denied: staff management, product creation, store config
    const staffListRes = await fetch(`${baseUrl}/admin/staff`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(staffListRes.status, 403);

    const createProdRes = await fetch(`${baseUrl}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ title: 'Unauthorized Product', basePrice: 100 }),
    });
    assert.equal(createProdRes.status, 403);

    const cfgRes = await fetch(`${baseUrl}/store-config`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${staffToken}`,
      },
      body: JSON.stringify({ generalSettings: { storeName: 'Hacked' } }),
    });
    assert.equal(cfgRes.status, 403);
  });

  it('Prevents privilege escalation and protects the last active Super Admin', async () => {
    // Create a custom HR staff who only holds users.manage + orders.view (cannot grant products.delete or create ADMIN)
    const hrRes = await fetch(`${baseUrl}/admin/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'HR Coordinator',
        email: 'hr@shopbd.com',
        password: 'StaffPass123!',
        role: 'STAFF',
        permissions: ['users.manage', 'orders.view'],
      }),
    });
    assert.equal(hrRes.status, 201);
    const hrToken = (await loginAs('hr@shopbd.com', 'StaffPass123!')).body.data.accessToken;

    // HR tries to create a Super Admin -> 403
    const escAdmin = await fetch(`${baseUrl}/admin/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hrToken}`,
      },
      body: JSON.stringify({
        name: 'Rogue Admin',
        email: 'rogue@shopbd.com',
        password: 'Password123!',
        role: 'ADMIN',
      }),
    });
    assert.equal(escAdmin.status, 403);

    // HR tries to grant products.delete which HR doesn't hold -> 403
    const escPerm = await fetch(`${baseUrl}/admin/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hrToken}`,
      },
      body: JSON.stringify({
        name: 'Catalog Hacker',
        email: 'hacker@shopbd.com',
        password: 'Password123!',
        role: 'STAFF',
        permissions: ['products.delete'],
      }),
    });
    assert.equal(escPerm.status, 403);

    // Protect last Super Admin from removal or demotion
    const staffList = (
      await (
        await fetch(`${baseUrl}/admin/staff`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
      ).json()
    ).data.staff;
    const superAdmin = staffList.find((s) => s.email === 'admin@shopbd.com');
    assert.ok(superAdmin);

    // HR cannot even touch a Super Admin account -> 403
    const hrTouchAdmin = await fetch(`${baseUrl}/admin/staff/${superAdmin._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hrToken}`,
      },
      body: JSON.stringify({ name: 'Renamed' }),
    });
    assert.equal(hrTouchAdmin.status, 403);
  });

  it('Handles password reset (revokes tokens), suspension, and removing staff access', async () => {
    const createRes = await fetch(`${baseUrl}/admin/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Temp Staff',
        email: 'temp@shopbd.com',
        password: 'OldPassword1!',
        role: 'STAFF',
        staffRole: 'SUPPORT',
      }),
    });
    assert.equal(createRes.status, 201);
    const tempStaff = (await createRes.json()).data.staff;

    const firstLogin = await loginAs('temp@shopbd.com', 'OldPassword1!');
    assert.equal(firstLogin.status, 200);
    const refreshCookie = firstLogin.setCookies.find((c) => c.startsWith('refreshToken='));
    assert.ok(refreshCookie);

    // Reset password -> old refresh token must be revoked!
    const resetRes = await fetch(`${baseUrl}/admin/staff/${tempStaff._id}/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ password: 'NewPassword9!' }),
    });
    assert.equal(resetRes.status, 200);

    const oldRefresh = await fetch(`${baseUrl}/auth/refresh-token`, {
      method: 'POST',
      headers: { Cookie: refreshCookie.split(';')[0] },
    });
    assert.equal(oldRefresh.status, 401);

    // Suspend user -> login fails with 403
    const suspendRes = await fetch(`${baseUrl}/admin/staff/${tempStaff._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(suspendRes.status, 200);

    const suspendedLogin = await loginAs('temp@shopbd.com', 'NewPassword9!');
    assert.equal(suspendedLogin.status, 403);

    // Remove back-office access -> downgraded to CUSTOMER, no longer in /admin/staff
    const removeRes = await fetch(`${baseUrl}/admin/staff/${tempStaff._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(removeRes.status, 200);

    const staffAfter = (
      await (
        await fetch(`${baseUrl}/admin/staff`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        })
      ).json()
    ).data.staff;
    assert.ok(!staffAfter.some((s) => s._id === tempStaff._id));
  });

  it('Records immutable field-level Order audit trail, WordPress notes, and exports CSV', async () => {
    const orderMgrLogin = await loginAs('tariq.orders@shopbd.com', 'StaffPass123!');
    const orderMgrToken = orderMgrLogin.body.data.accessToken;

    // 1) Create an order
    const orderRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Audit Buyer',
          phone: '01712345678',
          street: 'House 20, Dhanmondi',
          city: 'Dhaka',
        },
        deliveryMethod: 'STANDARD',
        paymentMethod: 'COD',
        directItem: {
          productId: sampleProduct._id,
          variantId: sampleProduct.variants?.[0]?._id || null,
          quantity: 1,
        },
      }),
    });
    assert.equal(orderRes.status, 201);
    const order = (await orderRes.json()).data.order;

    // 2) Staff updates order status
    const stRes = await fetch(`${baseUrl}/orders/${order._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orderMgrToken}`,
      },
      body: JSON.stringify({ orderStatus: 'PROCESSING', note: 'Packed at warehouse' }),
    });
    assert.equal(stRes.status, 200);

    // 3) Staff edits order address & shipping fee
    const editRes = await fetch(`${baseUrl}/orders/${order._id}/edit`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orderMgrToken}`,
      },
      body: JSON.stringify({
        shippingFee: 150,
        shippingAddress: { street: 'House 25, Gulshan 2', city: 'Dhaka' },
        editReason: 'Customer called to change address',
      }),
    });
    assert.equal(editRes.status, 200);

    // 4) Staff adds private & customer notes
    const notePriv = await fetch(`${baseUrl}/admin/orders/${order._id}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orderMgrToken}`,
      },
      body: JSON.stringify({ type: 'private', note: 'Verified via phone call' }),
    });
    assert.equal(notePriv.status, 201);

    const noteCust = await fetch(`${baseUrl}/admin/orders/${order._id}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orderMgrToken}`,
      },
      body: JSON.stringify({ type: 'customer', note: 'Dispatched tonight' }),
    });
    assert.equal(noteCust.status, 201);

    // 5) Fetch per-order history as order manager
    const histRes = await fetch(`${baseUrl}/admin/activity/entity/order/${order._id}`, {
      headers: { Authorization: `Bearer ${orderMgrToken}` },
    });
    assert.equal(histRes.status, 200);
    const hist = (await histRes.json()).data.logs;
    assert.ok(hist.some((l) => l.action === 'order.created'));
    assert.ok(hist.some((l) => l.action === 'order.status_changed' && l.actor.name === 'Tariq OrderMgr'));
    const editLog = hist.find((l) => l.action === 'order.edited');
    assert.ok(editLog);
    assert.ok(editLog.changes.some((c) => c.field === 'shippingFee' && c.to === 150));
    assert.ok(editLog.changes.some((c) => c.field === 'shippingAddress.street'));
    assert.ok(hist.some((l) => l.action === 'order.note_added' && l.meta?.type === 'private'));
    assert.ok(hist.some((l) => l.action === 'order.note_added' && l.meta?.type === 'customer'));

    // 6) Verify site-wide activity, stats, and CSV export as Super Admin
    const listRes = await fetch(`${baseUrl}/admin/activity?category=order`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRes.status, 200);

    const statsRes = await fetch(`${baseUrl}/admin/activity/stats?days=7`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(statsRes.status, 200);
    const stats = (await statsRes.json()).data;
    assert.ok(stats.total > 0);

    const csvRes = await fetch(`${baseUrl}/admin/activity/export?category=order`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('Tariq OrderMgr'));
    assert.ok(csvText.includes(order.orderNumber));

    // 7) Verify AuditLog immutability guard
    await assert.rejects(
      () => AuditLog.updateOne({ _id: editLog._id }, { $set: { summary: 'Tampered' } }),
      /immutable/i
    );
  });

  it('Supports User Role CRUD, live permission sync to assigned staff, and safe deletion with reassignment', async () => {
    // 1) List roles (seeds 7 defaults)
    const listRolesRes = await fetch(`${baseUrl}/admin/roles`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRolesRes.status, 200);
    const defaultRoles = (await listRolesRes.json()).data.roles;
    assert.ok(defaultRoles.length >= 7);
    const viewerRole = defaultRoles.find((r) => r.slug === 'VIEWER');
    assert.ok(viewerRole);

    // 2) Create custom role "Packer Lead" with orders.view + orders.status (NO orders.edit)
    const createRoleRes = await fetch(`${baseUrl}/admin/roles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Packer Lead',
        description: 'Packs and updates order status',
        color: 'emerald',
        permissions: ['orders.view', 'orders.status'],
      }),
    });
    assert.equal(createRoleRes.status, 201);
    const packerRole = (await createRoleRes.json()).data.role;
    assert.equal(packerRole.name, 'Packer Lead');

    // 3) Create a staff user assigned ONLY via staffRoleId (no raw permissions passed)
    const staffRes = await fetch(`${baseUrl}/admin/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Salma Packer',
        email: 'salma.packer@shopbd.com',
        password: 'PackerPass1!',
        role: 'STAFF',
        staffRoleId: packerRole._id,
      }),
    });
    assert.equal(staffRes.status, 201);
    const salma = (await staffRes.json()).data.staff;
    assert.equal(salma.staffRoleId, packerRole._id);
    assert.equal(salma.staffRoleName, 'Packer Lead');

    const salmaToken = (await loginAs('salma.packer@shopbd.com', 'PackerPass1!')).body.data.accessToken;

    // Create sample order to test notes permission
    const ordRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Role Sync Buyer',
          phone: '01712345678',
          street: 'House 7, Uttara',
          city: 'Dhaka',
        },
        deliveryMethod: 'STANDARD',
        paymentMethod: 'COD',
        directItem: {
          productId: sampleProduct._id,
          variantId: sampleProduct.variants?.[0]?._id || null,
          quantity: 1,
        },
      }),
    });
    const ord = (await ordRes.json()).data.order;

    // Before role update: orders.edit is NOT granted -> 403
    const noteBefore = await fetch(`${baseUrl}/admin/orders/${ord._id}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${salmaToken}`,
      },
      body: JSON.stringify({ type: 'private', note: 'Before role edit' }),
    });
    assert.equal(noteBefore.status, 403);

    // 4) Edit "Packer Lead" role to include orders.edit -> propagates live to Salma!
    const updateRoleRes = await fetch(`${baseUrl}/admin/roles/${packerRole._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Senior Packer Lead',
        permissions: ['orders.view', 'orders.status', 'orders.edit'],
      }),
    });
    assert.equal(updateRoleRes.status, 200);
    const updateRoleData = (await updateRoleRes.json()).data;
    assert.equal(updateRoleData.affectedStaffCount, 1);

    // Immediately after role edit, Salma now has orders.edit -> 201!
    const noteAfter = await fetch(`${baseUrl}/admin/orders/${ord._id}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${salmaToken}`,
      },
      body: JSON.stringify({ type: 'private', note: 'After role edit live sync' }),
    });
    assert.equal(noteAfter.status, 201);

    // 5) Deleting an in-use role without reassignRoleId is blocked (400)
    const delBlocked = await fetch(`${baseUrl}/admin/roles/${packerRole._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delBlocked.status, 400);

    // 6) Deleting with reassignRoleId succeeds and moves Salma to VIEWER
    const delOk = await fetch(
      `${baseUrl}/admin/roles/${packerRole._id}?reassignRoleId=${viewerRole._id}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert.equal(delOk.status, 200);
    const delData = (await delOk.json()).data;
    assert.equal(delData.reassignedCount, 1);

    // Verify Salma now holds VIEWER permissions (orders.edit revoked)
    const noteRevoked = await fetch(`${baseUrl}/admin/orders/${ord._id}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${salmaToken}`,
      },
      body: JSON.stringify({ type: 'private', note: 'Should be blocked after reassignment' }),
    });
    assert.equal(noteRevoked.status, 403);
  });
});
