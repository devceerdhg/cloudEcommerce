import { RotateCcw, ShieldAlert, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';

export function AdminReturnsPage() {
  const { rmaRequests, fraudAlerts, updateRmaStatus, resolveFraudAlert } = useAdminMockStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Returns (RMA) &amp; Fraud Shield
        </h1>
        <p className="text-xs text-slate-500">
          Manage customer return/exchange requests, QC verification, and high-risk order flags
        </p>
      </div>

      {/* RMA Workflow */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <RotateCcw className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Return &amp; Exchange Requests (RMA)</h2>
        </div>

        <div className="divide-y divide-slate-100">
          {rmaRequests.map((rma) => (
            <div key={rma.id} className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-slate-900">{rma.id}</span>
                  <span className="text-slate-400">Order {rma.orderNumber}</span>
                  <StatusBadge status={rma.status === 'APPROVED' ? 'ACTIVE' : rma.status === 'REJECTED' ? 'CANCELLED' : 'PENDING'} />
                </div>
                <p className="font-semibold text-slate-800">{rma.item}</p>
                <p className="text-slate-500">
                  {rma.customer} · Reason: {rma.reason} · Value: {formatPrice(rma.amount)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateRmaStatus(rma.id, 'APPROVED');
                    toast.success(`${rma.id} approved for refund/exchange`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-emerald-600"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateRmaStatus(rma.id, 'REJECTED');
                    toast.success(`${rma.id} rejected`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fraud & Risk Scoring */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <ShieldAlert className="h-4 w-4 text-rose-600" />
          <h2 className="text-sm font-bold text-slate-900">Fraud &amp; Risk Scoring Alerts</h2>
        </div>

        <div className="divide-y divide-slate-100">
          {fraudAlerts.map((alert) => (
            <div key={alert.id} className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-slate-900">{alert.orderNumber}</span>
                  <span className="rounded-md bg-rose-50 px-2 py-0.5 font-bold text-rose-700 tabular-nums">
                    Risk Score: {alert.score}/100
                  </span>
                  <StatusBadge status={alert.status === 'CLEARED' ? 'ACTIVE' : 'CANCELLED'} />
                </div>
                <p className="font-semibold text-slate-800">
                  {alert.customer} ({alert.phone}) · {formatPrice(alert.amount)}
                </p>
                <p className="text-rose-600">{alert.reason}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resolveFraudAlert(alert.id, 'CLEARED');
                    toast.success('Order verified and cleared');
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Mark Safe
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resolveFraudAlert(alert.id, 'BLOCKED');
                    toast.success('Order held & phone flagged');
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                >
                  Block Order
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
