import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomSelect } from '../../../components/common/FormControls';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';
import { formatPrice } from '../../../utils/formatPrice';

const DELIVERY_METHODS = [
  { value: 'STANDARD', label: 'Standard Delivery' },
  { value: 'EXPRESS', label: 'Express Delivery' },
];

const DELIVERY_AREAS = [
  { value: 'DHAKA_CITY', label: 'Inside Dhaka' },
  { value: 'OUTSIDE_DHAKA', label: 'Outside Dhaka' },
];

const PAYMENT_METHODS = [
  { value: 'COD', label: 'Cash on Delivery (COD)' },
  { value: 'BKASH', label: 'bKash' },
  { value: 'NAGAD', label: 'Nagad' },
  { value: 'SSLCOMMERZ', label: 'Online / SSLCommerz' },
];

const PAYMENT_STATUSES = [
  { value: 'PENDING', label: 'PENDING' },
  { value: 'PAID', label: 'PAID' },
  { value: 'FAILED', label: 'FAILED' },
  { value: 'CANCELLED', label: 'CANCELLED' },
];

const INITIAL_FORM = {
  fullName: '',
  phone: '',
  additionalPhone: '',
  email: '',
  street: '',
  city: '',
  postalCode: '',
  deliveryMethod: 'STANDARD',
  deliveryArea: 'OUTSIDE_DHAKA',
  paymentMethod: 'COD',
  paymentStatus: 'PENDING',
  orderStatus: 'CONFIRMED',
  shippingFee: '',
  discountAmount: '0',
  notes: '',
  adminNotes: '',
  deductStock: true,
  notifyCustomer: false,
};

function getVariantLabel(variant) {
  if (!variant) return '';
  if (Array.isArray(variant.attributes) && variant.attributes.length > 0) {
    return variant.attributes.map((a) => `${a.name}: ${a.value}`).join(' · ');
  }
  return [variant.color, variant.size, variant.material].filter(Boolean).join(' · ') || variant.sku || '';
}

function getDefaultProductPrice(product, variant = null) {
  if (variant && variant.priceOverride !== null && variant.priceOverride !== undefined) {
    return Number(variant.priceOverride);
  }
  const base = Number(product?.basePrice || 0);
  const disc = Number(product?.discountPrice || 0);
  if (disc > 0 && disc < base) return disc;
  return base;
}

export function CreateAdminOrderModal({ open, onClose, onCreated, statusOptions = [] }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [items, setItems] = useState([]);
  const [productQuery, setProductQuery] = useState('');
  const debouncedQuery = useDebouncedValue(productQuery, 250);
  const [saving, setSaving] = useState(false);

  const { data: productsRes, isFetching: searchingProducts } = useQuery({
    queryKey: ['admin', 'create-order-products', debouncedQuery],
    queryFn: () =>
      adminApi.getProducts({
        limit: 12,
        ...(debouncedQuery.trim() ? { q: debouncedQuery.trim() } : {}),
      }),
    enabled: Boolean(open),
  });

  const searchResults = useMemo(() => {
    if (Array.isArray(productsRes?.products)) return productsRes.products;
    if (Array.isArray(productsRes?.items)) return productsRes.items;
    if (Array.isArray(productsRes)) return productsRes;
    return [];
  }, [productsRes]);

  const resolvedStatusOptions = useMemo(() => {
    if (Array.isArray(statusOptions) && statusOptions.length > 0) {
      return statusOptions.map((s) => ({
        value: s.key || s.value,
        label: s.label || s.key || s.value,
      }));
    }
    return [
      { value: 'PENDING', label: 'Pending' },
      { value: 'CONFIRMED', label: 'Confirmed' },
      { value: 'PROCESSING', label: 'Processing' },
      { value: 'SHIPPED', label: 'Shipped' },
      { value: 'DELIVERED', label: 'Delivered' },
    ];
  }, [statusOptions]);

  const subtotal = useMemo(
    () => items.reduce((sum, it) => sum + Number(it.unitPrice || 0) * Number(it.quantity || 1), 0),
    [items]
  );

  const shippingNum = form.shippingFee === '' ? 0 : Math.max(0, Number(form.shippingFee) || 0);
  const discountNum = Math.max(0, Number(form.discountAmount) || 0);
  const grandTotal = Math.max(0, subtotal + shippingNum - discountNum);

  if (!open) return null;

  const resetAndClose = () => {
    setForm(INITIAL_FORM);
    setItems([]);
    setProductQuery('');
    onClose?.();
  };

  const addProduct = (product, variant = null) => {
    const prodId = String(product._id);
    const varId = variant ? String(variant._id) : null;
    const key = `${prodId}::${varId || 'SIMPLE'}`;
    const imgs = Array.isArray(product.images) ? product.images : [];
    const primaryImg =
      variant?.imageUrl ||
      (imgs.find((i) => i?.isPrimary && i?.url) || imgs.find((i) => i?.url))?.url ||
      '';
    const unitPrice = getDefaultProductPrice(product, variant);

    setItems((prev) => {
      const idx = prev.findIndex((x) => `${x.productId}::${x.variantId || 'SIMPLE'}` === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: prodId,
          variantId: varId,
          title: product.title,
          sku: variant?.sku || product.sku || '',
          imageUrl: primaryImg,
          variantLabel: variant ? getVariantLabel(variant) : '',
          unitPrice,
          quantity: 1,
          stock: variant ? Number(variant.stock || 0) : Number(product.totalStock || 0),
        },
      ];
    });
  };

  const updateItemQty = (idx, delta) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx ? { ...it, quantity: Math.max(1, Number(it.quantity || 1) + delta) } : it
      )
    );
  };

  const updateItemPrice = (idx, val) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx ? { ...it, unitPrice: val === '' ? '' : Math.max(0, Number(val) || 0) } : it
      )
    );
  };

  const removeItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      toast.error('Customer name দিন');
      return;
    }
    if (!form.phone.trim() || form.phone.trim().length < 6) {
      toast.error('সঠিক ফোন নাম্বার দিন');
      return;
    }
    if (!form.street.trim() || form.street.trim().length < 2) {
      toast.error('ডেলিভারি ঠিকানা দিন');
      return;
    }
    if (items.length === 0) {
      toast.error('অন্তত ১টি প্রোডাক্ট যুক্ত করুন');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        shippingAddress: {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          additionalPhone: form.additionalPhone.trim(),
          email: form.email.trim(),
          street: form.street.trim(),
          city: form.city.trim(),
          postalCode: form.postalCode.trim(),
          country: 'Bangladesh',
        },
        items: items.map((it) => ({
          productId: it.productId,
          variantId: it.variantId || null,
          quantity: Math.max(1, Number(it.quantity || 1)),
          unitPrice: Math.max(0, Number(it.unitPrice || 0)),
        })),
        deliveryMethod: form.deliveryMethod,
        deliveryArea: form.deliveryArea,
        ...(form.shippingFee !== '' ? { shippingFee: Math.max(0, Number(form.shippingFee) || 0) } : {}),
        discountAmount: Math.max(0, Number(form.discountAmount) || 0),
        paymentMethod: form.paymentMethod,
        paymentStatus: form.paymentStatus,
        orderStatus: form.orderStatus,
        notes: form.notes.trim(),
        adminNotes: form.adminNotes.trim(),
        deductStock: Boolean(form.deductStock),
        notifyCustomer: Boolean(form.notifyCustomer),
      };

      const res = await adminApi.createOrder(payload);
      toast.success(`অর্ডার তৈরি হয়েছে: ${res?.order?.orderNumber || ''}`);
      onCreated?.(res?.order);
      resetAndClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'অর্ডার তৈরি করা যায়নি');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-2 sm:p-4">
      <div
        className="absolute inset-0 bg-slate-900/50"
        onClick={resetAndClose}
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Create Direct Order</h2>
              <p className="text-[11px] text-slate-500">
                ফোন, ইনবক্স বা ওয়াক-ইন কাস্টমারের জন্য সরাসরি অর্ডার যুক্ত করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Customer & Settings */}
            <div className="space-y-4 lg:col-span-5">
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Customer Details
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Full Name *
                    </label>
                    <input
                      value={form.fullName}
                      onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder="Customer name"
                      required
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Phone *
                    </label>
                    <input
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="01XXXXXXXXX"
                      required
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Street Address *
                  </label>
                  <input
                    value={form.street}
                    onChange={(e) => setForm((p) => ({ ...p, street: e.target.value }))}
                    placeholder="House, Road, Area..."
                    required
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      District / City
                    </label>
                    <input
                      value={form.city}
                      onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                      placeholder="e.g. Dhaka"
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Delivery Area
                    </label>
                    <CustomSelect
                      size="sm"
                      value={form.deliveryArea}
                      onChange={(val) => setForm((p) => ({ ...p, deliveryArea: val }))}
                      options={DELIVERY_AREAS}
                    />
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Alt Phone
                    </label>
                    <input
                      value={form.additionalPhone}
                      onChange={(e) => setForm((p) => ({ ...p, additionalPhone: e.target.value }))}
                      placeholder="Optional"
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Email
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="Optional"
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Status &amp; Payment
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Order Status
                    </label>
                    <CustomSelect
                      size="sm"
                      value={form.orderStatus}
                      onChange={(val) => setForm((p) => ({ ...p, orderStatus: val }))}
                      options={resolvedStatusOptions}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Delivery Method
                    </label>
                    <CustomSelect
                      size="sm"
                      value={form.deliveryMethod}
                      onChange={(val) => setForm((p) => ({ ...p, deliveryMethod: val }))}
                      options={DELIVERY_METHODS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Payment Method
                    </label>
                    <CustomSelect
                      size="sm"
                      value={form.paymentMethod}
                      onChange={(val) => setForm((p) => ({ ...p, paymentMethod: val }))}
                      options={PAYMENT_METHODS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Payment Status
                    </label>
                    <CustomSelect
                      size="sm"
                      value={form.paymentStatus}
                      onChange={(val) => setForm((p) => ({ ...p, paymentStatus: val }))}
                      options={PAYMENT_STATUSES}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Customer Note
                  </label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Delivery instructions..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Admin Internal Note
                  </label>
                  <textarea
                    rows={2}
                    value={form.adminNotes}
                    onChange={(e) => setForm((p) => ({ ...p, adminNotes: e.target.value }))}
                    placeholder="e.g. Ordered via phone call / Facebook inbox"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-[11px] font-medium text-slate-700">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.deductStock}
                      onChange={(e) => setForm((p) => ({ ...p, deductStock: e.target.checked }))}
                    />
                    Deduct stock automatically
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.notifyCustomer}
                      onChange={(e) => setForm((p) => ({ ...p, notifyCustomer: e.target.checked }))}
                    />
                    Send SMS/Email notification
                  </label>
                </div>
              </div>
            </div>

            {/* Right: Product Picker & Selected Items */}
            <div className="space-y-4 lg:col-span-7">
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Add Products
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Click a product to add
                  </span>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Search product name or SKU..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-8 pl-9 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                  {productQuery && (
                    <button
                      type="button"
                      onClick={() => setProductQuery('')}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {searchingProducts ? (
                  <p className="py-5 text-center text-xs text-slate-400">Searching products...</p>
                ) : searchResults.length === 0 ? (
                  <p className="py-5 text-center text-xs text-slate-400">No products found</p>
                ) : (
                  <div className="grid max-h-[240px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {searchResults.map((p) => {
                      const imgs = Array.isArray(p.images) ? p.images : [];
                      const imgUrl =
                        (imgs.find((i) => i?.isPrimary && i?.url) || imgs.find((i) => i?.url))?.url ||
                        DEFAULT_PRODUCT_IMAGE;
                      const variants = Array.isArray(p.variants) ? p.variants : [];
                      const price = getDefaultProductPrice(p);

                      return (
                        <div
                          key={p._id}
                          className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-slate-50/40 p-2 transition hover:border-indigo-300 hover:bg-indigo-50/20"
                        >
                          <div className="flex items-center gap-2.5">
                            <img
                              src={imgUrl}
                              alt={p.title}
                              className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-slate-800">
                                {p.title}
                              </p>
                              <p className="mt-0.5 text-[10.5px] font-bold text-indigo-700">
                                {formatPrice(price)} ·{' '}
                                <span className="font-normal text-slate-500">
                                  Stock: {Number(p.totalStock || 0)}
                                </span>
                              </p>
                            </div>
                            {variants.length === 0 && (
                              <button
                                type="button"
                                onClick={() => addProduct(p)}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white transition hover:bg-indigo-700"
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                          {variants.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {variants.map((v) => (
                                <button
                                  key={v._id}
                                  type="button"
                                  onClick={() => addProduct(p, v)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700"
                                >
                                  <Plus className="h-2.5 w-2.5" />
                                  {getVariantLabel(v)} ({Number(v.stock || 0)})
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Selected Items */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600">
                  <span>Order Items ({items.length})</span>
                  <span className="font-mono text-indigo-700">{formatPrice(subtotal)}</span>
                </h3>

                {items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-xs text-slate-400">
                    <Package className="mb-1.5 h-6 w-6 text-slate-300" />
                    No items added yet
                  </div>
                ) : (
                  <div className="space-y-2">
                    {items.map((it, idx) => (
                      <div
                        key={`${it.productId}-${it.variantId || 's'}-${idx}`}
                        className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <img
                            src={it.imageUrl || DEFAULT_PRODUCT_IMAGE}
                            alt={it.title}
                            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-800">{it.title}</p>
                            {it.variantLabel && (
                              <p className="truncate text-[10px] text-slate-500">{it.variantLabel}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-1.5">
                          <input
                            type="number"
                            min={0}
                            step="1"
                            value={it.unitPrice}
                            onChange={(e) => updateItemPrice(idx, e.target.value)}
                            className="h-9 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs outline-none focus:border-indigo-500 sm:h-8"
                            title="Unit price"
                          />
                          <div className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white sm:h-8">
                            <button
                              type="button"
                              onClick={() => updateItemQty(idx, -1)}
                              className="flex h-full w-8 items-center justify-center text-slate-600 hover:bg-slate-100 sm:w-7"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[24px] text-center font-mono text-xs font-semibold">
                              {it.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(idx, 1)}
                              className="flex h-full w-8 items-center justify-center text-slate-600 hover:bg-slate-100 sm:w-7"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 sm:h-8 sm:w-8"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Totals */}
                <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Shipping Fee (blank = auto)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.shippingFee}
                        onChange={(e) => setForm((p) => ({ ...p, shippingFee: e.target.value }))}
                        placeholder="Auto calculate"
                        className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none focus:border-indigo-500 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Discount Amount (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.discountAmount}
                        onChange={(e) => setForm((p) => ({ ...p, discountAmount: e.target.value }))}
                        placeholder="0"
                        className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none focus:border-indigo-500 focus:bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white">
                    <span>Total Amount</span>
                    <span className="font-mono tabular-nums">
                      {formatPrice(grandTotal)}
                      {form.shippingFee === '' && (
                        <span className="ml-1.5 text-[10px] font-normal text-slate-300">
                          (+ auto shipping)
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
          <button
            type="button"
            onClick={resetAndClose}
            className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || items.length === 0}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Creating...' : 'Create Order'}
          </button>
        </div>
      </form>
    </div>
  );
}
