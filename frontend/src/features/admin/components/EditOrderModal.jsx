import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Minus,
  Package,
  Phone,
  Plus,
  Save,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { OrderStatusBadge, PaymentStatusBadge } from '../../../components/admin/StatusBadge';
import { CustomSelect } from '../../../components/common/FormControls';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';
import { formatPrice } from '../../../utils/formatPrice';
import { useAuthStore } from '../../../store/authStore';
import { hasPermission } from '../../../utils/permissions';

const DELIVERY_METHODS = [
  { value: 'STANDARD', label: 'Standard Delivery' },
  { value: 'EXPRESS', label: 'Express Delivery' },
];

const PAYMENT_METHODS = [
  { value: 'COD', label: 'Cash on Delivery (COD)' },
  { value: 'SSLCOMMERZ', label: 'SSLCommerz' },
];

const PAYMENT_STATUSES = [
  { value: 'PENDING', label: 'PENDING' },
  { value: 'PAID', label: 'PAID' },
  { value: 'FAILED', label: 'FAILED' },
  { value: 'REFUNDED', label: 'REFUNDED' },
  { value: 'CANCELLED', label: 'CANCELLED' },
];

function getVariantDisplayLabel(variant) {
  if (!variant) return '';
  if (variant.attributes?.length > 0) {
    return variant.attributes.map((a) => `${a.name}: ${a.value}`).join(' · ');
  }
  return [variant.color, variant.size, variant.material].filter(Boolean).join(' · ') || variant.sku;
}

export function EditOrderModal({ order, onClose, onSaved, statusOptions = [] }) {
  const currentUser = useAuthStore((s) => s.user);
  const canEditItems = hasPermission(currentUser, 'orders.edit_items');
  const canEditPricing = hasPermission(currentUser, 'orders.edit_pricing');
  const canEditCustomer = hasPermission(currentUser, 'orders.edit_customer');
  const canEditPaymentStatus = hasPermission(currentUser, 'orders.payment_status');
  const canManageNotes = hasPermission(currentUser, 'orders.notes_manage');
  const canChangeAnyStatus =
    hasPermission(currentUser, 'orders.status_confirm') ||
    hasPermission(currentUser, 'orders.status_dispatch') ||
    hasPermission(currentUser, 'orders.status_complete') ||
    hasPermission(currentUser, 'orders.status_cancel');
  const resolvedStatusOptions = useMemo(() => {
    if (Array.isArray(statusOptions) && statusOptions.length > 0) {
      return statusOptions.map((s) => ({
        value: String(s.key || s.value || '').toUpperCase(),
        label: s.label || s.key || s.value,
      }));
    }
    return [
      { value: 'PENDING', label: 'Pending' },
      { value: 'CONFIRMED', label: 'Confirmed' },
      { value: 'PROCESSING', label: 'Processing' },
      { value: 'SHIPPED', label: 'Shipped' },
      { value: 'DELIVERED', label: 'Delivered' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ];
  }, [statusOptions]);
  const { confirm } = useConfirm();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    additionalPhone: '',
    email: '',
    street: '',
    city: '',
    postalCode: '',
    deliveryMethod: 'STANDARD',
    paymentMethod: 'COD',
    paymentStatus: 'PENDING',
    orderStatus: 'PENDING',
    shippingFee: 0,
    discountAmount: 0,
    notes: '',
    adminNotes: '',
    editReason: '',
  });
  const [customFieldRows, setCustomFieldRows] = useState([]);
  const [productQuery, setProductQuery] = useState('');
  const debouncedQuery = useDebouncedValue(productQuery, 250);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [prevOrder, setPrevOrder] = useState(null);

  if (order && order !== prevOrder) {
    setPrevOrder(order);
    setItems(
      (order.items || []).map((item) => ({
        productId: String(item.product?._id || item.product),
        variantId: item.variantId ? String(item.variantId) : null,
        titleSnapshot: item.titleSnapshot || 'Product',
        skuSnapshot: item.skuSnapshot || '',
        imageSnapshot: item.imageSnapshot || '',
        variantLabel: item.variantLabel || '',
        unitPrice: Number(item.unitPrice || 0),
        quantity: Math.max(1, Number(item.quantity || 1)),
      }))
    );
    setForm({
      fullName: order.shippingAddress?.fullName || '',
      phone: order.shippingAddress?.phone || '',
      additionalPhone: order.shippingAddress?.additionalPhone || '',
      email: order.shippingAddress?.email || '',
      street: order.shippingAddress?.street || '',
      city: order.shippingAddress?.city || '',
      postalCode: order.shippingAddress?.postalCode || '',
      deliveryMethod: order.deliveryMethod || 'STANDARD',
      paymentMethod: order.paymentMethod || 'COD',
      paymentStatus: order.paymentStatus || 'PENDING',
      orderStatus: order.orderStatus || 'PENDING',
      shippingFee: Number(order.shippingFee || 0),
      discountAmount: Number(order.discountAmount || 0),
      notes: order.notes || '',
      adminNotes: order.adminNotes || '',
      editReason: '',
    });
    const entries = Object.entries(order.shippingAddress?.customFields || {});
    setCustomFieldRows(entries.map(([key, value]) => ({ key, value: String(value ?? '') })));
    setProductQuery('');
    setIsDirty(false);
  }

  const { data: searchResult, isFetching: searchingProducts } = useQuery({
    queryKey: ['admin', 'order-edit-products', debouncedQuery],
    queryFn: () =>
      adminApi.getProducts({
        q: debouncedQuery.trim(),
        status: 'active',
        limit: 8,
      }),
    enabled: Boolean(order && debouncedQuery.trim().length >= 1),
  });

  const searchProducts = searchResult?.products || [];

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + Math.max(0, Number(item.unitPrice || 0)) * Math.max(1, Number(item.quantity || 1)),
      0
    );
    const shipping = Math.max(0, Number(form.shippingFee || 0));
    const discount = Math.min(subtotal, Math.max(0, Number(form.discountAmount || 0)));
    const grandTotal = Math.max(0, subtotal - discount + shipping);
    const diff = grandTotal - Number(order?.totalAmount || 0);
    return { subtotal, shipping, discount, grandTotal, diff };
  }, [items, form.shippingFee, form.discountAmount, order?.totalAmount]);

  if (!order) return null;

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  const handleRequestClose = async () => {
    if (isDirty) {
      const ok = await confirm({
        title: 'Discard order edits?',
        message: 'You have unsaved changes to this order. Closing will discard them.',
        confirmText: 'Discard',
        tone: 'danger',
      });
      if (!ok) return;
    }
    onClose();
  };

  const updateFormField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    markDirty();
  };

  const handleQtyChange = (idx, nextQty) => {
    const safeQty = Math.min(999, Math.max(1, Number(nextQty) || 1));
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, quantity: safeQty } : item))
    );
    markDirty();
  };

  const handlePriceChange = (idx, nextPrice) => {
    const safePrice = Math.max(0, Number(nextPrice) || 0);
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, unitPrice: safePrice } : item))
    );
    markDirty();
  };

  const handleRemoveItem = (idx) => {
    if (items.length <= 1) {
      toast.error('Order must contain at least one item');
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
    markDirty();
  };

  const handleAddProduct = (product, variant = null) => {
    const productId = String(product._id);
    const variantId = variant?._id ? String(variant._id) : null;
    const existingIdx = items.findIndex(
      (i) => i.productId === productId && (i.variantId || null) === variantId
    );

    if (existingIdx !== -1) {
      setItems((prev) =>
        prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: Math.min(999, item.quantity + 1) } : item
        )
      );
      toast.success(`Increased quantity for ${product.title}`);
      markDirty();
      return;
    }

    const unitPrice = Number(
      variant?.priceOverride ?? product.discountPrice ?? product.basePrice ?? 0
    );
    const imageSnapshot =
      variant?.imageUrl ||
      product.images?.find((img) => img.isPrimary)?.url ||
      product.images?.[0]?.url ||
      '';

    setItems((prev) => [
      ...prev,
      {
        productId,
        variantId,
        titleSnapshot: product.title,
        skuSnapshot: variant?.sku || product.sku || '',
        imageSnapshot,
        variantLabel: variant ? getVariantDisplayLabel(variant) : '',
        unitPrice,
        quantity: 1,
      },
    ]);
    toast.success(`Added ${product.title}`);
    markDirty();
  };

  const handleAddCustomField = () => {
    setCustomFieldRows((prev) => [...prev, { key: '', value: '' }]);
    markDirty();
  };

  const handleUpdateCustomField = (idx, field, val) => {
    setCustomFieldRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
    markDirty();
  };

  const handleRemoveCustomField = (idx) => {
    setCustomFieldRows((prev) => prev.filter((_, i) => i !== idx));
    markDirty();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error('Add at least one product to save the order');
      return;
    }
    if (!form.fullName.trim() || !form.phone.trim() || !form.street.trim()) {
      toast.error('Customer name, primary phone, and street address are required');
      return;
    }

    const customFields = {};
    customFieldRows.forEach((row) => {
      const k = row.key.trim();
      if (k) customFields[k] = row.value.trim();
    });

    setSaving(true);
    try {
      const res = await adminApi.editOrder(order._id, {
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId || null,
          quantity: Math.max(1, Number(i.quantity || 1)),
          unitPrice: Math.max(0, Number(i.unitPrice || 0)),
        })),
        shippingAddress: {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          additionalPhone: form.additionalPhone.trim(),
          email: form.email.trim(),
          street: form.street.trim(),
          city: form.city.trim() || 'Dhaka',
          postalCode: form.postalCode.trim(),
          customFields,
        },
        deliveryMethod: form.deliveryMethod,
        paymentMethod: form.paymentMethod,
        paymentStatus: form.paymentStatus,
        orderStatus: form.orderStatus,
        shippingFee: Math.max(0, Number(form.shippingFee || 0)),
        discountAmount: Math.max(0, Number(form.discountAmount || 0)),
        notes: form.notes.trim(),
        adminNotes: form.adminNotes.trim(),
        editReason: form.editReason.trim(),
      });
      toast.success(`Order ${order.orderNumber} updated`);
      setIsDirty(false);
      onSaved?.(res.order);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
        onClick={handleRequestClose}
      />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="animate-modal-in relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Pinned Corner Close Button */}
        <button
          type="button"
          onClick={handleRequestClose}
          title="Close"
          aria-label="Close modal"
          className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100/80 text-slate-500 transition hover:bg-slate-200/80 hover:text-slate-900 sm:right-4 sm:top-4 sm:h-9 sm:w-9"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 border-b border-slate-100 bg-white py-3.5 pl-4 pr-14 sm:py-4 sm:pl-6 sm:pr-16">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-mono text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {order.orderNumber}
              </h2>
              <div className="inline-flex items-center gap-1.5">
                <OrderStatusBadge status={order.orderStatus} iconOnly />
                <PaymentStatusBadge status={order.paymentStatus} method={order.paymentMethod} iconOnly />
              </div>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Edit order items, pricing, customer info &amp; notes
            </p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto bg-slate-50/45 p-3.5 text-xs sm:space-y-4 sm:p-5">
          {(order.paymentStatus === 'PAID' || order.tracking?.bookedAt) && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200/70 bg-amber-50/80 px-3.5 py-2.5 text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <p className="text-[11px] leading-relaxed">
                {order.paymentStatus === 'PAID' ? 'Already PAID. ' : ''}
                {order.tracking?.bookedAt ? 'Courier booking exists. ' : ''}
                Stock &amp; totals update on save — verify any COD/refund difference.
              </p>
            </div>
          )}

          {/* Section 1: Items & Product Search */}
          <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Package className="h-3.5 w-3.5 text-slate-400" />
                Items ({items.length})
              </p>
              <span className="hidden text-[10px] text-slate-400 sm:inline">
                {canEditItems ? 'Stock syncs automatically' : 'Read-only (requires orders.edit_items)'}
              </span>
            </div>

            {/* Add Product Search */}
            {canEditItems && (
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Search product or SKU to add..."
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 pr-8 pl-8.5 text-xs outline-none transition focus:border-slate-400 focus:bg-white"
                />
                {productQuery && (
                  <button
                    type="button"
                    onClick={() => setProductQuery('')}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {canEditItems && debouncedQuery.trim().length >= 1 && (
              <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-2">
                {searchingProducts ? (
                  <p className="py-3 text-center text-[11px] text-slate-400">Searching...</p>
                ) : searchProducts.length === 0 ? (
                  <p className="py-3 text-center text-[11px] text-slate-400">No active products found.</p>
                ) : (
                  searchProducts.map((prod) => {
                    const img =
                      prod.images?.find((i) => i.isPrimary)?.url || prod.images?.[0]?.url || '';
                    const price = prod.discountPrice ?? prod.basePrice ?? 0;
                    const hasVariants = Array.isArray(prod.variants) && prod.variants.length > 0;
                    return (
                      <div
                        key={prod._id}
                        className="rounded-xl border border-slate-100 bg-white p-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <img
                              src={img || DEFAULT_PRODUCT_IMAGE}
                              alt=""
                              className="h-8 w-8 shrink-0 rounded-lg border border-slate-100 object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{prod.title}</p>
                              <p className="truncate text-[10px] text-slate-400">
                                {prod.sku || '-'} · {formatPrice(price)} · Stock {prod.totalStock ?? 0}
                              </p>
                            </div>
                          </div>
                          {!hasVariants && (
                            <button
                              type="button"
                              onClick={() => handleAddProduct(prod, null)}
                              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[11px] font-medium text-white hover:bg-slate-700"
                            >
                              <Plus className="h-3 w-3" /> Add
                            </button>
                          )}
                        </div>
                        {hasVariants && (
                          <div className="mt-2 flex flex-wrap gap-1 border-t border-slate-100 pt-2">
                            {prod.variants.map((v) => (
                              <button
                                key={v._id}
                                type="button"
                                onClick={() => handleAddProduct(prod, v)}
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100/80 px-2 py-1 text-[10px] font-medium text-slate-700 transition hover:bg-slate-900 hover:text-white"
                              >
                                <Plus className="h-2.5 w-2.5" />
                                <span>{getVariantDisplayLabel(v)}</span>
                                <span className="opacity-70">
                                  · {formatPrice(v.priceOverride ?? price)}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Current Editable Line Items */}
            <div className="divide-y divide-slate-100">
              {items.map((item, idx) => (
                <div
                  key={`${item.productId}-${item.variantId || 'SIMPLE'}-${idx}`}
                  className="flex flex-col gap-2.5 py-2.5 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <img
                      src={item.imageSnapshot || DEFAULT_PRODUCT_IMAGE}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-xl border border-slate-100 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{item.titleSnapshot}</p>
                      <p className="truncate text-[10px] text-slate-400">
                        {item.variantLabel ? `${item.variantLabel} · ` : ''}
                        <span className="font-mono">{item.skuSnapshot || '-'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:justify-end">
                    {/* Unit Price */}
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-slate-400">৳</span>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        disabled={!canEditPricing}
                        value={item.unitPrice}
                        onChange={(e) => handlePriceChange(idx, e.target.value)}
                        aria-label="Unit price"
                        className="h-9 w-16 rounded-lg border border-slate-200/90 bg-slate-50/70 px-2 text-right font-semibold tabular-nums outline-none focus:border-slate-400 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60 sm:h-8 sm:w-20"
                      />
                    </div>

                    {/* Quantity Stepper */}
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200/90 bg-white">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(idx, item.quantity - 1)}
                        disabled={!canEditItems || item.quantity <= 1}
                        className="flex h-9 w-8 items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-35 sm:h-8 sm:w-7"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        disabled={!canEditItems}
                        value={item.quantity}
                        onChange={(e) => handleQtyChange(idx, e.target.value)}
                        aria-label="Quantity"
                        className="h-9 w-9 border-x border-slate-100 bg-white text-center font-bold tabular-nums outline-none disabled:bg-slate-50 disabled:text-slate-500 sm:h-8 sm:w-10"
                      />
                      <button
                        type="button"
                        disabled={!canEditItems}
                        onClick={() => handleQtyChange(idx, item.quantity + 1)}
                        className="flex h-9 w-8 items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-35 sm:h-8 sm:w-7"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Line Total */}
                    <span className="min-w-[64px] text-right font-bold text-slate-900 tabular-nums">
                      {formatPrice(Number(item.unitPrice || 0) * Number(item.quantity || 1))}
                    </span>

                    {canEditItems && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        disabled={items.length <= 1}
                        title="Remove item"
                        aria-label="Remove item"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Pricing & Payment */}
          <div className="grid gap-3.5 rounded-2xl border border-slate-100 bg-white p-3.5 sm:p-4 lg:grid-cols-3">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Order Status</label>
                <CustomSelect
                  disabled={!canChangeAnyStatus}
                  value={form.orderStatus}
                  onChange={(v) => updateFormField('orderStatus', v)}
                  options={resolvedStatusOptions}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Delivery</label>
                <CustomSelect
                  disabled={!canEditCustomer && !canEditPricing}
                  value={form.deliveryMethod}
                  onChange={(v) => updateFormField('deliveryMethod', v)}
                  options={DELIVERY_METHODS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Payment</label>
                <CustomSelect
                  disabled={!canEditPricing && !canEditPaymentStatus}
                  value={form.paymentMethod}
                  onChange={(v) => updateFormField('paymentMethod', v)}
                  options={PAYMENT_METHODS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Payment Status</label>
                <CustomSelect
                  disabled={!canEditPaymentStatus}
                  value={form.paymentStatus}
                  onChange={(v) => updateFormField('paymentStatus', v)}
                  options={PAYMENT_STATUSES}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-500">Shipping (৳)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEditPricing}
                    value={form.shippingFee}
                    onChange={(e) => updateFormField('shippingFee', e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 font-semibold tabular-nums outline-none focus:border-slate-400 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-500">Discount (৳)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEditPricing}
                    value={form.discountAmount}
                    onChange={(e) => updateFormField('discountAmount', e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 font-semibold tabular-nums outline-none focus:border-slate-400 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl bg-slate-50/80 p-3">
              <div className="space-y-1">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="font-medium text-slate-700 tabular-nums">{formatPrice(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Shipping</span>
                  <span className="tabular-nums text-slate-700">{formatPrice(totals.shipping)}</span>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatPrice(totals.discount)}</span>
                  </div>
                )}
              </div>
              <div className="mt-2.5 border-t border-slate-200/70 pt-2">
                <div className="flex items-center justify-between text-sm font-bold text-slate-900">
                  <span>Total</span>
                  <span className="tabular-nums">{formatPrice(totals.grandTotal)}</span>
                </div>
                {totals.diff !== 0 && (
                  <p
                    className={`mt-0.5 text-right text-[10px] font-semibold tabular-nums ${
                      totals.diff > 0 ? 'text-indigo-600' : 'text-emerald-600'
                    }`}
                  >
                    {totals.diff > 0 ? '+' : ''}
                    {formatPrice(totals.diff)} vs {formatPrice(order.totalAmount)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Customer, Phones & Shipping Address */}
          <fieldset
            disabled={!canEditCustomer}
            className="space-y-3 rounded-2xl border border-slate-100 bg-white p-3.5 disabled:opacity-70 sm:p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                Customer &amp; Delivery
              </p>
              {!canEditCustomer && (
                <span className="text-[10px] text-slate-400">Read-only (requires orders.edit_customer)</span>
              )}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => updateFormField('fullName', e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Phone *</label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => updateFormField('phone', e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 font-mono outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Alt Phone</label>
                <input
                  value={form.additionalPhone}
                  onChange={(e) => updateFormField('additionalPhone', e.target.value)}
                  placeholder="Optional backup number"
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 font-mono outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateFormField('email', e.target.value)}
                  placeholder="Optional"
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">City</label>
                <input
                  value={form.city}
                  onChange={(e) => updateFormField('city', e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Postal Code</label>
                <input
                  value={form.postalCode}
                  onChange={(e) => updateFormField('postalCode', e.target.value)}
                  placeholder="Optional"
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block text-[11px] font-medium text-slate-500">Street Address *</label>
                <input
                  required
                  value={form.street}
                  onChange={(e) => updateFormField('street', e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>
            </div>

            {/* Extra / Custom Fields */}
            <div className="border-t border-slate-100 pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium text-slate-500">Extra Fields</p>
                <button
                  type="button"
                  onClick={handleAddCustomField}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Plus className="h-3 w-3" /> Add Field
                </button>
              </div>
              {customFieldRows.length > 0 && (
                <div className="mt-2 space-y-2">
                  {customFieldRows.map((row, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                      <input
                        value={row.key}
                        onChange={(e) => handleUpdateCustomField(idx, 'key', e.target.value)}
                        placeholder="Label"
                        className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 outline-none focus:border-slate-400 focus:bg-white sm:w-1/3"
                      />
                      <input
                        value={row.value}
                        onChange={(e) => handleUpdateCustomField(idx, 'value', e.target.value)}
                        placeholder="Value"
                        className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 outline-none focus:border-slate-400 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomField(idx)}
                        aria-label="Remove field"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </fieldset>

          {/* Section 4: Notes & Audit Trail */}
          <div className="space-y-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 sm:p-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <StickyNote className="h-3.5 w-3.5 text-slate-400" />
              Notes
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Customer Note (invoice)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  disabled={!canManageNotes}
                  value={form.notes}
                  onChange={(e) => updateFormField('notes', e.target.value)}
                  placeholder="Visible to customer..."
                  className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2 outline-none focus:border-slate-400 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Admin Note (private)
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  disabled={!canManageNotes}
                  value={form.adminNotes}
                  onChange={(e) => updateFormField('adminNotes', e.target.value)}
                  placeholder="Staff only..."
                  className="w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 py-2 outline-none focus:border-slate-400 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Edit Reason (optional log)
                </label>
                <input
                  maxLength={300}
                  value={form.editReason}
                  onChange={(e) => updateFormField('editReason', e.target.value)}
                  placeholder="e.g. Size/qty updated per customer call"
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 px-3 outline-none focus:border-slate-400 focus:bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Total
            </p>
            <p className="truncate text-sm font-bold text-slate-900 tabular-nums">
              {formatPrice(totals.grandTotal)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleRequestClose}
              className="h-9 rounded-xl border border-slate-200/90 bg-white px-3.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:h-10 sm:px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50 sm:h-10 sm:px-5"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
