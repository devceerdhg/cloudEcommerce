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
