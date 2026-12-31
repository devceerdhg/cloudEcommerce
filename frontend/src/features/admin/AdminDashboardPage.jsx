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
  Wallet,
  PackageX,
  ShoppingCart,
  Clock,
  RefreshCw,
  MessageCircle,
  Truck,
  BookOpen,
} from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { OrderStatusBadge } from '../../components/admin/StatusBadge';
import { RevenueChart } from '../../components/admin/RevenueChart';
import { OrderDonutChart } from '../../components/admin/OrderDonutChart';
import { useDateFormat } from '../../utils/formatDate';
import {
  BarList,
  Card,
  DeltaBadge,
  RangeTabs,
  Sparkline,
} from '../../components/admin/AnalyticsWidgets';
import { RANGE_LABEL } from '../../components/admin/analyticsConstants';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { useAuthStore } from '../../store/authStore';
import { getPolicy, hasAnyPermission, hasPermission } from '../../utils/permissions';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function KpiCard({ icon: Icon, tone, label, value, delta, foot, spark, sparkColor }) {
  return (
    <div className="min-w-0 rounded-xl border border-zinc-200/90 bg-white p-4 transition hover:border-zinc-300 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
        {spark ? (
          <span className="hidden sm:inline-flex">
            <Sparkline points={spark} color={sparkColor} />
          </span>
        ) : null}
      </div>
      <p className="mt-4 text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 truncate text-xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
        {value}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
        {delta !== undefined && <DeltaBadge value={delta} />}
        <span>{foot}</span>
      </div>
    </div>
  );
}

function OpsTile({ icon: Icon, label, value, tone, to }) {
  const body = (
    <div className="flex items-center gap-2.5 rounded-xl border border-zinc-200/90 bg-white p-3 transition hover:border-zinc-300 sm:gap-3 sm:p-3.5">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-slate-500">{label}</p>
        <p className="truncate text-sm font-bold text-slate-900 tabular-nums sm:text-base">{value}</p>
      </div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

export function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { formatDate } = useDateFormat();
  const [range, setRange] = useState('30d');

  const canCreateProduct = hasPermission(user, 'products.create');
  const canViewOrders = hasPermission(user, 'orders.view');
  const canViewInbox = hasPermission(user, 'inbox.view');
  const canViewCouriers = hasAnyPermission(user, ['couriers.view', 'couriers.book', 'couriers.cod_overview']);
  const canViewCashbook = hasAnyPermission(user, ['finance.cashbook_view', 'finance.accounts_manage']);
  const canViewAbandoned = hasPermission(user, 'abandoned_carts.view');
  const canViewRevenue = hasPermission(user, 'dashboard.revenue_kpi');
  const canViewProfit =
    hasPermission(user, 'dashboard.profit_kpi') &&
    !getPolicy(user, 'masking.hideProductCostAndProfit', false);
  const canViewCustomers = hasPermission(user, 'customers.view');
  const canViewInventory = hasAnyPermission(user, ['products.view', 'inventory.view']);

  const hasQuickShortcuts =
    canViewOrders || canViewInbox || canViewCouriers || canViewCashbook || canViewAbandoned;
  const hasPrimaryKpis = canViewRevenue || canViewOrders || canViewProfit || canViewCustomers;
  const hasOpsTiles = canViewOrders || canViewRevenue || canViewAbandoned || canViewInventory;

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'analytics', range],
    queryFn: () => adminApi.getAnalytics(range),
    refetchInterval: 60000,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const period = data?.period || { change: {} };
  const profit = data?.profit || {};
  const abandoned = data?.abandonedCarts || { carts: 0, value: 0 };
  const revenueSeries = data?.revenueSeries || [];
  const statusBreakdown = data?.statusBreakdown || {};
  const lowStockProducts = data?.lowStockProducts || [];
  const topProducts = data?.topProductsInRange || [];
  const categoryRevenue = data?.categoryRevenue || [];
  const recentOrders = data?.recentOrders || [];

  const revSpark = revenueSeries.map((d) => d.revenue);
  const orderSpark = revenueSeries.map((d) => d.orders);
  const rangeText = RANGE_LABEL[range];

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500">{greeting()}</p>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">Dashboard Overview</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Performance for the {rangeText}, compared with the previous period.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <RangeTabs value={range} onChange={setRange} />
          <button
            type="button"
            onClick={() => refetch()}
            title="Refresh"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-indigo-600 sm:h-9 sm:w-9"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
          {canCreateProduct && (
            <Link
              to="/admin/products"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" /> Add Product
            </Link>
          )}
        </div>
      </div>

      {/* Quick Daily Shortcuts (1-tap access on mobile & desktop) */}
      {hasQuickShortcuts && (
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          {canViewOrders && (
            <Link
              to="/admin/orders"
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:min-h-[38px]"
            >
              <ShoppingCart className="h-3.5 w-3.5 text-indigo-600" />
              <span>Orders</span>
              {(kpis.pendingOrders || 0) > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                  {kpis.pendingOrders}
                </span>
              )}
            </Link>
          )}
          {canViewInbox && (
            <Link
              to="/admin/inbox"
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:min-h-[38px]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span>Unified Inbox</span>
            </Link>
          )}
          {canViewCouriers && (
            <Link
              to="/admin/couriers"
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:min-h-[38px]"
            >
              <Truck className="h-3.5 w-3.5 text-sky-600" />
              <span>Courier &amp; COD</span>
            </Link>
          )}
          {canViewCashbook && (
            <Link
              to="/admin/finance?tab=cashbook"
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:min-h-[38px]"
            >
              <BookOpen className="h-3.5 w-3.5 text-violet-600" />
              <span>Cashbook</span>
            </Link>
          )}
          {canViewAbandoned && (
            <Link
              to="/admin/abandoned-carts"
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:min-h-[38px]"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-rose-600" />
              <span>Abandoned ({abandoned.carts || 0})</span>
            </Link>
          )}
        </div>
      )}

      {/* Primary KPIs */}
      {hasPrimaryKpis && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {canViewRevenue && (
            <KpiCard
              icon={CircleDollarSign}
              tone="bg-indigo-50 text-indigo-600"
              label="Revenue"
              value={formatPrice(period.revenue || 0)}
              delta={period.change?.revenue}
              foot={`Today ${formatPrice(kpis.todayRevenue || 0)}`}
              spark={revSpark}
              sparkColor="#4F46E5"
            />
          )}
          {canViewOrders && (
            <KpiCard
              icon={ShoppingBag}
              tone="bg-sky-50 text-sky-600"
              label="Orders"
              value={period.orders || 0}
              delta={period.change?.orders}
              foot={`${kpis.todayOrders || 0} today`}
              spark={orderSpark}
              sparkColor="#0284C7"
            />
          )}
          {canViewProfit && (
            <KpiCard
              icon={Wallet}
              tone="bg-emerald-50 text-emerald-600"
              label="Est. Net Profit"
              value={formatPrice(profit.netProfit || 0)}
              foot={`${profit.marginPct ?? 0}% margin`}
            />
          )}
          {canViewCustomers && (
            <KpiCard
              icon={Users}
              tone="bg-violet-50 text-violet-600"
              label="New Customers"
              value={period.newCustomers || 0}
              delta={period.change?.newCustomers}
              foot={`${kpis.totalCustomers || 0} total`}
            />
          )}
        </div>
      )}

      {/* Operations strip */}
      {hasOpsTiles && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {canViewOrders && (
            <OpsTile icon={Clock} label="Awaiting action" value={kpis.pendingOrders || 0} tone="bg-amber-50 text-amber-600" to="/admin/orders" />
          )}
          {canViewRevenue && (
            <OpsTile icon={TrendingUp} label="Avg. order value" value={formatPrice(period.aov || 0)} tone="bg-indigo-50 text-indigo-600" />
          )}
          {canViewAbandoned && (
            <OpsTile icon={ShoppingCart} label="Abandoned carts" value={abandoned.carts} tone="bg-rose-50 text-rose-600" to="/admin/abandoned-carts" />
          )}
          {canViewInventory && (
            <>
              <OpsTile icon={AlertTriangle} label="Low stock" value={lowStockProducts.length} tone="bg-amber-50 text-amber-600" to="/admin/products" />
              <OpsTile icon={PackageX} label="Out of stock" value={kpis.outOfStock || 0} tone="bg-rose-50 text-rose-600" to="/admin/products" />
              <OpsTile icon={ShoppingBag} label="Active products" value={kpis.totalProducts || 0} tone="bg-slate-100 text-slate-600" to="/admin/products" />
            </>
          )}
        </div>
      )}

      {/* Charts */}
      {(canViewRevenue || canViewOrders) && (
        <div className="grid gap-6 lg:grid-cols-12">
          {canViewRevenue && (
            <Card
              title="Revenue & Orders"
              subtitle={`Daily trend · ${rangeText}`}
              className={canViewOrders ? 'lg:col-span-8' : 'lg:col-span-12'}
            >
              <RevenueChart data={revenueSeries} />
            </Card>
          )}

          {canViewOrders && (
            <Card
              title="Fulfillment Mix"
              subtitle="Orders by current status (all time)"
              className={canViewRevenue ? 'lg:col-span-4' : 'lg:col-span-12'}
              action={
                <Link to="/admin/orders" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              }
            >
              <OrderDonutChart statusBreakdown={statusBreakdown} />
            </Card>
          )}
        </div>
      )}

      {/* Top products & categories */}
      {canViewRevenue && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card
            title="Best Performing Products"
            subtitle={`By revenue · ${rangeText}`}
            className="lg:col-span-7"
            action={
              canViewInventory ? (
                <Link to="/admin/products" className="text-xs font-semibold text-indigo-600 hover:underline">
                  View catalog →
                </Link>
              ) : null
            }
          >
            {topProducts.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">No sales in this period yet.</p>
            ) : (
              <div className="space-y-4">
                {topProducts.map((item, i) => {
                  const max = Math.max(...topProducts.map((p) => p.revenue), 1);
                  return (
                    <div key={item.productId || i} className="flex items-center gap-3.5">
                      <img loading="lazy" decoding="async"
                        src={item.image || DEFAULT_PRODUCT_IMAGE}
                        alt=""
                        className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_PRODUCT_IMAGE;
                        }}
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                          <span className="shrink-0 text-xs font-bold text-slate-900 tabular-nums">
                            {formatPrice(item.revenue)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500"
                              style={{ width: `${Math.max(3, (item.revenue / max) * 100)}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-[11px] font-medium text-slate-500 tabular-nums">
                            {item.units} sold
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card title="Revenue by Category" subtitle={`Share of sales · ${rangeText}`} className="lg:col-span-5">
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
      )}

      {/* Low stock & Recent Orders */}
      {(canViewInventory || canViewOrders) && (
        <div className="grid gap-6 lg:grid-cols-12">
          {canViewInventory && (
            <Card
              className={canViewOrders ? 'lg:col-span-5' : 'lg:col-span-12'}
              title="Low Stock Watchlist"
              subtitle="Active products with 8 or fewer units"
              action={
                <Link to="/admin/products" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Restock
                </Link>
              }
            >
              {lowStockProducts.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">All inventory levels are healthy.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {lowStockProducts.map((item) => (
                    <div key={item._id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <img loading="lazy" decoding="async"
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
            </Card>
          )}

          {/* Recent Orders */}
          {canViewOrders && (
            <div className={`overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs ${canViewInventory ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
              <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-4 sm:px-6">
                <h2 className="text-sm font-bold text-slate-900">Recent Transactions</h2>
                <Link to="/admin/orders" className="text-xs font-semibold text-indigo-600 hover:underline">
                  View all →
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {recentOrders.length === 0 && (
                  <p className="py-10 text-center text-xs text-slate-400">No orders yet.</p>
                )}
                {recentOrders.map((order) => {
                  const name = order.user?.name || order.shippingAddress?.fullName || 'Guest';
                  return (
                    <div key={order._id} className="flex items-center gap-2.5 px-3.5 py-3 transition hover:bg-slate-50/80 sm:gap-3 sm:px-6">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[10px] font-bold text-indigo-700">
                        {name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900">{name}</p>
                        <p className="truncate font-mono text-[10px] text-slate-400">
                          {order.orderNumber} · {order.paymentMethod}
                        </p>
                      </div>
                      <div className="sm:hidden">
                        <OrderStatusBadge status={order.orderStatus} iconOnly />
                      </div>
                      <div className="hidden sm:block">
                        <OrderStatusBadge status={order.orderStatus} />
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-bold text-slate-900 tabular-nums">{formatPrice(order.totalAmount)}</p>
                        <p className="text-[10px] text-slate-400">
                          {formatDate(order.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
