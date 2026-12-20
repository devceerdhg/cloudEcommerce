import { useQuery } from '@tanstack/react-query';
import { Warehouse, RefreshCw, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';

export function AdminWarehousesPage() {
  const warehouses = useAdminMockStore((s) => s.warehouses);
  const { data: prodData } = useQuery({
    queryKey: ['admin', 'products', 'warehouses'],
    queryFn: () => adminApi.getProducts({ limit: 20 }),
  });

  const products = prodData?.products || [];
  const restockSuggestions = products
    .filter((p) => p.totalStock <= 20)
    .map((p) => ({
      ...p,
      suggestedQty: Math.max(15, Math.round((p.soldCount || 20) * 0.25)),
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Warehouses &amp; Restock</h1>
        <p className="text-xs text-slate-500">
          Multi-warehouse stock sync and reorder suggestions based on recent sales pace
        </p>
      </div>

      {/* Warehouse Hubs */}
      <div className="grid gap-4 md:grid-cols-3">
        {warehouses.map((wh) => (
          <div key={wh.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Warehouse className="h-4 w-4" />
              </span>
              <StatusBadge status={wh.active ? 'ACTIVE' : 'INACTIVE'} />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">{wh.name}</h3>
            <p className="font-mono text-[11px] text-slate-400">Code: {wh.code}</p>

            <div className="mt-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Allocated Units</span>
                <span className="font-bold text-slate-900 tabular-nums">{wh.stockUnits} pcs</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-indigo-600" style={{ width: `${wh.capacityPct}%` }} />
              </div>
              <p className="text-[11px] text-slate-400">{wh.capacityPct}% warehouse capacity used</p>
            </div>
          </div>
        ))}
      </div>

      {/* Auto-Restock Suggestions */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">Auto-Restock Recommendations</h2>
          </div>
          <span className="text-xs text-slate-400">Based on 30-day sell-through rate</span>
        </div>

        {/* Mobile card view */}
        <div className="divide-y divide-slate-100 md:hidden">
          {restockSuggestions.map((p) => (
            <div key={p._id} className="space-y-2.5 p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">{p.sku}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toast.success(`Purchase Order drafted for +${p.suggestedQty} × ${p.sku}`)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <RefreshCw className="h-3 w-3" /> Draft PO
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-[11px]">
                <span className="text-slate-500">
                  Current: <strong className="tabular-nums text-amber-700">{p.totalStock} units</strong>
                </span>
                <span className="text-slate-500">
                  Suggested: <strong className="tabular-nums text-indigo-700">+{p.suggestedQty} units</strong>
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Product</th>
                <th className="px-6 py-3">SKU</th>
                <th className="px-6 py-3">Current Stock</th>
                <th className="px-6 py-3">Suggested Reorder</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {restockSuggestions.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-semibold text-slate-900">{p.title}</td>
                  <td className="px-6 py-3.5 font-mono text-slate-500">{p.sku}</td>
                  <td className="px-6 py-3.5 font-semibold text-amber-700 tabular-nums">
                    {p.totalStock} units
                  </td>
                  <td className="px-6 py-3.5 font-bold text-indigo-700 tabular-nums">
                    +{p.suggestedQty} units
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toast.success(`Purchase Order drafted for +${p.suggestedQty} × ${p.sku}`)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RefreshCw className="h-3 w-3" /> Draft PO
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
