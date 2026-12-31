import { useState } from 'react';
import { Truck, Plus, X, Pencil, Check, Save, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  DEFAULT_CHECKOUT_CONFIG,
  DEFAULT_DELIVERY_METHODS,
  useAdminMockStore,
} from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

export function AdminShippingPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canManageShipping = hasPermission(currentUser, 'settings.shipping');
  const {
    shippingZones,
    toggleShippingZone,
    addShippingZone,
    deliveryMethods: rawDeliveryMethods,
    toggleDeliveryMethod,
    updateDeliveryMethod,
    checkoutConfig: rawCheckoutConfig,
    updateCheckoutConfig,
  } = useAdminMockStore();

  const deliveryMethods = rawDeliveryMethods ?? DEFAULT_DELIVERY_METHODS;
  const standardMethod =
    deliveryMethods.find((m) => m.id === 'STANDARD') || DEFAULT_DELIVERY_METHODS[0];
  const checkoutConfig = rawCheckoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
  const showDeliverySelector = checkoutConfig.showDeliveryMethodSelector !== false;

  const [rateDraft, setRateDraft] = useState(null);
  const rateForm = rateDraft ?? {
    feeDhaka: String(standardMethod.feeDhaka ?? 70),
    feeOutside: String(standardMethod.feeOutside ?? 120),
    freeAbove: standardMethod.freeAbove ? String(standardMethod.freeAbove) : '',
  };
  const setRateForm = (next) => setRateDraft(next);

  const [editingMethodId, setEditingMethodId] = useState(null);
  const [methodForm, setMethodForm] = useState({
    title: '',
    subtitle: '',
    feeDhaka: '70',
    feeOutside: '120',
    freeAbove: '',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [zoneForm, setZoneForm] = useState({
    name: '',
    regions: '',
    standardRate: '100',
    expressRate: '180',
    freeAbove: '3000',
    estimatedDays: '2–4 Business Days',
  });

  const handleSaveBaseRates = (e) => {
    e.preventDefault();
    if (!canManageShipping) return;
    updateDeliveryMethod('STANDARD', {
      feeDhaka: Number(rateForm.feeDhaka || 0),
      feeOutside: Number(rateForm.feeOutside || 0),
      freeAbove: rateForm.freeAbove === '' || Number(rateForm.freeAbove) <= 0
        ? null
        : Number(rateForm.freeAbove),
    });
    setRateDraft(null);
    toast.success('Delivery charge rules saved to database');
  };

  const handleAddZone = (e) => {
    e.preventDefault();
    if (!canManageShipping) return;
    addShippingZone({
      name: zoneForm.name,
      regions: zoneForm.regions,
      standardRate: Number(zoneForm.standardRate),
      expressRate: Number(zoneForm.expressRate),
      freeAbove: Number(zoneForm.freeAbove),
      estimatedDays: zoneForm.estimatedDays,
      enabled: true,
    });
    toast.success('Shipping zone added');
    setModalOpen(false);
    setZoneForm({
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Delivery Charges &amp; Shipping
        </h1>
        <p className="text-xs text-slate-500">
          Set inside/outside Dhaka delivery fees and control whether the Delivery Method selector appears on Checkout
        </p>
      </div>

      {/* 1. Core Delivery Charge Rules (Always Active) */}
      <form
        onSubmit={handleSaveBaseRates}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-sm font-bold text-slate-900">
            Default Delivery Charge Rules (Always Active)
          </h2>
          <p className="text-xs text-slate-500">
            These rates automatically apply at Checkout and on the server—even if you hide the Delivery Method box
          </p>
        </div>

        <div className="mt-4 grid gap-4 text-xs sm:grid-cols-4">
          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">
              Inside Dhaka Fee (৳)
            </label>
            <input
              type="number"
              min="0"
              required
              value={rateForm.feeDhaka}
              onChange={(e) => setRateForm({ ...rateForm, feeDhaka: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 font-semibold text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">
              Outside Dhaka Fee (৳)
            </label>
            <input
              type="number"
              min="0"
              required
              value={rateForm.feeOutside}
              onChange={(e) => setRateForm({ ...rateForm, feeOutside: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 font-semibold text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">
              Free Delivery Over (৳)
            </label>
            <input
              type="number"
              min="0"
              placeholder="Leave empty for none"
              value={rateForm.freeAbove}
              onChange={(e) => setRateForm({ ...rateForm, freeAbove: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-end">
            {canManageShipping && (
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-indigo-600"
              >
                <Save className="h-3.5 w-3.5" /> Save Rates
              </button>
            )}
          </div>
        </div>
      </form>

      {/* 2. Checkout Delivery Method Selector Visibility & Options */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Checkout Delivery Method Box</h2>
            <p className="text-xs text-slate-500">
              Show or hide the Delivery Method selection cards on Checkout. Hiding it keeps your Default Delivery Charge Rules active.
            </p>
          </div>

          {canManageShipping && (
            <button
              type="button"
              onClick={() => {
                updateCheckoutConfig({ showDeliveryMethodSelector: !showDeliverySelector });
                toast.success(
                  showDeliverySelector
                    ? 'Delivery Method selector hidden on Checkout (charges still apply)'
                    : 'Delivery Method selector shown on Checkout'
                );
              }}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:w-auto ${
                showDeliverySelector
                  ? 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  : 'bg-slate-900 text-white hover:bg-indigo-600'
              }`}
            >
              {showDeliverySelector ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-emerald-600" /> Visible on Checkout (Hide)
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> Hidden on Checkout (Show)
                </>
              )}
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {deliveryMethods.map((method) => {
            const isEditing = editingMethodId === method.id;
            return (
              <div
                key={method.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
              >
                {isEditing ? (
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">Title</label>
                      <input
                        value={methodForm.title}
                        onChange={(e) => setMethodForm({ ...methodForm, title: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">Subtitle</label>
                      <input
                        value={methodForm.subtitle}
                        onChange={(e) => setMethodForm({ ...methodForm, subtitle: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">Dhaka (৳)</label>
                        <input
                          type="number"
                          min="0"
                          value={methodForm.feeDhaka}
                          onChange={(e) =>
                            setMethodForm({ ...methodForm, feeDhaka: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Outside (৳)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={methodForm.feeOutside}
                          onChange={(e) =>
                            setMethodForm({ ...methodForm, feeOutside: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Free Over (৳)
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="None"
                          value={methodForm.freeAbove}
                          onChange={(e) =>
                            setMethodForm({ ...methodForm, freeAbove: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!methodForm.title.trim()) {
                            toast.error('Title is required');
                            return;
                          }
                          updateDeliveryMethod(method.id, {
                            title: methodForm.title.trim(),
                            subtitle: methodForm.subtitle.trim(),
                            feeDhaka: Number(methodForm.feeDhaka || 0),
                            feeOutside: Number(methodForm.feeOutside || 0),
                            freeAbove:
                              methodForm.freeAbove === '' ? null : Number(methodForm.freeAbove),
                          });
                          toast.success(`${methodForm.title} updated`);
                          setEditingMethodId(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-indigo-600"
                      >
                        <Check className="h-3.5 w-3.5" /> Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMethodId(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Truck className="h-4 w-4 text-indigo-600" />
                          <h3 className="text-sm font-bold text-slate-900">{method.title}</h3>
                        </div>
                        <StatusBadge status={method.enabled ? 'ACTIVE' : 'INACTIVE'} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{method.subtitle}</p>
                      <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-medium text-slate-600">
                        <span>Dhaka: {formatPrice(method.feeDhaka)}</span>
                        <span>•</span>
                        <span>Outside: {formatPrice(method.feeOutside)}</span>
                        {method.freeAbove ? (
                          <>
                            <span>•</span>
                            <span className="text-emerald-700">
                              Free over {formatPrice(method.freeAbove)}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    {canManageShipping && (
                      <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMethodId(method.id);
                            setMethodForm({
                              title: method.title,
                              subtitle: method.subtitle,
                              feeDhaka: String(method.feeDhaka ?? 0),
                              feeOutside: String(method.feeOutside ?? 0),
                              freeAbove: method.freeAbove ? String(method.freeAbove) : '',
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleDeliveryMethod(method.id);
                            toast.success(
                              `${method.title} ${method.enabled ? 'disabled' : 'enabled'}`
                            );
                          }}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            method.enabled
                              ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                              : 'bg-slate-900 text-white hover:bg-indigo-600'
                          }`}
                        >
                          {method.enabled ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Regional Delivery Coverage (Reference) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Regional Coverage &amp; ETA</h2>
            <p className="text-xs text-slate-500">
              Manage courier coverage areas and estimated delivery timelines
            </p>
          </div>
          {canManageShipping && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add Area
            </button>
          )}
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          {shippingZones.map((zone) => (
            <div
              key={zone.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{zone.name}</span>
                  <StatusBadge status={zone.enabled ? 'ACTIVE' : 'INACTIVE'} />
                  <span className="text-[11px] text-slate-400">· {zone.estimatedDays}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">{zone.regions}</p>
              </div>
              {canManageShipping && (
                <button
                  type="button"
                  onClick={() => {
                    toggleShippingZone(zone.id);
                    toast.success(`${zone.name} ${zone.enabled ? 'paused' : 'activated'}`);
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {zone.enabled ? 'Pause' : 'Activate'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {modalOpen && canManageShipping && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Add Coverage Area</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddZone} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Area Name</label>
                <input
                  required
                  value={zoneForm.name}
                  onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
                  placeholder="e.g. Khulna Division"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Covered Regions</label>
                <input
                  required
                  value={zoneForm.regions}
                  onChange={(e) => setZoneForm({ ...zoneForm, regions: e.target.value })}
                  placeholder="Khulna, Jessore, Satkhira"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Estimated Delivery</label>
                <input
                  value={zoneForm.estimatedDays}
                  onChange={(e) => setZoneForm({ ...zoneForm, estimatedDays: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 py-2.5 font-semibold text-white hover:bg-indigo-600"
              >
                Save Area
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
