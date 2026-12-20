import { useEffect, useState } from 'react';
import { CreditCard, Banknote, Landmark, Smartphone, Pencil, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { paymentApi } from '../../api/payment.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';

const ICON_MAP = {
  cod: Banknote,
  sslcommerz: CreditCard,
  bkash: Smartphone,
  nagad: Smartphone,
  bank: Landmark,
};

const ONLINE_GATEWAY_IDS = ['sslcommerz', 'bkash', 'nagad'];

export function AdminPaymentsPage() {
  const { paymentGateways, toggleGateway, updateGateway } = useAdminMockStore();
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const [serverMethods, setServerMethods] = useState(null);

  useEffect(() => {
    paymentApi
      .getAvailableMethods()
      .then((data) => setServerMethods(data))
      .catch(() => setServerMethods(null));
  }, []);

  const startEdit = (gw) => {
    setEditingId(gw.id);
    setEditForm({ name: gw.name || '', description: gw.description || '' });
  };

  const saveEdit = (id) => {
    if (!editForm.name.trim()) {
      toast.error('Payment method title cannot be empty');
      return;
    }
    updateGateway(id, {
      name: editForm.name.trim(),
      description: editForm.description.trim(),
    });
    toast.success('Payment method updated');
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payment Gateways</h1>
        <p className="text-xs text-slate-500">
          Enable/disable checkout payment methods, edit titles &amp; subtitles, and configure gateway modes
        </p>
      </div>

      <div className="space-y-4">
        {paymentGateways.map((gw) => {
          const Icon = ICON_MAP[gw.id] || CreditCard;
          const isEditing = editingId === gw.id;

          return (
            <div key={gw.id} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="max-w-lg space-y-2.5 text-xs">
                        <div>
                          <label className="mb-1 block font-semibold text-slate-700">
                            Checkout Title
                          </label>
                          <input
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-900 outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-700">
                            Checkout Subtitle
                          </label>
                          <input
                            value={editForm.description}
                            onChange={(e) =>
                              setEditForm({ ...editForm, description: e.target.value })
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-700 outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => saveEdit(gw.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-indigo-600"
                          >
                            <Check className="h-3.5 w-3.5" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            <X className="h-3.5 w-3.5" /> Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-sm font-bold text-slate-900">{gw.name}</h3>
                          <StatusBadge status={gw.enabled ? 'ACTIVE' : 'INACTIVE'} />
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {gw.mode}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{gw.description}</p>
                      </>
                    )}

                    {ONLINE_GATEWAY_IDS.includes(gw.id) && (
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                        <div className="flex items-center gap-2 text-slate-600">
                          <span>Mode:</span>
                          <CustomSelect
                            value={gw.mode}
                            className="w-32"
                            onChange={(mode) => {
                              updateGateway(gw.id, { mode });
                              toast.success(`${gw.name} switched to ${mode}`);
                            }}
                            options={[
                              { value: 'SANDBOX', label: 'SANDBOX' },
                              { value: 'LIVE', label: 'LIVE' },
                            ]}
                          />
                        </div>
                        {gw.id === 'sslcommerz' && gw.storeId && (
                          <span className="text-slate-400">Store ID: {gw.storeId}</span>
                        )}
                        {serverMethods && (
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              serverMethods[gw.id]
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {serverMethods[gw.id]
                              ? 'Server Ready'
                              : `Set ${gw.id === 'bkash' ? 'BKASH_*' : gw.id === 'nagad' ? 'NAGAD_*' : 'SSLCZ_*'} in .env`}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEdit(gw)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                  )}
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
