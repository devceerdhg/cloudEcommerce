import { env } from '../config/env.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { getOmnichannelConfig, sendEmailViaSmtp, sendSmsViaGateway } from './omnichannel.service.js';

/**
 * Account / security notifications (password reset, login OTP, 2FA alerts).
 * Order lifecycle notifications live in omnichannel.service (dispatchAutomatedOrderNotifications).
 *
 * Uses the gateways configured in Admin → Inbox/Omnichannel settings. When a gateway is not
 * configured in development/test, the message is written to the server console instead so the
 * flow can still be exercised locally.
 */

const getStoreName = async () => {
  try {
    const doc = await StoreConfig.findOne({ key: 'default' }).select('generalSettings.storeName').lean();
    return doc?.generalSettings?.storeName || 'Maison Rose';
  } catch {
    return 'Maison Rose';
  }
};

export const normalizePhone = (raw = '') => {
  let digits = String(raw || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/\D/g, '');
  if (digits.startsWith('8801')) digits = digits.slice(2);
  else if (digits.startsWith('881') && digits.length >= 11) digits = `0${digits.slice(2)}`;
  if (digits.startsWith('1') && digits.length === 10) digits = `0${digits}`;
  return digits.slice(0, 11);
};

export const isValidBdPhone = (phone) => /^01[3-9]\d{8}$/.test(normalizePhone(phone));

const devFallback = (channel, to, text) => {
  if (env.nodeEnv === 'production') return { status: 'FAILED', errorMessage: `${channel} gateway is not configured` };
  if (env.nodeEnv !== 'test') {
    console.log(`\n[DEV ${channel}] to=${to}\n${text}\n`);
  }
  return { status: 'SENT', devFallback: true };
};

export async function sendAccountSms(to, text) {
  const phone = normalizePhone(to);
  if (!phone) return { status: 'FAILED', errorMessage: 'Invalid phone' };
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  if (!cfg.smsEnabled || !cfg.smsApiKey) return devFallback('SMS', phone, text);
  return sendSmsViaGateway(cfg, { to: phone, message: text });
}

export async function sendAccountEmail(to, subject, text) {
  const email = String(to || '').trim().toLowerCase();
  if (!email.includes('@')) return { status: 'FAILED', errorMessage: 'Invalid email' };
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const storeName = await getStoreName();
  if (!cfg.emailEnabled || !cfg.smtpHost) return devFallback('EMAIL', email, `${subject}\n\n${text}`);
  return sendEmailViaSmtp(cfg, { to: email, subject, text, storeName });
}

export async function sendPasswordResetEmail({ email, name, resetUrl, code, expiryMinutes }) {
  const storeName = await getStoreName();
  return sendAccountEmail(
    email,
    `${storeName}: Reset your password`,
    [
      `Hi ${name || 'there'},`,
      '',
      'We received a request to reset your password.',
      `Your reset code is: ${code}`,
      '',
      `Or open this link to choose a new password: ${resetUrl}`,
      '',
      `This code and link expire in ${expiryMinutes} minutes. If you did not request this, you can ignore this email — your password will not change.`,
      '',
      `— ${storeName}`,
    ].join('\n')
  );
}

export async function sendPasswordResetSms({ phone, code, expiryMinutes }) {
  const storeName = await getStoreName();
  return sendAccountSms(phone, `${storeName}: Your password reset code is ${code}. Valid for ${expiryMinutes} min. Do not share it.`);
}

export async function sendLoginOtpSms({ phone, code, expiryMinutes }) {
  const storeName = await getStoreName();
  return sendAccountSms(phone, `${storeName}: Your login code is ${code}. Valid for ${expiryMinutes} min. Do not share it with anyone.`);
}

export async function sendSecurityAlertEmail({ email, name, message }) {
  const storeName = await getStoreName();
  return sendAccountEmail(
    email,
    `${storeName}: Security alert`,
    `Hi ${name || 'there'},\n\n${message}\n\nIf this was not you, reset your password immediately and contact support.\n\n— ${storeName}`
  );
}
