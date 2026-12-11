import { useEffect, useState } from 'react';
import {
  X,
  Printer,
  Phone,
  Mail,
  MapPin,
  Truck,
  Package,
  Clock,
  Trash2,
  Save,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { StatusBadge } from '../../../components/admin/StatusBadge';
import { CustomSelect } from '../../../components/common/FormControls';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { formatPrice } from '../../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';

const ALLOWED_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED'];
const COURIER_PRESETS = ['Steadfast', 'Pathao', 'RedX', 'Sundarban', 'SA Paribahan', 'eCourier'];

export function OrderInspectorDrawer({ order, onClose, onOrderUpdated, onOrderDeleted }) {
  const { confirm } = useConfirm();
  const [tab, setTab] = useState('fulfillment');
  const [nextStatus, setNextStatus] = useState('PENDING');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [detailsForm, setDetailsForm] = useState({
    paymentStatus: 'PENDING',
    adminNotes: '',
    courierName: '',
    trackingNumber: '',
    trackingUrl: '',
    fullName: '',
    phone: '',
    email: '',
    street: '',
    city: '',
    postalCode: '',
  });
  const [savingDetails, setSavingDetails] = useState(false);

  useEffect(() => {
    if (!order) return;
    setTab('fulfillment');
    setNextStatus(order.orderStatus);
    setStatusNote('');
    setDetailsForm({
      paymentStatus: order.paymentStatus || 'PENDING',
      adminNotes: order.adminNotes || '',
      courierName: order.tracking?.courierName || '',
      trackingNumber: order.tracking?.trackingNumber || '',
      trackingUrl: order.tracking?.trackingUrl || '',
      fullName: order.shippingAddress?.fullName || '',
      phone: order.shippingAddress?.phone || '',
      email: order.shippingAddress?.email || '',
      street: order.shippingAddress?.street || '',
      city: order.shippingAddress?.city || '',
      postalCode: order.shippingAddress?.postalCode || '',
    });
  }, [order]);

  if (!order) return null;

  const customFieldEntries = Object.entries(order.shippingAddress?.customFields || {});

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setUpdatingStatus(true);
    try {
      const res = await adminApi.updateOrderStatus(order._id, {
        orderStatus: nextStatus,
        note: statusNote,
      });
      onOrderUpdated?.({ ...order, ...res.order });
      toast.success(`Order updated to ${nextStatus}`);
      setStatusNote('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSavingDetails(true);
    try {
      const res = await adminApi.updateOrderDetails(order._id, {
        paymentStatus: detailsForm.paymentStatus,
        adminNotes: detailsForm.adminNotes,
        tracking: {
          courierName: detailsForm.courierName,
          trackingNumber: detailsForm.trackingNumber,
          trackingUrl: detailsForm.trackingUrl,
        },
        shippingAddress: {
          fullName: detailsForm.fullName,
          phone: detailsForm.phone,
          email: detailsForm.email,
          street: detailsForm.street,
          city: detailsForm.city,
          postalCode: detailsForm.postalCode,
        },
      });
      onOrderUpdated?.({ ...order, ...res.order });
      toast.success('Order details & tracking saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save details');
    } finally {
      setSavingDetails(false);
    }
  };

  const handleDeleteOrder = async () => {
    const ok = await confirm({
      title: `Delete Order ${order.orderNumber}?`,
      message: 'This will permanently remove the order record.',
      confirmText: 'Delete Order',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.deleteOrder(order._id);
      toast.success('Order deleted');
      onOrderDeleted?.(order._id);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete order');
    }
  };

  const handlePrintInvoice = () => {
    const win = window.open('', '_blank', 'width=820,height=900');
    if (!win) {
      toast.error('Please allow pop-ups to print invoice');
      return;
    }

    const itemsRows = (order.items || [])
      .map(
        (item) => `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">
            <strong>${item.titleSnapshot}</strong>
            ${item.variantLabel ? `<div style="font-size:11px;color:#64748b;">${item.variantLabel}</div>` : ''}
            <div style="font-size:11px;color:#94a3b8;">SKU: ${item.skuSnapshot || '-'}</div>
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:right;">৳${item.unitPrice}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">৳${item.lineTotal}</td>
        </tr>`
      )
      .join('');

    win.document.write(`
      <!doctype html>
      <html>
      <head>
        <title>Invoice ${order.orderNumber}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 32px; max-width: 760px; margin: 0 auto; }
          .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 13px; }
          th { text-align: left; padding: 10px 8px; background: #f8fafc; border-bottom: 2px solid #cbd5e1; font-size: 11px; text-transform: uppercase; }
          @media print { .no-print { display: none; } body { padding: 12px; } }
        </style>
      </head>
      <body>
        <div class="row" style="border-bottom:2px solid #0f172a;padding-bottom:16px;">
          <div>
            <h1 style="margin:0;font-size:22px;">INVOICE</h1>
            <p style="margin:4px 0 0;font-size:13px;color:#475569;">Order #: <strong>${order.orderNumber}</strong></p>
            <p style="margin:2px 0 0;font-size:12px;color:#64748b;">Date: ${new Date(order.createdAt).toLocaleString()}</p>
          </div>
          <div style="text-align:right;">
            <strong style="font-size:16px;">Maison Rose</strong>
            <div style="font-size:12px;color:#475569;margin-top:4px;">Payment: ${order.paymentMethod} (${order.paymentStatus})</div>
            <div style="font-size:12px;color:#475569;">Status: ${order.orderStatus}</div>
          </div>
        </div>

        <div class="row" style="margin-top:20px;font-size:13px;">
          <div>
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;">Bill &amp; Ship To</div>
            <div style="margin-top:4px;font-weight:700;">${order.shippingAddress?.fullName || ''}</div>
            <div>Phone: ${order.shippingAddress?.phone || ''}</div>
            ${order.shippingAddress?.email ? `<div>Email: ${order.shippingAddress.email}</div>` : ''}
            <div>${order.shippingAddress?.street || ''}</div>
            <div>${order.shippingAddress?.city || ''}${order.shippingAddress?.postalCode ? ` - ${order.shippingAddress.postalCode}` : ''}</div>
          </div>
          ${
            order.tracking?.courierName || order.tracking?.trackingNumber
              ? `<div style="text-align:right;">
                  <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;">Courier Tracking</div>
                  <div style="margin-top:4px;">${order.tracking.courierName || ''}</div>
                  <div style="font-family:monospace;">${order.tracking.trackingNumber || ''}</div>
                </div>`
              : ''
          }
        </div>

        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th style="text-align:center;">Qty</th>
              <th style="text-align:right;">Unit Price</th>
              <th style="text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>${itemsRows}</tbody>
        </table>

        <div style="margin-top:20px;margin-left:auto;max-width:260px;font-size:13px;">
          <div class="row" style="padding:4px 0;"><span>Subtotal</span><span>৳${order.subtotal}</span></div>
          <div class="row" style="padding:4px 0;"><span>Shipping Fee</span><span>৳${order.shippingFee}</span></div>
          ${order.discountAmount > 0 ? `<div class="row" style="padding:4px 0;color:#be123c;"><span>Discount</span><span>-৳${order.discountAmount}</span></div>` : ''}
          <div class="row" style="padding:8px 0;margin-top:6px;border-top:2px solid #0f172a;font-size:15px;font-weight:700;">
            <span>Grand Total</span><span>৳${order.totalAmount}</span>
          </div>
        </div>

        <div class="no-print" style="margin-top:28px;text-align:center;">
          <button onclick="window.print()" style="padding:10px 22px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;">Print / Save PDF</button>
        </div>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-6">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-mono text-base font-bold text-slate-900">
                {order.orderNumber}
              </h2>
              <StatusBadge status={order.orderStatus} />
              <StatusBadge status={order.paymentStatus} />
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Placed on {new Date(order.createdAt).toLocaleString()} · {order.paymentMethod}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintInvoice}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" /> Invoice
            </button>
            {['PENDING', 'CANCELLED'].includes(order.orderStatus) && (
              <button
                type="button"
                onClick={handleDeleteOrder}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                title="Delete order"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6">
          {[
            { id: 'fulfillment', label: 'Items & Fulfillment', icon: Package },
            { id: 'customer', label: 'Customer, Courier & Edit', icon: Truck },
            { id: 'timeline', label: 'Status Timeline', icon: Clock },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 text-xs sm:p-6">
          {/* TAB 1: ITEMS & FULFILLMENT */}
          {tab === 'fulfillment' && (
            <div className="space-y-5">
              {/* Quick Customer Summary */}
              <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Customer
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {order.shippingAddress?.fullName}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-0.5">
                    <a
                      href={`tel:${order.shippingAddress?.phone}`}
                      className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                    >
                      <Phone className="h-3 w-3" /> {order.shippingAddress?.phone}
                    </a>
                    {order.shippingAddress?.email && (
                      <a
                        href={`mailto:${order.shippingAddress.email}`}
                        className="inline-flex items-center gap-1 text-slate-600 hover:underline"
                      >
                        <Mail className="h-3 w-3" /> {order.shippingAddress.email}
                      </a>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Delivery Address
                  </p>
                  <p className="flex items-start gap-1.5 text-slate-700">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      {order.shippingAddress?.street}, {order.shippingAddress?.city}
                      {order.shippingAddress?.postalCode
                        ? ` - ${order.shippingAddress.postalCode}`
                        : ''}
                    </span>
                  </p>
                  {order.notes && (
                    <p className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] text-amber-900">
                      Customer Note: {order.notes}
                    </p>
                  )}
                </div>
              </div>

              {customFieldEntries.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Custom Checkout Fields
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {customFieldEntries.map(([k, v]) => (
                      <div key={k} className="rounded-lg bg-slate-50 px-3 py-2">
                        <span className="text-[10px] font-semibold text-slate-500">{k}: </span>
                        <span className="font-semibold text-slate-900">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Items List */}
              <div className="space-y-2.5">
                <p className="font-bold text-slate-800">
                  Ordered Items ({order.items?.length || 0})
                </p>
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                  {(order.items || []).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3.5">
                      <img
                        src={item.imageSnapshot || DEFAULT_PRODUCT_IMAGE}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900">{item.titleSnapshot}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.variantLabel ? `${item.variantLabel} · ` : ''}SKU:{' '}
                          <span className="font-mono">{item.skuSnapshot || '-'}</span> ·{' '}
                          {formatPrice(item.unitPrice)} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{formatPrice(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping ({order.deliveryMethod})</span>
                    <span>{formatPrice(order.shippingFee)}</span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-rose-600">
                      <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                      <span>-{formatPrice(order.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                    <span>Grand Total</span>
                    <span>{formatPrice(order.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Update Fulfillment Status */}
              {order.orderStatus !== 'CANCELLED' && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4"
                >
                  <p className="font-bold text-slate-900">Update Fulfillment Status</p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <CustomSelect
                      value={nextStatus}
                      onChange={setNextStatus}
                      options={ALLOWED_STATUSES.map((st) => ({ value: st, label: st }))}
                    />
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional status note (e.g. Handed to Steadfast)"
                      className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={updatingStatus}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                  >
                    {updatingStatus ? 'Updating...' : 'Update Order Status'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: CUSTOMER, COURIER & EDIT */}
          {tab === 'customer' && (
            <form onSubmit={handleSaveDetails} className="space-y-5">
              {/* Courier & Tracking */}
              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">Courier &amp; Shipment Tracking</span>
                  <div className="flex flex-wrap gap-1">
                    {COURIER_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setDetailsForm((p) => ({ ...p, courierName: c }))}
                        className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">Courier Name</label>
                    <input
                      value={detailsForm.courierName}
                      onChange={(e) =>
                        setDetailsForm((p) => ({ ...p, courierName: e.target.value }))
                      }
                      placeholder="Steadfast / Pathao"
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">Tracking Code</label>
                    <input
                      value={detailsForm.trackingNumber}
                      onChange={(e) =>
                        setDetailsForm((p) => ({ ...p, trackingNumber: e.target.value }))
                      }
                      placeholder="Consignment ID"
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">Tracking URL</label>
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={detailsForm.trackingUrl}
                        onChange={(e) =>
                          setDetailsForm((p) => ({ ...p, trackingUrl: e.target.value }))
                        }
                        placeholder="https://..."
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                      {detailsForm.trackingUrl && (
                        <a
                          href={detailsForm.trackingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-indigo-600"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Status & Admin Notes */}
              <div className="grid gap-4 rounded-2xl border border-slate-200 p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-800">Payment Status</label>
                  <CustomSelect
                    value={detailsForm.paymentStatus}
                    onChange={(paymentStatus) =>
                      setDetailsForm((p) => ({ ...p, paymentStatus }))
                    }
                    options={PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-800">
                    Internal Admin Notes
                  </label>
                  <input
                    value={detailsForm.adminNotes}
                    onChange={(e) => setDetailsForm((p) => ({ ...p, adminNotes: e.target.value }))}
                    placeholder="Private staff notes..."
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              {/* Editable Shipping Address */}
              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <p className="font-bold text-slate-900">Edit Customer &amp; Shipping Address</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">Full Name</label>
                    <input
                      value={detailsForm.fullName}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, fullName: e.target.value }))}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">Phone</label>
                    <input
                      value={detailsForm.phone}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, phone: e.target.value }))}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">Email</label>
                    <input
                      type="email"
                      value={detailsForm.email}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, email: e.target.value }))}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">City</label>
                    <input
                      value={detailsForm.city}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, city: e.target.value }))}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-medium text-slate-600">Street Address</label>
                    <input
                      value={detailsForm.street}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, street: e.target.value }))}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingDetails}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingDetails ? 'Saving...' : 'Save Order Details'}
              </button>
            </form>
          )}

          {/* TAB 3: TIMELINE */}
          {tab === 'timeline' && (
            <div className="space-y-3">
              {(order.statusHistory || []).length === 0 ? (
                <p className="py-8 text-center text-slate-400">No status history recorded.</p>
              ) : (
                [...order.statusHistory].reverse().map((h, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div>
                      <StatusBadge status={h.status} />
                      <p className="mt-1.5 text-slate-700">{h.note || 'Status updated'}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {new Date(h.updatedAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
