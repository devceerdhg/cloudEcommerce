import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { AuthOtp } from '../src/models/authOtp.model.js';
import { User } from '../src/models/user.model.js';
import { generateTotp } from '../src/utils/totp.js';
import { issueAuthOtp } from '../src/services/authOtp.service.js';

let mongoServer;
let httpServer;
let baseUrl;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await new Promise((resolve) => {
    httpServer = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${httpServer.address().port}/api/v1`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  await mongoServer.stop();
});

const postJson = (path, body, token) =>
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

describe('Auth hardening, password reset, phone OTP & 2FA', () => {
  it('rejects weak passwords on registration', async () => {
    const res = await postJson('/auth/register', {
      name: 'Weak User',
      email: 'weak@example.com',
      password: 'password',
    });
    assert.equal(res.status, 400);
  });

  it('registers a user with strong password and locks account after 5 failed logins', async () => {
    const reg = await postJson('/auth/register', {
      name: 'Lock Test',
      email: 'lock@example.com',
      password: 'Password123',
      phone: '01711112222',
    });
    assert.equal(reg.status, 201);

    for (let i = 0; i < 5; i += 1) {
      const fail = await postJson('/auth/login', { email: 'lock@example.com', password: 'WrongPassword1' });
      assert.equal(fail.status, 401);
    }

    const locked = await postJson('/auth/login', { email: 'lock@example.com', password: 'Password123' });
    assert.equal(locked.status, 423);
  });

  it('resets password via token and invalidates prior access tokens', async () => {
    const reg = await postJson('/auth/register', {
      name: 'Reset User',
      email: 'reset@example.com',
      password: 'OldPassword1',
      phone: '01722223333',
    });
    assert.equal(reg.status, 201);
    const oldToken = (await reg.json()).data.accessToken;

    const user = await User.findOne({ email: 'reset@example.com' });
    const issued = await issueAuthOtp({
      purpose: 'PASSWORD_RESET',
      channel: 'EMAIL',
      target: 'reset@example.com',
      userId: user._id,
      expiryMinutes: 30,
      withToken: true,
    });

    // Wait briefly so passwordChangedAt > oldToken.iat * 1000
    await new Promise((r) => setTimeout(r, 1200));

    const resetRes = await postJson('/auth/reset-password', {
      token: issued.token,
      password: 'NewPassword9',
    });
    assert.equal(resetRes.status, 200);

    // Old token must be rejected
    const meOld = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${oldToken}` },
    });
    assert.equal(meOld.status, 401);

    // New password works
    const loginNew = await postJson('/auth/login', { email: 'reset@example.com', password: 'NewPassword9' });
    assert.equal(loginNew.status, 200);
  });

  it('supports passwordless phone OTP login without enumerating unknown phones', async () => {
    const unknown = await postJson('/auth/otp/request', { phone: '01999999999' });
    assert.equal(unknown.status, 200);

    const user = await User.findOne({ email: 'reset@example.com' });
    const issued = await issueAuthOtp({
      purpose: 'PHONE_LOGIN',
      channel: 'SMS',
      target: user.phone,
      userId: user._id,
    });

    const bad = await postJson('/auth/otp/verify', { phone: user.phone, code: '000000' });
    assert.equal(bad.status, 401);

    const good = await postJson('/auth/otp/verify', { phone: user.phone, code: issued.code });
    assert.equal(good.status, 200);
    const body = await good.json();
    assert.ok(body.data.accessToken);
    assert.equal(body.data.user.phoneVerified, true);
  });

  it('sets up, enforces, prevents replay, accepts backup codes, and disables 2FA', async () => {
    const reg = await postJson('/auth/register', {
      name: 'TwoFA User',
      email: '2fa@example.com',
      password: 'Password123',
      phone: '01733334444',
    });
    assert.equal(reg.status, 201);
    const token = (await reg.json()).data.accessToken;

    const setup = await postJson('/auth/2fa/setup', {}, token);
    assert.equal(setup.status, 200);
    const { secret, qrCodeDataUrl } = (await setup.json()).data;
    assert.ok(secret);
    assert.match(qrCodeDataUrl, /^data:image\/png;base64,/);

    const code = generateTotp(secret);
    const enable = await postJson('/auth/2fa/enable', { code }, token);
    assert.equal(enable.status, 200);
    const { backupCodes } = (await enable.json()).data;
    assert.equal(backupCodes.length, 8);

    // Password login now returns challenge instead of access token
    const step1 = await postJson('/auth/login', { email: '2fa@example.com', password: 'Password123' });
    assert.equal(step1.status, 200);
    const step1Body = await step1.json();
    assert.equal(step1Body.data.requiresTwoFactor, true);
    assert.ok(step1Body.data.challengeToken);
    assert.equal(step1Body.data.accessToken, undefined);

    // Replay of the exact same TOTP step used to enable must be rejected
    const replay = await postJson('/auth/login/2fa', {
      challengeToken: step1Body.data.challengeToken,
      code,
    });
    assert.equal(replay.status, 401);

    // Backup code succeeds and is consumed (cannot be reused)
    const step2 = await postJson('/auth/login/2fa', {
      challengeToken: step1Body.data.challengeToken,
      code: backupCodes[0],
    });
    assert.equal(step2.status, 200);
    const access2fa = (await step2.json()).data.accessToken;
    assert.ok(access2fa);

    const reuseBackup = await postJson('/auth/login/2fa', {
      challengeToken: step1Body.data.challengeToken,
      code: backupCodes[0],
    });
    assert.equal(reuseBackup.status, 401);

    // Disable requires password + valid TOTP
    const disable = await postJson(
      '/auth/2fa/disable',
      { password: 'Password123', code: generateTotp(secret) },
      access2fa
    );
    assert.equal(disable.status, 200);

    const normalLogin = await postJson('/auth/login', { email: '2fa@example.com', password: 'Password123' });
    assert.equal(normalLogin.status, 200);
    assert.ok((await normalLogin.json()).data.accessToken);

    const otpCount = await AuthOtp.countDocuments({});
    assert.ok(otpCount >= 1);
  });
});
