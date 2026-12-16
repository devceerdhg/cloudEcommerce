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

  if (!open || orders.length === 0) return null;

  const activeProvider =
    enabledCouriers.find((c) => c.providerId === (providerId || defaultProviderId)) ||
    enabledCouriers[0];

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
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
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
        <div className="min-h-0 flex-1 overflow-y-auto p-5 text-xs">
          {/* Batch Summary */}
          <div className="mb-4 grid grid-cols-3 gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <p className="text-[10px] font-semibold uppercase text-slate-400">Selected</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{orders.length} Order(s)</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase text-slate-400">Total COD</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                {formatPrice(totalCod)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase text-slate-400">Already Booked</p>
              <p className="mt-0.5 text-sm font-bold text-amber-600">{alreadyBookedCount}</p>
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
                        className="flex items-center justify-between rounded-lg bg-white/80 px-2.5 py-1.5"
                      >
                        <span className="font-mono font-semibold">{o.orderNumber}</span>
                        <span className="font-mono text-slate-700">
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
            <form onSubmit={handleSubmit} className="space-y-4">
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

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <PackageCheck className="h-4 w-4" />
                  {submitting
                    ? 'Dispatching...'
                    : orders.length === 1
                      ? 'Confirm Courier Entry'
                      : `Dispatch ${orders.length} Orders`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
