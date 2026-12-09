import { CreditCard, Banknote, Landmark } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';

const ICON_MAP = {
  cod: Banknote,
  sslcommerz: CreditCard,
  bank: Landmark,
};

export function AdminPaymentsPage() {
  const { paymentGateways, toggleGateway, updateGateway } = useAdminMockStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payment Gateways</h1>
        <p className="text-xs text-slate-500">
          Manage checkout payment methods, SSLCommerz sandbox/live mode, and gateway credentials
        </p>
      </div>

      <div className="space-y-4">
        {paymentGateways.map((gw) => {
          const Icon = ICON_MAP[gw.id] || CreditCard;
          return (
            <div
              key={gw.id}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-bold text-slate-900">{gw.name}</h3>
                      <StatusBadge status={gw.enabled ? 'ACTIVE' : 'INACTIVE'} />
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {gw.mode}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{gw.description}</p>
                    {gw.id === 'sslcommerz' && (
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                        <label className="flex items-center gap-2 text-slate-600">
                          <span>Mode:</span>
                          <select
                            value={gw.mode}
                            onChange={(e) => {
                              updateGateway(gw.id, { mode: e.target.value });
                              toast.success(`SSLCommerz switched to ${e.target.value}`);
                            }}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-900 outline-none"
                          >
                            <option value="SANDBOX">SANDBOX</option>
                            <option value="LIVE">LIVE</option>
                          </select>
                        </label>
                        <span className="text-slate-400">Store ID: {gw.storeId}</span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    toggleGateway(gw.id);
                    toast.success(`${gw.name} ${gw.enabled ? 'disabled' : 'enabled'}`);
                  }}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    gw.enabled
                      ? 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                      : 'bg-slate-900 text-white hover:bg-indigo-600'
                  }`}
                >
                  {gw.enabled ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
