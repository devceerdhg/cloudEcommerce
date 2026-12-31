import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Gift,
  Layers,
  MapPin,
  Percent,
  Plus,
  RefreshCw,
  Save,
  Search,
  Tag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomDatePicker } from '../../../components/common/FormControls';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';

const BD_CITY_PRESETS = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Gazipur',
  'Narayanganj',
  'Cumilla',
];

const DISCOUNT_TYPE_CARDS = [
  { id: 'PERCENTAGE', label: 'Percentage', sub: 'e.g. 20% off', icon: Percent },
  { id: 'FIXED', label: 'Fixed Amount', sub: 'e.g. ৳500 off', icon: Tag },
  { id: 'FREE_SHIPPING', label: 'Free Shipping', sub: 'Waive delivery fee', icon: Truck },
  { id: 'BUY_X_GET_Y', label: 'Buy X Get Y', sub: 'BOGO / Free item', icon: Gift },
];

const DEFAULT_EXPIRY = () =>
  new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

function buildInitialState(coupon) {
  if (!coupon) {
    return {
      code: '',
      title: '',
      description: '',
      discountType: 'PERCENTAGE',
      discountValue: '15',
      freeShipping: false,
      buyQty: '2',
      getQty: '1',
      getDiscountPercent: '100',
      startsAt: '',
      expiresAt: DEFAULT_EXPIRY(),
      minOrderAmount: '0',
      maxOrderAmount: '',
      minItemsCount: '0',
      maxDiscount: '',
      excludeSaleItems: false,
      allowWithCampaigns: true,
      showOnCheckout: true,
      isActive: true,
      usageLimit: '',
      perUserLimit: '',
      firstOrderOnly: false,
      registeredUsersOnly: false,
      allowedPhonesText: '',
      allowedEmailsText: '',
      allowedPaymentMethods: [],
      allowedDeliveryMethods: [],
      allowedCities: [],
      applicableCategoryIds: [],
      excludedCategoryIds: [],
      applicableProducts: [],
      excludedProducts: [],
    };
  }

  return {
    code: coupon.code || '',
    title: coupon.title || '',
    description: coupon.description || '',
    discountType: coupon.discountType || 'PERCENTAGE',
    discountValue: coupon.discountValue !== undefined ? String(coupon.discountValue) : '0',
    freeShipping: Boolean(coupon.freeShipping),
    buyQty: String(coupon.bogo?.buyQty ?? 2),
    getQty: String(coupon.bogo?.getQty ?? 1),
    getDiscountPercent: String(coupon.bogo?.getDiscountPercent ?? 100),
    startsAt: coupon.startsAt ? new Date(coupon.startsAt).toISOString().slice(0, 10) : '',
    expiresAt: coupon.expiresAt
      ? new Date(coupon.expiresAt).toISOString().slice(0, 10)
      : DEFAULT_EXPIRY(),
    minOrderAmount: String(coupon.minOrderAmount ?? 0),
    maxOrderAmount:
      coupon.maxOrderAmount !== null && coupon.maxOrderAmount !== undefined
        ? String(coupon.maxOrderAmount)
        : '',
    minItemsCount: String(coupon.minItemsCount ?? 0),
    maxDiscount:
      coupon.maxDiscount !== null && coupon.maxDiscount !== undefined
        ? String(coupon.maxDiscount)
        : '',
    excludeSaleItems: Boolean(coupon.excludeSaleItems),
    allowWithCampaigns: coupon.allowWithCampaigns !== false,
    showOnCheckout: Boolean(coupon.showOnCheckout),
    isActive: coupon.isActive !== false,
    usageLimit:
      coupon.usageLimit !== null && coupon.usageLimit !== undefined
        ? String(coupon.usageLimit)
        : '',
    perUserLimit:
      coupon.perUserLimit !== null && coupon.perUserLimit !== undefined
        ? String(coupon.perUserLimit)
        : '',
    firstOrderOnly: Boolean(coupon.firstOrderOnly),
    registeredUsersOnly: Boolean(coupon.registeredUsersOnly),
    allowedPhonesText: (coupon.allowedPhones || []).join(', '),
    allowedEmailsText: (coupon.allowedEmails || []).join(', '),
    allowedPaymentMethods: coupon.allowedPaymentMethods || [],
    allowedDeliveryMethods: coupon.allowedDeliveryMethods || [],
    allowedCities: coupon.allowedCities || [],
    applicableCategoryIds: (coupon.applicableCategories || []).map((c) => String(c?._id || c)),
    excludedCategoryIds: (coupon.excludedCategories || []).map((c) => String(c?._id || c)),
    applicableProducts: (coupon.applicableProducts || [])
      .filter((p) => typeof p === 'object' && p?._id)
      .map((p) => ({ _id: String(p._id), title: p.title, sku: p.sku || '' })),
    excludedProducts: (coupon.excludedProducts || [])
      .filter((p) => typeof p === 'object' && p?._id)
      .map((p) => ({ _id: String(p._id), title: p.title, sku: p.sku || '' })),
  };
}

function splitTokens(raw = '') {
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function CouponEditorModal({ initialCoupon = null, onClose, onSaved }) {
  const { confirm } = useConfirm();
  const isEditing = Boolean(initialCoupon?._id);

  const [tab, setTab] = useState('basic');
  const [form, setForm] = useState(() => buildInitialState(initialCoupon));
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [cityInput, setCityInput] = useState('');
  const [incProdQuery, setIncProdQuery] = useState('');
  const [excProdQuery, setExcProdQuery] = useState('');
  const debouncedIncQuery = useDebouncedValue(incProdQuery, 250);
  const debouncedExcQuery = useDebouncedValue(excProdQuery, 250);

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => adminApi.getCategories(),
  });

  const { data: incProdRes } = useQuery({
    queryKey: ['admin', 'coupon-inc-products', debouncedIncQuery],
    queryFn: () => adminApi.getProducts({ q: debouncedIncQuery.trim(), limit: 8 }),
    enabled: debouncedIncQuery.trim().length >= 1,
  });

  const { data: excProdRes } = useQuery({
    queryKey: ['admin', 'coupon-exc-products', debouncedExcQuery],
    queryFn: () => adminApi.getProducts({ q: debouncedExcQuery.trim(), limit: 8 }),
    enabled: debouncedExcQuery.trim().length >= 1,
  });

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (!isDirty) setIsDirty(true);
  };

  const toggleArrayValue = (key, value) => {
    setForm((prev) => {
      const current = prev[key] || [];
      const exists = current.includes(value);
      return {
        ...prev,
        [key]: exists ? current.filter((v) => v !== value) : [...current, value],
      };
    });
    if (!isDirty) setIsDirty(true);
  };

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    updateField('code', `ROSE${suffix}`);
  };

  const handleRequestClose = async () => {
    if (isDirty) {
      const ok = await confirm({
        title: 'Discard coupon changes?',
        message: 'You have unsaved rule changes. Closing will discard them.',
        confirmText: 'Discard',
        tone: 'danger',
      });
      if (!ok) return;
    }
    onClose();
  };

  const handleAddCity = (rawCity) => {
    const val = String(rawCity || '').trim();
    if (!val) return;
    if (!form.allowedCities.some((c) => c.toLowerCase() === val.toLowerCase())) {
      updateField('allowedCities', [...form.allowedCities, val]);
    }
    setCityInput('');
  };

  const addProductTarget = (key, prod) => {
    const list = form[key] || [];
    if (list.some((p) => p._id === String(prod._id))) return;
    updateField(key, [
      ...list,
      { _id: String(prod._id), title: prod.title, sku: prod.sku || '' },
    ]);
  };

  const removeProductTarget = (key, prodId) => {
    updateField(
      key,
      (form[key] || []).filter((p) => p._id !== prodId)
    );
  };

  const summaryParts = useMemo(() => {
    const parts = [];
    if (form.discountType === 'PERCENTAGE') {
      parts.push(`${form.discountValue || 0}% off`);
      if (form.maxDiscount) parts.push(`capped at ৳${form.maxDiscount}`);
    } else if (form.discountType === 'FIXED') {
      parts.push(`৳${form.discountValue || 0} flat off`);
    } else if (form.discountType === 'FREE_SHIPPING') {
      parts.push('Free Delivery');
    } else if (form.discountType === 'BUY_X_GET_Y') {
      parts.push(
        `Buy ${form.buyQty || 2} Get ${form.getQty || 1} (${form.getDiscountPercent || 100}% off free unit)`
      );
    }
    if (form.freeShipping && form.discountType !== 'FREE_SHIPPING') parts.push('+ Free Shipping');
    if (Number(form.minOrderAmount || 0) > 0) parts.push(`Min ৳${form.minOrderAmount}`);
    if (form.maxOrderAmount) parts.push(`Max ৳${form.maxOrderAmount}`);
    if (Number(form.minItemsCount || 0) > 0) parts.push(`Min ${form.minItemsCount} items`);
    if (form.applicableCategoryIds.length > 0) {
      parts.push(`${form.applicableCategoryIds.length} category(s)`);
    }
    if (form.applicableProducts.length > 0) {
      parts.push(`${form.applicableProducts.length} product(s)`);
    }
    if (form.excludeSaleItems) parts.push('Excl. sale items');
    if (form.firstOrderOnly) parts.push('First order only');
    if (form.registeredUsersOnly) parts.push('Logged-in only');
    if (form.perUserLimit) parts.push(`${form.perUserLimit}x per user`);
    if (form.allowedPaymentMethods.length > 0) {
      parts.push(`Pay: ${form.allowedPaymentMethods.join('/')}`);
    }
    if (form.allowedDeliveryMethods.length > 0) {
      parts.push(`Delivery: ${form.allowedDeliveryMethods.join('/')}`);
    }
    if (form.allowedCities.length > 0) parts.push(`Cities: ${form.allowedCities.join(', ')}`);
    return parts;
  }, [form]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.code.trim()) {
      toast.error('Coupon code is required');
      return;
    }
    if (!form.expiresAt) {
      toast.error('Please select an expiry date');
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue:
        form.discountType === 'FREE_SHIPPING' || form.discountType === 'BUY_X_GET_Y'
          ? 0
          : Number(form.discountValue || 0),
      freeShipping: Boolean(form.freeShipping || form.discountType === 'FREE_SHIPPING'),
      bogo: {
        buyQty: Math.max(1, Number(form.buyQty || 2)),
        getQty: Math.max(1, Number(form.getQty || 1)),
        getDiscountPercent: Math.min(100, Math.max(1, Number(form.getDiscountPercent || 100))),
      },
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      expiresAt: new Date(`${form.expiresAt}T23:59:59`).toISOString(),
      minOrderAmount: Math.max(0, Number(form.minOrderAmount || 0)),
      maxOrderAmount: form.maxOrderAmount ? Number(form.maxOrderAmount) : null,
      minItemsCount: Math.max(0, Number(form.minItemsCount || 0)),
      maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
      excludeSaleItems: Boolean(form.excludeSaleItems),
      applicableCategories: form.applicableCategoryIds,
      excludedCategories: form.excludedCategoryIds,
      applicableProducts: form.applicableProducts.map((p) => p._id),
      excludedProducts: form.excludedProducts.map((p) => p._id),
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      perUserLimit: form.perUserLimit ? Number(form.perUserLimit) : null,
      firstOrderOnly: Boolean(form.firstOrderOnly),
      registeredUsersOnly: Boolean(form.registeredUsersOnly),
      allowedPhones: splitTokens(form.allowedPhonesText),
      allowedEmails: splitTokens(form.allowedEmailsText).map((em) => em.toLowerCase()),
      allowedPaymentMethods: form.allowedPaymentMethods,
      allowedDeliveryMethods: form.allowedDeliveryMethods,
      allowedCities: form.allowedCities,
      allowWithCampaigns: Boolean(form.allowWithCampaigns),
      showOnCheckout: Boolean(form.showOnCheckout),
      isActive: Boolean(form.isActive),
    };

    setSaving(true);
    try {
      const res = isEditing
        ? await adminApi.updateCoupon(initialCoupon._id, payload)
        : await adminApi.createCoupon(payload);
      toast.success(isEditing ? `Coupon ${payload.code} updated` : `Coupon ${payload.code} created`);
      setIsDirty(false);
      onSaved?.(res.coupon);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save coupon');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/55"
        onClick={handleRequestClose}
      />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="animate-modal-pop relative flex max-h-[calc(100dvh-1.25rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[92dvh] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isEditing ? `Edit Coupon · ${initialCoupon.code}` : 'Create Conditional Coupon'}
            </h2>
            <p className="text-[11px] text-slate-500">
              Configure discount rules, product/category targeting, customer limits, and checkout conditions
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

        {/* Navigation Tabs */}
        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6">
          {[
            { id: 'basic', label: 'Basic & Benefit', icon: Tag },
            { id: 'targeting', label: 'Cart & Targeting', icon: Layers },
            { id: 'customer', label: 'Customer & Limits', icon: Users },
            { id: 'zone', label: 'Payment & Zone', icon: MapPin },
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

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-6">
          {tab === 'basic' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Coupon Code *</label>
                  <div className="flex gap-2">
                    <input
                      required
                      value={form.code}
                      onChange={(e) => updateField('code', e.target.value.toUpperCase())}
                      placeholder="EID20"
                      className="min-h-[40px] flex-1 rounded-xl border border-slate-200 px-3 py-2 font-mono font-bold uppercase outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={generateRandomCode}
                      title="Generate random code"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-indigo-600" /> Auto
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Voucher Title (Customer-facing)
                  </label>
                  <input
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="e.g. Eid Special 20% Off"
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">Discount Type</label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {DISCOUNT_TYPE_CARDS.map((card) => {
                    const Icon = card.icon;
                    const active = form.discountType === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => updateField('discountType', card.id)}
                        className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950 ring-1 ring-indigo-500'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`}
                        />
                        <span className="font-bold">{card.label}</span>
                        <span className="text-[10px] text-slate-500">{card.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {(form.discountType === 'PERCENTAGE' || form.discountType === 'FIXED') && (
                <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      {form.discountType === 'PERCENTAGE'
                        ? 'Discount Percentage (%)'
                        : 'Discount Amount (৳)'}
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max={form.discountType === 'PERCENTAGE' ? 100 : undefined}
                      value={form.discountValue}
                      onChange={(e) => updateField('discountValue', e.target.value)}
                      className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold outline-none focus:border-indigo-500"
                    />
                  </div>
                  {form.discountType === 'PERCENTAGE' && (
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Max Discount Cap (৳)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={form.maxDiscount}
                        onChange={(e) => updateField('maxDiscount', e.target.value)}
                        placeholder="Optional cap (e.g. 500)"
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                  )}
                </div>
              )}

              {form.discountType === 'BUY_X_GET_Y' && (
                <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 sm:grid-cols-4 sm:gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Buy Qty (X)</label>
                    <input
                      type="number"
                      min="1"
                      value={form.buyQty}
                      onChange={(e) => updateField('buyQty', e.target.value)}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Get Qty (Y)</label>
                    <input
                      type="number"
                      min="1"
                      value={form.getQty}
                      onChange={(e) => updateField('getQty', e.target.value)}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Get Item Off (%)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={form.getDiscountPercent}
                      onChange={(e) => updateField('getDiscountPercent', e.target.value)}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Max Cap (৳)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.maxDiscount}
                      onChange={(e) => updateField('maxDiscount', e.target.value)}
                      placeholder="Optional"
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5"
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Start Date (Optional)
                  </label>
                  <CustomDatePicker
                    value={form.startsAt}
                    onChange={(v) => updateField('startsAt', v)}
                    placeholder="Active immediately"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Expiry Date *</label>
                  <CustomDatePicker
                    value={form.expiresAt}
                    onChange={(v) => updateField('expiresAt', v)}
                    placeholder="Select expiry date"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Terms or short promo highlight shown on cart & checkout..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {form.discountType !== 'FREE_SHIPPING' && (
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
                    <input
                      type="checkbox"
                      checked={form.freeShipping}
                      onChange={(e) => updateField('freeShipping', e.target.checked)}
                    />
                    <span>
                      <span className="block font-semibold text-slate-900">Also Free Delivery</span>
                      <span className="text-[10px] text-slate-500">Waive shipping fee too</span>
                    </span>
                  </label>
                )}
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
                  <input
                    type="checkbox"
                    checked={form.showOnCheckout}
                    onChange={(e) => updateField('showOnCheckout', e.target.checked)}
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">Show as Voucher</span>
                    <span className="text-[10px] text-slate-500">Clickable in Cart &amp; Checkout</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => updateField('isActive', e.target.checked)}
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">Active Coupon</span>
                    <span className="text-[10px] text-slate-500">Toggle live availability</span>
                  </span>
                </label>
              </div>
            </div>
          )}

          {tab === 'targeting' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Min Spend (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrderAmount}
                    onChange={(e) => updateField('minOrderAmount', e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Max Spend Limit (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.maxOrderAmount}
                    onChange={(e) => updateField('maxOrderAmount', e.target.value)}
                    placeholder="No limit"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Min Items Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.minItemsCount}
                    onChange={(e) => updateField('minItemsCount', e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3">
                  <input
                    type="checkbox"
                    checked={form.excludeSaleItems}
                    onChange={(e) => updateField('excludeSaleItems', e.target.checked)}
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">Exclude Sale Items</span>
                    <span className="text-[10px] text-slate-500">
                      Skip products already on discount price
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3">
                  <input
                    type="checkbox"
                    checked={form.allowWithCampaigns}
                    onChange={(e) => updateField('allowWithCampaigns', e.target.checked)}
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">
                      Allow With Active Campaigns
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Uncheck to block stacking on campaign offers
                    </span>
                  </span>
                </label>
              </div>

              {/* Categories Include / Exclude */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-3.5">
                  <p className="mb-2 font-bold text-slate-800">
                    Include Categories Only ({form.applicableCategoryIds.length || 'All'})
                  </p>
                  <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                    {categories.map((cat) => {
                      const active = form.applicableCategoryIds.includes(String(cat._id));
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => toggleArrayValue('applicableCategoryIds', String(cat._id))}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-indigo-500 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-3.5">
                  <p className="mb-2 font-bold text-slate-800">
                    Exclude Categories ({form.excludedCategoryIds.length})
                  </p>
                  <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                    {categories.map((cat) => {
                      const active = form.excludedCategoryIds.includes(String(cat._id));
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => toggleArrayValue('excludedCategoryIds', String(cat._id))}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-rose-500 bg-rose-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Products Include / Exclude */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                  <p className="font-bold text-slate-800">
                    Include Products Only ({form.applicableProducts.length || 'All'})
                  </p>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      value={incProdQuery}
                      onChange={(e) => setIncProdQuery(e.target.value)}
                      placeholder="Search product by name or SKU..."
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 pl-8 pr-3"
                    />
                  </div>
                  {debouncedIncQuery.trim() && (incProdRes?.products || []).length > 0 && (
                    <div className="max-h-32 space-y-1 overflow-y-auto rounded-xl border border-indigo-100 bg-indigo-50/40 p-1.5">
                      {incProdRes.products.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          onClick={() => addProductTarget('applicableProducts', p)}
                          className="flex w-full items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-left text-[11px] hover:bg-indigo-50"
                        >
                          <span className="truncate font-medium text-slate-800">{p.title}</span>
                          <Plus className="h-3 w-3 shrink-0 text-indigo-600" />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {form.applicableProducts.map((p) => (
                      <span
                        key={p._id}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800"
                      >
                        <span className="max-w-[160px] truncate">{p.title}</span>
                        <button
                          type="button"
                          onClick={() => removeProductTarget('applicableProducts', p._id)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                  <p className="font-bold text-slate-800">
                    Exclude Products ({form.excludedProducts.length})
                  </p>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      value={excProdQuery}
                      onChange={(e) => setExcProdQuery(e.target.value)}
                      placeholder="Search product to exclude..."
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 pl-8 pr-3"
                    />
                  </div>
                  {debouncedExcQuery.trim() && (excProdRes?.products || []).length > 0 && (
                    <div className="max-h-32 space-y-1 overflow-y-auto rounded-xl border border-rose-100 bg-rose-50/40 p-1.5">
                      {excProdRes.products.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          onClick={() => addProductTarget('excludedProducts', p)}
                          className="flex w-full items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-left text-[11px] hover:bg-rose-50"
                        >
                          <span className="truncate font-medium text-slate-800">{p.title}</span>
                          <Plus className="h-3 w-3 shrink-0 text-rose-600" />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {form.excludedProducts.map((p) => (
                      <span
                        key={p._id}
                        className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-800"
                      >
                        <span className="max-w-[160px] truncate">{p.title}</span>
                        <button
                          type="button"
                          onClick={() => removeProductTarget('excludedProducts', p._id)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'customer' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Total Store Usage Limit
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.usageLimit}
                    onChange={(e) => updateField('usageLimit', e.target.value)}
                    placeholder="Unlimited"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Usage Limit Per Customer
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.perUserLimit}
                    onChange={(e) => updateField('perUserLimit', e.target.value)}
                    placeholder="Unlimited per customer"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3">
                  <input
                    type="checkbox"
                    checked={form.firstOrderOnly}
                    onChange={(e) => updateField('firstOrderOnly', e.target.checked)}
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">First-Time Order Only</span>
                    <span className="text-[10px] text-slate-500">
                      Only customers with zero previous non-cancelled orders
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-3">
                  <input
                    type="checkbox"
                    checked={form.registeredUsersOnly}
                    onChange={(e) => updateField('registeredUsersOnly', e.target.checked)}
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">
                      Signed-In Customers Only
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Block guest checkout from using this code
                    </span>
                  </span>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    VIP / Allowed Phone Numbers (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={form.allowedPhonesText}
                    onChange={(e) => updateField('allowedPhonesText', e.target.value)}
                    placeholder="01711111111, 01822222222 (leave empty for everyone)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    VIP / Allowed Emails (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={form.allowedEmailsText}
                    onChange={(e) => updateField('allowedEmailsText', e.target.value)}
                    placeholder="vip@example.com, team@brand.com (leave empty for everyone)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'zone' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="mb-2 font-bold text-slate-800">Allowed Payment Methods</p>
                  <p className="mb-2.5 text-[11px] text-slate-500">
                    Leave both unchecked to allow all payment gateways.
                  </p>
                  <div className="space-y-2">
                    {[
                      { id: 'SSLCOMMERZ', label: 'Online Payment (SSLCommerz / bKash / Card)' },
                      { id: 'COD', label: 'Cash on Delivery (COD)' },
                    ].map((pm) => (
                      <label key={pm.id} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={form.allowedPaymentMethods.includes(pm.id)}
                          onChange={() => toggleArrayValue('allowedPaymentMethods', pm.id)}
                        />
                        <span className="font-medium text-slate-800">{pm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="mb-2 font-bold text-slate-800">Allowed Delivery Methods</p>
                  <p className="mb-2.5 text-[11px] text-slate-500">
                    Leave both unchecked to allow both Standard &amp; Express.
                  </p>
                  <div className="space-y-2">
                    {[
                      { id: 'STANDARD', label: 'Standard Delivery' },
                      { id: 'EXPRESS', label: 'Express Delivery' },
                    ].map((dm) => (
                      <label key={dm.id} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={form.allowedDeliveryMethods.includes(dm.id)}
                          onChange={() => toggleArrayValue('allowedDeliveryMethods', dm.id)}
                        />
                        <span className="font-medium text-slate-800">{dm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div>
                  <p className="font-bold text-slate-800">Allowed Delivery Cities / Districts</p>
                  <p className="text-[11px] text-slate-500">
                    Leave empty to apply nationwide across Bangladesh.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCity(cityInput);
                      }
                    }}
                    placeholder="Type city name (e.g. Dhaka) & press Add..."
                    className="min-h-[38px] flex-1 rounded-xl border border-slate-200 px-3 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCity(cityInput)}
                    className="rounded-xl bg-slate-900 px-4 py-1.5 font-semibold text-white hover:bg-indigo-600"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {BD_CITY_PRESETS.map((city) => {
                    const active = form.allowedCities.some(
                      (c) => c.toLowerCase() === city.toLowerCase()
                    );
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => {
                          if (active) {
                            updateField(
                              'allowedCities',
                              form.allowedCities.filter(
                                (c) => c.toLowerCase() !== city.toLowerCase()
                              )
                            );
                          } else {
                            handleAddCity(city);
                          }
                        }}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'border-indigo-500 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {city}
                      </button>
                    );
                  })}
                </div>

                {form.allowedCities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
                    {form.allowedCities.map((city) => (
                      <span
                        key={city}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800"
                      >
                        {city}
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'allowedCities',
                              form.allowedCities.filter((c) => c !== city)
                            )
                          }
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Live Conditions Summary + Footer */}
        <div className="shrink-0 space-y-2.5 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto text-[11px] sm:flex-wrap">
            <span className="shrink-0 font-bold text-slate-600">Active Rules:</span>
            {summaryParts.map((part, idx) => (
              <span
                key={idx}
                className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700"
              >
                {part}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2">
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
              {saving ? 'Saving...' : isEditing ? 'Save Coupon Changes' : 'Create Coupon'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
