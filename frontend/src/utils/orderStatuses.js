import {
  Clock,
  BadgeCheck,
  Package,
  Truck,
  PackageCheck,
  XCircle,
  Tag,
  CheckCircle2,
  PauseCircle,
  RotateCcw,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  Box,
  ShoppingBag,
  CreditCard,
  Wallet,
  PhoneCall,
  MapPin,
  Star,
  Flag,
  Send,
  Archive,
  Ban,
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

export const STATUS_ICON_OPTIONS = [
  { id: 'Clock', label: 'Clock', Icon: Clock },
  { id: 'BadgeCheck', label: 'Badge Check', Icon: BadgeCheck },
  { id: 'CheckCircle2', label: 'Check Circle', Icon: CheckCircle2 },
  { id: 'Package', label: 'Package', Icon: Package },
  { id: 'Box', label: 'Box', Icon: Box },
  { id: 'PackageCheck', label: 'Package Check', Icon: PackageCheck },
  { id: 'Truck', label: 'Truck', Icon: Truck },
  { id: 'Send', label: 'Send', Icon: Send },
  { id: 'MapPin', label: 'Map Pin', Icon: MapPin },
  { id: 'ShoppingBag', label: 'Shopping Bag', Icon: ShoppingBag },
  { id: 'CreditCard', label: 'Card', Icon: CreditCard },
  { id: 'Wallet', label: 'Wallet', Icon: Wallet },
  { id: 'PhoneCall', label: 'Phone Call', Icon: PhoneCall },
  { id: 'PauseCircle', label: 'On Hold', Icon: PauseCircle },
  { id: 'RefreshCw', label: 'Processing / Sync', Icon: RefreshCw },
  { id: 'RotateCcw', label: 'Returned', Icon: RotateCcw },
  { id: 'AlertCircle', label: 'Alert', Icon: AlertCircle },
  { id: 'ShieldCheck', label: 'Verified', Icon: ShieldCheck },
  { id: 'Star', label: 'Star', Icon: Star },
  { id: 'Flag', label: 'Flag', Icon: Flag },
  { id: 'Tag', label: 'Tag', Icon: Tag },
  { id: 'Archive', label: 'Archive', Icon: Archive },
  { id: 'XCircle', label: 'Cancel', Icon: XCircle },
  { id: 'Ban', label: 'Blocked', Icon: Ban },
];

export const STATUS_ICON_MAP = STATUS_ICON_OPTIONS.reduce((acc, item) => {
  acc[item.id] = item.Icon;
  return acc;
}, {});

export const CORE_STATUS_ICONS = {
  PENDING: Clock,
  CONFIRMED: BadgeCheck,
  PROCESSING: Package,
  SHIPPED: Truck,
  DELIVERED: PackageCheck,
  CANCELLED: XCircle,
};

export const CORE_STATUS_DEFAULT_ICON_IDS = {
  PENDING: 'Clock',
  CONFIRMED: 'BadgeCheck',
  PROCESSING: 'Package',
  SHIPPED: 'Truck',
  DELIVERED: 'PackageCheck',
  CANCELLED: 'XCircle',
};

export function getStatusIconComponent(iconId, statusKey) {
  if (iconId && STATUS_ICON_MAP[iconId]) return STATUS_ICON_MAP[iconId];
  return CORE_STATUS_ICONS[String(statusKey || '').toUpperCase()] || Tag;
}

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
  if (list.length === 0) return DEFAULT_ORDER_STATUSES;

  const coreMap = new Map(DEFAULT_ORDER_STATUSES.map((c) => [c.key, c]));
  const seen = new Set();
  const ordered = [];

  for (const saved of list) {
    const key = String(saved?.key || '').trim().toUpperCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const core = coreMap.get(key);
    if (core) {
      ordered.push({
        key: core.key,
        label: String(saved.label || core.label).trim() || core.label,
        color: saved.color || core.color,
        icon: saved.icon || CORE_STATUS_DEFAULT_ICON_IDS[core.key] || 'Tag',
        isCore: true,
        behavior: {
          ...core.behavior,
          ...(saved.behavior || {}),
        },
      });
    } else {
      ordered.push({
        key,
        label: String(saved.label || key).trim() || key,
        color: saved.color || 'slate',
        icon: saved.icon || 'Tag',
        isCore: false,
        behavior: {
          markCodPaid: Boolean(saved?.behavior?.markCodPaid),
          awardPoints: Boolean(saved?.behavior?.awardPoints),
          restockOnEnter: Boolean(saved?.behavior?.restockOnEnter),
          lockEditing: Boolean(saved?.behavior?.lockEditing),
        },
      });
    }
  }

  // Ensure no core status is ever missing
  for (const core of DEFAULT_ORDER_STATUSES) {
    if (!seen.has(core.key)) {
      ordered.push({
        ...core,
        icon: CORE_STATUS_DEFAULT_ICON_IDS[core.key] || 'Tag',
      });
    }
  }

  return ordered;
}

export function getOrderStatusMeta(statusKey, configuredStatuses) {
  const key = String(statusKey || 'PENDING').trim().toUpperCase();
  const list = normalizeOrderStatuses(configuredStatuses);
  const found = list.find((s) => s.key === key);
  const colorMeta = getStatusColorMeta(found?.color || 'slate');
  const Icon = getStatusIconComponent(found?.icon, key);
  return {
    key,
    label: found?.label || key,
    color: found?.color || 'slate',
    icon: found?.icon || CORE_STATUS_DEFAULT_ICON_IDS[key] || 'Tag',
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
