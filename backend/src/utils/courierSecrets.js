import { env } from '../config/env.js';
import { decryptSecret, encryptSecret } from './totp.js';

export const SECRET_CRED_KEYS = new Set([
  'apiKey',
  'secretKey',
  'clientSecret',
  'password',
  'apiToken',
  'clientContext',
]);

const encKey = () => env.twoFactorEncKey || env.jwtAccessSecret;

export const encryptCredentialValue = (val) => {
  const s = String(val ?? '').trim();
  if (!s) return '';
  if (s.startsWith('enc:')) return s;
  return `enc:${encryptSecret(s, encKey())}`;
};

export const decryptCredentialValue = (val) => {
  const s = String(val ?? '').trim();
  if (!s) return '';
  if (!s.startsWith('enc:')) return s;
  try {
    return decryptSecret(s.slice(4), encKey());
  } catch {
    return '';
  }
};

export const decryptCourierCredentials = (creds = {}) => {
  const src = creds && typeof creds === 'object' ? creds : {};
  const out = { ...src };
  for (const key of Object.keys(out)) {
    if (SECRET_CRED_KEYS.has(key) && typeof out[key] === 'string') {
      out[key] = decryptCredentialValue(out[key]);
    }
  }
  return out;
};

export const maskCourierCredentials = (creds = {}) => {
  const src = creds && typeof creds === 'object' ? creds : {};
  const out = {};
  for (const [key, raw] of Object.entries(src)) {
    if (SECRET_CRED_KEYS.has(key)) {
      const dec = typeof raw === 'string' ? decryptCredentialValue(raw) : '';
      if (!dec) {
        out[key] = '';
      } else if (dec.length <= 4) {
        out[key] = '••••';
      } else {
        out[key] = `••••${dec.slice(-4)}`;
      }
    } else {
      out[key] = raw;
    }
  }
  return out;
};

export const mergeCourierCredentials = (existingCreds = {}, incomingCreds = {}) => {
  const prev = existingCreds && typeof existingCreds === 'object' ? existingCreds : {};
  const next = { ...prev };
  const inc = incomingCreds && typeof incomingCreds === 'object' ? incomingCreds : {};

  for (const [key, raw] of Object.entries(inc)) {
    if (SECRET_CRED_KEYS.has(key)) {
      const s = String(raw ?? '').trim();
      if (s.includes('••••')) {
        // Keep existing stored value unchanged
        continue;
      }
      next[key] = s ? encryptCredentialValue(s) : '';
    } else {
      next[key] = raw;
    }
  }

  return next;
};
