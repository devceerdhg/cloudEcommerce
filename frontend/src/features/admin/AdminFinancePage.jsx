import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Landmark } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { courierApi } from '../../api/courier.api';
import { formatPrice } from '../../utils/formatPrice';

export function AdminFinancePage() {
  const { data: ledger, isLoading: ledgerLoading } = useQuery({
    queryKey: ['admin', 'courier-ledger', 'finance-overview'],
    queryFn: () => courierApi.getLedger({ limit: 5 }),
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin', 'analytics', '365d'],
    queryFn: () => adminApi.getAnalytics('365d'),
  });

  const courierSummary = ledger?.summary || {};
  const byCourier = ledger?.byCourier || [];

  const sslMix = (analytics?.paymentMix || []).find((m) => m.method === 'SSLCOMMERZ');
  const sslRevenue = sslMix?.revenue || 0;
  const sslFee = Math.round(sslRevenue * 0.025);
  const sslSettled = Math.max(0, sslRevenue - sslFee);

  const channels = [
    ...(sslRevenue > 0
      ? [
          {
            id: 'sslcommerz',
            channel: 'SSLCommerz (Cards & Mobile Wallets)',
            settled: sslSettled,
            pending: 0,
            fee: sslFee,
            meta: `${sslMix?.orders || 0} online orders`,
            link: '/admin/payments',
          },
        ]
      : []),
    ...byCourier.map((c) => ({
      id: `courier-${c.courierId}`,
      channel: `${c.courierName} (COD Courier)`,
      settled: c.settledAmount,
      pending: c.pendingPayout,
      fee: c.deliveryCharges + c.codFees,
      meta: `${c.parcels} parcels · ${c.delivered} delivered`,
      link: '/admin/couriers',
    })),
  ];

  const totalSettled = channels.reduce((s, x) => s + x.settled, 0);
  const totalPending = channels.reduce((s, x) => s + x.pending, 0);
  const totalFees = channels.reduce((s, x) => s + x.fee, 0);

  const handleExportCsv = () => {
    if (channels.length === 0) return;
    const rows = [
      ['Channel', 'Settled (BDT)', 'Pending (BDT)', 'Fees & Delivery (BDT)', 'Details'],
      ...channels.map((c) => [`"${c.channel}"`, c.settled, c.pending, c.fee, `"${c.meta}"`]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finance-reconciliation-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Settlement ledger exported');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Finance &amp; Settlements
          </h1>
          <p className="text-xs text-slate-500">
            Live gateway &amp; courier COD reconciliation, pending payouts, and fee ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/couriers"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
          >
            Manage Courier Settlements <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            disabled={channels.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export Ledger
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Settled</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatPrice(totalSettled)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Courier COD settled: {formatPrice(courierSummary.totalSettled || 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Pending Courier Payouts</p>
          <p className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">
            {formatPrice(totalPending)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Across {courierSummary.totalParcels || 0} dispatched parcel(s)
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Gateway &amp; Courier Fees</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatPrice(totalFees)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Courier delivery + COD commissions included
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <Landmark className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Channel Reconciliation</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Channel</th>
                <th className="px-6 py-3">Settled</th>
                <th className="px-6 py-3">Pending Payout</th>
                <th className="px-6 py-3">Fees &amp; Charges</th>
                <th className="px-6 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledgerLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                    Loading reconciliation data...
                  </td>
                </tr>
              ) : channels.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                    No courier or online payment settlements recorded yet.
                  </td>
                </tr>
              ) : (
                channels.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">
                      <Link to={row.link} className="hover:text-indigo-600 hover:underline">
                        {row.channel}
                      </Link>
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-emerald-700 tabular-nums">
                      {formatPrice(row.settled)}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-amber-600 tabular-nums">
                      {formatPrice(row.pending)}
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 tabular-nums">
                      {formatPrice(row.fee)}
                    </td>
                    <td className="px-6 py-3.5 text-right text-slate-600">{row.meta}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
