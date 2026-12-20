import crypto from 'crypto';

/**
 * Minimal RFC 6238 TOTP implementation (SHA1, 6 digits, 30s step) compatible with
 * Google Authenticator, Microsoft Authenticator, Authy, 1Password etc.
 */

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export const base32Encode = (buffer) => {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
};

export const base32Decode = (input) => {
  const clean = String(input || '').toUpperCase().replace(/=+$/g, '').replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of clean) {
    value = (value << 5) | BASE32_ALPHABET.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
};

export const generateTotpSecret = () => base32Encode(crypto.randomBytes(20));

export const generateTotp = (secret, { timestamp = Date.now(), step = 30, digits = 6 } = {}) => {
  const counter = Math.floor(timestamp / 1000 / step);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', base32Decode(secret)).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    10 ** digits;
  return String(code).padStart(digits, '0');
};

/**
 * Verify a code allowing ±window steps of clock drift.
 * Returns the matched counter (to prevent replay) or -1.
 */
export const verifyTotp = (secret, token, { window = 1, step = 30, timestamp = Date.now() } = {}) => {
  const code = String(token || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code) || !secret) return -1;
  const currentCounter = Math.floor(timestamp / 1000 / step);
  for (let i = -window; i <= window; i += 1) {
    const candidate = generateTotp(secret, { timestamp: timestamp + i * step * 1000, step });
    if (crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(code))) {
      return currentCounter + i;
    }
  }
  return -1;
};

export const buildOtpAuthUrl = ({ secret, accountName, issuer }) => {
  const label = encodeURIComponent(`${issuer}:${accountName}`);
  const params = new URLSearchParams({ secret, issuer, algorithm: 'SHA1', digits: '6', period: '30' });
  return `otpauth://totp/${label}?${params.toString()}`;
};

/** Symmetric encryption for storing TOTP secrets at rest. */
const deriveKey = (keyMaterial) => crypto.createHash('sha256').update(String(keyMaterial)).digest();

export const encryptSecret = (plain, keyMaterial) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(keyMaterial), iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
};

export const decryptSecret = (payload, keyMaterial) => {
  if (!payload) return '';
  const [version, ivB64, tagB64, dataB64] = String(payload).split(':');
  if (version !== 'v1') return '';
  const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(keyMaterial), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
};

export const generateBackupCodes = (count = 8) =>
  Array.from({ length: count }, () => {
    const raw = crypto.randomBytes(5).toString('hex').toUpperCase();
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
