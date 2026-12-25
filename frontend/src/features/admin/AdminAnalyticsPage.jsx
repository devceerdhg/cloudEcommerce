import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Download,
  TrendingUp,
  Layers,
  ShoppingCart,
  Repeat,
  Info,
  Ticket,
  Percent,
} from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { GeoDeviceAnalyticsSection } from './components/GeoDeviceAnalyticsSection';
import { DateTimeRangePicker } from './components/DateTimeRangePicker';
import { RevenueChart } from '../../components/admin/RevenueChart';
import { OrderDonutChart } from '../../components/admin/OrderDonutChart';
import {
  BarList,
  Card,
  DeltaBadge,
  HourlyBars,
  RangeTabs,
} from '../../components/admin/AnalyticsWidgets';
import { RANGE_LABEL } from '../../components/admin/analyticsConstants';
import { formatPrice } from '../../utils/formatPrice';

const METHOD_LABEL = { COD: 'Cash on Delivery', SSLCOMMERZ: 'Online (SSLCommerz)' };

function Stat({ icon: Icon, label, value, sub, delta, invert }) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 truncate text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">{value}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
        {delta !== undefined && <DeltaBadge value={delta} invert={invert} />}
        <span>{sub}</span>
      </div>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const toIsoBound = (val, isEnd) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    if (isEnd && String(val).length === 16) d.setSeconds(59, 999);
    return d.toISOString();
  };

  const fromIso = toIsoBound(dateFrom, false);
  const toIso = toIsoBound(dateTo, true);
  const hasCustomRange = Boolean(fromIso || toIso);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'analytics', range, fromIso, toIso],
    queryFn: () =>
      adminApi.getAnalytics(
        hasCustomRange ? { range, dateFrom: fromIso, dateTo: toIso } : range
      ),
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
  const rangeText = hasCustomRange
    ? `${fmtShort(dateFrom) || 'Start'} – ${fmtShort(dateTo) || 'Now'}`
    : RANGE_LABEL[range];

  const paymentTotal = paymentMix.reduce((a, b) => a + b.revenue, 0);
  const maxWeekday = Math.max(...weekday.map((d) => d.revenue), 1);

  const exportReport = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['Report', `Sales report - ${rangeText}`],
      [],
      ['Summary'],
      ['Revenue (BDT)', period.revenue],
      ['Orders', period.orders],
      ['Average order value', period.aov],
      ['Units sold', period.units],
      ['Discounts given', period.discount],
      ['COGS', profit.cogs],
      ['Gateway fees (est.)', profit.gatewayFees],
      ['Courier cost (est.)', profit.courierCost],
      ['Net profit (est.)', profit.netProfit],
      [],
      ['Date', 'Revenue (BDT)', 'Orders'],
      ...revenueSeries.map((r) => [r.date, r.revenue, r.orders]),
      [],
      ['Top products', 'Units', 'Revenue', 'Gross profit'],
      ...topProducts.map((p) => [p.title, p.units, p.revenue, p.profit]),
      [],
      ['Category', 'Revenue', 'Share %'],
      ...categoryRevenue.map((c) => [c.name, c.revenue, c.share]),
    ];
    const csv = '\uFEFF' + lines.map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${range}.csv`;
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analytics &amp; Reports</h1>
          <p className="text-xs text-slate-500">
            Revenue, profitability, customers and operations · {rangeText}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RangeTabs
            value={hasCustomRange ? '' : range}
            onChange={(next) => {
              setRange(next);
              setDateFrom('');
              setDateTo('');
            }}
          >
            <DateTimeRangePicker
              embedded
              dateFrom={dateFrom}
              dateTo={dateTo}
              onChange={({ dateFrom: nextFrom, dateTo: nextTo }) => {
                setDateFrom(nextFrom || '');
                setDateTo(nextTo || '');
              }}
            />
          </RangeTabs>
          <button
            type="button"
            onClick={exportReport}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={TrendingUp} label="Revenue" value={formatPrice(period.revenue || 0)} delta={period.change?.revenue} sub="vs previous period" />
        <Stat icon={Layers} label="Orders" value={period.orders || 0} delta={period.change?.orders} sub={`${period.units || 0} units sold`} />
        <Stat icon={Percent} label="Avg. Order Value" value={formatPrice(period.aov || 0)} delta={period.change?.aov} sub="per completed order" />
        <Stat icon={Repeat} label="Repeat Customers" value={`${customers.repeatRate ?? 0}%`} sub={`LTV ${formatPrice(customers.lifetimeValue || 0)}`} />
      </div>

      {/* Sales chart + status */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card title="Sales Over Time" subtitle={rangeText} className="lg:col-span-8">
          <RevenueChart data={revenueSeries} />
        </Card>
        <Card title="Order Status Mix" subtitle="All time" className="lg:col-span-4">
          <OrderDonutChart statusBreakdown={statusBreakdown} />
        </Card>
      </div>

      {/* Profitability + abandoned carts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card
          className="lg:col-span-7"
          title="Profitability & Cost Breakdown"
          subtitle="Gross revenue minus product cost, fees and delivery"
          action={
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 tabular-nums">
              {profit.marginPct ?? 0}% margin
            </span>
          }
        >
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between font-semibold text-slate-900">
              <span>Gross revenue</span>
              <span className="tabular-nums">{formatPrice(profit.grossRevenue || 0)}</span>
            </div>
            {costRows.map((r) => (
              <div key={r.label} className="flex justify-between text-slate-500">
                <span>{r.label}</span>
                <span className="tabular-nums">-{formatPrice(r.value || 0)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-emerald-700">
              <span>Estimated net profit</span>
              <span className="tabular-nums">{formatPrice(profit.netProfit || 0)}</span>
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

        <Card className="lg:col-span-5" title="Abandoned Carts" subtitle="Carts with items, idle for over 1 hour">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-[11px] text-slate-500">Carts</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{abandoned.carts}</p>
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
      </div>

      {/* Time patterns */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card title="Orders by Hour" subtitle="Bangladesh time (UTC+6)" className="lg:col-span-7">
          <HourlyBars data={data?.hourly || []} />
        </Card>
        <Card title="Revenue by Weekday" subtitle={rangeText} className="lg:col-span-5">
          <div className="flex h-36 items-end gap-2">
            {weekday.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-indigo-600 to-violet-400"
                  style={{ height: `${d.revenue ? Math.max(6, (d.revenue / maxWeekday) * 100) : 3}%`, opacity: d.revenue ? 1 : 0.18 }}
                />
                <span className="text-[10px] font-medium text-slate-500">{d.day}</span>
                <span className="pointer-events-none absolute -top-6 z-10 hidden whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white group-hover:block">
                  {formatPrice(d.revenue)} · {d.orders}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Payment / cities / customers */}
      <div className="grid gap-6 lg:grid-cols-3">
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
        <Card title="Customers" subtitle="Lifetime behaviour">
          <div className="space-y-2.5 text-xs">
            {[
              ['New customers (period)', customers.newCustomers ?? 0],
              ['Customers who ordered', customers.buyers ?? 0],
              ['Repeat customers', customers.repeatBuyers ?? 0],
              ['Repeat rate', `${customers.repeatRate ?? 0}%`],
              ['Lifetime value (avg.)', formatPrice(customers.lifetimeValue || 0)],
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
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs lg:col-span-8">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="text-sm font-bold text-slate-900">Top Products</h2>
            <p className="text-[11px] text-slate-400">Revenue and gross profit · {rangeText}</p>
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
                    <span>Rev: <strong className="tabular-nums text-slate-800">{formatPrice(p.revenue)}</strong></span>
                    <span>Profit: <strong className="tabular-nums text-emerald-700">{formatPrice(p.profit)}</strong></span>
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
                  <th className="px-3 py-3 text-right">Revenue</th>
                  <th className="px-5 py-3 text-right sm:px-6">Gross profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topProducts.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-400">
                      No sales in this period.
                    </td>
                  </tr>
                )}
                {topProducts.map((p, i) => (
                  <tr key={p.productId || i} className="hover:bg-slate-50/80">
                    <td className="max-w-[260px] truncate px-5 py-3 font-semibold text-slate-900 sm:px-6">{p.title}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{p.units}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatPrice(p.revenue)}</td>
                    <td className="px-5 py-3 text-right font-semibold text-emerald-700 tabular-nums sm:px-6">
                      {formatPrice(p.profit)}
                    </td>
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
                <div key={c.code} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Ticket className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-mono text-xs font-bold text-slate-900">{c.code}</p>
                      <p className="text-[10px] text-slate-400">{c.uses} uses</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-rose-600 tabular-nums">-{formatPrice(c.discount)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* District, Device & Stock Reports */}
      <GeoDeviceAnalyticsSection range={range} dateFrom={fromIso} dateTo={toIso} />
    </div>
  );
}
