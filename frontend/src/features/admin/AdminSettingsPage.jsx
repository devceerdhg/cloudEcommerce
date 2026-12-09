import { useState } from 'react';
import { Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';

export function AdminSettingsPage() {
  const { generalSettings, updateGeneralSettings } = useAdminMockStore();
  const [form, setForm] = useState(generalSettings);

  const handleSave = (e) => {
    e.preventDefault();
    updateGeneralSettings({
      ...form,
      taxRate: Number(form.taxRate || 0),
      lowStockThreshold: Number(form.lowStockThreshold || 8),
    });
    toast.success('Store settings saved');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">General Settings</h1>
        <p className="text-xs text-slate-500">
          Store identity, tax &amp; currency preferences, inventory alerts, and SEO metadata
        </p>
      </div>

      <form onSubmit={handleSave} className="max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-xs sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Store Name</label>
            <input
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Tagline</label>
            <input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Support Email</label>
            <input
              type="email"
              value={form.supportEmail}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Support Phone</label>
            <input
              value={form.supportPhone}
              onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Default Currency</label>
            <input
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Order Prefix</label>
            <input
              value={form.orderPrefix}
              onChange={(e) => setForm({ ...form, orderPrefix: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">VAT / Tax Rate (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Low Stock Threshold</label>
            <input
              type="number"
              min="1"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-5">
          <h3 className="font-bold text-slate-900">SEO &amp; Store Status</h3>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Meta Title</label>
            <input
              value={form.seoTitle}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Meta Description</label>
            <textarea
              rows={2}
              value={form.seoDescription}
              onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 pt-1 font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.maintenanceMode}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              className="rounded border-slate-300"
            />
            Enable Storefront Maintenance Mode
          </label>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600"
        >
          <Save className="h-3.5 w-3.5" /> Save Settings
        </button>
      </form>
    </div>
  );
}
