import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUpRight,
  CircleDollarSign,
  ShoppingBag,
  TrendingUp,
  Users,
  Plus,
} from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { RevenueChart } from '../../components/admin/RevenueChart';
import { OrderDonutChart } from '../../components/admin/OrderDonutChart';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';

function MiniSparkline({ points = [], color = '#4F46E5' }) {
  if (!points || points.length < 2) return null;
  const max = Math.max(...points, 1);
  const w = 72;
  const h = 28;
  const coords = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - (v / max) * (h - 4) - 2;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

export function AdminDashboardPage() {
  const [range, setRange] = useState('7d');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'analytics', range],
    queryFn: () => adminApi.getAnalytics(range),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const revenueSeries = data?.revenueSeries || [];
  const statusBreakdown = data?.statusBreakdown || {};
  const lowStockProducts = data?.lowStockProducts || [];
  const topSellingProducts = data?.topSellingProducts || [];
  const recentOrders = data?.recentOrders || [];

  const revSpark = revenueSeries.map((d) => d.revenue);
  const orderSpark = revenueSeries.map((d) => d.orders);
  const maxSold = Math.max(...topSellingProducts.map((p) => p.soldCount || 0), 1);

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Overview</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Monitor store revenue, order velocity, and inventory health in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-2xs">
            {[
              { value: '7d', label: '7 Days' },
              { value: '30d', label: '30 Days' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRange(opt.value)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  range === opt.value
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" /> Add Product
          </Link>
        </div>
      </div>

      {/* Rich KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:border-indigo-200">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CircleDollarSign className="h-5 w-5" />
            </span>
            <MiniSparkline points={revSpark} color="#4F46E5" />
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500">Gross Revenue</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatPrice(kpis.totalRevenue || 0)}
          </p>
          <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-emerald-600 tabular-nums">
            <TrendingUp className="h-3.5 w-3.5" />
            Today: {formatPrice(kpis.todayRevenue || 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:border-indigo-200">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <MiniSparkline points={orderSpark} color="#0284C7" />
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500">Total Orders</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {kpis.totalOrders || 0}
          </p>
          <p className="mt-2 text-[11px] font-medium text-amber-600 tabular-nums">
            {kpis.pendingOrders || 0} awaiting fulfillment
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:border-indigo-200">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-5 w-5" />
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              AOV
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500">Average Order Value</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatPrice(kpis.avgOrderValue || 0)}
          </p>
          <p className="mt-2 text-[11px] text-slate-400">Net of cancelled orders</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition hover:border-indigo-200">
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Users className="h-5 w-5" />
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 tabular-nums">
              {kpis.totalProducts || 0} SKUs
            </span>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500">Registered Customers</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {kpis.totalCustomers || 0}
          </p>
          <p className="mt-2 text-[11px] text-slate-400">Active storefront accounts</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Revenue &amp; Order Velocity</h2>
          </div>
          <RevenueChart data={revenueSeries} />
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Fulfillment Mix</h2>
              <p className="text-[11px] text-slate-400">Orders by current status</p>
            </div>
            <Link
              to="/admin/orders"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <OrderDonutChart statusBreakdown={statusBreakdown} />
        </div>
      </div>

      {/* Top Selling & Low Stock */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Best Performing Products</h2>
            <Link to="/admin/products" className="text-xs font-semibold text-indigo-600 hover:underline">
              View catalog &rarr;
            </Link>
          </div>

          <div className="space-y-4">
            {topSellingProducts.map((item) => {
              const barPct = Math.round(((item.soldCount || 0) / maxSold) * 100);
              return (
                <div key={item._id} className="flex items-center gap-3.5">
                  <img
                    src={item.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                    alt={item.title}
                    className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                      <span className="shrink-0 text-xs font-bold text-slate-900 tabular-nums">
                        {formatPrice(item.discountPrice ?? item.basePrice)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-slate-500 tabular-nums">
                        {item.soldCount} sold
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <AlertTriangle className="h-3.5 w-3.5" />
              </span>
              Low Stock Watchlist
            </h2>
            <Link to="/admin/products" className="text-xs font-semibold text-indigo-600 hover:underline">
              Restock
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              All inventory levels are healthy.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockProducts.map((item) => (
                <div key={item._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={item.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                      <p className="font-mono text-[10px] text-slate-400">{item.sku}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold tabular-nums ${
                      item.totalStock === 0
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-amber-200 bg-amber-50 text-amber-700'
                    }`}
                  >
                    {item.totalStock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">Recent Transactions</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-indigo-600 hover:underline">
            View all orders &rarr;
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Order</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Payment</th>
                <th className="px-6 py-3">Fulfillment</th>
                <th className="px-6 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((order) => {
                const custName = order.user?.name || order.shippingAddress?.fullName || 'Guest';
                const custInit = custName.slice(0, 2).toUpperCase();
                return (
                  <tr key={order._id} className="transition hover:bg-slate-50/80">
                    <td className="px-6 py-3.5 font-mono font-semibold text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[10px] font-bold text-indigo-700">
                          {custInit}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900">{custName}</p>
                          <p className="text-[11px] text-slate-400">{order.shippingAddress?.city}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="mr-1.5 font-medium text-slate-600">{order.paymentMethod}</span>
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={order.orderStatus} />
                    </td>
                    <td className="px-6 py-3.5 text-right font-bold text-slate-900 tabular-nums">
                      {formatPrice(order.totalAmount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
