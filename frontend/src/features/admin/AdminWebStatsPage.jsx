import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Filter,
  Globe,
  MoreHorizontal,
  RefreshCw,
  Shield,
  X,
  Zap,
} from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { CustomSelect } from '../../components/common/FormControls';

const TABS = [
  { id: 'requests', label: 'Requests' },
  { id: 'visitors', label: 'Visitors' },
  { id: 'performance', label: 'Performance' },
  { id: 'security', label: 'Security' },
  { id: 'cache', label: 'Cache' },
  { id: 'dns', label: 'Edge & DNS' },
  { id: 'rules', label: 'Rules' },
];

const RANGE_OPTIONS = [
  { value: '1h', label: 'Last 1 hour' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

const GROUP_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'status', label: 'Status' },
  { value: 'method', label: 'Method' },
  { value: 'device', label: 'Device' },
  { value: 'country', label: 'Country' },
];

const SERIES_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

function fmtCount(n = 0) {
  const num = Number(n) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)}k`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(2)}k`;
  return String(Math.round(num));
}

function fmtAgo(sec = 0) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  if (s < 5) return 'Just now';
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ${s % 60}s ago`;
}

function fmtBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(n >= 10 * 1024 ** 2 ? 1 : 2)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${Math.round(n)} B`;
}

function fmtTick(iso, range) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  if (range === '1h' || range === '24h') {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function fmtTooltipTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function DeltaInline({ value = 0, invert = false }) {
  const v = Number(value) || 0;
  const flat = Math.abs(v) < 0.05;
  const good = invert ? v < 0 : v > 0;
  const color = flat ? 'text-slate-400' : good ? 'text-emerald-600' : 'text-rose-600';
  const Icon = v >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${color}`}>
      {!flat && <Icon className="h-3.5 w-3.5" />}
      {flat ? '0.0%' : `${Math.abs(v).toFixed(1)}%`}
    </span>
  );
}

function MiniAreaSparkline({ values = [], color = '#3B82F6', id = 'sp' }) {
  const w = 220;
  const h = 42;
  const pts = values.length >= 2 ? values : [0, 0];
  const max = Math.max(...pts, 1);
  const coords = pts.map((v, i) => {
    const x = (i / (pts.length - 1)) * w;
    const y = h - (Math.max(0, v) / max) * (h - 6) - 3;
    return [x, y];
  });
  const solid = coords.slice(0, Math.max(2, coords.length - 1));
  const lastPair = coords.slice(-2);
  const lineStr = solid.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const fullLineStr = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaStr = `0,${h} ${fullLineStr} ${w},${h}`;
  const gradId = `ws-mini-${id}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-10 w-full">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <polygon points={areaStr} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={lineStr}
      />
      {lastPair.length === 2 && (
        <line
          x1={lastPair[0][0]}
          y1={lastPair[0][1]}
          x2={lastPair[1][0]}
          y2={lastPair[1][1]}
          stroke={color}
          strokeWidth="1.75"
          strokeDasharray="3 3"
        />
      )}
    </svg>
  );
}

function KpiSparkCard({ label, value, delta, invertDelta = false, sparkValues, color = '#3B82F6', sparkId, active, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border bg-white pt-3 text-left transition sm:pt-4 ${
        active
          ? 'border-blue-500 ring-1 ring-blue-500/20'
          : 'border-slate-200/90 hover:border-slate-300'
      } ${className}`}
    >
      <div className="min-w-0 px-3 pb-1.5 sm:px-4 sm:pb-2">
        <p className="truncate text-[11px] font-medium text-slate-500">{label}</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:mt-1.5">
          <span className="truncate text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
            {value}
          </span>
          <DeltaInline value={delta} invert={invertDelta} />
        </div>
      </div>
      <div className="mt-1 px-0">
        <MiniAreaSparkline values={sparkValues} color={color} id={sparkId} />
      </div>
    </button>
  );
}

function TimeSeriesChart({
  title,
  legendLabel,
  totalDisplay,
  series = [],
  valueKey = 'requests',
  formatter = fmtCount,
  range = '24h',
  groupBy = 'none',
  onGroupByChange,
  groupSeriesKeys = [],
  groupField = 'groupsReq',
  color = '#3B82F6',
  chartId = 'main',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const svgRef = useRef(null);
  const wrapRef = useRef(null);
  const [W, setW] = useState(680);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const sync = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setW(next);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isNarrow = W < 420;
  const H = isNarrow ? 205 : 250;
  const PAD = { top: 14, right: isNarrow ? 10 : 16, bottom: 26, left: isNarrow ? 44 : 54 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const isGrouped = groupBy !== 'none' && groupSeriesKeys.length > 0 && Boolean(groupField);

  const lines = useMemo(() => {
    if (!series.length) return [];
    if (!isGrouped) {
      return [
        {
          key: legendLabel || title,
          color,
          values: series.map((s) => Number(s[valueKey]) || 0),
        },
      ];
    }
    return groupSeriesKeys.map((k, idx) => ({
      key: k,
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
      values: series.map((s) => Number(s[groupField]?.[k]) || 0),
    }));
  }, [series, isGrouped, legendLabel, title, color, valueKey, groupSeriesKeys, groupField]);

  const maxVal = useMemo(() => {
    let m = 0;
    for (const l of lines) {
      for (const v of l.values) {
        if (v > m) m = v;
      }
    }
    if (m <= 0) return 5;
    return m * 1.15;
  }, [lines]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    ratio: t,
    val: maxVal * t,
    y: PAD.top + innerH - t * innerH,
  }));

  const xStep = series.length > 1 ? innerW / (series.length - 1) : innerW;
  const xTickIndices = useMemo(() => {
    if (series.length <= 1) return [0];
    const desired = W < 420 ? 3 : 4;
    const indices = new Set();
    for (let i = 0; i < desired; i += 1) {
      indices.add(Math.round((i / (desired - 1)) * (series.length - 1)));
    }
    return [...indices].sort((a, b) => a - b);
  }, [series.length, W]);

  const handleMouseMove = (e) => {
    if (!svgRef.current || !series.length) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W - PAD.left;
    const idx = Math.max(0, Math.min(series.length - 1, Math.round(relX / xStep)));
    setHoverIdx(idx);
  };

  const activePoint = hoverIdx !== null && series[hoverIdx] ? series[hoverIdx] : null;
  const hoverX = hoverIdx !== null ? PAD.left + hoverIdx * xStep : 0;

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {onGroupByChange && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Group by</span>
            <div className="w-32">
              <CustomSelect
                size="sm"
                value={groupBy}
                onChange={onGroupByChange}
                options={GROUP_OPTIONS}
              />
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
        {!isGrouped ? (
          <div className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-slate-600">{legendLabel}</span>
            <span className="font-bold text-slate-900 tabular-nums">{totalDisplay}</span>
          </div>
        ) : (
          lines.map((l) => {
            const sum = l.values.reduce((a, b) => a + b, 0);
            return (
              <div key={l.key} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.color }} />
                <span className="text-slate-600">{l.key}</span>
                <span className="font-semibold text-slate-900 tabular-nums">{formatter(sum)}</span>
              </div>
            );
          })
        )}
      </div>

      {/* SVG Plot */}
      <div ref={wrapRef} className="relative mt-4 w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="h-[205px] w-full select-none touch-pan-y sm:h-[250px]"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          onTouchStart={(e) => {
            if (e.touches[0]) handleMouseMove(e.touches[0]);
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) handleMouseMove(e.touches[0]);
          }}
        >
          <defs>
            {lines.map((l, idx) => (
              <linearGradient key={l.key} id={`grad-${chartId}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={l.color} stopOpacity="0.16" />
                <stop offset="100%" stopColor={l.color} stopOpacity="0.0" />
              </linearGradient>
            ))}
          </defs>

          {/* Horizontal Gridlines & Y Labels */}
          {yTicks.map((t) => (
            <g key={t.ratio}>
              <line
                x1={PAD.left}
                y1={t.y}
                x2={W - PAD.right}
                y2={t.y}
                stroke="#E2E8F0"
                strokeWidth="1"
                strokeDasharray={t.ratio === 0 ? undefined : '3 3'}
              />
              <text
                x={PAD.left - 8}
                y={t.y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] tabular-nums"
              >
                {formatter(t.val)}
              </text>
            </g>
          ))}

          {/* X Labels */}
          {xTickIndices.map((idx) => {
            const pt = series[idx];
            if (!pt) return null;
            const x = PAD.left + idx * xStep;
            return (
              <text
                key={idx}
                x={x}
                y={H - 6}
                textAnchor={idx === 0 ? 'start' : idx === series.length - 1 ? 'end' : 'middle'}
                className="fill-slate-400 text-[10px] tabular-nums"
              >
                {fmtTick(pt.ts, range)}
              </text>
            );
          })}

          {/* Lines & Areas */}
          {lines.map((l, idx) => {
            const coords = l.values.map((v, i) => [
              PAD.left + i * xStep,
              PAD.top + innerH - (Math.max(0, v) / maxVal) * innerH,
            ]);
            if (coords.length < 2) return null;
            const solid = coords.slice(0, coords.length - 1);
            const tail = coords.slice(-2);
            const solidStr = solid.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
            const fullStr = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
            const areaStr = `${PAD.left},${PAD.top + innerH} ${fullStr} ${PAD.left + innerW},${PAD.top + innerH}`;
            return (
              <g key={l.key}>
                {!isGrouped && <polygon points={areaStr} fill={`url(#grad-${chartId}-${idx})`} />}
                <polyline
                  fill="none"
                  stroke={l.color}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={solidStr}
                />
                <line
                  x1={tail[0][0]}
                  y1={tail[0][1]}
                  x2={tail[1][0]}
                  y2={tail[1][1]}
                  stroke={l.color}
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              </g>
            );
          })}

          {/* Hover Crosshair & Dots */}
          {activePoint && (
            <g>
              <line
                x1={hoverX}
                y1={PAD.top}
                x2={hoverX}
                y2={PAD.top + innerH}
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              {lines.map((l) => {
                const v = l.values[hoverIdx] ?? 0;
                const y = PAD.top + innerH - (Math.max(0, v) / maxVal) * innerH;
                return (
                  <circle
                    key={l.key}
                    cx={hoverX}
                    cy={y}
                    r="4"
                    fill={l.color}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                );
              })}
            </g>
          )}
        </svg>

        {activePoint && (
          <div
            style={
              hoverIdx > series.length / 2
                ? { right: '0.5rem' }
                : { left: `${Math.min(60, Math.max(4, (hoverX / W) * 100))}%` }
            }
            className="pointer-events-none absolute top-2 z-10 min-w-[140px] max-w-[calc(100%-1rem)] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
          >
            <p className="font-semibold text-slate-800">{fmtTooltipTime(activePoint.ts)}</p>
            <div className="mt-1 space-y-0.5">
              {lines.map((l) => (
                <div key={l.key} className="flex items-center justify-between gap-3">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-500">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: l.color }} />
                    <span className="truncate">{l.key}</span>
                  </span>
                  <span className="shrink-0 font-bold text-slate-900 tabular-nums">
                    {formatter(l.values[hoverIdx] ?? 0)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SimpleBarPanel({ title, subtitle, items = [], formatter = fmtCount, empty = 'No data recorded in this period.' }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>}
      </div>
      {!items.length ? (
        <p className="py-8 text-center text-xs text-slate-400">{empty}</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.key} className="min-w-0 space-y-1">
              <div className="flex min-w-0 items-center justify-between gap-3 text-xs">
                <span className="min-w-0 truncate font-medium text-slate-700" title={item.key}>
                  {item.key}
                </span>
                <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                  {formatter(item.value)}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function InfoStatCard({ icon: Icon, label, value, sub, tone = 'slate' }) {
  const toneMap = {
    slate: 'bg-slate-100 text-slate-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <div className="min-w-0 rounded-xl border border-slate-200/90 bg-white p-3.5 sm:p-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${toneMap[tone] || toneMap.slate}`}>
          <Icon className="h-4 w-4" />
        </span>
        <p className="min-w-0 truncate text-xs font-medium text-slate-500">{label}</p>
      </div>
      <p className="mt-2 truncate text-lg font-bold text-slate-900 tabular-nums sm:mt-2.5 sm:text-xl">{value}</p>
      {sub && <p className="mt-0.5 truncate text-[11px] text-slate-400">{sub}</p>}
    </div>
  );
}

export function AdminWebStatsPage() {
  const [activeTab, setActiveTab] = useState('requests');
  const [range, setRange] = useState('24h');
  const [groupBy, setGroupBy] = useState('none');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({ status: '', method: '', device: '', country: '', path: '' });
  const [draftFilter, setDraftFilter] = useState({ field: 'status', value: '' });

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'web-stats', range, groupBy, filters],
    queryFn: () =>
      adminApi.getWebStats({
        range,
        groupBy,
        ...filters,
      }),
    staleTime: activeTab === 'visitors' ? 10_000 : 15_000,
    refetchInterval: autoRefresh ? (activeTab === 'visitors' ? 15_000 : 30_000) : false,
    refetchIntervalInBackground: false,
  });

  const kpis = data?.kpis || {};
  const series = data?.series || [];
  const breakdowns = data?.breakdowns || {};
  const dns = data?.dns || {};
  const rules = data?.rules || [];
  const recentEvents = data?.recentEvents || [];
  const liveVisitors = data?.liveVisitors || { activeNow: 0, active1m: 0, devices: [], countries: [], topPages: [], sessions: [] };
  const groupSeriesKeys = data?.groupSeriesKeys || [];

  const activeFilterEntries = Object.entries(filters).filter(([, v]) => Boolean(v));

  const applyDraftFilter = () => {
    const val = draftFilter.value.trim();
    if (!val) return;
    setFilters((prev) => ({ ...prev, [draftFilter.field]: val }));
    setDraftFilter((prev) => ({ ...prev, value: '' }));
    setFilterOpen(false);
  };

  const removeFilter = (key) => {
    setFilters((prev) => ({ ...prev, [key]: '' }));
  };

  return (
    <div className="min-w-0 space-y-4">
      {/* Cloudflare-style Header Bar: Tabs + Filter + Range + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/90 bg-white p-1 sm:w-auto">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:min-h-0 ${
                  active
                    ? 'border border-slate-200/90 bg-slate-100 text-slate-900 shadow-2xs'
                    : 'border border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {/* Add Filter */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((p) => !p)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-slate-300"
            >
              <Filter className="h-3.5 w-3.5 text-slate-500" />
              <span>Add filter</span>
            </button>

            {filterOpen && (
              <div className="absolute left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl sm:left-auto sm:right-0">
                <p className="text-xs font-bold text-slate-900">Filter traffic</p>
                <div className="mt-2.5 space-y-2.5">
                  <CustomSelect
                    size="sm"
                    value={draftFilter.field}
                    onChange={(val) => setDraftFilter({ field: val, value: '' })}
                    options={[
                      { value: 'status', label: 'Status Class' },
                      { value: 'method', label: 'HTTP Method' },
                      { value: 'device', label: 'Device Type' },
                      { value: 'country', label: 'Country Code (e.g. BD)' },
                      { value: 'path', label: 'Path Contains' },
                    ]}
                  />
                  {draftFilter.field === 'status' ? (
                    <CustomSelect
                      size="sm"
                      value={draftFilter.value}
                      onChange={(val) => setDraftFilter((p) => ({ ...p, value: val }))}
                      placeholder="Select status"
                      options={[
                        { value: '2xx', label: '2xx (OK)' },
                        { value: '3xx', label: '3xx (Redirect / 304)' },
                        { value: '4xx', label: '4xx (Client Error)' },
                        { value: '5xx', label: '5xx (Server Error)' },
                      ]}
                    />
                  ) : draftFilter.field === 'method' ? (
                    <CustomSelect
                      size="sm"
                      value={draftFilter.value}
                      onChange={(val) => setDraftFilter((p) => ({ ...p, value: val }))}
                      placeholder="Select method"
                      options={['GET', 'POST', 'PATCH', 'PUT', 'DELETE'].map((m) => ({
                        value: m,
                        label: m,
                      }))}
                    />
                  ) : draftFilter.field === 'device' ? (
                    <CustomSelect
                      size="sm"
                      value={draftFilter.value}
                      onChange={(val) => setDraftFilter((p) => ({ ...p, value: val }))}
                      placeholder="Select device"
                      options={['Mobile', 'Desktop', 'Tablet', 'MessageSquare'].map((d) => ({
                        value: d,
                        label: d,
                      }))}
                    />
                  ) : (
                    <input
                      type="text"
                      value={draftFilter.value}
                      onChange={(e) => setDraftFilter((p) => ({ ...p, value: e.target.value }))}
                      placeholder={
                        draftFilter.field === 'country' ? 'e.g. BD, US, IN' : 'e.g. /api/v1/products'
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-blue-500"
                    />
                  )}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setFilterOpen(false)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={applyDraftFilter}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Date Range Picker */}
          <div className="min-w-[132px] flex-1 sm:w-[146px] sm:flex-initial">
            <CustomSelect
              size="sm"
              value={range}
              onChange={setRange}
              options={RANGE_OPTIONS}
              className="w-full"
            />
          </div>

          {/* Refresh / Auto-Refresh */}
          <button
            type="button"
            onClick={() => refetch()}
            title="Refresh statistics"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-300"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            title={autoRefresh ? 'Auto-refresh ON (30s)' : 'Auto-refresh OFF'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold ${
              autoRefresh
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
            <span>{autoRefresh ? 'Live' : 'Paused'}</span>
          </button>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeFilterEntries.length > 0 && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {activeFilterEntries.map(([k, v]) => (
            <span
              key={k}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700"
            >
              <span className="capitalize">{k}:</span> {v}
              <button type="button" onClick={() => removeFilter(k)} className="hover:text-blue-900">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={() => setFilters({ status: '', method: '', device: '', country: '', path: '' })}
            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Top 5 KPI Sparkline Cards (always visible like Cloudflare) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
        <KpiSparkCard
          label="Total requests"
          value={isLoading ? '—' : fmtCount(kpis.totalRequests)}
          delta={kpis.requestsDelta}
          sparkValues={series.map((s) => s.requests)}
          sparkId="req"
          active={activeTab === 'requests'}
          onClick={() => setActiveTab('requests')}
        />
        <KpiSparkCard
          label="Total data transfer"
          value={isLoading ? '—' : fmtBytes(kpis.totalBytes)}
          delta={kpis.bytesDelta}
          sparkValues={series.map((s) => s.bytes)}
          sparkId="bytes"
          onClick={() => setActiveTab('requests')}
        />
        <KpiSparkCard
          label="Total visits"
          value={isLoading ? '—' : fmtCount(kpis.totalVisits)}
          delta={kpis.visitsDelta}
          sparkValues={series.map((s) => s.visits)}
          sparkId="visits"
          active={activeTab === 'visitors'}
          onClick={() => setActiveTab('visitors')}
        />
        <KpiSparkCard
          label="Cache hit rate"
          value={isLoading ? '—' : `${(kpis.cacheHitRate || 0).toFixed(2)}%`}
          delta={kpis.cacheHitRateDelta}
          sparkValues={series.map((s) => s.cacheHitRate)}
          sparkId="cache"
          active={activeTab === 'cache'}
          onClick={() => setActiveTab('cache')}
        />
        <KpiSparkCard
          label="5xx error rate"
          value={isLoading ? '—' : `${(kpis.error5xxRate || 0).toFixed(2)}%`}
          delta={kpis.error5xxRateDelta}
          invertDelta
          sparkValues={series.map((s) => s.error5xxRate)}
          sparkId="err5xx"
          color="#3B82F6"
          active={activeTab === 'security'}
          onClick={() => setActiveTab('security')}
          className="col-span-2 lg:col-span-1"
        />
      </div>

      {/* TAB: REQUESTS */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <TimeSeriesChart
              title="Requests over time"
              legendLabel="Requests"
              totalDisplay={fmtCount(kpis.totalRequests)}
              series={series}
              valueKey="requests"
              formatter={fmtCount}
              range={range}
              groupBy={groupBy}
              onGroupByChange={setGroupBy}
              groupSeriesKeys={groupSeriesKeys}
              groupField="groupsReq"
              chartId="requests-main"
            />
            <TimeSeriesChart
              title="Data transfer"
              legendLabel="Data transfer"
              totalDisplay={fmtBytes(kpis.totalBytes)}
              series={series}
              valueKey="bytes"
              formatter={fmtBytes}
              range={range}
              groupBy={groupBy}
              onGroupByChange={setGroupBy}
              groupSeriesKeys={groupSeriesKeys}
              groupField="groupsBytes"
              chartId="bytes-main"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <SimpleBarPanel
              title="Top Requested Paths"
              subtitle="Normalized API & storefront endpoints"
              items={breakdowns.topPaths || []}
              formatter={fmtCount}
            />
            <SimpleBarPanel
              title="Status Code Classes"
              subtitle="Distribution across selected window"
              items={breakdowns.statuses || []}
              formatter={fmtCount}
            />
            <SimpleBarPanel
              title="HTTP Methods"
              subtitle="Request volume by method"
              items={breakdowns.methods || []}
              formatter={fmtCount}
            />
          </div>
        </div>
      )}

      {/* TAB: VISITORS */}
      {activeTab === 'visitors' && (
        <div className="space-y-4">
          {/* Live Visitors Summary Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="min-w-0 rounded-xl border border-emerald-200/90 bg-emerald-50/40 p-3.5 sm:p-4">
              <div className="flex min-w-0 items-center gap-2">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                <p className="min-w-0 truncate text-xs font-semibold text-emerald-800">Live Visitors (5m)</p>
              </div>
              <p className="mt-2 truncate text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
                {fmtCount(liveVisitors.activeNow)}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">Active on storefront right now</p>
            </div>
            <InfoStatCard
              icon={Activity}
              label="Active Last 1 Min"
              value={fmtCount(liveVisitors.active1m)}
              sub="Real-time pulse"
              tone="blue"
            />
            <InfoStatCard
              icon={Globe}
              label="Live Countries"
              value={String((liveVisitors.countries || []).length)}
              sub={
                (liveVisitors.countries || []).length > 0
                  ? liveVisitors.countries.slice(0, 3).map((c) => c.key).join(', ')
                  : 'Waiting for traffic'
              }
              tone="slate"
            />
            <InfoStatCard
              icon={Zap}
              label="Top Live Device"
              value={liveVisitors.devices?.[0]?.key || '—'}
              sub={
                liveVisitors.devices?.[0]
                  ? `${liveVisitors.devices[0].value} active visitor(s)`
                  : 'No live visitors'
              }
              tone="emerald"
            />
          </div>

          <TimeSeriesChart
            title="Visits over time"
            legendLabel="Unique Visits (hourly dedup)"
            totalDisplay={fmtCount(kpis.totalVisits)}
            series={series}
            valueKey="visits"
            formatter={fmtCount}
            range={range}
            color="#10B981"
            chartId="visits-main"
          />

          {/* Live Active Pages & Visitor Feed */}
          <div className="grid gap-4 lg:grid-cols-3">
            <SimpleBarPanel
              title="Currently Viewing"
              subtitle="Live pages being browsed right now"
              items={liveVisitors.topPages || []}
              empty="No active storefront visitors right now."
            />
            <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">Live Visitor Sessions</h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Anonymized active shoppers within the last 5 minutes (updates every 15s)
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {liveVisitors.activeNow || 0} online
                </span>
              </div>
              {/* Mobile Card View */}
              <div className="divide-y divide-slate-100 md:hidden">
                {(liveVisitors.sessions || []).length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-slate-400">
                    No live visitors in the last 5 minutes.
                  </p>
                ) : (
                  liveVisitors.sessions.map((v) => (
                    <div key={v.id} className="space-y-1.5 p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate font-mono text-[11px] font-semibold text-slate-800">
                          {v.country} · {v.id}
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-emerald-700 tabular-nums">
                          {fmtAgo(v.secondsAgo)}
                        </span>
                      </div>
                      <p className="break-all font-mono text-[11px] text-slate-700">{v.currentPath}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="truncate">
                          {v.device} · {v.browser} · {v.referrer || 'Direct'}
                        </span>
                        <span className="shrink-0 font-semibold text-slate-800 tabular-nums">
                          {v.hits} hits
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Visitor</th>
                      <th className="px-4 py-2.5">Current Page</th>
                      <th className="px-4 py-2.5">Country</th>
                      <th className="px-4 py-2.5">Device</th>
                      <th className="px-4 py-2.5">Source</th>
                      <th className="px-4 py-2.5 text-right">Hits</th>
                      <th className="px-4 py-2.5 text-right">Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(liveVisitors.sessions || []).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                          No live visitors in the last 5 minutes.
                        </td>
                      </tr>
                    ) : (
                      liveVisitors.sessions.map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-4 py-2 font-mono text-[11px] font-semibold text-slate-800">
                            {v.id}
                          </td>
                          <td className="max-w-[200px] truncate px-4 py-2 font-mono text-[11px] text-slate-700" title={v.currentPath}>
                            {v.currentPath}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-slate-600">{v.country}</td>
                          <td className="whitespace-nowrap px-4 py-2 text-slate-600">
                            {v.device} · {v.browser}
                          </td>
                          <td className="max-w-[120px] truncate px-4 py-2 text-slate-500">
                            {v.referrer || 'Direct'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-right font-semibold tabular-nums text-slate-800">
                            {v.hits}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-emerald-700">
                            {fmtAgo(v.secondsAgo)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SimpleBarPanel
              title="Countries"
              subtitle="From CF-IPCountry header"
              items={breakdowns.countries || []}
            />
            <SimpleBarPanel
              title="Devices"
              subtitle="Parsed from User-Agent"
              items={breakdowns.devices || []}
            />
            <SimpleBarPanel
              title="Browsers"
              subtitle="Client browser share"
              items={breakdowns.browsers || []}
            />
            <SimpleBarPanel
              title="Top Referrers"
              subtitle="External referring domains"
              items={breakdowns.referrers || []}
            />
          </div>
        </div>
      )}

      {/* TAB: PERFORMANCE */}
      {activeTab === 'performance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <InfoStatCard
              icon={Zap}
              label="Avg Response Time"
              value={`${kpis.avgLatencyMs || 0} ms`}
              sub="Average page & API response"
              tone="blue"
            />
            <InfoStatCard
              icon={Activity}
              label="Max Response Time"
              value={`${kpis.maxLatencyMs || 0} ms`}
              sub="Peak single request"
              tone="amber"
            />
            <InfoStatCard
              icon={RefreshCw}
              label="Slow Requests (>500ms)"
              value={fmtCount(kpis.slowRequests)}
              sub="Requests exceeding 500ms"
              tone={kpis.slowRequests > 0 ? 'rose' : 'emerald'}
            />
          </div>

          <TimeSeriesChart
            title="Average Origin Latency (ms)"
            legendLabel="Avg Latency"
            totalDisplay={`${kpis.avgLatencyMs || 0} ms`}
            series={series}
            valueKey="avgLatencyMs"
            formatter={(v) => `${Math.round(v)} ms`}
            range={range}
            color="#6366F1"
            chartId="latency-main"
          />

          <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
            <div className="border-b border-slate-100 px-4 py-3.5 sm:px-5">
              <h3 className="text-sm font-semibold text-slate-900">Slowest Endpoints</h3>
            </div>
            {/* Mobile Card View */}
            <div className="divide-y divide-slate-100 md:hidden">
              {(breakdowns.slowestPaths || []).length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-slate-400">
                  No endpoint latency data yet.
                </p>
              ) : (
                breakdowns.slowestPaths.map((row) => (
                  <div key={row.path} className="space-y-1.5 p-3.5 text-xs">
                    <p className="break-all font-mono text-[11px] font-medium text-slate-800">{row.path}</p>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-500 tabular-nums">{row.hits} requests</span>
                      <span
                        className={`font-semibold tabular-nums ${
                          row.avgMs >= 500
                            ? 'text-rose-600'
                            : row.avgMs >= 150
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                        }`}
                      >
                        Avg {row.avgMs} ms
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Endpoint</th>
                    <th className="px-5 py-2.5 text-right">Requests</th>
                    <th className="px-5 py-2.5 text-right">Avg Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(breakdowns.slowestPaths || []).length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-5 py-8 text-center text-slate-400">
                        No endpoint latency data yet.
                      </td>
                    </tr>
                  ) : (
                    breakdowns.slowestPaths.map((row) => (
                      <tr key={row.path} className="hover:bg-slate-50/70">
                        <td className="max-w-[200px] truncate px-5 py-2.5 font-mono text-[11px] text-slate-800" title={row.path}>{row.path}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums text-slate-600">{row.hits}</td>
                        <td className="px-5 py-2.5 text-right font-semibold tabular-nums">
                          <span
                            className={
                              row.avgMs >= 500
                                ? 'text-rose-600'
                                : row.avgMs >= 150
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                            }
                          >
                            {row.avgMs} ms
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SECURITY */}
      {activeTab === 'security' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <InfoStatCard icon={Shield} label="Rate Limited (429)" value={fmtCount(kpis.status429)} sub="Blocked by API limiter" tone={kpis.status429 > 0 ? 'rose' : 'emerald'} />
            <InfoStatCard icon={Shield} label="Unauthorized (401)" value={fmtCount(kpis.status401)} sub="Missing/expired token" tone="amber" />
            <InfoStatCard icon={Shield} label="Forbidden (403)" value={fmtCount(kpis.status403)} sub="RBAC denied" tone="amber" />
            <InfoStatCard icon={Shield} label="Not Found (404)" value={fmtCount(kpis.status404)} sub="Broken/MessageSquare probe paths" tone="slate" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <TimeSeriesChart
              title="4xx Errors over time"
              legendLabel="4xx Errors"
              totalDisplay={fmtCount(kpis.status4xx)}
              series={series}
              valueKey="status4xx"
              formatter={fmtCount}
              range={range}
              color="#F59E0B"
              chartId="err4xx-main"
            />
            <SimpleBarPanel
              title="Top Error Paths"
              subtitle="Status code + endpoint path"
              items={breakdowns.errorPaths || []}
            />
          </div>

          <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
            <div className="border-b border-slate-100 px-4 py-3.5 sm:px-5">
              <h3 className="text-sm font-semibold text-slate-900">Recent 4xx / 5xx &amp; Slow Requests</h3>
            </div>
            {/* Mobile Card View */}
            <div className="divide-y divide-slate-100 md:hidden">
              {recentEvents.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-slate-400">
                  No errors or slow requests recorded recently.
                </p>
              ) : (
                recentEvents.map((ev, idx) => (
                  <div key={`${ev.ts}-${idx}`} className="space-y-1.5 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            ev.statusCode >= 500
                              ? 'bg-rose-50 text-rose-700'
                              : ev.statusCode >= 400
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {ev.statusCode}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-600">{ev.method}</span>
                      </div>
                      <span className="font-semibold text-slate-700 tabular-nums">{ev.durationMs} ms</span>
                    </div>
                    <p className="break-all font-mono text-[11px] text-slate-800">{ev.path}</p>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>
                        {ev.country} {ev.cfPop !== '-' ? `· ${ev.cfPop}` : ''}
                      </span>
                      <span className="tabular-nums">{new Date(ev.ts).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Time</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Method</th>
                    <th className="px-4 py-2.5">Path</th>
                    <th className="px-4 py-2.5 text-right">Latency</th>
                    <th className="px-4 py-2.5">Country / PoP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentEvents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                        No errors or slow requests recorded recently.
                      </td>
                    </tr>
                  ) : (
                    recentEvents.map((ev, idx) => (
                      <tr key={`${ev.ts}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-2 text-slate-500 tabular-nums">
                          {new Date(ev.ts).toLocaleTimeString()}
                        </td>
                        <td className="px-4 py-2">
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              ev.statusCode >= 500
                                ? 'bg-rose-50 text-rose-700'
                                : ev.statusCode >= 400
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {ev.statusCode}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 font-mono text-[11px] text-slate-600">{ev.method}</td>
                        <td className="max-w-[200px] truncate px-4 py-2 font-mono text-[11px] text-slate-800" title={ev.path}>{ev.path}</td>
                        <td className="px-4 py-2 text-right tabular-nums text-slate-700">{ev.durationMs} ms</td>
                        <td className="px-4 py-2 text-slate-500">
                          {ev.country} {ev.cfPop !== '-' ? `· ${ev.cfPop}` : ''}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: CACHE */}
      {activeTab === 'cache' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <InfoStatCard
              icon={Zap}
              label="Cache Hit Rate"
              value={`${(kpis.cacheHitRate || 0).toFixed(2)}%`}
              sub="Served directly from cache"
              tone="emerald"
            />
            <InfoStatCard
              icon={Activity}
              label="Cache Hits"
              value={fmtCount(kpis.cacheHits)}
              sub="Fast cached responses"
              tone="blue"
            />
            <InfoStatCard
              icon={RefreshCw}
              label="Cache Misses"
              value={fmtCount(kpis.cacheMisses)}
              sub="Freshly computed responses"
              tone="slate"
            />
          </div>

          <TimeSeriesChart
            title="Cache Hit Rate over time (%)"
            legendLabel="Cache Hit Rate"
            totalDisplay={`${(kpis.cacheHitRate || 0).toFixed(2)}%`}
            series={series}
            valueKey="cacheHitRate"
            formatter={(v) => `${Number(v).toFixed(0)}%`}
            range={range}
            color="#10B981"
            chartId="cache-main"
          />
        </div>
      )}

      {/* TAB: EDGE & DNS */}
      {activeTab === 'dns' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <InfoStatCard
              icon={Globe}
              label="Edge Delivery"
              value={dns.edgeActive ? 'CDN Active' : 'Standard'}
              sub="Global edge caching & routing"
              tone={dns.edgeActive ? 'emerald' : 'slate'}
            />
            <InfoStatCard
              icon={Activity}
              label="Active Edge PoPs"
              value={String((dns.pops || []).length)}
              sub="Distinct edge locations seen"
              tone="blue"
            />
            <InfoStatCard
              icon={Globe}
              label="Countries Reached"
              value={String((dns.countries || []).length)}
              sub="Visitor regions in window"
              tone="slate"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <SimpleBarPanel
              title="Edge PoPs"
              subtitle="Data center codes serving requests (e.g. DAC, BOM, SIN)"
              items={dns.pops || []}
            />
            <SimpleBarPanel
              title="Traffic by Country"
              subtitle="Visitor country distribution"
              items={dns.countries || []}
            />
          </div>
        </div>
      )}

      {/* TAB: RULES */}
      {activeTab === 'rules' && (
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
          <div className="border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <h3 className="text-sm font-semibold text-slate-900">Active Caching, Rate-Limit &amp; Security Rules</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">Policy summary protecting this storefront</p>
          </div>
          {/* Mobile Card View */}
          <div className="divide-y divide-slate-100 md:hidden">
            {rules.map((r) => (
              <div key={r.name} className="space-y-1.5 p-3.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-semibold text-slate-900">{r.name}</p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {r.status}
                  </span>
                </div>
                <p className="break-all font-mono text-[11px] text-slate-500">{r.scope}</p>
                <p className="text-[11px] text-slate-700">{r.action}</p>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Rule</th>
                  <th className="px-5 py-2.5">Scope</th>
                  <th className="px-5 py-2.5">Action / Policy</th>
                  <th className="px-5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((r) => (
                  <tr key={r.name} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-900">{r.name}</td>
                    <td className="px-5 py-3 font-mono text-[11px] text-slate-600">{r.scope}</td>
                    <td className="px-5 py-3 text-slate-700">{r.action}</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
