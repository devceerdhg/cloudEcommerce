import { useState } from 'react';
import { Truck, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';

export function AdminShippingPage() {
  const { shippingZones, toggleShippingZone, updateShippingZone, addShippingZone } =
    useAdminMockStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    regions: '',
    standardRate: '100',
    expressRate: '180',
    freeAbove: '3000',
    estimatedDays: '2–4 Business Days',
  });

  const handleAdd = (e) => {
    e.preventDefault();
    addShippingZone({
      name: form.name,
      regions: form.regions,
      standardRate: Number(form.standardRate),
      expressRate: Number(form.expressRate),
      freeAbove: Number(form.freeAbove),
      estimatedDays: form.estimatedDays,
      enabled: true,
    });
    toast.success('Shipping zone added');
    setModalOpen(false);
    setForm({
      name: '',
      regions: '',
      standardRate: '100',
      expressRate: '180',
      freeAbove: '3000',
      estimatedDays: '2–4 Business Days',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Shipping Zones</h1>
          <p className="text-xs text-slate-500">
            Configure regional delivery rates, express fees, and free-shipping thresholds
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-600"
        >
          <Plus className="h-3.5 w-3.5" /> Add Zone
        </button>
      </div>

      <div className="grid gap-4">
        {shippingZones.map((zone) => (
          <div
            key={zone.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Truck className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-bold text-slate-900">{zone.name}</h3>
                <StatusBadge status={zone.enabled ? 'ACTIVE' : 'INACTIVE'} />
              </div>
              <p className="text-xs text-slate-500">{zone.regions}</p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-600 tabular-nums">
                <span>Standard: <strong>{formatPrice(zone.standardRate)}</strong></span>
                <span>•</span>
                <span>Express: <strong>{formatPrice(zone.expressRate)}</strong></span>
                <span>•</span>
                <span>Free over: <strong>{formatPrice(zone.freeAbove)}</strong></span>
                <span>•</span>
                <span>ETA: {zone.estimatedDays}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextStd = window.prompt('Standard Shipping Fee (৳):', String(zone.standardRate));
                  if (nextStd !== null && !Number.isNaN(Number(nextStd))) {
                    updateShippingZone(zone.id, { standardRate: Number(nextStd) });
                    toast.success('Shipping rate updated');
                  }
                }}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Edit Rate
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleShippingZone(zone.id);
                  toast.success(`${zone.name} ${zone.enabled ? 'disabled' : 'enabled'}`);
                }}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {zone.enabled ? 'Disable' : 'Enable'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="animate-modal-pop w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Add Shipping Zone</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Zone Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Chattogram Metro"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Regions Covered</label>
                <input
                  required
                  value={form.regions}
                  onChange={(e) => setForm({ ...form, regions: e.target.value })}
                  placeholder="Agrabad, Nasimabad, Halishahar..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Standard (৳)</label>
                  <input
                    type="number"
                    required
                    value={form.standardRate}
                    onChange={(e) => setForm({ ...form, standardRate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Express (৳)</label>
                  <input
                    type="number"
                    required
                    value={form.expressRate}
                    onChange={(e) => setForm({ ...form, expressRate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Free Above</label>
                  <input
                    type="number"
                    required
                    value={form.freeAbove}
                    onChange={(e) => setForm({ ...form, freeAbove: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-indigo-600"
                >
                  Save Zone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
