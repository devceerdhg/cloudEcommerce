import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { RANGE_OPTIONS } from './analyticsConstants';

export function RangeTabs({ value, onChange, children }) {
  return (
    <div className="no-scrollbar inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-2xs">
      {RANGE_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 transition sm:h-7 sm:min-h-0 sm:px-2.5 ${
            value === opt.value ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {opt.label}
        </button>
      ))}
      {children && (
        <>
          <span className="mx-0.5 h-4 w-px bg-slate-200/80" aria-hidden="true" />
          {children}
        </>
      )}
    </div>
  );
}

/** Percentage change vs previous period. `invert` flips colors (lower is better). */
export function DeltaBadge({ value = 0, invert = false }) {
  const flat = Math.abs(value) < 0.05;
  const positive = invert ? value < 0 : value > 0;
  const tone = flat
    ? 'bg-slate-100 text-slate-500'
    : positive
      ? 'bg-emerald-50 text-emerald-700'
      : 'bg-rose-50 text-rose-700';
  const Icon = flat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${tone}`}
    >
      <Icon className="h-3 w-3" />
      {flat ? '0%' : `${Math.abs(value)}%`}
    </span>
  );
}

export function Sparkline({ points = [], color = '#4F46E5', width = 84, height = 30 }) {
  if (!points || points.length < 2) return null;
  const max = Math.max(...points, 1);
  const coords = points.map((v, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = height - (v / max) * (height - 4) - 2;
    return [x, y];
  });
  const line = coords.map(([x, y]) => `${x},${y}`).join(' ');
  const area = `0,${height} ${line} ${width},${height}`;
  const gradId = `spark-${color.replace('#', '')}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={line}
      />
    </svg>
  );
}

export function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <div className={`min-w-0 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-bold text-slate-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

const BAR_COLORS = ['bg-indigo-600', 'bg-violet-500', 'bg-sky-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500'];

/** Horizontal bar list: items = [{ label, value, display, sub }] */
export function BarList({ items = [], empty = 'No data for this period.' }) {
  if (!items.length) return <p className="py-8 text-center text-xs text-slate-400">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="space-y-3.5">
      {items.map((item, idx) => (
        <div key={item.label} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="min-w-0 truncate font-semibold text-slate-800">{item.label}</span>
            <span className="shrink-0 font-bold text-slate-900 tabular-nums">
              {item.display}
              {item.sub && <span className="ml-1 font-normal text-slate-400">{item.sub}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-700 ${BAR_COLORS[idx % BAR_COLORS.length]}`}
              style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Orders by hour of day (24 columns). */
export function HourlyBars({ data = [] }) {
  const [selectedHour, setSelectedHour] = useState(null);
  const max = Math.max(...data.map((d) => d.orders), 1);
  const total = data.reduce((a, b) => a + b.orders, 0);
  const peak = data.reduce((a, b) => (b.orders > a.orders ? b : a), { hour: 0, orders: 0 });
  const fmt = (h) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;
  const inspected = selectedHour !== null ? data.find((d) => d.hour === selectedHour) : null;
  return (
    <div>
      <div className="flex h-28 items-end gap-[2px] sm:gap-[3px]">
        {data.map((d, idx) => {
          const isSelected = selectedHour === d.hour;
          const tipPos =
            idx <= 1
              ? 'left-0'
              : idx >= data.length - 2
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2';
          return (
            <button
              key={d.hour}
              type="button"
              onClick={() => setSelectedHour((prev) => (prev === d.hour ? null : d.hour))}
              aria-label={`${fmt(d.hour)}: ${d.orders} orders`}
              className="group relative flex h-full flex-1 items-end focus:outline-none"
            >
              <div
                className={`w-full rounded-t bg-gradient-to-t from-indigo-600 to-violet-400 opacity-90 transition group-hover:opacity-100 ${
                  isSelected ? 'ring-1 ring-indigo-600' : ''
                }`}
                style={{ height: `${d.orders ? Math.max(6, (d.orders / max) * 100) : 3}%`, opacity: d.orders ? undefined : 0.18 }}
              />
              <span
                className={`pointer-events-none absolute -top-6 z-10 hidden whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white group-hover:block ${tipPos}`}
              >
                {fmt(d.hour)} · {d.orders}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
        <span>12am</span>
        <span>6am</span>
        <span>12pm</span>
        <span>6pm</span>
        <span>11pm</span>
      </div>
      <p className="mt-3 text-[11px] text-slate-500">
        {inspected ? (
          <>
            Selected hour: <strong className="text-slate-800">{fmt(inspected.hour)}</strong> ({inspected.orders} orders)
          </>
        ) : total ? (
          <>
            Peak ordering time: <strong className="text-slate-800">{fmt(peak.hour)}</strong> ({peak.orders} orders)
          </>
        ) : (
          'No orders in this period.'
        )}
      </p>
    </div>
  );
}
