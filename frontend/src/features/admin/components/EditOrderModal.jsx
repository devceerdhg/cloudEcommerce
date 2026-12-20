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

export function EditOrderModal({ order, onClose, onSaved }) {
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
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-2.5 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/55 backdrop-blur-[2px]"
        onClick={handleRequestClose}
      />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="animate-modal-in relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3.5 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-base font-bold text-slate-900">
                Edit Order · {order.orderNumber}
              </h2>
              <OrderStatusBadge status={order.orderStatus} iconOnly />
              <PaymentStatusBadge status={order.paymentStatus} method={order.paymentMethod} iconOnly />
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Update products, quantities, customer info, extra phone, and internal staff notes
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-6">
          {(order.paymentStatus === 'PAID' || order.tracking?.bookedAt) && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="text-[11px] leading-relaxed">
                <strong>Heads up:</strong>{' '}
                {order.paymentStatus === 'PAID'
                  ? 'This order is already marked PAID. '
                  : ''}
                {order.tracking?.bookedAt
                  ? 'A courier booking already exists for this order. '
                  : ''}
                Changing items or totals here updates the order record &amp; stock automatically—verify COD / refund differences manually if needed.
              </div>
            </div>
          )}

          {/* Section 1: Items & Product Search */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                <Package className="h-4 w-4 text-indigo-600" />
                Order Items ({items.length})
              </p>
              <span className="text-[11px] text-slate-400">
                Stock is adjusted automatically when saved
              </span>
            </div>

            {/* Add Product Search */}
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Search active products by name or SKU to add to order..."
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-9 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              {productQuery && (
                <button
                  type="button"
                  onClick={() => setProductQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {debouncedQuery.trim().length >= 1 && (
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-indigo-100 bg-indigo-50/40 p-2.5">
                {searchingProducts ? (
                  <p className="py-3 text-center text-slate-500">Searching products...</p>
                ) : searchProducts.length === 0 ? (
                  <p className="py-3 text-center text-slate-500">
                    No matching active products found.
                  </p>
                ) : (
                  searchProducts.map((prod) => {
                    const img =
                      prod.images?.find((i) => i.isPrimary)?.url || prod.images?.[0]?.url || '';
                    const price = prod.discountPrice ?? prod.basePrice ?? 0;
                    const hasVariants = Array.isArray(prod.variants) && prod.variants.length > 0;
                    return (
                      <div
                        key={prod._id}
                        className="rounded-xl border border-slate-200 bg-white p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <img
                              src={img || DEFAULT_PRODUCT_IMAGE}
                              alt=""
                              className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{prod.title}</p>
                              <p className="text-[10px] text-slate-500">
                                SKU: <span className="font-mono">{prod.sku || '-'}</span> ·{' '}
                                {formatPrice(price)} · Stock: {prod.totalStock ?? 0}
                              </p>
                            </div>
                          </div>
                          {!hasVariants && (
                            <button
                              type="button"
                              onClick={() => handleAddProduct(prod, null)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-600"
                            >
                              <Plus className="h-3 w-3" /> Add
                            </button>
                          )}
                        </div>
                        {hasVariants && (
                          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
                            {prod.variants.map((v) => (
                              <button
                                key={v._id}
                                type="button"
                                onClick={() => handleAddProduct(prod, v)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                              >
                                <Plus className="h-2.5 w-2.5" />
                                <span>{getVariantDisplayLabel(v)}</span>
                                <span className="text-slate-400">
                                  ({formatPrice(v.priceOverride ?? price)} · {v.stock ?? 0})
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
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {items.map((item, idx) => (
                <div
                  key={`${item.productId}-${item.variantId || 'SIMPLE'}-${idx}`}
                  className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <img
                      src={item.imageSnapshot || DEFAULT_PRODUCT_IMAGE}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{item.titleSnapshot}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.variantLabel ? `${item.variantLabel} · ` : ''}SKU:{' '}
                        <span className="font-mono">{item.skuSnapshot || '-'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
                    {/* Unit Price */}
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-slate-400">৳</span>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        value={item.unitPrice}
                        onChange={(e) => handlePriceChange(idx, e.target.value)}
                        aria-label="Unit price"
                        className="min-h-[34px] w-20 rounded-lg border border-slate-200 px-2 py-1 text-right font-semibold tabular-nums outline-none focus:border-indigo-500"
                      />
                    </div>

                    {/* Quantity Stepper */}
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(idx, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="flex h-8 w-7 items-center justify-center text-slate-600 hover:bg-slate-200 disabled:opacity-40"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={item.quantity}
                        onChange={(e) => handleQtyChange(idx, e.target.value)}
                        aria-label="Quantity"
                        className="h-8 w-11 border-x border-slate-200 bg-white text-center font-bold tabular-nums outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleQtyChange(idx, item.quantity + 1)}
                        className="flex h-8 w-7 items-center justify-center text-slate-600 hover:bg-slate-200"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Line Total */}
                    <span className="w-20 text-right font-bold text-slate-900 tabular-nums">
                      {formatPrice(Number(item.unitPrice || 0) * Number(item.quantity || 1))}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      disabled={items.length <= 1}
                      title="Remove item"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Pricing & Payment */}
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:grid-cols-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
              <div>
                <label className="mb-1 block font-medium text-slate-600">Delivery Method</label>
                <CustomSelect
                  value={form.deliveryMethod}
                  onChange={(v) => updateFormField('deliveryMethod', v)}
                  options={DELIVERY_METHODS}
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Payment Method</label>
                <CustomSelect
                  value={form.paymentMethod}
                  onChange={(v) => updateFormField('paymentMethod', v)}
                  options={PAYMENT_METHODS}
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Payment Status</label>
                <CustomSelect
                  value={form.paymentStatus}
                  onChange={(v) => updateFormField('paymentStatus', v)}
                  options={PAYMENT_STATUSES}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Shipping (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.shippingFee}
                    onChange={(e) => updateFormField('shippingFee', e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold tabular-nums outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Discount (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.discountAmount}
                    onChange={(e) => updateFormField('discountAmount', e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold tabular-nums outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal</span>
                  <span className="font-semibold tabular-nums">{formatPrice(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span className="tabular-nums">{formatPrice(totals.shipping)}</span>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatPrice(totals.discount)}</span>
                  </div>
                )}
              </div>
              <div className="mt-3 border-t border-slate-200 pt-2">
                <div className="flex items-center justify-between text-sm font-bold text-slate-900">
                  <span>New Total</span>
                  <span className="tabular-nums">{formatPrice(totals.grandTotal)}</span>
                </div>
                {totals.diff !== 0 && (
                  <p
                    className={`mt-0.5 text-right text-[11px] font-semibold ${
                      totals.diff > 0 ? 'text-indigo-600' : 'text-emerald-600'
                    }`}
                  >
                    {totals.diff > 0 ? '+' : ''}
                    {formatPrice(totals.diff)} vs previous ({formatPrice(order.totalAmount)})
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Customer, Phones & Shipping Address */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="inline-flex items-center gap-1.5 font-bold text-slate-900">
              <Phone className="h-4 w-4 text-indigo-600" />
              Customer &amp; Delivery Data
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block font-medium text-slate-600">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => updateFormField('fullName', e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Primary Phone *</label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => updateFormField('phone', e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 font-mono outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-indigo-700">
                  Additional / Backup Phone
                </label>
                <input
                  value={form.additionalPhone}
                  onChange={(e) => updateFormField('additionalPhone', e.target.value)}
                  placeholder="Optional extra number (01...)"
                  className="min-h-[38px] w-full rounded-xl border border-indigo-200 bg-indigo-50/30 px-3 py-1.5 font-mono outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateFormField('email', e.target.value)}
                  placeholder="Optional email"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">City</label>
                <input
                  value={form.city}
                  onChange={(e) => updateFormField('city', e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600">Postal Code</label>
                <input
                  value={form.postalCode}
                  onChange={(e) => updateFormField('postalCode', e.target.value)}
                  placeholder="Optional"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block font-medium text-slate-600">Street Address *</label>
                <input
                  required
                  value={form.street}
                  onChange={(e) => updateFormField('street', e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Extra / Custom Fields */}
            <div className="border-t border-slate-100 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-semibold text-slate-700">Additional Customer Fields</p>
                <button
                  type="button"
                  onClick={handleAddCustomField}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Plus className="h-3 w-3" /> Add Field
                </button>
              </div>
              {customFieldRows.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  No extra fields attached. Click &ldquo;Add Field&rdquo; for delivery landmark, recipient relation, etc.
                </p>
              ) : (
                <div className="space-y-2">
                  {customFieldRows.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={row.key}
                        onChange={(e) => handleUpdateCustomField(idx, 'key', e.target.value)}
                        placeholder="Field label (e.g. Landmark)"
                        className="min-h-[36px] w-1/3 rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                      />
                      <input
                        value={row.value}
                        onChange={(e) => handleUpdateCustomField(idx, 'value', e.target.value)}
                        placeholder="Value"
                        className="min-h-[36px] flex-1 rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomField(idx)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Notes & Audit Trail */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="inline-flex items-center gap-1.5 font-bold text-slate-900">
              <StickyNote className="h-4 w-4 text-amber-600" />
              Notes &amp; Edit Reason
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-slate-600">
                  Customer / Delivery Note (visible on invoice)
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => updateFormField('notes', e.target.value)}
                  placeholder="Instructions from customer (e.g. Call before delivery)..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-indigo-700">
                  Internal Admin Note (staff only)
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={form.adminNotes}
                  onChange={(e) => updateFormField('adminNotes', e.target.value)}
                  placeholder="Private staff note, customer verification, alternate request..."
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50/25 px-3 py-2 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-medium text-slate-600">
                  Edit Reason (logged in status timeline)
                </label>
                <input
                  maxLength={300}
                  value={form.editReason}
                  onChange={(e) => updateFormField('editReason', e.target.value)}
                  placeholder="e.g. Customer called to change size/quantity and gave backup phone"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
          <div className="text-xs text-slate-600">
            Updated Grand Total:{' '}
            <strong className="text-sm text-slate-900">{formatPrice(totals.grandTotal)}</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRequestClose}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving Changes...' : 'Save Order Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
