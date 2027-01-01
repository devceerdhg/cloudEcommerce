import net from 'net';
import { getEffectivePolicies, hasPermission } from '../config/permissions.js';
import { ApiError } from './ApiError.js';
import { normalizeIp } from './clientIp.js';

/** Mask a phone number for privacy while keeping prefix/suffix identifiable. */
export const maskPhone = (phone) => {
  const s = String(phone || '').trim();
  if (s.length < 6) return s ? '****' : '';
  return `${s.slice(0, 3)}****${s.slice(-3)}`;
};

/** Mask an email address for privacy. */
export const maskEmail = (email) => {
  const s = String(email || '').trim();
  const at = s.indexOf('@');
  if (at <= 1) return s ? '***' : '';
  return `${s.slice(0, 2)}***${s.slice(at)}`;
};

const DISPATCHED_OR_LATER = new Set([
  'SHIPPED',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RETURNED',
  'COMPLETED',
]);

/** Returns whether a staff user is allowed to see product Cost Price (COGS) & profit margin. */
export const canViewProductCost = (user) => {
  if (!user || user.role === 'ADMIN') return true;
  const policies = getEffectivePolicies(user);
  if (policies.masking?.hideProductCostAndProfit) return false;
  return hasPermission(user, 'products.view_cost');
};

/** Strips cost price & margin fields from a product object if the user lacks cost access. */
export const maskProductForUser = (product, user) => {
  if (!product || canViewProductCost(user)) return product;
  const obj = typeof product.toObject === 'function' ? product.toObject() : { ...product };
  delete obj.costPrice;
  delete obj.buyingPrice;
  delete obj.purchasePrice;
  delete obj.margin;
  if (Array.isArray(obj.variants)) {
    obj.variants = obj.variants.map((v) => {
      const nv = { ...v };
      delete nv.costPrice;
      delete nv.buyingPrice;
      delete nv.purchasePrice;
      return nv;
    });
  }
  return obj;
};

/** Masks sensitive customer PII (phone/email) on dispatched orders when policy restricts it. */
export const maskOrderForUser = (order, user) => {
  if (!order || !user || user.role === 'ADMIN') return order;
  const policies = getEffectivePolicies(user);
  const obj = typeof order.toObject === 'function' ? order.toObject() : { ...order };

  const canViewPhone =
    hasPermission(user, 'orders.view_customer_phone') ||
    hasPermission(user, 'customers.view_unmasked_pii') ||
    hasPermission(user, 'orders.edit_customer');
  const shouldMaskPii =
    !canViewPhone ||
    (policies.masking?.maskCustomerPhoneAfterDispatch && DISPATCHED_OR_LATER.has(String(obj.orderStatus || obj.status || '').toUpperCase()));

  if (shouldMaskPii) {
    if (obj.shippingAddress && typeof obj.shippingAddress === 'object') {
      obj.shippingAddress = {
        ...obj.shippingAddress,
        phone: maskPhone(obj.shippingAddress.phone),
        email: obj.shippingAddress.email ? maskEmail(obj.shippingAddress.email) : obj.shippingAddress.email,
      };
    }
    if (obj.customerPhone) obj.customerPhone = maskPhone(obj.customerPhone);
    if (obj.guestEmail) obj.guestEmail = maskEmail(obj.guestEmail);
    if (obj.user && typeof obj.user === 'object' && obj.user.phone) {
      obj.user = { ...obj.user, phone: maskPhone(obj.user.phone), email: maskEmail(obj.user.email) };
    }
    obj._piiMasked = true;
  }

  if (!canViewProductCost(user)) {
    delete obj.costTotal;
    delete obj.netProfit;
    delete obj.profit;
    if (Array.isArray(obj.items)) {
      obj.items = obj.items.map((item) => {
        const ni = { ...item };
        delete ni.costPrice;
        return ni;
      });
    }
  }

  return obj;
};

/**
 * Builds MongoDB filter constraints for order list queries based on the user's
 * RBAC 2.0 Data Scope (`ASSIGNED_ONLY`, `OWN_CREATED`, `orderHistoryDays`).
 */
export const buildOrderScopeFilter = (user) => {
  if (!user || user.role === 'ADMIN') return null;
  const policies = getEffectivePolicies(user);
  const clauses = [];

  if (policies.scopes?.orders === 'ASSIGNED_ONLY') {
    clauses.push({
      $or: [
        { assignedTo: user._id },
        { assignedStaffId: user._id },
        { 'assignment.agentId': user._id },
      ],
    });
  } else if (policies.scopes?.orders === 'OWN_CREATED') {
    clauses.push({
      $or: [{ createdBy: user._id }, { assignedTo: user._id }],
    });
  }

  const days = policies.scopes?.orderHistoryDays;
  if (typeof days === 'number' && days > 0) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    clauses.push({ createdAt: { $gte: cutoff } });
  }

  if (clauses.length === 0) return null;
  return clauses.length === 1 ? clauses[0] : { $and: clauses };
};

/** Enforces manual discount & free-shipping override thresholds for staff. */
export const assertManualDiscountWithinLimit = (
  user,
  { discountAmount = 0, subtotal = 0, shippingOverriddenToFree = false } = {}
) => {
  if (!user || user.role === 'ADMIN') return;
  const policies = getEffectivePolicies(user);
  const limits = policies.limits || {};

  if (shippingOverriddenToFree && limits.allowFreeShippingOverride === false) {
    throw new ApiError(403, 'Your role is not allowed to waive shipping fees.');
  }

  const disc = Number(discountAmount || 0);
  if (disc <= 0) return;

  if (limits.maxManualDiscountAmount !== null && limits.maxManualDiscountAmount !== undefined) {
    if (disc > limits.maxManualDiscountAmount) {
      throw new ApiError(
        403,
        `Discount exceeds your role limit of ৳${limits.maxManualDiscountAmount}.`
      );
    }
  }

  if (
    subtotal > 0 &&
    limits.maxManualDiscountPercent !== null &&
    limits.maxManualDiscountPercent !== undefined
  ) {
    const pct = (disc / subtotal) * 100;
    if (pct > limits.maxManualDiscountPercent + 0.01) {
      throw new ApiError(
        403,
        `Discount (${pct.toFixed(1)}%) exceeds your role limit of ${limits.maxManualDiscountPercent}%.`
      );
    }
  }
};

/** Returns status transition permission key for a given target order status. */
export const requiredPermissionForOrderStatus = (status) => {
  const s = String(status || '').toUpperCase();
  if (['CONFIRMED', 'PROCESSING', 'ON_HOLD', 'PENDING'].includes(s)) return 'orders.status_confirm';
  if (['PACKED', 'READY_TO_SHIP', 'SHIPPED', 'IN_TRANSIT'].includes(s)) return 'orders.status_dispatch';
  if (['DELIVERED', 'COMPLETED', 'RETURNED'].includes(s)) return 'orders.status_complete';
  if (['CANCELLED', 'CANCELED', 'FAILED'].includes(s)) return 'orders.status_cancel';
  return 'orders.status_confirm';
};

/** Checks if a staff user can access the Admin API right now based on shiftWindow policy. */
export const isWithinShiftWindow = (user, now = new Date()) => {
  if (!user || user.role === 'ADMIN') return true;
  const sw = getEffectivePolicies(user).accessRules?.shiftWindow;
  if (!sw?.enabled) return true;
  const [sh, sm] = String(sw.start || '00:00').split(':').map(Number);
  const [eh, em] = String(sw.end || '23:59').split(':').map(Number);
  // Compute current time in Asia/Dhaka (UTC+6)
  const dhakaNow = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const minutes = dhakaNow.getUTCHours() * 60 + dhakaNow.getUTCMinutes();
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  if (startMin <= endMin) {
    return minutes >= startMin && minutes <= endMin;
  }
  // Overnight shift (e.g. 22:00 to 06:00)
  return minutes >= startMin || minutes <= endMin;
};

const ipv4ToUint32 = (ip) => {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
};

/** Checks if a client IP matches the staff user's `allowedIpRanges` policy (empty = allow all). */
export const isIpAllowedForUser = (user, clientIp) => {
  if (!user || user.role === 'ADMIN') return true;
  const ranges = getEffectivePolicies(user).accessRules?.allowedIpRanges;
  if (!Array.isArray(ranges) || ranges.length === 0) return true;

  const ip = normalizeIp(clientIp);
  if (!ip) return false;
  const ipIsV4 = net.isIPv4(ip);
  const ipInt = ipIsV4 ? ipv4ToUint32(ip) : null;

  for (const rawRule of ranges) {
    const rule = String(rawRule || '').trim();
    if (!rule) continue;
    if (rule === '*' || normalizeIp(rule) === ip) return true;

    if (ipIsV4 && rule.includes('/')) {
      const [baseRaw, prefixRaw] = rule.split('/');
      const base = normalizeIp(baseRaw);
      const prefix = Number(prefixRaw);
      if (net.isIPv4(base) && Number.isInteger(prefix) && prefix >= 0 && prefix <= 32) {
        const rangeInt = ipv4ToUint32(base);
        const mask = prefix === 0 ? 0 : ((~0 << (32 - prefix)) >>> 0);
        if (ipInt !== null && rangeInt !== null && (ipInt & mask) === (rangeInt & mask)) {
          return true;
        }
      }
    }
  }
  return false;
};

/** Returns true if a staff user's role enforces 2FA and they have not enabled it yet. */
export const requiresTwoFactorSetup = (user) => {
  if (!user || user.role !== 'STAFF') return false;
  return Boolean(getEffectivePolicies(user).accessRules?.require2FA) && !user.twoFactor?.enabled;
};

