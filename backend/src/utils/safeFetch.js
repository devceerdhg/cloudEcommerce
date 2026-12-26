import dns from 'dns/promises';
import net from 'net';
import { ApiError } from './ApiError.js';

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Returns true if the given IPv4/IPv6 address belongs to a private, loopback,
 * link-local, CGNAT, multicast, reserved, or metadata network range.
 */
export function isPrivateIp(ip) {
  if (!ip) return true;
  const trimmed = String(ip).trim();
  if (net.isIPv4(trimmed)) {
    const parts = trimmed.split('.').map(Number);
    if (parts[0] === 0) return true; // 0.0.0.0/8
    if (parts[0] === 10) return true; // 10.0.0.0/8
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true; // 100.64.0.0/10 (CGNAT)
    if (parts[0] === 127) return true; // 127.0.0.0/8 (loopback)
    if (parts[0] === 169 && parts[1] === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true; // 172.16.0.0/12
    if (parts[0] === 192 && parts[1] === 0 && parts[2] === 0) return true; // 192.0.0.0/24
    if (parts[0] === 192 && parts[1] === 168) return true; // 192.168.0.0/16
    if (parts[0] === 198 && (parts[1] === 18 || parts[1] === 19)) return true; // 198.18.0.0/15
    if (parts[0] >= 224) return true; // multicast & reserved (224.0.0.0/4, 240.0.0.0/4)
    return false;
  }

  if (net.isIPv6(trimmed)) {
    const lower = trimmed.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
    if (lower.startsWith('::ffff:')) {
      const rest = lower.slice(7);
      if (net.isIPv4(rest)) return isPrivateIp(rest);
      const hexParts = rest.split(':');
      if (hexParts.length === 2) {
        const hi = parseInt(hexParts[0], 16);
        const lo = parseInt(hexParts[1], 16);
        if (Number.isFinite(hi) && Number.isFinite(lo)) {
          const v4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
          return isPrivateIp(v4);
        }
      }
      return true;
    }
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // fc00::/7 ULA
    if (/^fe[89ab]/.test(lower)) return true; // fe80::/10 link-local
    if (lower.startsWith('ff')) return true; // ff00::/8 multicast
    return false;
  }

  return true;
}

/**
 * Validates that a URL is strictly http/https and does not target localhost,
 * internal hostnames, or any IP address resolving to a private/restricted range.
 * Returns the normalized URL string.
 */
export async function assertPublicHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new ApiError(400, 'Please enter a valid http/https URL');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new ApiError(400, 'Only http:// and https:// URLs are supported');
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host === 'metadata.google.internal' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    throw new ApiError(400, 'Private or local URLs are not allowed');
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new ApiError(400, 'Private IP addresses are not allowed');
    }
    return parsed.toString();
  }

  let records;
  try {
    records = await dns.lookup(host, { all: true });
  } catch {
    throw new ApiError(400, `Could not resolve hostname "${host}"`);
  }

  if (!records?.length || records.some((r) => isPrivateIp(r.address))) {
    throw new ApiError(400, 'Target URL resolves to a restricted network address');
  }

  return parsed.toString();
}

const SENSITIVE_REDIRECT_HEADERS = new Set([
  'authorization',
  'x-license-key',
  'x-site-domain',
  'cookie',
  'x-api-key',
]);

export function stripAuthHeader(headers) {
  if (!headers) return undefined;
  if (headers instanceof Headers) {
    const cloned = new Headers(headers);
    for (const h of SENSITIVE_REDIRECT_HEADERS) cloned.delete(h);
    return cloned;
  }
  const cloned = { ...headers };
  for (const key of Object.keys(cloned)) {
    if (SENSITIVE_REDIRECT_HEADERS.has(key.toLowerCase())) {
      delete cloned[key];
    }
  }
  return cloned;
}

/**
 * SSRF-safe fetch wrapper: validates every hop (including redirects) via
 * assertPublicHttpUrl, enforces a timeout, and strips Authorization headers
 * on cross-origin redirects.
 */
export async function safeFetch(
  rawUrl,
  options = {},
  { maxRedirects = 3, timeoutMs = 15000 } = {}
) {
  let currentUrl = String(rawUrl || '').trim();
  let currentHeaders = options.headers;
  const originInitial = (() => {
    try {
      return new URL(currentUrl).origin;
    } catch {
      return null;
    }
  })();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      clearTimeout(timer);
      throw new ApiError(400, 'Request aborted');
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    for (let hop = 0; hop <= maxRedirects; hop += 1) {
      const validatedUrl = await assertPublicHttpUrl(currentUrl);
      const parsedCurrent = new URL(validatedUrl);

      if (originInitial && parsedCurrent.origin !== originInitial) {
        currentHeaders = stripAuthHeader(currentHeaders);
      }

      const response = await fetch(validatedUrl, {
        ...options,
        headers: currentHeaders,
        redirect: 'manual',
        signal: controller.signal,
      });

      if (REDIRECT_STATUSES.has(response.status)) {
        const location = response.headers.get('location');
        if (!location) return response;
        if (hop === maxRedirects) {
          throw new ApiError(400, 'Too many redirects');
        }
        try {
          currentUrl = new URL(location, validatedUrl).toString();
        } catch {
          throw new ApiError(400, 'Invalid redirect URL');
        }
        continue;
      }

      return response;
    }

    throw new ApiError(400, 'Too many redirects');
  } finally {
    clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
