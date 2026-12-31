import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Download,
  Banknote,
  ShoppingBag,
  ShoppingCart,
  Receipt,
  UsersRound,
  Info,
  Ticket,
} from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { GeoDeviceAnalyticsSection } from './components/GeoDeviceAnalyticsSection';
import { computePresetRange, DateTimeRangePicker } from './components/DateTimeRangePicker';
import { RevenueChart } from '../../components/admin/RevenueChart';
import { OrderDonutChart } from '../../components/admin/OrderDonutChart';
import {
  BarList,
  Card,
  DeltaBadge,
  HourlyBars,
} from '../../components/admin/AnalyticsWidgets';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { getPolicy, hasPermission } from '../../utils/permissions';

const METHOD_LABEL = { COD: 'Cash on Delivery', SSLCOMMERZ: 'Online (SSLCommerz)' };

const STAT_THEMES = {
  emerald: {
    badge: 'bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 shadow-[0_10px_26px_-6px_rgba(16,185,129,0.55)]',
    glow: 'bg-emerald-400/25',
    dot: 'bg-gradient-to-br from-emerald-400 to-teal-600',
  },
  indigo: {
    badge: 'bg-gradient-to-br from-indigo-400 via-indigo-500 to-blue-600 shadow-[0_10px_26px_-6px_rgba(99,102,241,0.55)]',
    glow: 'bg-indigo-400/25',
    dot: 'bg-gradient-to-br from-indigo-400 to-blue-600',
  },
  amber: {
    badge: 'bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 shadow-[0_10px_26px_-6px_rgba(245,158,11,0.55)]',
    glow: 'bg-amber-400/25',
    dot: 'bg-gradient-to-br from-amber-400 to-orange-500',
  },
  violet: {
    badge: 'bg-gradient-to-br from-violet-400 via-purple-500 to-fuchsia-600 shadow-[0_10px_26px_-6px_rgba(139,92,246,0.55)]',
    glow: 'bg-fuchsia-400/25',
    dot: 'bg-gradient-to-br from-violet-400 to-fuchsia-600',
  },
};

function Stat({ icon: Icon, label, value, sub, delta, invert, tone = 'indigo' }) {
  const th = STAT_THEMES[tone] || STAT_THEMES.indigo;
  return (
    <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      {/* Soft ambient corner color aura */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-8 -right-8 hidden h-28 w-28 rounded-full blur-2xl opacity-65 transition-opacity duration-300 group-hover:opacity-95 sm:block ${th.glow}`}
      />
      {/* Multi-color glossy tilted corner emblem (~75-80% visible, softly cropped at corner) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-2 -right-2 flex h-10 w-10 -rotate-12 items-start justify-start rounded-[12px] border border-white/40 p-2 ring-1 ring-white/20 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:-rotate-6 group-hover:scale-105 sm:-bottom-3.5 sm:-right-3.5 sm:h-[82px] sm:w-[82px] sm:rounded-[22px] sm:p-4 ${th.badge}`}
      >
        <Icon className="h-4 w-4 text-white drop-shadow-xs sm:h-9 sm:w-9" strokeWidth={1.9} />
      </span>
      <div className="relative z-10 min-w-0 pr-5 sm:pr-12">
        <span className="inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-slate-500">
          <span className={`h-2 w-2 shrink-0 rounded-full ${th.dot}`} aria-hidden="true" />
          <span className="truncate">{label}</span>
        </span>
        <p className="mt-2 truncate text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">{value}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
          {delta !== undefined && <DeltaBadge value={delta} invert={invert} />}
          <span>{sub}</span>
        </div>
      </div>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canExport = hasPermission(currentUser, 'analytics.export');
  const canViewRevenue = hasPermission(currentUser, 'dashboard.revenue_kpi');
  const canViewProfit =
    hasPermission(currentUser, 'dashboard.profit_kpi') &&
    !getPolicy(currentUser, 'masking.hideProductCostAndProfit', false);
  const canViewGeoDevice = hasPermission(currentUser, 'analytics.geo_device');

  const [dateRange, setDateRange] = useState(() => computePresetRange('30d'));
  const [activeDay, setActiveDay] = useState(null);
  const dateFrom = dateRange.from;
  const dateTo = dateRange.to;

  const toIsoBound = (val, isEnd) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    if (isEnd && String(val).length === 16) d.setSeconds(59, 999);
    return d.toISOString();
  };

  const fromIso = toIsoBound(dateFrom, false);
  const toIso = toIsoBound(dateTo, true);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'analytics', fromIso, toIso],
    queryFn: () => adminApi.getAnalytics({ dateFrom: fromIso, dateTo: toIso }),
  });

  const period = data?.period || { change: {} };
  const profit = data?.profit || {};
  const customers = data?.customers || {};
  const abandoned = data?.abandonedCarts || { carts: 0, value: 0, within24h: 0 };
  const revenueSeries = data?.revenueSeries || [];
  const statusBreakdown = data?.statusBreakdown || {};
  const funnel = data?.funnel || [];
  const paymentMix = data?.paymentMix || [];
  const categoryRevenue = data?.categoryRevenue || [];
  const topCities = data?.topCities || [];
  const topProducts = data?.topProductsInRange || [];
  const coupons = data?.coupons || [];
  const weekday = data?.weekday || [];
  const fmtShort = (val) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };
  const rangeText = `${fmtShort(dateFrom) || 'Start'} – ${fmtShort(dateTo) || 'Now'}`;

  const paymentTotal = paymentMix.reduce((a, b) => a + b.revenue, 0);
  const maxWeekday = Math.max(...weekday.map((d) => d.revenue), 1);

  const exportReport = () => {
    if (!canExport) return;
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['Report', `Sales report - ${rangeText}`],
      [],
      ['Summary'],
      ...(canViewRevenue ? [['Revenue (BDT)', period.revenue]] : []),
      ['Orders', period.orders],
      ...(canViewRevenue ? [['Average order value', period.aov]] : []),
      ['Units sold', period.units],
      ['Discounts given', period.discount],
      ...(canViewProfit
        ? [
            ['COGS', profit.cogs],
            ['Gateway fees (est.)', profit.gatewayFees],
            ['Courier cost (est.)', profit.courierCost],
            ['Net profit (est.)', profit.netProfit],
          ]
        : []),
      [],
      ...(canViewRevenue
        ? [
            ['Date', 'Revenue (BDT)', 'Orders'],
            ...revenueSeries.map((r) => [r.date, r.revenue, r.orders]),
            [],
          ]
        : []),
      [
        'Top products',
        'Units',
        ...(canViewRevenue ? ['Revenue'] : []),
        ...(canViewProfit ? ['Gross profit'] : []),
      ],
      ...topProducts.map((p) => [
        p.title,
        p.units,
        ...(canViewRevenue ? [p.revenue] : []),
        ...(canViewProfit ? [p.profit] : []),
      ]),
      ...(canViewRevenue
        ? [
            [],
            ['Category', 'Revenue', 'Share %'],
            ...categoryRevenue.map((c) => [c.name, c.revenue, c.share]),
          ]
        : []),
    ];
    const csv = '\uFEFF' + lines.map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${String(dateFrom || 'custom').slice(0, 10)}-to-${String(dateTo || 'now').slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const costRows = [
    { label: `Product cost (COGS)`, value: profit.cogs },
    { label: 'Payment gateway fees (est.)', value: profit.gatewayFees },
    { label: 'Courier & fulfillment (est.)', value: profit.courierCost },
  ];

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Analytics &amp; Reports</h1>
          <p className="text-xs text-slate-500">
            Revenue, profitability, customers and operations · {rangeText}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <DateTimeRangePicker
            dateFrom={dateFrom}
            dateTo={dateTo}
            onChange={(nextFrom, nextTo) => {
              if (!nextFrom && !nextTo) {
                setDateRange(computePresetRange('30d'));
              } else {
                setDateRange({ from: nextFrom || '', to: nextTo || '' });
              }
            }}
          />
          {canExport && (
            <button
              type="button"
              onClick={exportReport}
              className="inline-flex h-10 min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:h-8"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
          )}
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {canViewRevenue && (
          <Stat tone="emerald" icon={Banknote} label="Revenue" value={formatPrice(period.revenue || 0)} delta={period.change?.revenue} sub="vs previous period" />
        )}
        <Stat tone="indigo" icon={ShoppingBag} label="Orders" value={period.orders || 0} delta={period.change?.orders} sub={`${period.units || 0} units sold`} />
        {canViewRevenue && (
          <Stat tone="amber" icon={Receipt} label="Avg. Order Value" value={formatPrice(period.aov || 0)} delta={period.change?.aov} sub="per completed order" />
        )}
        <Stat tone="violet" icon={UsersRound} label="Repeat Customers" value={`${customers.repeatRate ?? 0}%`} sub={canViewRevenue ? `LTV ${formatPrice(customers.lifetimeValue || 0)}` : 'repeat buyers'} />
      </div>

      {/* Sales chart + status */}
      <div className="grid gap-6 lg:grid-cols-12">
        {canViewRevenue && (
          <Card title="Sales Over Time" subtitle={rangeText} className="lg:col-span-8">
            <RevenueChart data={revenueSeries} />
          </Card>
        )}
        <Card title="Order Status Mix" subtitle="All time" className={canViewRevenue ? 'lg:col-span-4' : 'lg:col-span-12'}>
          <OrderDonutChart statusBreakdown={statusBreakdown} />
        </Card>
      </div>

      {/* Profitability + abandoned carts */}
      <div className="grid gap-6 lg:grid-cols-12">
        {canViewProfit && (
          <Card
            className="lg:col-span-7"
            title="Profitability & Cost Breakdown"
            subtitle="Gross revenue minus product cost, fees and delivery"
            action={
              <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 tabular-nums">
                {profit.marginPct ?? 0}% margin
              </span>
            }
          >
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2 font-semibold text-slate-900">
                <span className="min-w-0">Gross revenue</span>
                <span className="shrink-0 tabular-nums">{formatPrice(profit.grossRevenue || 0)}</span>
              </div>
              {costRows.map((r) => (
                <div key={r.label} className="flex justify-between gap-2 text-slate-500">
                  <span className="min-w-0">{r.label}</span>
                  <span className="shrink-0 tabular-nums">-{formatPrice(r.value || 0)}</span>
                </div>
              ))}
              <div className="flex justify-between gap-2 border-t border-slate-200 pt-2.5 text-sm font-bold text-emerald-700">
                <span className="min-w-0">Estimated net profit</span>
                <span className="shrink-0 tabular-nums">{formatPrice(profit.netProfit || 0)}</span>
              </div>
            </div>
            <div className="mt-4 flex gap-2 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <p>
                COGS comes from each product&apos;s cost price ({profit.cogsCoveragePct ?? 0}% of sold items have one
                set). Gateway fee assumes {((profit.assumptions?.gatewayFeeRate || 0) * 100).toFixed(1)}% on online
                payments; courier cost assumes {formatPrice(profit.assumptions?.courierCostPerOrder || 0)} per order.
                Ad spend is not tracked yet.
              </p>
            </div>
          </Card>
        )}

        <Card className={canViewProfit ? 'lg:col-span-5' : 'lg:col-span-12'} title="Abandoned Carts" subtitle="Carts with items, idle for over 1 hour">
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-xl bg-slate-50 p-3.5 sm:p-4">
              <p className="text-[11px] text-slate-500">Carts</p>
              <p className="mt-1 truncate text-lg font-bold text-slate-900 tabular-nums sm:text-2xl">{abandoned.carts}</p>
              <p className="text-[11px] text-slate-400">{abandoned.within24h} in last 24h</p>
            </div>
            <div className="min-w-0 rounded-xl bg-slate-50 p-3.5 sm:p-4">
              <p className="text-[11px] text-slate-500">Recoverable value</p>
              <p className="mt-1 truncate text-lg font-bold text-slate-900 tabular-nums sm:text-2xl">{formatPrice(abandoned.value)}</p>
              <p className="text-[11px] text-slate-400">at current prices</p>
            </div>
          </div>
          <Link
            to="/admin/marketing"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> Set up recovery campaign
          </Link>
        </Card>
      </div>

      {/* Funnel & Category */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card title="Fulfillment Funnel" subtitle="How orders placed in this period progressed" className="lg:col-span-6">
          <div className="space-y-3.5">
            {funnel.map((step) => (
              <div key={step.stage} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{step.stage}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {step.count.toLocaleString()} <span className="text-slate-400">({step.pct}%)</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500 transition-all duration-700"
                    style={{ width: `${step.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-emerald-50 p-3">
              <p className="text-emerald-700/80">Delivery rate</p>
              <p className="text-lg font-bold text-emerald-700 tabular-nums">{period.deliveryRate ?? 0}%</p>
            </div>
            <div className="rounded-xl bg-rose-50 p-3">
              <p className="text-rose-700/80">Cancellation rate</p>
              <p className="text-lg font-bold text-rose-700 tabular-nums">{period.cancelRate ?? 0}%</p>
            </div>
          </div>
        </Card>

        {canViewRevenue && (
          <Card title="Revenue by Category" subtitle="Share of gross sales" className="lg:col-span-6">
            <BarList
              items={categoryRevenue.map((c) => ({
                label: c.name,
                value: c.revenue,
                display: formatPrice(c.revenue),
                sub: `${c.share}%`,
              }))}
            />
          </Card>
        )}
      </div>

      {/* Time patterns */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card title="Orders by Hour" subtitle="Bangladesh time (UTC+6)" className={canViewRevenue ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <HourlyBars data={data?.hourly || []} />
        </Card>
        {canViewRevenue && (
          <Card title="Revenue by Weekday" subtitle={rangeText} className="lg:col-span-5">
            <div className="flex h-36 items-end gap-2">
              {weekday.map((d, idx) => {
                const isSelected = activeDay?.day === d.day;
                const edgePos =
                  idx === 0
                    ? 'left-0'
                    : idx === weekday.length - 1
                      ? 'right-0'
                      : 'left-1/2 -translate-x-1/2';
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setActiveDay((prev) => (prev?.day === d.day ? null : d))}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5 text-left focus:outline-none"
                  >
                    <div
                      className={`w-full rounded-t-md bg-gradient-to-t from-indigo-600 to-violet-400 transition ${
                        isSelected ? 'ring-2 ring-indigo-500 ring-offset-1' : ''
                      }`}
                      style={{
                        height: `${d.revenue ? Math.max(6, (d.revenue / maxWeekday) * 100) : 3}%`,
                        opacity: d.revenue ? 1 : 0.18,
                      }}
                    />
                    <span className={`text-[10px] font-medium ${isSelected ? 'font-bold text-indigo-700' : 'text-slate-500'}`}>
                      {d.day}
                    </span>
                    <span
                      className={`pointer-events-none absolute -top-6 z-10 hidden whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white group-hover:block ${edgePos}`}
                    >
                      {formatPrice(d.revenue)} · {d.orders}
                    </span>
                  </button>
                );
              })}
            </div>
            {activeDay && (
              <p className="mt-2.5 text-[11px] font-medium text-slate-600">
                <strong className="text-slate-900">{activeDay.day}</strong>: {formatPrice(activeDay.revenue)} · {activeDay.orders} orders
              </p>
            )}
          </Card>
        )}
      </div>

      {/* Payment / cities / customers */}
      <div className="grid gap-6 lg:grid-cols-3">
        {canViewRevenue && (
          <Card title="Payment Methods" subtitle="Revenue split">
            <BarList
              items={paymentMix.map((p) => ({
                label: METHOD_LABEL[p.method] || p.method,
                value: p.revenue,
                display: formatPrice(p.revenue),
                sub: paymentTotal ? `${Math.round((p.revenue / paymentTotal) * 100)}%` : '',
              }))}
            />
          </Card>
        )}
        {canViewRevenue && (
          <Card title="Top Cities" subtitle="By revenue">
            <BarList
              items={topCities.map((c) => ({
                label: c.city,
                value: c.revenue,
                display: formatPrice(c.revenue),
                sub: `${c.orders} orders`,
              }))}
            />
          </Card>
        )}
        <Card title="Customers" subtitle="Lifetime behaviour">
          <div className="space-y-2.5 text-xs">
            {[
              ['New customers (period)', customers.newCustomers ?? 0],
              ['Customers who ordered', customers.buyers ?? 0],
              ['Repeat customers', customers.repeatBuyers ?? 0],
              ['Repeat rate', `${customers.repeatRate ?? 0}%`],
              ...(canViewRevenue
                ? [['Lifetime value (avg.)', formatPrice(customers.lifetimeValue || 0)]]
                : []),
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                <span className="text-slate-500">{label}</span>
                <span className="font-bold text-slate-900 tabular-nums">{value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Top products + coupons */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs lg:col-span-8">
          <div className="border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
            <h2 className="text-sm font-bold text-slate-900">Top Products</h2>
            <p className="text-[11px] text-slate-400">
              {canViewProfit
                ? `Revenue and gross profit · ${rangeText}`
                : canViewRevenue
                  ? `Units and revenue · ${rangeText}`
                  : `Units sold · ${rangeText}`}
            </p>
          </div>
          {/* Mobile card view */}
          <div className="divide-y divide-slate-100 md:hidden">
            {topProducts.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No sales in this period.</div>
            ) : (
              topProducts.map((p, i) => (
                <div key={p.productId || i} className="space-y-1.5 p-4 text-xs">
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>Units: <strong className="tabular-nums text-slate-800">{p.units}</strong></span>
                    {canViewRevenue && (
                      <span>Rev: <strong className="tabular-nums text-slate-800">{formatPrice(p.revenue)}</strong></span>
                    )}
                    {canViewProfit && (
                      <span>Profit: <strong className="tabular-nums text-emerald-700">{formatPrice(p.profit)}</strong></span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 sm:px-6">Product</th>
                  <th className="px-3 py-3 text-right">Units</th>
                  {canViewRevenue && <th className="px-3 py-3 text-right">Revenue</th>}
                  {canViewProfit && <th className="px-5 py-3 text-right sm:px-6">Gross profit</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topProducts.length === 0 && (
                  <tr>
                    <td colSpan={2 + (canViewRevenue ? 1 : 0) + (canViewProfit ? 1 : 0)} className="py-10 text-center text-slate-400">
                      No sales in this period.
                    </td>
                  </tr>
                )}
                {topProducts.map((p, i) => (
                  <tr key={p.productId || i} className="hover:bg-slate-50/80">
                    <td className="max-w-[260px] truncate px-5 py-3 font-semibold text-slate-900 sm:px-6">{p.title}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{p.units}</td>
                    {canViewRevenue && (
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatPrice(p.revenue)}</td>
                    )}
                    {canViewProfit && (
                      <td className="px-5 py-3 text-right font-semibold text-emerald-700 tabular-nums sm:px-6">
                        {formatPrice(p.profit)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Card title="Coupon Performance" subtitle={rangeText} className="lg:col-span-4">
          {coupons.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No coupons were used in this period.</p>
          ) : (
            <div className="space-y-2.5">
              {coupons.map((c) => (
                <div key={c.code} className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Ticket className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-bold text-slate-900">{c.code}</p>
                      <p className="text-[10px] text-slate-400">{c.uses} uses</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-rose-600 tabular-nums">-{formatPrice(c.discount)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* District, Device & Stock Reports */}
      {canViewGeoDevice && <GeoDeviceAnalyticsSection dateFrom={fromIso} dateTo={toIso} />}
    </div>
  );
}
