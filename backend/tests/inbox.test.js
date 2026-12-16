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

  await Order.create({
    orderNumber: `MR-INBOX-${Date.now()}`,
    items: [
      {
        product: sampleProduct._id,
        titleSnapshot: sampleProduct.title,
        unitPrice: 1500,
        quantity: 1,
        lineTotal: 1500,
      },
    ],
    shippingAddress: {
      fullName: 'Inbox Test Buyer',
      phone: '01777777777',
      street: 'Dhanmondi 27',
      city: 'Dhaka',
    },
    subtotal: 1500,
    shippingFee: 70,
    totalAmount: 1570,
    paymentMethod: 'COD',
    orderStatus: 'PENDING',
  });
});

after(async () => {
  if (httpServer) await new Promise((r) => httpServer.close(r));
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Omnichannel WhatsApp & Messenger Inbox', () => {
  it('verifies Meta webhook, ingests WhatsApp & Messenger webhooks, links CRM, and sends replies', async () => {
    // 1. Fetch settings & verify token
    const cfgRes = await fetch(`${baseUrl}/inbox/settings`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(cfgRes.status, 200);
    const verifyToken = (await cfgRes.json()).data.config.webhookVerifyToken;
    assert.ok(verifyToken);

    const verifyRes = await fetch(
      `${baseUrl}/inbox/webhooks/meta?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(verifyToken)}&hub.challenge=CHALLENGE_OK`
    );
    assert.equal(verifyRes.status, 200);
    assert.equal(await verifyRes.text(), 'CHALLENGE_OK');

    // 2. Inbound WhatsApp webhook (auto-links to phone:01777777777)
    const waHook = await fetch(`${baseUrl}/inbox/webhooks/meta`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  contacts: [{ wa_id: '8801777777777', profile: { name: 'Inbox Test Buyer' } }],
                  messages: [
                    {
                      from: '8801777777777',
                      id: 'wamid.test1',
                      type: 'text',
                      text: { body: 'Amar order kobe pabo?' },
                    },
                  ],
                },
              },
            ],
          },
        ],
      }),
    });
    assert.equal(waHook.status, 200);

    // 3. Inbound Messenger webhook
    const fbHook = await fetch(`${baseUrl}/inbox/webhooks/meta`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        object: 'page',
        entry: [
          {
            messaging: [
              {
                sender: { id: 'PSID_99887766' },
                message: { mid: 'mid.fb1', text: 'Price koto ei product er?' },
              },
            ],
          },
        ],
      }),
    });
    assert.equal(fbHook.status, 200);

    // 4. List conversations
    const listRes = await fetch(`${baseUrl}/inbox/conversations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()).data;
    assert.equal(listData.conversations.length, 2);

    const waConv = listData.conversations.find((c) => c.channel === 'WHATSAPP');
    const fbConv = listData.conversations.find((c) => c.channel === 'MESSENGER');
    assert.equal(waConv.customerKey, 'phone:01777777777');

    // 5. Fetch thread + CRM 360
    const threadRes = await fetch(`${baseUrl}/inbox/conversations/${waConv._id}/messages`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(threadRes.status, 200);
    const threadData = (await threadRes.json()).data;
    assert.equal(threadData.messages.length, 1);
    assert.equal(threadData.customer360.customer.phone, '01777777777');

    // 6. Send reply (Simulator mode since live token not configured)
    const replyRes = await fetch(`${baseUrl}/inbox/conversations/${waConv._id}/reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ text: 'Dhaka city te 24-48 hours e paben!' }),
    });
    assert.equal(replyRes.status, 201);
    const replyData = (await replyRes.json()).data;
    assert.equal(replyData.message.status, 'SIMULATED');

    // 7. Link Messenger PSID to CRM customer
    const linkRes = await fetch(`${baseUrl}/inbox/conversations/${fbConv._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ customerKey: 'phone:01777777777' }),
    });
    assert.equal(linkRes.status, 200);
    const linked = (await linkRes.json()).data;
    assert.equal(linked.conversation.customerKey, 'phone:01777777777');

    // 8. Custom automated template + auto WhatsApp confirmation on new order
    const saveTplRes = await fetch(`${baseUrl}/inbox/settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        autoOrderConfirmation: true,
        autoStatusUpdates: true,
        automatedTemplates: {
          ORDER_PLACED: {
            enabled: true,
            body: 'Custom Confirm: {{customerName}} | {{orderNumber}} | ৳{{totalAmount}}',
          },
          ORDER_CONFIRMED: {
            enabled: true,
            body: 'Confirmed Notice: {{orderNumber}}',
          },
        },
      }),
    });
    assert.equal(saveTplRes.status, 200);

    const placeOrderRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Auto WA Buyer',
          phone: '01888888888',
          street: 'House 22 Banani',
          city: 'Dhaka',
        },
        deliveryMethod: 'STANDARD',
        paymentMethod: 'COD',
        guestItems: [{ productId: String(sampleProduct._id), quantity: 1 }],
      }),
    });
    assert.equal(placeOrderRes.status, 201);
    const createdOrder = (await placeOrderRes.json()).data.order;

    // Wait briefly for non-blocking dispatchAutomatedOrderWhatsApp
    await new Promise((r) => setTimeout(r, 150));

    const autoListRes = await fetch(`${baseUrl}/inbox/conversations?q=01888888888`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const autoList = (await autoListRes.json()).data.conversations;
    assert.equal(autoList.length, 1);
    assert.ok(autoList[0].lastMessageText.includes(createdOrder.orderNumber));
    assert.ok(autoList[0].lastMessageText.includes('Auto WA Buyer'));

    // Status update to CONFIRMED triggers ORDER_CONFIRMED template
    const statusRes = await fetch(`${baseUrl}/orders/${createdOrder._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ orderStatus: 'CONFIRMED' }),
    });
    assert.equal(statusRes.status, 200);
    await new Promise((r) => setTimeout(r, 150));

    const threadAfterStatus = await fetch(
      `${baseUrl}/inbox/conversations/${autoList[0]._id}/messages`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    const msgsAfterStatus = (await threadAfterStatus.json()).data.messages;
    assert.equal(msgsAfterStatus.length, 2);
    assert.ok(msgsAfterStatus[1].text.includes(`Confirmed Notice: ${createdOrder.orderNumber}`));

    // 9. SMS Gateway & SMTP Mail Server configuration + secret masking + template persistence
    const saveSmsMailRes = await fetch(`${baseUrl}/inbox/settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        smsEnabled: true,
        smsProvider: 'bulksmsbd',
        smsApiKey: 'super_secret_sms_api_key_1234',
        smsSenderId: 'MAISONROSE',
        smsAutoOrderConfirmation: true,
        emailEnabled: true,
        smtpHost: 'smtp.example.com',
        smtpPort: 587,
        smtpSecure: false,
        smtpUser: 'orders@example.com',
        smtpPass: 'super_secret_smtp_pass_5678',
        smtpFromName: 'Maison Rose',
        smtpFromEmail: 'orders@example.com',
        emailAutoOrderConfirmation: true,
        automatedTemplates: {
          ORDER_PLACED: {
            smsBody: 'SMS Confirm {{orderNumber}} Tk {{totalAmount}}',
            emailSubject: 'Mail Confirm {{orderNumber}}',
            emailBody: 'Hello {{customerName}}, order {{orderNumber}} received.',
          },
        },
      }),
    });
    assert.equal(saveSmsMailRes.status, 200);
    const savedCfg = (await saveSmsMailRes.json()).data.config;
    assert.equal(savedCfg.smsEnabled, true);
    assert.equal(savedCfg.smsProvider, 'bulksmsbd');
    assert.equal(savedCfg.smsHasApiKey, true);
    assert.ok(savedCfg.smsApiKey.includes('••••'));
    assert.equal(savedCfg.emailEnabled, true);
    assert.equal(savedCfg.smtpHost, 'smtp.example.com');
    assert.equal(savedCfg.smtpHasPass, true);
    assert.ok(savedCfg.smtpPass.includes('••••'));
    assert.equal(savedCfg.automatedTemplates.ORDER_PLACED.smsBody, 'SMS Confirm {{orderNumber}} Tk {{totalAmount}}');
    assert.equal(savedCfg.automatedTemplates.ORDER_PLACED.emailSubject, 'Mail Confirm {{orderNumber}}');

    const badTestSms = await fetch(`${baseUrl}/inbox/settings/test-sms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(badTestSms.status, 400);

    const badTestMail = await fetch(`${baseUrl}/inbox/settings/test-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(badTestMail.status, 400);

    // 10. IP PBX Softphone configuration & Call Center logging
    const savePbxRes = await fetch(`${baseUrl}/inbox/settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        pbxEnabled: true,
        pbxProvider: 'freepbx',
        pbxWssUrl: 'wss://pbx.example.com:8089/ws',
        pbxSipDomain: 'pbx.example.com',
        pbxExtension: '1001',
        pbxPassword: 'super_secret_sip_password',
        pbxDisplayName: 'Support Desk',
      }),
    });
    assert.equal(savePbxRes.status, 200);
    const savedPbxCfg = (await savePbxRes.json()).data.config;
    assert.equal(savedPbxCfg.pbxEnabled, true);
    assert.equal(savedPbxCfg.pbxHasPassword, true);
    assert.ok(savedPbxCfg.pbxPassword.includes('••••'));

    const credsRes = await fetch(`${baseUrl}/inbox/softphone/credentials`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(credsRes.status, 200);
    const creds = (await credsRes.json()).data;
    assert.equal(creds.pbxExtension, '1001');
    assert.equal(creds.pbxPassword, 'super_secret_sip_password');

    const createCallRes = await fetch(`${baseUrl}/inbox/calls`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        direction: 'OUTBOUND',
        provider: 'freepbx',
        extension: '1001',
        phoneNumber: '01777777777',
        status: 'RINGING',
        mode: 'WEBRTC',
      }),
    });
    assert.equal(createCallRes.status, 201);
    const createdCall = (await createCallRes.json()).data.call;
    assert.equal(createdCall.customerKey, 'phone:01777777777');

    const patchCallRes = await fetch(`${baseUrl}/inbox/calls/${createdCall._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'COMPLETED',
        durationSeconds: 42,
        disposition: 'CONFIRMED',
        notes: 'Customer confirmed COD order',
      }),
    });
    assert.equal(patchCallRes.status, 200);
    const updatedCall = (await patchCallRes.json()).data.call;
    assert.equal(updatedCall.durationSeconds, 42);
    assert.equal(updatedCall.disposition, 'CONFIRMED');

    const listCallsRes = await fetch(`${baseUrl}/inbox/calls?phone=01777777777`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listCallsRes.status, 200);
    const listedCalls = (await listCallsRes.json()).data.calls;
    assert.equal(listedCalls.length, 1);
  });
});
