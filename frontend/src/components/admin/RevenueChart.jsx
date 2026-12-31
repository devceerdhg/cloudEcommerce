import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../../utils/formatPrice';

export function RevenueChart({ data = [] }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [metric, setMetric] = useState('revenue'); // 'revenue' | 'orders'
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(680);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const sync = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth(next);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [data?.length]);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No data available for this period.
      </div>
    );
  }

  const height = 220;
  const padX = width < 420 ? 10 : 16;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const maxLabels = width < 380 ? 3 : width < 520 ? 5 : 7;
  const labelStep = Math.max(1, Math.ceil((data.length - 1) / Math.max(1, maxLabels - 1)));

  const values = data.map((d) => (metric === 'revenue' ? d.revenue : d.orders));
  const maxVal = Math.max(...values, metric === 'revenue' ? 1000 : 2);

  const points = data.map((d, idx) => {
    const val = metric === 'revenue' ? d.revenue : d.orders;
    const x = data.length === 1 ? padX + plotW / 2 : padX + (idx / (data.length - 1)) * plotW;
    const y = padTop + plotH - (val / maxVal) * plotH;
    return { x, y, val, ...d };
  });

  // Smooth cubic bezier path
  const linePath = points.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = points[idx - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`;

  const activeIndex = hoverIdx !== null ? hoverIdx : points.length - 1;
  const activePt = points[activeIndex];

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{activePt?.label}</p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
            <span className="text-xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
              {metric === 'revenue' ? formatPrice(activePt?.revenue || 0) : `${activePt?.orders || 0} orders`}
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 tabular-nums">
              {metric === 'revenue'
                ? `${activePt?.orders || 0} orders`
                : formatPrice(activePt?.revenue || 0)}
            </span>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMetric('revenue')}
            className={`min-h-[34px] rounded-md px-3 transition sm:min-h-0 sm:px-2.5 sm:py-1 ${
              metric === 'revenue' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
            }`}
          >
            Revenue
          </button>
          <button
            type="button"
            onClick={() => setMetric('orders')}
            className={`min-h-[34px] rounded-md px-3 transition sm:min-h-0 sm:px-2.5 sm:py-1 ${
              metric === 'orders' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
            }`}
          >
            Orders
          </button>
        </div>
      </div>

      <div ref={wrapRef} className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full touch-pan-y overflow-visible">
          <defs>
            <linearGradient id="adminAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + plotH * ratio;
            return (
              <line
                key={ratio}
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            );
          })}

          {/* Area & Smooth Line */}
          <path d={areaPath} fill="url(#adminAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#4F46E5"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Active Crosshair & Dot */}
          {activePt && (
            <>
              <line
                x1={activePt.x}
                x2={activePt.x}
                y1={padTop}
                y2={padTop + plotH}
                stroke="#6366F1"
                strokeDasharray="3 3"
                strokeWidth="1.2"
              />
              <circle
                cx={activePt.x}
                cy={activePt.y}
                r="5.5"
                fill="#FFFFFF"
                stroke="#4F46E5"
                strokeWidth="2.5"
              />
            </>
          )}

          {/* Hover Hit Zones */}
          {points.map((pt, idx) => {
            const sliceW = plotW / Math.max(points.length, 1);
            return (
              <g key={pt.date}>
                <rect
                  x={pt.x - sliceW / 2}
                  y={0}
                  width={sliceW}
                  height={height}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  onClick={() => setHoverIdx(idx)}
                  onTouchStart={() => setHoverIdx(idx)}
                />
                {(idx === 0 ||
                  idx === points.length - 1 ||
                  (idx % labelStep === 0 && points.length - 1 - idx >= Math.ceil(labelStep * 0.5))) && (
                  <text
                    x={pt.x}
                    y={height - 4}
                    textAnchor={idx === 0 ? 'start' : idx === points.length - 1 ? 'end' : 'middle'}
                    className="fill-slate-400 text-[10px] font-medium"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
