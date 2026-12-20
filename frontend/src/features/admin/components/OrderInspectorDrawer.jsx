import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Printer,
  ChevronDown,
  ClipboardCheck,
  PackageCheck,
  SlidersHorizontal,
  RefreshCw,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Truck,
  Package,
  Clock,
  Trash2,
  Save,
  ExternalLink,
  Pencil,
  StickyNote,
  Lock,
  Send,
  BadgeCheck,
  XCircle,
  CreditCard,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { courierApi } from '../../../api/courier.api';
import { useAuthStore } from '../../../store/authStore';
import { hasPermission } from '../../../utils/permissions';
import { StatusBadge } from '../../../components/admin/StatusBadge';
import { CustomSelect } from '../../../components/common/FormControls';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { CourierDispatchModal } from './CourierDispatchModal';
import { formatPrice } from '../../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';
import {
  printCourierPackingSlips,
  printOrderInvoices,
  printOrderPicklist,
} from '../../../utils/invoicePrinter';

const ALLOWED_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELLED'];

const ORDER_STATUS_ICON_MAP = {
  PENDING: { Icon: Clock, cls: 'border-amber-200 bg-amber-50 text-amber-700' },
  CONFIRMED: { Icon: BadgeCheck, cls: 'border-sky-200 bg-sky-50 text-sky-700' },
  PROCESSING: { Icon: Package, cls: 'border-violet-200 bg-violet-50 text-violet-700' },
  SHIPPED: { Icon: Truck, cls: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  DELIVERED: { Icon: PackageCheck, cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  CANCELLED: { Icon: XCircle, cls: 'border-rose-200 bg-rose-50 text-rose-700' },
};

const PAYMENT_STATUS_ICON_MAP = {
  PAID: { Icon: CheckCircle2, cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  PENDING: { Icon: CreditCard, cls: 'border-slate-200 bg-slate-100 text-slate-600' },
  FAILED: { Icon: XCircle, cls: 'border-rose-200 bg-rose-50 text-rose-700' },
  REFUNDED: { Icon: RotateCcw, cls: 'border-sky-200 bg-sky-50 text-sky-700' },
  CANCELLED: { Icon: XCircle, cls: 'border-rose-200 bg-rose-50 text-rose-700' },
};
const COURIER_PRESETS = ['Steadfast', 'Pathao', 'RedX', 'Sundarban', 'SA Paribahan', 'eCourier'];

export function OrderInspectorDrawer({
  order,
  onClose,
  onOrderUpdated,
  onOrderDeleted,
  onEditOrder,
}) {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [tab, setTab] = useState('fulfillment');
  const [nextStatus, setNextStatus] = useState('PENDING');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [printMenuOpen, setPrintMenuOpen] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [syncingCourier, setSyncingCourier] = useState(false);
  const [settlingCourier, setSettlingCourier] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState('private');
  const [addingNote, setAddingNote] = useState(false);
  const printMenuRef = useRef(null);

  const canUpdateStatus = hasPermission(currentUser, 'orders.status');
  const canEditDetails = hasPermission(currentUser, 'orders.edit');
  const canDeletePerm = hasPermission(currentUser, 'orders.delete');

  const { data: configuredCouriers = [] } = useQuery({
    queryKey: ['admin', 'couriers'],
    queryFn: courierApi.getCouriers,
    enabled: Boolean(order),
  });

  const { data: orderActivity = [], isLoading: loadingActivity } = useQuery({
    queryKey: ['admin', 'activity', 'order', order?._id],
    queryFn: () => adminApi.getEntityActivity('order', order._id),
    enabled: Boolean(order?._id),
  });

  const courierNames =
    configuredCouriers.length > 0
      ? configuredCouriers.filter((c) => c.enabled !== false).map((c) => c.name)
      : COURIER_PRESETS;

  useEffect(() => {
    if (!printMenuOpen) return undefined;
    const onOutside = (e) => {
      if (printMenuRef.current && !printMenuRef.current.contains(e.target)) {
        setPrintMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [printMenuOpen]);

  const [detailsForm, setDetailsForm] = useState({
    paymentStatus: 'PENDING',
    notes: '',
    adminNotes: '',
    courierName: '',
    trackingNumber: '',
    trackingUrl: '',
    fullName: '',
    phone: '',
    additionalPhone: '',
    email: '',
    street: '',
    city: '',
    postalCode: '',
  });
  const [savingDetails, setSavingDetails] = useState(false);
  const [prevOrder, setPrevOrder] = useState(null);

  if (order && order !== prevOrder) {
    setPrevOrder(order);
    setTab('fulfillment');
    setNextStatus(order.orderStatus);
    setStatusNote('');
    setDetailsForm({
      paymentStatus: order.paymentStatus || 'PENDING',
      notes: order.notes || '',
      adminNotes: order.adminNotes || '',
      courierName: order.tracking?.courierName || '',
      trackingNumber: order.tracking?.trackingNumber || '',
      trackingUrl: order.tracking?.trackingUrl || '',
      fullName: order.shippingAddress?.fullName || '',
      phone: order.shippingAddress?.phone || '',
      additionalPhone: order.shippingAddress?.additionalPhone || '',
      email: order.shippingAddress?.email || '',
      street: order.shippingAddress?.street || '',
      city: order.shippingAddress?.city || '',
      postalCode: order.shippingAddress?.postalCode || '',
    });
  }

  if (!order) return null;

  const canEditOrder = ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.orderStatus);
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
      queryClient.invalidateQueries({ queryKey: ['admin', 'activity', 'order', order._id] });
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
        notes: detailsForm.notes,
        adminNotes: detailsForm.adminNotes,
        tracking: {
          courierName: detailsForm.courierName,
          trackingNumber: detailsForm.trackingNumber,
          trackingUrl: detailsForm.trackingUrl,
        },
        shippingAddress: {
          fullName: detailsForm.fullName,
          phone: detailsForm.phone,
          additionalPhone: detailsForm.additionalPhone,
          email: detailsForm.email,
          street: detailsForm.street,
          city: detailsForm.city,
          postalCode: detailsForm.postalCode,
        },
      });
      onOrderUpdated?.({ ...order, ...res.order });
      queryClient.invalidateQueries({ queryKey: ['admin', 'activity', 'order', order._id] });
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
    setPrintMenuOpen(false);
    const ok = printOrderInvoices([order]);
    if (!ok) toast.error('Please allow pop-ups to print invoice');
  };

  const handlePrintSlip = () => {
    setPrintMenuOpen(false);
    const ok = printCourierPackingSlips([order]);
    if (!ok) toast.error('Please allow pop-ups to print courier slip');
  };

  const handlePrintPicklist = () => {
    setPrintMenuOpen(false);
    const ok = printOrderPicklist([order]);
    if (!ok) toast.error('Please allow pop-ups to print picklist');
  };

  const handleSyncCourierStatus = async () => {
    setSyncingCourier(true);
    try {
      const res = await courierApi.syncStatus([order._id]);
      if (res.updated > 0) {
        toast.success('Courier status synced');
        queryClient.invalidateQueries({ queryKey: ['admin', 'activity', 'order', order._id] });
        const refreshed = await adminApi.getOrders({ q: order.orderNumber, limit: 1 });
        if (refreshed?.orders?.[0]) onOrderUpdated?.(refreshed.orders[0]);
      } else {
        toast(res.failed?.[0]?.reason || 'No live status change');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status sync failed');
    } finally {
      setSyncingCourier(false);
    }
  };

  const handleMarkCourierSettled = async () => {
    setSettlingCourier(true);
    try {
      await courierApi.markSettlements({ orderIds: [order._id], settlementStatus: 'SETTLED' });
      toast.success('Courier COD marked as settled');
      const refreshed = await adminApi.getOrders({ q: order.orderNumber, limit: 1 });
      if (refreshed?.orders?.[0]) onOrderUpdated?.(refreshed.orders[0]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Settlement failed');
    } finally {
      setSettlingCourier(false);
    }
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
        className="animate-modal-in relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:items-center sm:px-6 sm:py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {order.orderNumber}
              </h2>
              {(() => {
                const ordMeta = ORDER_STATUS_ICON_MAP[order.orderStatus] || ORDER_STATUS_ICON_MAP.PENDING;
                const payMeta = PAYMENT_STATUS_ICON_MAP[order.paymentStatus] || PAYMENT_STATUS_ICON_MAP.PENDING;
                const OrdIcon = ordMeta.Icon;
                const PayIcon = payMeta.Icon;
                return (
                  <div className="inline-flex items-center gap-1.5">
                    <span
                      title={`Order: ${order.orderStatus}`}
                      aria-label={`Order status: ${order.orderStatus}`}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${ordMeta.cls}`}
                    >
                      <OrdIcon className="h-3.5 w-3.5" />
                    </span>
                    <span
                      title={`Payment (${order.paymentMethod}): ${order.paymentStatus}`}
                      aria-label={`Payment status: ${order.paymentStatus}`}
                      className={`relative inline-flex h-7 w-7 items-center justify-center rounded-full border ${payMeta.cls}`}
                    >
                      <PayIcon className="h-3.5 w-3.5" />
                      {order.paymentStatus === 'PENDING' && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                      )}
                    </span>
                  </div>
                );
              })()}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {new Date(order.createdAt).toLocaleString()} · {order.paymentMethod}
            </p>
            {order.funnel?.slug && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-rose-50/80 px-2.5 py-0.5 text-[11px] font-medium text-rose-700">
                Funnel: {order.funnel.title || order.funnel.slug}
                {order.funnel.packageName ? ` · ${order.funnel.packageName}` : ''}
                {order.funnel.bumpCount > 0 ? ` (+${order.funnel.bumpCount} Bump)` : ''}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {canEditOrder && onEditOrder && (
              <button
                type="button"
                onClick={() => onEditOrder(order)}
                title="Edit Order"
                aria-label="Edit Order"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-indigo-600"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            <div ref={printMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setPrintMenuOpen((o) => !o)}
                title="Print options"
                aria-label="Print options"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>
              {printMenuOpen && (
                <div className="absolute right-0 z-30 mt-1.5 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 text-xs shadow-xl">
                  <button
                    type="button"
                    onClick={handlePrintInvoice}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5 text-indigo-600" /> Print Invoice
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintSlip}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <PackageCheck className="h-3.5 w-3.5 text-emerald-600" /> Courier Packing Slip
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintPicklist}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 text-amber-600" /> Order Picklist
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <Link
                    to="/admin/print-templates"
                    onClick={() => {
                      setPrintMenuOpen(false);
                      onClose();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" /> Customize Templates
                  </Link>
                </div>
              )}
            </div>
            {canDeletePerm && ['PENDING', 'CANCELLED'].includes(order.orderStatus) && (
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

        {/* Tabs (minimal underline style) */}
        <div className="no-scrollbar flex shrink-0 gap-5 overflow-x-auto border-b border-slate-100 bg-white px-4 sm:px-6">
          {[
            { id: 'fulfillment', label: 'Fulfillment', icon: Package },
            ...(canEditDetails ? [{ id: 'customer', label: 'Courier & Details', icon: Truck }] : []),
            { id: 'timeline', label: `Activity (${orderActivity.length || order.statusHistory?.length || 0})`, icon: Clock },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-400 hover:text-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/40 p-4 text-xs sm:p-6">
          {/* TAB 1: ITEMS & FULFILLMENT */}
          {tab === 'fulfillment' && (
            <div className="space-y-4">
              {/* Quick Customer Summary */}
              <div className="grid gap-4 rounded-2xl border border-slate-100 bg-white p-4 sm:grid-cols-2">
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
                    {order.shippingAddress?.additionalPhone && (
                      <a
                        href={`tel:${order.shippingAddress.additionalPhone}`}
                        className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:underline"
                      >
                        <Phone className="h-3 w-3" /> Alt: {order.shippingAddress.additionalPhone}
                      </a>
                    )}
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
                  {order.adminNotes && (
                    <p className="inline-flex w-full items-start gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-900">
                      <StickyNote className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" />
                      <span>Admin Note: {order.adminNotes}</span>
                    </p>
                  )}
                </div>
              </div>

              {(order.attribution?.utmSource ||
                order.attribution?.utmCampaign ||
                order.attribution?.fbclid ||
                order.attribution?.gclid ||
                order.attribution?.ttclid) && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Ad Attribution &amp; Conversion Source
                    </p>
                    {order.attribution?.capiPurchaseSentAt && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Server CAPI Sent
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {order.attribution.utmSource && (
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
                        Source: {order.attribution.utmSource}
                      </span>
                    )}
                    {order.attribution.utmMedium && (
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600">
                        Medium: {order.attribution.utmMedium}
                      </span>
                    )}
                    {order.attribution.utmCampaign && (
                      <span className="rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
                        Campaign: {order.attribution.utmCampaign}
                      </span>
                    )}
                    {order.attribution.fbclid && (
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-medium text-blue-700">
                        Meta fbclid
                      </span>
                    )}
                    {order.attribution.gclid && (
                      <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
                        Google gclid
                      </span>
                    )}
                    {order.attribution.ttclid && (
                      <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-medium text-white">
                        TikTok ttclid
                      </span>
                    )}
                  </div>
                </div>
              )}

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
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-800">
                    Ordered Items ({order.items?.length || 0})
                  </p>
                  {canEditOrder && canEditDetails && onEditOrder && (
                    <button
                      type="button"
                      onClick={() => onEditOrder(order)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Pencil className="h-3 w-3" /> Edit Items &amp; Data
                    </button>
                  )}
                </div>
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white">
                  {(order.items || []).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3.5">
                      <img loading="lazy" decoding="async"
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
              <div className="rounded-2xl border border-slate-100 bg-white p-4">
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
              {canUpdateStatus && order.orderStatus !== 'CANCELLED' && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4"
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
          {tab === 'customer' && canEditDetails && (
            <form onSubmit={handleSaveDetails} className="space-y-5">
              {/* Courier & Tracking */}
              <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">Courier &amp; Shipment Tracking</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDispatchOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                    >
                      <Truck className="h-3 w-3" /> Book Courier
                    </button>
                    {order.tracking?.trackingNumber && (
                      <button
                        type="button"
                        disabled={syncingCourier}
                        onClick={handleSyncCourierStatus}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3 w-3 ${syncingCourier ? 'animate-spin' : ''}`} />
                        Sync
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {courierNames.map((c) => (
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

                {(order.tracking?.bookedAt || order.tracking?.codAmount > 0) && (
                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-5">
                    <div>
                      <p className="text-[10px] text-slate-400">COD</p>
                      <p className="font-bold text-slate-900">
                        {formatPrice(order.tracking?.codAmount || 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Courier Fee</p>
                      <p className="font-semibold text-rose-600">
                        -{formatPrice(
                          Number(order.tracking?.deliveryCharge || 0) +
                            Number(order.tracking?.codFee || 0)
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Net Payable</p>
                      <p className="font-bold text-slate-900">
                        {formatPrice(order.tracking?.netPayable || 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Courier Status</p>
                      <p className="font-semibold text-indigo-700">
                        {order.tracking?.courierStatus || 'BOOKED'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <div>
                        <p className="text-[10px] text-slate-400">Settlement</p>
                        <p className="font-bold text-slate-900">
                          {order.tracking?.settlementStatus || 'NA'}
                        </p>
                      </div>
                      {order.tracking?.settlementStatus === 'PENDING' && (
                        <button
                          type="button"
                          disabled={settlingCourier}
                          onClick={handleMarkCourierSettled}
                          title="Mark Settled"
                          className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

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

              {/* Payment Status & Notes */}
              <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4">
                <div className="sm:w-1/2">
                  <label className="mb-1 block font-bold text-slate-800">Payment Status</label>
                  <CustomSelect
                    value={detailsForm.paymentStatus}
                    onChange={(paymentStatus) =>
                      setDetailsForm((p) => ({ ...p, paymentStatus }))
                    }
                    options={PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-slate-800">
                      Customer / Delivery Note
                    </label>
                    <textarea
                      rows={2}
                      value={detailsForm.notes}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="Customer note (shown on invoice)..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-indigo-800">
                      Internal Admin Notes
                    </label>
                    <textarea
                      rows={2}
                      value={detailsForm.adminNotes}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, adminNotes: e.target.value }))}
                      placeholder="Private staff notes (extra requests, verification)..."
                      className="w-full rounded-xl border border-indigo-200 bg-indigo-50/20 px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              {/* Editable Shipping Address */}
              <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4">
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
                    <label className="mb-1 block font-medium text-slate-600">Primary Phone</label>
                    <input
                      value={detailsForm.phone}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, phone: e.target.value }))}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-indigo-700">
                      Additional / Backup Phone
                    </label>
                    <input
                      value={detailsForm.additionalPhone}
                      onChange={(e) =>
                        setDetailsForm((p) => ({ ...p, additionalPhone: e.target.value }))
                      }
                      placeholder="Optional extra number..."
                      className="min-h-[38px] w-full rounded-xl border border-indigo-200 bg-indigo-50/20 px-3 py-1.5 font-mono"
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
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">Postal Code</label>
                    <input
                      value={detailsForm.postalCode}
                      onChange={(e) => setDetailsForm((p) => ({ ...p, postalCode: e.target.value }))}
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

          {/* TAB 3: WORDPRESS-STYLE ACTIVITY & NOTES */}
          {tab === 'timeline' && (
            <div className="space-y-5">
              {/* Add Order Note Composer (Private Staff Note vs Customer Note) */}
              {canEditDetails && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!noteText.trim()) return;
                    setAddingNote(true);
                    try {
                      await adminApi.addOrderNote(order._id, {
                        note: noteText.trim(),
                        type: noteType,
                      });
                      setNoteText('');
                      await queryClient.invalidateQueries({
                        queryKey: ['admin', 'activity', 'order', order._id],
                      });
                      toast.success(
                        noteType === 'customer'
                          ? 'Note added & visible on customer timeline'
                          : 'Private staff note logged'
                      );
                    } catch (err) {
                      toast.error(err.response?.data?.message || 'Failed to add note');
                    } finally {
                      setAddingNote(false);
                    }
                  }}
                  className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-slate-900">Add Order Note</p>
                    <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setNoteType('private')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                          noteType === 'private'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Lock className="h-3 w-3" /> Private Note
                      </button>
                      <button
                        type="button"
                        onClick={() => setNoteType('customer')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                          noteType === 'customer'
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Send className="h-3 w-3" /> Note to Customer
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder={
                      noteType === 'private'
                        ? 'Internal staff note (only visible to admins & staff)...'
                        : 'Customer-visible note (added to order status timeline)...'
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={addingNote || !noteText.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                    >
                      <StickyNote className="h-3.5 w-3.5" />
                      {addingNote ? 'Adding...' : 'Add Note'}
                    </button>
                  </div>
                </form>
              )}

              {/* Audit Activity Timeline (Who changed what, when, Before -> After diffs) */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Order Edit &amp; Event Log
                </p>

                {loadingActivity ? (
                  <div className="py-6 text-center text-slate-400">Loading order history...</div>
                ) : orderActivity.length === 0 ? (
                  <div className="space-y-3">
                    {(order.statusHistory || []).length === 0 ? (
                      <p className="py-8 text-center text-slate-400">No history recorded yet.</p>
                    ) : (
                      [...order.statusHistory].reverse().map((h, i) => (
                        <div
                          key={i}
                          className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={h.status} />
                              {h.by?.name && (
                                <span className="text-[11px] font-semibold text-slate-600">
                                  by {h.by.name} ({h.by.role})
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-slate-700">{h.note || 'Status updated'}</p>
                          </div>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {new Date(h.updatedAt).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {orderActivity.map((entry) => {
                      const isNote = entry.action === 'order.note_added';
                      const isCustomerNote = isNote && entry.meta?.type === 'customer';
                      const bgClass = isNote
                        ? isCustomerNote
                          ? 'border-indigo-200 bg-indigo-50/50'
                          : 'border-amber-200 bg-amber-50/50'
                        : 'border-slate-200 bg-white';

                      return (
                        <div key={entry._id} className={`rounded-2xl border p-3.5 ${bgClass}`}>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-slate-900">
                                {entry.actor?.name || 'System'}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                {entry.actor?.role || 'SYSTEM'}
                              </span>
                              {isNote && (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    isCustomerNote
                                      ? 'bg-indigo-100 text-indigo-700'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {isCustomerNote ? 'Customer Note' : 'Private Staff Note'}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400">
                              {new Date(entry.createdAt).toLocaleString()}
                            </span>
                          </div>

                          <p className="mt-1.5 text-slate-700">
                            {isNote ? entry.meta?.note || entry.summary : entry.summary}
                          </p>

                          {entry.meta?.editReason && (
                            <p className="mt-1 text-[11px] italic text-slate-500">
                              Reason: {entry.meta.editReason}
                            </p>
                          )}

                          {(entry.changes || []).length > 0 && (
                            <div className="mt-2.5 space-y-1 rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 text-[11px]">
                              {entry.changes.map((c, ci) => (
                                <div key={ci} className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold text-slate-700">
                                    {c.label || c.field}:
                                  </span>
                                  <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-rose-700 line-through">
                                    {c.from === null || c.from === undefined || c.from === ''
                                      ? '—'
                                      : typeof c.from === 'object'
                                        ? JSON.stringify(c.from)
                                        : String(c.from)}
                                  </span>
                                  <span className="text-slate-400">&rarr;</span>
                                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono font-semibold text-emerald-700">
                                    {c.to === null || c.to === undefined || c.to === ''
                                      ? '—'
                                      : typeof c.to === 'object'
                                        ? JSON.stringify(c.to)
                                        : String(c.to)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <CourierDispatchModal
        open={dispatchOpen}
        orders={order ? [order] : []}
        onClose={() => setDispatchOpen(false)}
        onDispatched={(res) => {
          if (res?.succeeded?.[0]) {
            onOrderUpdated?.(res.succeeded[0]);
            queryClient.invalidateQueries({ queryKey: ['admin', 'activity', 'order', order._id] });
          }
        }}
      />
    </div>
  );
}
