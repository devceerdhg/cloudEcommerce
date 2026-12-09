import { Landmark, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { formatPrice } from '../../utils/formatPrice';

export function AdminFinancePage() {
  const settlements = useAdminMockStore((s) => s.settlements);

  const totalSettled = settlements.reduce((s, x) => s + x.settled, 0);
  const totalPending = settlements.reduce((s, x) => s + x.pending, 0);
  const totalFees = settlements.reduce((s, x) => s + x.fee, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Finance &amp; Settlements
          </h1>
          <p className="text-xs text-slate-500">
            Gateway &amp; courier COD reconciliation, pending payouts, and gateway fee ledger
          </p>
        </div>

        <button
          type="button"
          onClick={() => toast.success('Tax & Settlement ledger exported')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" /> Export Tax Report
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Settled</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatPrice(totalSettled)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Pending Payouts</p>
          <p className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">
            {formatPrice(totalPending)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Gateway &amp; COD Fees</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatPrice(totalFees)}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <Landmark className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Channel Reconciliation</h2>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-3">Channel</th>
              <th className="px-6 py-3">Settled</th>
              <th className="px-6 py-3">Pending</th>
              <th className="px-6 py-3">Fees</th>
              <th className="px-6 py-3 text-right">Next Payout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {settlements.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50/70">
                <td className="px-6 py-3.5 font-semibold text-slate-900">{row.channel}</td>
                <td className="px-6 py-3.5 font-semibold text-emerald-700 tabular-nums">
                  {formatPrice(row.settled)}
                </td>
                <td className="px-6 py-3.5 font-semibold text-amber-600 tabular-nums">
                  {formatPrice(row.pending)}
                </td>
                <td className="px-6 py-3.5 text-slate-500 tabular-nums">
                  {formatPrice(row.fee)}
                </td>
                <td className="px-6 py-3.5 text-right text-slate-600">{row.nextPayout}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
