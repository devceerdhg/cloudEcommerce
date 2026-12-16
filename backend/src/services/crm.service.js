import { CustomerProfile } from '../models/customerProfile.model.js';
import { Order } from '../models/order.model.js';
import { Review } from '../models/review.model.js';
import { User } from '../models/user.model.js';
import { normalizePhoneDigits } from './coupon.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function computeSegment({ totalOrders, lifetimeSpend, daysSinceLastOrder }) {
  if (totalOrders === 0) return 'LEAD';
  if (lifetimeSpend >= 10000 || totalOrders >= 4) return 'VIP';
  if (daysSinceLastOrder !== null && daysSinceLastOrder >= 45) return 'AT_RISK';
  if (totalOrders >= 2) return 'REPEAT';
  return 'NEW';
}

function computeAutoRisk({ deliveredOrders, cancelledOrders }) {
  const closed = deliveredOrders + cancelledOrders;
  if (cancelledOrders >= 2 && (closed === 0 || (deliveredOrders / closed) * 100 < 50)) {
    return 'HIGH_RISK';
  }
  if (cancelledOrders >= 1 && deliveredOrders === 0) {
    return 'WATCH';
  }
  return 'NORMAL';
}

async function buildCustomerBuckets() {
  const [users, orders, profiles] = await Promise.all([
    User.find({ role: 'CUSTOMER' })
      .select('name email phone avatar isActive createdAt addresses')
      .lean(),
    Order.find()
      .select(
        'orderNumber user shippingAddress totalAmount subtotal orderStatus paymentStatus paymentMethod createdAt items'
      )
      .sort({ createdAt: -1 })
      .lean(),
    CustomerProfile.find().lean(),
  ]);

  const buckets = new Map();
  const userIdToKey = new Map();
  const phoneToKey = new Map();
  const emailToKey = new Map();
  const profileByKey = new Map(profiles.map((p) => [p.customerKey, p]));

  const ensureBucket = (key, seed = {}) => {
    if (!buckets.has(key)) {
      buckets.set(key, {
        customerKey: key,
        userId: seed.userId || null,
        isRegistered: Boolean(seed.isRegistered),
        isActive: seed.isActive ?? true,
        name: seed.name || 'Guest Customer',
        email: seed.email || '',
        phone: seed.phone || '',
        altPhones: new Set(),
        cities: new Set(),
        addresses: [],
        addressKeys: new Set(),
        avatar: seed.avatar || '',
        joinedAt: seed.joinedAt || null,
        orders: [],
        totalOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        activeOrders: 0,
        lifetimeSpend: 0,
        firstOrderAt: null,
        lastOrderAt: null,
      });
    }
    return buckets.get(key);
  };

  for (const u of users) {
    const normPhone = normalizePhoneDigits(u.phone || '');
    const normEmail = String(u.email || '').trim().toLowerCase();
    const key = normPhone
      ? `phone:${normPhone}`
      : normEmail
        ? `email:${normEmail}`
        : `user:${u._id}`;

    const bucket = ensureBucket(key, {
      userId: String(u._id),
      isRegistered: true,
      isActive: u.isActive !== false,
      name: u.name || 'Customer',
      email: normEmail,
      phone: normPhone || u.phone || '',
      avatar: u.avatar || '',
      joinedAt: u.createdAt,
    });

    userIdToKey.set(String(u._id), key);
    if (normPhone) phoneToKey.set(normPhone, key);
    if (normEmail) emailToKey.set(normEmail, key);

    (u.addresses || []).forEach((addr) => {
      if (addr.city) bucket.cities.add(addr.city.trim());
      const aKey = `${addr.street || ''}|${addr.city || ''}`.toLowerCase();
      if (addr.street && !bucket.addressKeys.has(aKey)) {
        bucket.addressKeys.add(aKey);
        bucket.addresses.push({
          label: addr.label || 'Saved',
          fullName: addr.fullName,
          phone: addr.phone,
          street: addr.street,
          city: addr.city,
          postalCode: addr.postalCode || '',
        });
      }
    });
  }

  for (const ord of orders) {
    const uid = ord.user ? String(ord.user) : '';
    const normPhone = normalizePhoneDigits(ord.shippingAddress?.phone || '');
    const normEmail = String(ord.shippingAddress?.email || '').trim().toLowerCase();

    let key =
      (uid && userIdToKey.get(uid)) ||
      (normPhone && phoneToKey.get(normPhone)) ||
      (normEmail && emailToKey.get(normEmail)) ||
      null;

    if (!key) {
      key = normPhone
        ? `phone:${normPhone}`
        : normEmail
          ? `email:${normEmail}`
          : `order:${ord._id}`;
    }

    const bucket = ensureBucket(key, {
      userId: uid || null,
      isRegistered: Boolean(uid && userIdToKey.has(uid)),
      name: ord.shippingAddress?.fullName || 'Guest Customer',
      email: normEmail,
      phone: normPhone || ord.shippingAddress?.phone || '',
      joinedAt: ord.createdAt,
    });

    if (normPhone && !phoneToKey.has(normPhone)) phoneToKey.set(normPhone, key);
    if (normEmail && !emailToKey.has(normEmail)) emailToKey.set(normEmail, key);

    if (!bucket.name || bucket.name === 'Guest Customer') {
      bucket.name = ord.shippingAddress?.fullName || bucket.name;
    }
    if (!bucket.phone && (normPhone || ord.shippingAddress?.phone)) {
      bucket.phone = normPhone || ord.shippingAddress.phone;
    }
    if (!bucket.email && normEmail) {
      bucket.email = normEmail;
    }
    if (ord.shippingAddress?.additionalPhone) {
      bucket.altPhones.add(ord.shippingAddress.additionalPhone);
    }
    if (ord.shippingAddress?.city) {
      bucket.cities.add(ord.shippingAddress.city.trim());
    }
    if (ord.shippingAddress?.street) {
      const aKey = `${ord.shippingAddress.street}|${ord.shippingAddress.city || ''}`.toLowerCase();
      if (!bucket.addressKeys.has(aKey)) {
        bucket.addressKeys.add(aKey);
        bucket.addresses.push({
          label: 'Order Address',
          fullName: ord.shippingAddress.fullName || bucket.name,
          phone: ord.shippingAddress.phone || bucket.phone,
          street: ord.shippingAddress.street,
          city: ord.shippingAddress.city || '',
          postalCode: ord.shippingAddress.postalCode || '',
        });
      }
    }

    bucket.orders.push(ord);
    bucket.totalOrders += 1;

    if (ord.orderStatus === 'DELIVERED') bucket.deliveredOrders += 1;
    else if (ord.orderStatus === 'CANCELLED') bucket.cancelledOrders += 1;
    else bucket.activeOrders += 1;

    if (ord.orderStatus !== 'CANCELLED') {
      bucket.lifetimeSpend += Number(ord.totalAmount || 0);
    }

    const createdMs = new Date(ord.createdAt).getTime();
    if (!bucket.firstOrderAt || createdMs < new Date(bucket.firstOrderAt).getTime()) {
      bucket.firstOrderAt = ord.createdAt;
    }
    if (!bucket.lastOrderAt || createdMs > new Date(bucket.lastOrderAt).getTime()) {
      bucket.lastOrderAt = ord.createdAt;
    }
  }

  const nowMs = Date.now();
  const customers = [];

  for (const b of buckets.values()) {
    const profile = profileByKey.get(b.customerKey) || null;
    const closedCount = b.deliveredOrders + b.cancelledOrders;
    const deliverySuccessRate =
      closedCount > 0 ? Math.round((b.deliveredOrders / closedCount) * 100) : 100;
    const nonCancelledOrders = Math.max(0, b.totalOrders - b.cancelledOrders);
    const avgOrderValue =
      nonCancelledOrders > 0 ? Math.round(b.lifetimeSpend / nonCancelledOrders) : 0;
    const daysSinceLastOrder = b.lastOrderAt
      ? Math.floor((nowMs - new Date(b.lastOrderAt).getTime()) / DAY_MS)
      : null;

    const segment = computeSegment({
      totalOrders: b.totalOrders,
      lifetimeSpend: b.lifetimeSpend,
      daysSinceLastOrder,
    });
    const autoRisk = computeAutoRisk({
      deliveredOrders: b.deliveredOrders,
      cancelledOrders: b.cancelledOrders,
    });
    const manualRisk = profile?.riskLevel || 'NORMAL';
    const effectiveRisk = manualRisk !== 'NORMAL' ? manualRisk : autoRisk;

    customers.push({
      customerKey: b.customerKey,
      userId: b.userId,
      isRegistered: b.isRegistered,
      isActive: b.isActive,
      name: b.name,
      email: b.email,
      phone: b.phone,
      altPhones: [...b.altPhones],
      cities: [...b.cities],
      addresses: b.addresses,
      avatar: b.avatar,
      joinedAt: b.joinedAt,
      totalOrders: b.totalOrders,
      deliveredOrders: b.deliveredOrders,
      cancelledOrders: b.cancelledOrders,
      activeOrders: b.activeOrders,
      deliverySuccessRate,
      lifetimeSpend: b.lifetimeSpend,
      avgOrderValue,
      firstOrderAt: b.firstOrderAt,
      lastOrderAt: b.lastOrderAt,
      daysSinceLastOrder,
      segment,
      autoRisk,
      riskLevel: effectiveRisk,
      codRestricted: Boolean(profile?.codRestricted),
      tags: profile?.tags || [],
      notesCount: profile?.notes?.length || 0,
      latestNote: profile?.notes?.[profile.notes.length - 1] || null,
      messengerPsid: profile?.messengerPsid || '',
      whatsappWaId: profile?.whatsappWaId || '',
      _orders: b.orders,
      _profile: profile,
    });
  }

  return customers;
}

export async function listUnifiedCustomers({
  q = '',
  segment = '',
  riskLevel = '',
  tag = '',
  city = '',
  sortBy = 'spend',
  page = 1,
  limit = 20,
} = {}) {
  const all = await buildCustomerBuckets();

  const stats = {
    totalCustomers: all.length,
    registeredCount: all.filter((c) => c.isRegistered).length,
    guestCount: all.filter((c) => !c.isRegistered).length,
    vipCount: all.filter((c) => c.segment === 'VIP').length,
    repeatCount: all.filter((c) => c.segment === 'REPEAT').length,
    atRiskCount: all.filter((c) => c.segment === 'AT_RISK').length,
    highRiskCount: all.filter((c) => ['HIGH_RISK', 'BLOCKED'].includes(c.riskLevel)).length,
  };

  let filtered = all;

  if (segment && segment !== 'ALL') {
    if (segment === 'HIGH_RISK') {
      filtered = filtered.filter((c) => ['HIGH_RISK', 'BLOCKED'].includes(c.riskLevel));
    } else if (segment === 'GUEST') {
      filtered = filtered.filter((c) => !c.isRegistered);
    } else {
      filtered = filtered.filter((c) => c.segment === segment);
    }
  }

  if (riskLevel) {
    filtered = filtered.filter((c) => c.riskLevel === riskLevel);
  }

  if (tag) {
    const tagLow = tag.trim().toLowerCase();
    filtered = filtered.filter((c) => c.tags.some((t) => t.toLowerCase() === tagLow));
  }

  if (city) {
    const cityLow = city.trim().toLowerCase();
    filtered = filtered.filter((c) => c.cities.some((ct) => ct.toLowerCase() === cityLow));
  }

  if (q && q.trim()) {
    const qLow = q.trim().toLowerCase();
    filtered = filtered.filter((c) => {
      const hay = [
        c.name,
        c.phone,
        c.email,
        ...c.altPhones,
        ...c.cities,
        ...c.tags,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(qLow);
    });
  }

  filtered.sort((a, b) => {
    if (sortBy === 'orders') return b.totalOrders - a.totalOrders || b.lifetimeSpend - a.lifetimeSpend;
    if (sortBy === 'recent') {
      const ta = a.lastOrderAt ? new Date(a.lastOrderAt).getTime() : 0;
      const tb = b.lastOrderAt ? new Date(b.lastOrderAt).getTime() : 0;
      return tb - ta;
    }
    if (sortBy === 'success_asc') return a.deliverySuccessRate - b.deliverySuccessRate;
    return b.lifetimeSpend - a.lifetimeSpend || b.totalOrders - a.totalOrders;
  });

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const total = filtered.length;
  const paged = filtered
    .slice((pageNum - 1) * limitNum, pageNum * limitNum)
    .map(({ _orders, _profile, ...summary }) => summary);

  const allTags = [...new Set(all.flatMap((c) => c.tags))].sort();

  return {
    customers: paged,
    stats,
    allTags,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

export async function getCustomer360(customerKey) {
  const all = await buildCustomerBuckets();
  const found = all.find((c) => c.customerKey === customerKey);
  if (!found) return null;

  const { _orders, _profile, ...summary } = found;
  const reviews = found.userId
    ? await Review.find({ user: found.userId })
        .populate('product', 'title slug')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean()
    : [];

  return {
    customer: summary,
    orders: (_orders || []).slice(0, 50),
    reviews,
    notes: [...(_profile?.notes || [])].reverse(),
  };
}
