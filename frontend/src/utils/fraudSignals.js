const DEVICE_STORAGE_KEY = 'shopbd_device_fp_seed';

function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function getOrCreateDeviceSeed() {
  try {
    let seed = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (!seed) {
      seed = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_STORAGE_KEY, seed);
    }
    return seed;
  } catch {
    return 'incognito';
  }
}

export function collectFraudSignals(checkoutStartedAtMs = null) {
  if (typeof window === 'undefined') {
    return {};
  }

  let timezone = '';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    timezone = '';
  }

  const language = String(navigator.language || '').slice(0, 40);
  const screenStr =
    typeof window.screen !== 'undefined'
      ? `${window.screen.width || 0}x${window.screen.height || 0}`
      : '';
  const platform = String(navigator.platform || '');
  const cores = String(navigator.hardwareConcurrency || '');
  const seed = getOrCreateDeviceSeed();

  const rawFp = [seed, timezone, language, screenStr, platform, cores].join('|');
  const deviceFingerprint = `fp_${hashString(rawFp)}_${hashString(seed)}`;

  const checkoutDurationSec =
    typeof checkoutStartedAtMs === 'number' && checkoutStartedAtMs > 0
      ? Math.max(0, Math.round((Date.now() - checkoutStartedAtMs) / 1000))
      : null;

  return {
    deviceFingerprint,
    timezone: timezone.slice(0, 80),
    language,
    screen: screenStr.slice(0, 40),
    webdriver: Boolean(navigator.webdriver),
    checkoutDurationSec,
  };
}
