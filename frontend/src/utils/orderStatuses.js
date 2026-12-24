import {
  Clock,
  BadgeCheck,
  Package,
  Truck,
  PackageCheck,
  XCircle,
  Tag,
} from 'lucide-react';

export const STATUS_COLOR_OPTIONS = [
  {
    id: 'amber',
    label: 'Amber',
    swatch: 'bg-amber-500',
    badgeCls: 'border-amber-200 bg-amber-50 text-amber-700',
    activeCls: 'bg-amber-600 text-white',
    dotCls: 'bg-amber-500',
  },
  {
    id: 'sky',
    label: 'Sky',
    swatch: 'bg-sky-500',
    badgeCls: 'border-sky-200 bg-sky-50 text-sky-700',
    activeCls: 'bg-sky-600 text-white',
    dotCls: 'bg-sky-500',
  },
  {
    id: 'violet',
    label: 'Violet',
    swatch: 'bg-violet-500',
    badgeCls: 'border-violet-200 bg-violet-50 text-violet-700',
    activeCls: 'bg-violet-600 text-white',
    dotCls: 'bg-violet-500',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    swatch: 'bg-indigo-500',
    badgeCls: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    activeCls: 'bg-indigo-600 text-white',
    dotCls: 'bg-indigo-500',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatch: 'bg-emerald-500',
    badgeCls: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    activeCls: 'bg-emerald-600 text-white',
    dotCls: 'bg-emerald-500',
  },
  {
    id: 'rose',
    label: 'Rose',
    swatch: 'bg-rose-500',
    badgeCls: 'border-rose-200 bg-rose-50 text-rose-700',
    activeCls: 'bg-rose-600 text-white',
    dotCls: 'bg-rose-500',
  },
  {
    id: 'teal',
    label: 'Teal',
    swatch: 'bg-teal-500',
    badgeCls: 'border-teal-200 bg-teal-50 text-teal-700',
    activeCls: 'bg-teal-600 text-white',
    dotCls: 'bg-teal-500',
  },
  {
    id: 'orange',
    label: 'Orange',
    swatch: 'bg-orange-500',
    badgeCls: 'border-orange-200 bg-orange-50 text-orange-700',
    activeCls: 'bg-orange-600 text-white',
    dotCls: 'bg-orange-500',
  },
  {
    id: 'pink',
    label: 'Pink',
    swatch: 'bg-pink-500',
    badgeCls: 'border-pink-200 bg-pink-50 text-pink-700',
    activeCls: 'bg-pink-600 text-white',
    dotCls: 'bg-pink-500',
  },
  {
    id: 'slate',
    label: 'Slate',
    swatch: 'bg-slate-500',
    badgeCls: 'border-slate-200 bg-slate-100 text-slate-700',
    activeCls: 'bg-slate-700 text-white',
    dotCls: 'bg-slate-500',
  },
];

export const CORE_STATUS_ICONS = {
  PENDING: Clock,
  CONFIRMED: BadgeCheck,
  PROCESSING: Package,
  SHIPPED: Truck,
  DELIVERED: PackageCheck,
  CANCELLED: XCircle,
};

export const DEFAULT_ORDER_STATUSES = [
  {
    key: 'PENDING',
    label: 'Pending',
    color: 'amber',
    isCore: true,
    behavior: { markCodPaid: false, awardPoints: false, restockOnEnter: false, lockEditing: false },
  },
  {
    key: 'CONFIRMED',
    label: 'Confirmed',
    color: 'sky',
    isCore: true,
    behavior: { markCodPaid: false, awardPoints: false, restockOnEnter: false, lockEditing: false },
  },
  {
    key: 'PROCESSING',
    label: 'Processing',
    color: 'violet',
    isCore: true,
    behavior: { markCodPaid: false, awardPoints: false, restockOnEnter: false, lockEditing: false },
  },
  {
    key: 'SHIPPED',
    label: 'Shipped',
    color: 'indigo',
    isCore: true,
    behavior: { markCodPaid: false, awardPoints: false, restockOnEnter: false, lockEditing: true },
  },
  {
    key: 'DELIVERED',
    label: 'Delivered',
    color: 'emerald',
    isCore: true,
    behavior: { markCodPaid: true, awardPoints: true, restockOnEnter: false, lockEditing: true },
  },
  {
    key: 'CANCELLED',
    label: 'Cancelled',
    color: 'rose',
    isCore: true,
    behavior: { markCodPaid: false, awardPoints: false, restockOnEnter: true, lockEditing: true },
  },
];

export function getStatusColorMeta(colorId) {
  return STATUS_COLOR_OPTIONS.find((c) => c.id === colorId) || STATUS_COLOR_OPTIONS[STATUS_COLOR_OPTIONS.length - 1];
}

export function normalizeOrderStatuses(configured) {
  const list = Array.isArray(configured) && configured.length > 0 ? configured : [];
  const byKey = new Map();
  list.forEach((item) => {
    const key = String(item?.key || '').trim().toUpperCase();
    if (!key) return;
    byKey.set(key, item);
  });

  const merged = DEFAULT_ORDER_STATUSES.map((core) => {
    const saved = byKey.get(core.key);
    if (!saved) return core;
    byKey.delete(core.key);
    return {
      key: core.key,
      label: String(saved.label || core.label).trim() || core.label,
      color: saved.color || core.color,
      isCore: true,
      behavior: {
        ...core.behavior,
        ...(saved.behavior || {}),
      },
    };
  });

  // Append custom statuses
  for (const [key, custom] of byKey.entries()) {
    merged.push({
      key,
      label: String(custom.label || key).trim() || key,
      color: custom.color || 'slate',
      isCore: false,
      behavior: {
        markCodPaid: Boolean(custom?.behavior?.markCodPaid),
        awardPoints: Boolean(custom?.behavior?.awardPoints),
        restockOnEnter: Boolean(custom?.behavior?.restockOnEnter),
        lockEditing: Boolean(custom?.behavior?.lockEditing),
      },
    });
  }

  return merged;
}

export function getOrderStatusMeta(statusKey, configuredStatuses) {
  const key = String(statusKey || 'PENDING').trim().toUpperCase();
  const list = normalizeOrderStatuses(configuredStatuses);
  const found = list.find((s) => s.key === key);
  const colorMeta = getStatusColorMeta(found?.color || 'slate');
  const Icon = CORE_STATUS_ICONS[key] || Tag;
  return {
    key,
    label: found?.label || key,
    color: found?.color || 'slate',
    badgeCls: colorMeta.badgeCls,
    activeCls: colorMeta.activeCls,
    dotCls: colorMeta.dotCls,
    behavior: found?.behavior || {},
    Icon,
  };
}

export function slugifyStatusKey(label = '') {
  return String(label || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
}
