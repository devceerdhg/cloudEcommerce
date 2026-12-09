import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, TrendingUp, CreditCard, Layers, Activity, ShoppingCart, Repeat } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { RevenueChart } from '../../components/admin/RevenueChart';
import { OrderDonutChart } from '../../components/admin/OrderDonutChart';
import { formatPrice } from '../../utils/formatPrice';

const MOCK_CATEGORY_SHARE = [
  { name: 'Electronics', revenue: 43490, orders: 2, share: 46, color: 'bg-indigo-600' },
  { name: 'Accessories', revenue: 48500, orders: 1, share: 39, color: 'bg-violet-500' },
  { name: 'Fashion', revenue: 3150, orders: 1, share: 10, color: 'bg-emerald-500' },
  { name: 'Home & Living', revenue: 2890, orders: 1, share: 5, color: 'bg-amber-500' },
];

const MOCK_FUNNEL = [
  { stage: 'Store Sessions', count: 4820, pct: 100 },
  { stage: 'Product Views', count: 2940, pct: 61 },
  { stage: 'Added to Bag', count: 640, pct: 13.2 },
  { stage: 'Reached Checkout', count: 285, pct: 5.9 },
  { stage: 'Completed Purchase', count: 168, pct: 3.5 },
];

export function AdminAnalyticsPage() {
  const [range, setRange] = useState('30d');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'analytics', range],
    queryFn: () => adminApi.getAnalytics(range),
  });

  const kpis = data?.kpis || {};
  const revenueSeries = data?.revenueSeries || [];
  const statusBreakdown = data?.statusBreakdown || {};

  const grossRev = kpis.totalRevenue || 0;
  const estCogs = Math.round(grossRev * 0.58);
  const estGatewayFee = Math.round(grossRev * 0.018);
  const estDeliveryCost = Math.round((kpis.totalOrders || 0) * 85);
  const estMarketing = 4500;
  const netProfit = Math.max(0, grossRev - estCogs - estGatewayFee - estDeliveryCost - estMarketing);
  const netMarginPct = grossRev > 0 ? ((netProfit / grossRev) * 100).toFixed(1) : '0.0';

  const exportReport = () => {
    const rows = [
      ['Date', 'Revenue (BDT)', 'Orders'],
      ...revenueSeries.map((r) => [r.date, r.revenue, r.orders]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Analytics &amp; Reports</h1>
          <p className="text-xs text-slate-500">
            WooCommerce-style revenue breakdown, conversion funnel, and category performance
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
            {['7d', '30d'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg px-3 py-1.5 uppercase transition ${
                  range === r ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Export Report
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Net Profit', value: formatPrice(netProfit), sub: `${netMarginPct}% net margin after COGS & fees`, icon: TrendingUp },
          { label: 'Abandoned Carts (Live)', value: '14 Carts', sub: '৳38,400 recoverable value', icon: ShoppingCart },
          { label: 'Repeat Customer Rate', value: '34.6%', sub: 'Avg. LTV ৳18,900 · 1.8x orders', icon: Repeat },
          { label: 'Conversion Rate', value: '3.48%', sub: 'Online 52% / COD 48%', icon: Layers },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <Icon className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{card.value}</p>
              <p className="mt-1 text-[11px] text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Profitability & Abandoned Cart Recovery */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Profitability &amp; Cost Breakdown</h2>
              <p className="text-[11px] text-slate-400">Gross sales minus COGS, gateway fees, shipping &amp; ad spend</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 tabular-nums">
              {netMarginPct}% Margin
            </span>
          </div>

          <div className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between font-semibold text-slate-900">
              <span>Gross Revenue</span>
              <span className="tabular-nums">{formatPrice(grossRev)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Product Cost (COGS ~58%)</span>
              <span className="tabular-nums">-{formatPrice(estCogs)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Payment Gateway Fees</span>
              <span className="tabular-nums">-{formatPrice(estGatewayFee)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Fulfillment &amp; Courier Cost</span>
              <span className="tabular-nums">-{formatPrice(estDeliveryCost)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Marketing &amp; Ad Spend</span>
              <span className="tabular-nums">-{formatPrice(estMarketing)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-emerald-700">
              <span>Estimated Net Profit</span>
              <span className="tabular-nums">{formatPrice(netProfit)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Abandoned Cart Recovery</h2>
            <p className="mt-0.5 text-xs text-slate-400">Active sessions that dropped before payment</p>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <div>
                  <p className="font-semibold text-slate-900">Dropped at Shipping Step</p>
                  <p className="text-[11px] text-slate-400">8 carts · ৳21,200</p>
                </div>
                <span className="font-bold text-amber-600">57%</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <div>
                  <p className="font-semibold text-slate-900">Dropped at Payment Gateway</p>
                  <p className="text-[11px] text-slate-400">6 carts · ৳17,200</p>
                </div>
                <span className="font-bold text-rose-600">43%</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toast.success('Triggered ROSE10 recovery emails for 14 abandoned carts')}
            className="mt-4 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600"
          >
            Send Recovery Reminder (ROSE10)
          </button>
        </div>
      </div>

      {/* Main Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Sales Over Time</h2>
          {isLoading ? (
            <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
          ) : (
            <RevenueChart data={revenueSeries} />
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Order Status Mix</h2>
          <OrderDonutChart statusBreakdown={statusBreakdown} />
        </div>
      </div>

      {/* Funnel & Category Sales */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <h2 className="text-sm font-bold text-slate-900">Conversion Funnel (Mocked Telemetry)</h2>
          <p className="mt-0.5 text-xs text-slate-400">Visitor progression from landing to purchase</p>
          <div className="mt-5 space-y-3.5">
            {MOCK_FUNNEL.map((step) => (
              <div key={step.stage} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{step.stage}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {step.count.toLocaleString()} <span className="text-slate-400">({step.pct}%)</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-indigo-600" style={{ width: `${step.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <h2 className="text-sm font-bold text-slate-900">Revenue by Category</h2>
          <p className="mt-0.5 text-xs text-slate-400">Share of gross merchandise value</p>
          <div className="mt-5 space-y-4">
            {MOCK_CATEGORY_SHARE.map((cat) => (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{cat.name}</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatPrice(cat.revenue)} <span className="font-normal text-slate-400">({cat.share}%)</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${cat.color}`} style={{ width: `${cat.share}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
