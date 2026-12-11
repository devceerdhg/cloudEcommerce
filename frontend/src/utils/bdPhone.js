const BENGALI_DIGITS = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export const BD_PHONE_REGEX = /^01[2-9]\d{8}$/;

/**
 * Normalize a Bangladesh mobile number:
 * - Converts Bengali numerals to English
 * - Removes spaces, dashes, +, and non-digit characters
 * - Strips leading 88 from 8801... or 881...
 * - Prepends 0 if user starts with 1 (e.g. 1712345678 -> 01712345678)
 * - Caps at 11 digits
 */
export function normalizeBdPhone(raw = '') {
  const ascii = String(raw || '').replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] || d);
  let digits = ascii.replace(/\D/g, '');

  if (digits.startsWith('8801')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('881') && digits.length >= 11) {
    digits = `0${digits.slice(2)}`;
  }

  if (digits.startsWith('1')) {
    digits = `0${digits}`;
  }

  return digits.slice(0, 11);
}

export function isValidBdPhone(phone = '') {
  return BD_PHONE_REGEX.test(normalizeBdPhone(phone));
}

export function getBdPhoneError(phone = '') {
  const normalized = normalizeBdPhone(phone);
  if (!normalized) return 'Phone number is required';
  if (normalized.length >= 2 && !normalized.startsWith('01')) {
    return 'Invalid number: must start with 012–019';
  }
  if (normalized.length >= 3 && !/^01[2-9]/.test(normalized)) {
    return 'Invalid operator code: must start with 012–019';
  }
  if (normalized.length !== 11) {
    return `Must be exactly 11 digits (${normalized.length}/11)`;
  }
  if (!BD_PHONE_REGEX.test(normalized)) {
    return 'Invalid Bangladesh mobile number';
  }
  return '';
}
