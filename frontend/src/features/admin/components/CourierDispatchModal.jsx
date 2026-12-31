import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, PackageCheck, Printer, Truck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { courierApi } from '../../../api/courier.api';
import { CustomSelect } from '../../../components/common/FormControls';
import { formatPrice } from '../../../utils/formatPrice';
import { printCourierPackingSlips } from '../../../utils/invoicePrinter';

export function CourierDispatchModal({ orders = [], open, onClose, onDispatched }) {
  const queryClient = useQueryClient();

  const { data: couriers = [] } = useQuery({
    queryKey: ['admin', 'couriers'],
    queryFn: courierApi.getCouriers,
    enabled: open,
  });

  const enabledCouriers = useMemo(() => {
    const active = couriers.filter((c) => c.enabled !== false);
    return active.length > 0 ? active : couriers;
  }, [couriers]);

  const defaultProviderId = useMemo(() => {
    const def = enabledCouriers.find((c) => c.isDefault) || enabledCouriers[0];
    return def?.providerId || 'steadfast';
  }, [enabledCouriers]);

  const [providerId, setProviderId] = useState('');
  const [mode, setMode] = useState('AUTO');
  const [weightKg, setWeightKg] = useState('0.5');
  const [deliveryChargeOverride, setDeliveryChargeOverride] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [note, setNote] = useState('');
  const [markAsShipped, setMarkAsShipped] = useState(true);
  const [rebook, setRebook] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [prevOpen, setPrevOpen] = useState(false);

  if (open && !prevOpen) {
    setPrevOpen(true);
    setProviderId((prev) => prev || defaultProviderId);
    setMode('AUTO');
    setWeightKg('0.5');
    setDeliveryChargeOverride('');
    setTrackingNumber('');
    setNote('');
    setMarkAsShipped(true);
    setRebook(orders.length === 1 && Boolean(orders[0]?.tracking?.trackingNumber));
    setResult(null);
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  const activeProvider =
    enabledCouriers.find((c) => c.providerId === (providerId || defaultProviderId)) ||
    enabledCouriers[0];

  const isApiModeActive = Boolean(activeProvider?.supportsApi && mode !== 'MANUAL');
  const preflightWarnings = useMemo(() => {
    if (!open || orders.length === 0 || !activeProvider || !isApiModeActive) return [];
    const list = [];
    const creds = activeProvider.credentials || {};
    const weightNum = Number(weightKg);

    // Check API credentials completeness
    if (activeProvider.type === 'PATHAO') {
      if (!creds.clientId || !creds.clientSecret || !creds.username || !creds.password || !creds.storeId) {
        list.push('Pathao API credentials or Store ID incomplete — save all 5 fields in Couriers → Providers & API Setup.');
      } else if (!Number.isInteger(Number(creds.storeId)) || Number(creds.storeId) <= 0) {
        list.push('Pathao Store ID must be a valid positive number.');
      }
      if (Number.isNaN(weightNum) || weightNum < 0.5 || weightNum > 10) {
        list.push(`Parcel weight (${weightKg} kg) must be between 0.5 kg and 10 kg for Pathao.`);
      }
    } else if (activeProvider.type === 'CARRYBEE') {
      if (!creds.clientId || !creds.clientSecret || !creds.clientContext || !creds.storeId) {
        list.push('Carrybee API credentials or Store ID incomplete — save all 4 fields in Couriers → Providers & API Setup.');
      }
      if (Number.isNaN(weightNum) || weightNum <= 0) {
        list.push('Parcel weight must be greater than 0 kg.');
      }
    } else if (activeProvider.type === 'STEADFAST') {
      if (!creds.apiKey || !creds.secretKey) {
        list.push('Steadfast API Key / Secret Key not set — booking will fall back to Manual mode.');
      }
    } else if (activeProvider.type === 'REDX') {
      if (!creds.apiToken) {
        list.push('RedX API Token not set — booking will fall back to Manual mode.');
      }
    }

    // Check each order's recipient fields
    orders.forEach((o) => {
      const name = String(o.shippingAddress?.fullName || '').trim();
      const rawPhone = String(o.shippingAddress?.phone || '').replace(/\D/g, '');
      const phone = rawPhone.startsWith('880') ? rawPhone.slice(2) : rawPhone.startsWith('88') && rawPhone.length >= 12 ? rawPhone.slice(2) : !rawPhone.startsWith('0') && rawPhone.length === 10 ? `0${rawPhone}` : rawPhone;
      const altRaw = String(o.shippingAddress?.additionalPhone || '').trim();
      const altDigits = altRaw.replace(/\D/g, '');
      const altPhone = altDigits.startsWith('880') ? altDigits.slice(2) : altDigits.startsWith('88') && altDigits.length >= 12 ? altDigits.slice(2) : !altDigits.startsWith('0') && altDigits.length === 10 ? `0${altDigits}` : altDigits;
      const address = [o.shippingAddress?.street, o.shippingAddress?.city]
        .map((s) => String(s || '').trim())
        .filter(Boolean)
        .join(', ');

      const rowIssues = [];
      if (!name || name.length < (activeProvider.type === 'PATHAO' ? 3 : 2)) {
        rowIssues.push('name too short');
      }
      if (!/^01[3-9]\d{8}$/.test(phone.slice(0, 11))) {
        rowIssues.push('invalid 11-digit phone');
      }
      if (altRaw && !/^01[3-9]\d{8}$/.test(altPhone.slice(0, 11))) {
        rowIssues.push('invalid alt phone');
      }
      if (activeProvider.type === 'PATHAO') {
        if (address.length < 10) rowIssues.push(`address too short (${address.length}/10 chars)`);
        else if (address.length > 220) rowIssues.push(`address too long (${address.length}/220 chars)`);
      } else if (address.length < 5) {
        rowIssues.push('address too short');
      }
      if (rowIssues.length > 0) {
        list.push(`${o.orderNumber}: ${rowIssues.join(', ')}`);
      }
    });

    return list;
  }, [open, activeProvider, isApiModeActive, orders, weightKg]);

  const hasBlockingApiErrors =
    isApiModeActive &&
    preflightWarnings.length > 0 &&
    !(
      (activeProvider?.type === 'STEADFAST' && (!activeProvider.credentials?.apiKey || !activeProvider.credentials?.secretKey)) ||
      (activeProvider?.type === 'REDX' && !activeProvider.credentials?.apiToken)
    );

  if (!open || orders.length === 0) return null;

  const totalCod = orders.reduce(
    (sum, o) =>
      sum +
      (o.paymentMethod === 'COD' && o.paymentStatus !== 'PAID' ? Number(o.totalAmount || 0) : 0),
    0
  );
  const alreadyBookedCount = orders.filter((o) => Boolean(o.tracking?.trackingNumber)).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeProvider) {
      toast.error('No courier provider configured');
      return;
    }
    if (hasBlockingApiErrors) {
      toast.error('Please fix the validation warnings before dispatching via API.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await courierApi.dispatchOrders({
        orderIds: orders.map((o) => o._id),
        providerId: activeProvider.providerId,
        mode,
        markAsShipped,
        rebook,
        weightKg: Number(weightKg) || 0.5,
        deliveryChargeOverride:
          deliveryChargeOverride !== '' ? Number(deliveryChargeOverride) : undefined,
        trackingNumber: orders.length === 1 ? trackingNumber : '',
        note,
      });

      setResult(res);
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'courier-ledger'] });
      toast.success(
        `Booked ${res.summary?.booked || 0} of ${res.summary?.requested || orders.length} order(s)`
      );
      onDispatched?.(res);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Courier dispatch failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Truck className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {orders.length === 1
                  ? `Courier Entry · ${orders[0].orderNumber}`
                  : `Bulk Courier Entry (${orders.length} Orders)`}
              </h2>
              <p className="text-[11px] text-slate-500">
                Assign courier, book parcel via API or Manual tracking, and record COD charges
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3.5 text-xs sm:p-5">
          {/* Batch Summary */}
          <div className="mb-4 grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 sm:gap-2.5 sm:p-3.5">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase text-slate-400">Selected</p>
              <p className="mt-0.5 truncate text-xs font-bold text-slate-900 sm:text-sm">{orders.length} Order(s)</p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase text-slate-400">Total COD</p>
              <p className="mt-0.5 truncate text-xs font-bold text-slate-900 tabular-nums sm:text-sm">
                {formatPrice(totalCod)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase text-slate-400">Already Booked</p>
              <p className="mt-0.5 truncate text-xs font-bold text-amber-600 sm:text-sm">{alreadyBookedCount}</p>
            </div>
          </div>

          {result ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Dispatched {result.succeeded?.length || 0} order(s) successfully
                </div>
                {result.succeeded?.length > 0 && (
                  <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto text-[11px] text-emerald-900">
                    {result.succeeded.map((o) => (
                      <div
                        key={o._id}
                        className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-white/80 px-2.5 py-1.5"
                      >
                        <span className="font-mono font-semibold">{o.orderNumber}</span>
                        <span className="break-all font-mono text-slate-700">
                          {o.tracking?.courierName} · {o.tracking?.trackingNumber}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {result.failed?.length > 0 && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
                  <div className="flex items-center gap-2 font-bold text-rose-900">
                    <AlertCircle className="h-4 w-4 text-rose-600" />
                    Skipped / Failed ({result.failed.length})
                  </div>
                  <ul className="mt-2 space-y-1 text-[11px] text-rose-800">
                    {result.failed.map((f, i) => (
                      <li key={i}>
                        <strong>{f.orderNumber}:</strong> {f.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {result.succeeded?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const ok = printCourierPackingSlips(result.succeeded);
                      if (!ok) toast.error('Please allow pop-ups to print packing slips');
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print Courier Slips ({result.succeeded.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[38px] rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-slate-800"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form id="courier-dispatch-form" onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Courier Provider
                  </label>
                  <CustomSelect
                    value={activeProvider?.providerId || ''}
                    onChange={(val) => setProviderId(val)}
                    options={enabledCouriers.map((c) => ({
                      value: c.providerId,
                      label: `${c.name} (${c.supportsApi ? 'API / Manual' : 'Manual'})`,
                    }))}
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Booking Mode</label>
                  <CustomSelect
                    value={mode}
                    onChange={(val) => setMode(val)}
                    options={[
                      {
                        value: 'AUTO',
                        label: activeProvider?.supportsApi
                          ? 'Auto (Live API if keys set, else Manual)'
                          : 'Auto (Manual Consignment)',
                      },
                      { value: 'MANUAL', label: 'Force Manual Entry / Generate Code' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Parcel Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Delivery Charge Override (৳ Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={deliveryChargeOverride}
                    onChange={(e) => setDeliveryChargeOverride(e.target.value)}
                    placeholder={`Default ৳${activeProvider?.baseChargeDhaka || 70} / ৳${activeProvider?.baseChargeOutside || 120}`}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {orders.length === 1 && (mode === 'MANUAL' || !activeProvider?.supportsApi) && (
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Tracking / Consignment Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Leave blank to auto-generate tracking code"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 font-mono outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Delivery Instruction / Rider Note
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional courier instruction (e.g. Fragile, call before delivery)"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={markAsShipped}
                    onChange={(e) => setMarkAsShipped(e.target.checked)}
                  />
                  Automatically update order status to SHIPPED
                </label>
                {alreadyBookedCount > 0 && (
                  <label className="flex items-center gap-2 font-semibold text-amber-800">
                    <input
                      type="checkbox"
                      checked={rebook}
                      onChange={(e) => setRebook(e.target.checked)}
                    />
                    Re-book {alreadyBookedCount} order(s) that already have tracking numbers
                  </label>
                )}
              </div>

              {preflightWarnings.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      {hasBlockingApiErrors
                        ? 'Dispatch Blocked — Fix Validation Issues'
                        : 'Courier Warning'}
                    </span>
                  </div>
                  <ul className="list-disc space-y-0.5 pl-5 text-[11px]">
                    {preflightWarnings.map((msg, i) => (
                      <li key={i}>{msg}</li>
                    ))}
                  </ul>
                  {hasBlockingApiErrors && (
                    <p className="text-[10px] font-medium text-amber-800">
                      Update the order details / weight / credentials, or switch Booking Mode to Manual.
                    </p>
                  )}
                </div>
              )}

            </form>
          )}
        </div>

        {!result && (
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-xs sm:px-5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="courier-dispatch-form"
              disabled={submitting || hasBlockingApiErrors}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PackageCheck className="h-4 w-4" />
              {submitting
                ? 'Dispatching...'
                : orders.length === 1
                  ? 'Confirm Courier Entry'
                  : `Dispatch ${orders.length} Orders`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
