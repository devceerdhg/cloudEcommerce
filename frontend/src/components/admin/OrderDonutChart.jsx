const SEGMENTS = [
  { key: 'DELIVERED', label: 'Delivered', color: '#10B981' },
  { key: 'SHIPPED', label: 'Shipped', color: '#0EA5E9' },
  { key: 'PROCESSING', label: 'Processing', color: '#F59E0B' },
  { key: 'CONFIRMED', label: 'Confirmed', color: '#6366F1' },
  { key: 'PENDING', label: 'Pending', color: '#94A3B8' },
  { key: 'CANCELLED', label: 'Cancelled', color: '#F43F5E' },
];

export function OrderDonutChart({ statusBreakdown = {} }) {
  const total = Object.values(statusBreakdown).reduce((a, b) => a + b, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  const arcs =
    total > 0
      ? SEGMENTS.reduce((acc, seg) => {
          const count = statusBreakdown[seg.key] || 0;
          if (count === 0) return acc;
          const segLen = (count / total) * circumference;
          const prevOffset = acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
          acc.push({
            key: seg.key,
            color: seg.color,
            dashArray: `${segLen} ${circumference - segLen}`,
            dashOffset: -prevOffset,
            nextOffset: prevOffset + segLen,
          });
          return acc;
        }, [])
      : [];

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative flex h-40 w-40 items-center justify-center">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth="16"
          />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth="16"
              strokeDasharray={arc.dashArray}
              strokeDashoffset={arc.dashOffset}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {total}
          </span>
          <span className="text-[11px] font-medium text-slate-400">Orders</span>
        </div>
      </div>

      <div className="grid w-full grid-cols-1 gap-x-3 gap-y-2 text-xs min-[380px]:grid-cols-2 sm:gap-x-4">
        {SEGMENTS.map((seg) => {
          const count = statusBreakdown[seg.key] || 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div key={seg.key} className="flex min-w-0 items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 text-slate-600">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="min-w-0 truncate">{seg.label}</span>
              </span>
              <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                {count} <span className="font-normal text-slate-400">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
