import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Save, Lock, ShieldCheck, RefreshCw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { DEFAULT_CHECKOUT_CONFIG, useAdminMockStore } from '../../store/adminMockStore';
import { clearAppCache } from '../../utils/clearCache';
import { useConfirm } from '../../components/common/ConfirmDialog';

export function AdminSettingsPage() {
  const { confirm } = useConfirm();
  const {
    generalSettings,
    updateGeneralSettings,
    checkoutConfig: rawCheckoutConfig,
    updateCheckoutConfig,
    toggleShippingField,
    updateShippingField,
    resetStoreConfigOnServer,
  } = useAdminMockStore();
  const checkoutConfig = rawCheckoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
  const shippingFields = checkoutConfig.shippingFields ?? DEFAULT_CHECKOUT_CONFIG.shippingFields;
  const [form, setForm] = useState(generalSettings);
  const queryClient = useQueryClient();
  const [clearingCache, setClearingCache] = useState(false);

  const handleClearApiCache = async () => {
    setClearingCache(true);
    try {
      await clearAppCache(queryClient);
      toast.success('API & browser cache cleared');
    } finally {
      setClearingCache(false);
    }
  };

  const handleResetLocalCache = async () => {
    const ok = await confirm({
      title: 'Reset Storefront Customizations?',
      message:
        'Reset saved storefront appearance & checkout customizations in database to default?',
      confirmText: 'Reset to Default',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    try {
      await resetStoreConfigOnServer();
      toast.success('Database store settings reset to default');
    } catch {
      toast.error('Unable to reset database store settings');
    }
  };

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

      {/* Checkout & Shipping Details Customization */}
      <div className="max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-xs">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <ShieldCheck className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Checkout Authentication &amp; Shipping Fields
            </h2>
            <p className="text-xs text-slate-500">
              Control guest checkout login policy and customize Shipping Details fields
            </p>
          </div>
        </div>

        {/* Login Required vs Optional */}
        <div className="space-y-2.5">
          <label className="block font-bold text-slate-800">Checkout Login Requirement</label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                !checkoutConfig.requireLogin
                  ? 'border-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <input
                type="radio"
                name="checkoutLoginMode"
                checked={!checkoutConfig.requireLogin}
                onChange={() => {
                  updateCheckoutConfig({ requireLogin: false });
                  toast.success('Guest checkout enabled (Login Optional)');
                }}
              />
              <div>
                <span className="block font-bold text-slate-900">Optional (Guest Checkout)</span>
                <span className="text-[11px] text-slate-500">
                  Customers can order without logging in, or optionally sign in / sign up.
                </span>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                checkoutConfig.requireLogin
                  ? 'border-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <input
                type="radio"
                name="checkoutLoginMode"
                checked={Boolean(checkoutConfig.requireLogin)}
                onChange={() => {
                  updateCheckoutConfig({ requireLogin: true });
                  toast.success('Login is now required for checkout');
                }}
              />
              <div>
                <span className="block font-bold text-slate-900">Login Required</span>
                <span className="text-[11px] text-slate-500">
                  Customers must sign in or create an account before placing an order.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Shipping Details Fields */}
        <div className="space-y-3 border-t border-slate-100 pt-5">
          <div>
            <h3 className="font-bold text-slate-900">Shipping Details Fields</h3>
            <p className="text-[11px] text-slate-500">
              Enable, disable, or rename fields. Full Name, Phone Number, and Street Address are locked as mandatory.
            </p>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {Object.entries(shippingFields).map(([key, field]) => (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-[200px] flex-1 items-center gap-3">
                  <input
                    value={field.label}
                    onChange={(e) => updateShippingField(key, { label: e.target.value })}
                    className="h-9 w-full max-w-[220px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500"
                  />
                  {field.locked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      <Lock className="h-3 w-3" /> Always Required
                    </span>
                  )}
                </div>

                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    disabled={field.locked}
                    checked={field.locked ? true : field.enabled !== false}
                    onChange={() => {
                      toggleShippingField(key);
                      toast.success(
                        `${field.label} ${field.enabled ? 'disabled' : 'enabled'}`
                      );
                    }}
                  />
                  <span>{field.locked ? 'Locked On' : field.enabled ? 'Enabled' : 'Disabled'}</span>
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cache & Storage Management */}
      <div className="max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <RefreshCw className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Cache &amp; Storage Management</h2>
            <p className="text-xs text-slate-500">
              Clear cached API responses, browser cache storage, or reset local storefront customization cache
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={clearingCache}
            onClick={handleClearApiCache}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${clearingCache ? 'animate-spin' : ''}`} />
            {clearingCache ? 'Clearing...' : 'Clear API & Browser Cache'}
          </button>

          <button
            type="button"
            onClick={handleResetLocalCache}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset DB Store Settings
          </button>
        </div>
      </div>
    </div>
  );
}
