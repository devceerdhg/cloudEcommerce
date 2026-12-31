import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Smartphone,
  Monitor,
  Tablet,
  Globe,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { apiClient } from '../../../api/axios';
import { formatPrice } from '../../../utils/formatPrice';

function DeviceIcon({ name }) {
  if (name === 'Mobile') return <Smartphone className="h-4 w-4 text-indigo-600" />;
  if (name === 'Desktop') return <Monitor className="h-4 w-4 text-sky-600" />;
  if (name === 'Tablet') return <Tablet className="h-4 w-4 text-purple-600" />;
  return <Globe className="h-4 w-4 text-slate-400" />;
}

export function GeoDeviceAnalyticsSection({ range = '30d', dateFrom = '', dateTo = '' }) {
  const [subTab, setSubTab] = useState('districts'); // 'districts' | 'devices' | 'lowstock'

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'analytics-geo-device', range, dateFrom, dateTo],
    queryFn: async () => {
      const params = {};
      if (dateFrom || dateTo) {
        if (dateFrom) params.dateFrom = dateFrom;
        if (dateTo) params.dateTo = dateTo;
      } else {
        params.range = range;
      }
      const { data: res } = await apiClient.get('/admin/analytics/geo-device', { params });
      return res.data;
    },
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />;
  }

  const highlights = data?.highlights || {};
  const districts = data?.districts || [];
  const devices = data?.devices || [];
  const browsers = data?.browsers || [];
  const lowStockProducts = data?.lowStockProducts || [];

  return (
    <div className="min-w-0 space-y-4">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900">
            District, Device &amp; Stock Reports
          </h2>
          <p className="text-xs text-slate-500">
            Identify top delivery districts, highest return/cancel areas, device conversion, and low-stock alerts.
          </p>
        </div>
        <div className="no-scrollbar flex w-full max-w-full gap-1.5 overflow-x-auto pb-0.5 sm:w-auto">
          {[
            { id: 'districts', label: `Districts (${districts.length})`, icon: MapPin },
            { id: 'devices', label: 'Devices & Browsers', icon: Smartphone },
            { id: 'lowstock', label: `Low Stock (${lowStockProducts.length})`, icon: AlertTriangle },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Highlights Row */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> <span className="truncate">Top Delivered District</span>
          </div>
          <p className="mt-1.5 truncate text-lg font-bold text-slate-900">
            {highlights.topDeliveredDistrict?.name || '—'}
          </p>
          <p className="text-[11px] text-slate-500">
            {highlights.topDeliveredDistrict
              ? `${highlights.topDeliveredDistrict.delivered} delivered (${highlights.topDeliveredDistrict.deliveryRate}%)`
              : 'No data'}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-700">
            <XCircle className="h-4 w-4 shrink-0" /> <span className="truncate">Highest Cancel District</span>
          </div>
          <p className="mt-1.5 truncate text-lg font-bold text-slate-900">
            {highlights.topCancelledDistrict?.name || '—'}
          </p>
          <p className="text-[11px] text-slate-500">
            {highlights.topCancelledDistrict
              ? `${highlights.topCancelledDistrict.cancelled} cancelled (${highlights.topCancelledDistrict.cancelRate}%)`
              : 'No data'}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
            <TrendingUp className="h-4 w-4 shrink-0" /> <span className="truncate">Top Revenue District</span>
          </div>
          <p className="mt-1.5 truncate text-lg font-bold text-slate-900">
            {highlights.topRevenueDistrict?.name || '—'}
          </p>
          <p className="text-[11px] text-slate-500">
            {highlights.topRevenueDistrict
              ? `${formatPrice(highlights.topRevenueDistrict.revenue)} (${highlights.topRevenueDistrict.orders} orders)`
              : 'No data'}
          </p>
        </div>
      </div>

      {/* Tab 1: District Table */}
      {subTab === 'districts' && (
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {/* Mobile Card View */}
          <div className="divide-y divide-slate-100 md:hidden">
            {districts.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No district order data in this period.
              </p>
            ) : (
              districts.map((d) => (
                <div key={d.name} className="space-y-2 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                      <span className="truncate font-semibold text-slate-900">{d.name}</span>
                      <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 tabular-nums">
                        {d.sharePercent}%
                      </span>
                    </div>
                    <span className="shrink-0 font-bold text-slate-900 tabular-nums">
                      {formatPrice(d.revenue)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                      <p className="text-[10px] text-slate-400">Orders</p>
                      <p className="font-bold text-slate-800 tabular-nums">{d.orders}</p>
                    </div>
                    <div className="rounded-lg bg-emerald-50/70 px-2 py-1.5">
                      <p className="text-[10px] text-emerald-700/80">Delivered</p>
                      <p className="truncate font-bold text-emerald-700 tabular-nums">
                        {d.delivered} <span className="text-[10px] font-normal">({d.deliveryRate}%)</span>
                      </p>
                    </div>
                    <div className="rounded-lg bg-rose-50/70 px-2 py-1.5">
                      <p className="text-[10px] text-rose-700/80">Cancelled</p>
                      <p className="truncate font-bold text-rose-600 tabular-nums">
                        {d.cancelled} <span className="text-[10px] font-normal">({d.cancelRate}%)</span>
                      </p>
                    </div>
                  </div>
                  {d.topProduct && (
                    <div className="flex min-w-0 items-center gap-1 text-[11px] text-slate-500">
                      <span className="shrink-0 font-medium text-slate-400">Top:</span>
                      <span className="min-w-0 truncate text-slate-700">{d.topProduct}</span>
                      {d.topProductUnits > 0 && (
                        <span className="shrink-0 text-[10px] text-slate-400">(×{d.topProductUnits})</span>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">District / City</th>
                  <th className="px-3 py-3 text-right">Orders</th>
                  <th className="px-3 py-3 text-right">Delivered</th>
                  <th className="px-3 py-3 text-right">Cancelled</th>
                  <th className="px-3 py-3 text-right">Revenue</th>
                  <th className="px-4 py-3">Top Product</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {districts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No district order data in this period.
                    </td>
                  </tr>
                ) : (
                  districts.map((d) => (
                    <tr key={d.name} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                          {d.name}
                        </span>
                        <span className="ml-2 text-[10px] text-slate-400">{d.sharePercent}%</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums">{d.orders}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                        <span className="font-semibold text-emerald-700">{d.delivered}</span>
                        <span className="ml-1 text-[10px] text-slate-400">({d.deliveryRate}%)</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                        <span className="font-semibold text-rose-600">{d.cancelled}</span>
                        <span className="ml-1 text-[10px] text-slate-400">({d.cancelRate}%)</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-900 tabular-nums">
                        {formatPrice(d.revenue)}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">
                        {d.topProduct}
                        {d.topProductUnits > 0 && (
                          <span className="ml-1 text-[10px] text-slate-400">
                            (×{d.topProductUnits})
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Devices & Browsers */}
      {subTab === 'devices' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h3 className="text-sm font-bold text-slate-900">Orders by Device Type</h3>
            <div className="space-y-3">
              {devices.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No device data yet.</p>
              ) : (
                devices.map((dev) => (
                  <div key={dev.name} className="min-w-0 space-y-1.5 rounded-xl bg-slate-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                        <DeviceIcon name={dev.name} /> {dev.name}
                      </span>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {dev.orders} orders ({dev.sharePercent}%) · {formatPrice(dev.revenue)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.min(100, Math.max(2, dev.sharePercent))}%` }}
                      />
                    </div>
                    <p className="truncate text-[11px] text-slate-500">
                      Delivered: <strong className="text-emerald-700">{dev.deliveryRate}%</strong> ·
                      Cancelled: <strong className="text-rose-600">{dev.cancelRate}%</strong> ·
                      Top: <strong>{dev.topProduct}</strong>
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h3 className="text-sm font-bold text-slate-900">Orders by Browser / App</h3>
            <div className="space-y-2.5">
              {browsers.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No browser data yet.</p>
              ) : (
                browsers.map((b) => (
                  <div
                    key={b.name}
                    className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-800">{b.name}</p>
                      <p className="text-[10px] text-slate-500">
                        Delivery: {b.deliveryRate}% · Cancel: {b.cancelRate}%
                      </p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-bold text-slate-900">
                        {b.orders} <span className="text-[10px] text-slate-400">({b.sharePercent}%)</span>
                      </p>
                      <p className="text-[10px] text-indigo-700">{formatPrice(b.revenue)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Low-Stock Products */}
      {subTab === 'lowstock' && (
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {/* Mobile Card View */}
          <div className="divide-y divide-slate-100 md:hidden">
            {lowStockProducts.length === 0 ? (
              <p className="py-10 text-center text-xs font-semibold text-emerald-700">
                All active products are well stocked!
              </p>
            ) : (
              lowStockProducts.map((p) => (
                <div key={p._id} className="space-y-2.5 p-3.5 text-xs">
                  <div className="flex items-start gap-2.5">
                    {p.image && (
                      <img
                        src={p.image}
                        alt={p.title}
                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-semibold text-slate-900">{p.title}</p>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                        SKU: {p.sku}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        p.totalStock <= 0
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {p.totalStock <= 0 ? 'OUT OF STOCK' : `${p.totalStock} left`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-500">
                      <span className="font-semibold text-slate-800 tabular-nums">{formatPrice(p.price)}</span>
                      <span className="tabular-nums">Threshold ≤ {p.lowStockThreshold}</span>
                    </div>
                    <Link
                      to={`/admin/products?search=${encodeURIComponent(p.sku || p.title)}`}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                    >
                      Manage <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-3 py-3">SKU</th>
                  <th className="px-3 py-3 text-right">Price</th>
                  <th className="px-3 py-3 text-right">Current Stock</th>
                  <th className="px-3 py-3 text-right">Threshold</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStockProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-emerald-700 font-semibold">
                      All active products are well stocked!
                    </td>
                  </tr>
                ) : (
                  lowStockProducts.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {p.image && (
                            <img
                              src={p.image}
                              alt={p.title}
                              className="h-9 w-9 rounded-lg border border-slate-200 object-cover"
                            />
                          )}
                          <span className="max-w-[240px] truncate font-semibold text-slate-900">
                            {p.title}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px] text-slate-500">{p.sku}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{formatPrice(p.price)}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            p.totalStock <= 0
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {p.totalStock <= 0 ? 'OUT OF STOCK' : `${p.totalStock} left`}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right text-slate-500 tabular-nums">
                        ≤ {p.lowStockThreshold}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          to={`/admin/products?search=${encodeURIComponent(p.sku || p.title)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                        >
                          Manage <ExternalLink className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
