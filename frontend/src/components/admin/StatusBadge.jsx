import {
  Clock,
  BadgeCheck,
  Package,
  Truck,
  PackageCheck,
  XCircle,
  CreditCard,
  BadgeDollarSign,
  RotateCcw,
} from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getOrderStatusMeta } from '../../utils/orderStatuses';

const ORDER_STATUS_META = {
  PENDING: { Icon: Clock, label: 'Pending', cls: 'border-amber-200 bg-amber-50 text-amber-700' },
  CONFIRMED: { Icon: BadgeCheck, label: 'Confirmed', cls: 'border-sky-200 bg-sky-50 text-sky-700' },
  PROCESSING: { Icon: Package, label: 'Processing', cls: 'border-violet-200 bg-violet-50 text-violet-700' },
  SHIPPED: { Icon: Truck, label: 'Shipped', cls: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  DELIVERED: { Icon: PackageCheck, label: 'Delivered', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  CANCELLED: { Icon: XCircle, label: 'Cancelled', cls: 'border-rose-200 bg-rose-50 text-rose-700' },
};

const PAYMENT_STATUS_META = {
  PAID: { Icon: BadgeDollarSign, label: 'Paid', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  PENDING: { Icon: CreditCard, label: 'Pending', cls: 'border-slate-200 bg-slate-100 text-slate-600' },
  FAILED: { Icon: XCircle, label: 'Failed', cls: 'border-rose-200 bg-rose-50 text-rose-700' },
  REFUNDED: { Icon: RotateCcw, label: 'Refunded', cls: 'border-sky-200 bg-sky-50 text-sky-700' },
  CANCELLED: { Icon: XCircle, label: 'Cancelled', cls: 'border-rose-200 bg-rose-50 text-rose-700' },
};

export function OrderStatusBadge({ status, iconOnly = false }) {
  const configured = useAdminMockStore((s) => s.orderStatuses);
  const meta = getOrderStatusMeta(status, configured);
  const Icon = meta.Icon;

  if (iconOnly) {
    return (
      <span
        title={`Order: ${meta.label}`}
        aria-label={`Order status: ${meta.label}`}
        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${meta.badgeCls}`}
      >
        <Icon className="h-3.5 w-3.5" />
      </span>
    );
  }

  return (
    <span
      title={`Order: ${meta.label}`}
      aria-label={`Order status: ${meta.label}`}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight ${meta.badgeCls}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}

export function PaymentStatusBadge({ status, method = '', iconOnly = false }) {
  const key = String(status || 'PENDING').toUpperCase();
  const meta = PAYMENT_STATUS_META[key] || PAYMENT_STATUS_META.PENDING;
  const Icon = meta.Icon;
  const tip = method ? `Payment (${method}): ${meta.label}` : `Payment: ${meta.label}`;

  if (iconOnly) {
    return (
      <span
        title={tip}
        aria-label={tip}
        className={`relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${meta.cls}`}
      >
        <Icon className="h-3.5 w-3.5" />
        {key === 'PENDING' && (
          <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
        )}
      </span>
    );
  }

  return (
    <span
      title={tip}
      aria-label={tip}
      className={`relative inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight ${meta.cls}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{key}</span>
      {key === 'PENDING' && (
        <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
      )}
    </span>
  );
}

const STYLES = {
  DELIVERED: 'border-emerald-200 bg-emerald-50 text-emerald-700 dot-emerald-500',
  PAID: 'border-emerald-200 bg-emerald-50 text-emerald-700 dot-emerald-500',
  ACTIVE: 'border-emerald-200 bg-emerald-50 text-emerald-700 dot-emerald-500',
  SHIPPED: 'border-sky-200 bg-sky-50 text-sky-700 dot-sky-500',
  PROCESSING: 'border-amber-200 bg-amber-50 text-amber-700 dot-amber-500',
  CONFIRMED: 'border-slate-300 bg-slate-100 text-slate-800 dot-slate-600',
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700 dot-amber-500',
  CANCELLED: 'border-rose-200 bg-rose-50 text-rose-700 dot-rose-500',
  FAILED: 'border-rose-200 bg-rose-50 text-rose-700 dot-rose-500',
  INACTIVE: 'border-slate-200 bg-slate-100 text-slate-500 dot-slate-400',
  ADMIN: 'border-slate-800 bg-slate-900 text-white dot-emerald-400',
  CUSTOMER: 'border-slate-200 bg-slate-50 text-slate-600 dot-slate-400',
};

const DOT_COLOR = {
  DELIVERED: 'bg-emerald-500',
  PAID: 'bg-emerald-500',
  ACTIVE: 'bg-emerald-500',
  SHIPPED: 'bg-sky-500',
  PROCESSING: 'bg-amber-500',
  CONFIRMED: 'bg-slate-600',
  PENDING: 'bg-amber-500',
  CANCELLED: 'bg-rose-500',
  FAILED: 'bg-rose-500',
  INACTIVE: 'bg-slate-400',
  ADMIN: 'bg-emerald-400',
  CUSTOMER: 'bg-slate-400',
};

export function StatusBadge({ status }) {
  const key = String(status || '').toUpperCase();
  const style = STYLES[key] || 'border-slate-200 bg-slate-50 text-slate-600';
  const dot = DOT_COLOR[key] || 'bg-slate-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      <span>{key}</span>
    </span>
  );
}
