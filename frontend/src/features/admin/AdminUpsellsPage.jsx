import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  BadgePercent,
  Plus,
  Edit3,
  Trash2,
  Copy,
  Eye,
  TrendingUp,
  ShoppingBag,
  Clock,
  SlidersHorizontal,
  Palette,
  CheckCircle2,
  X,
  Search,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
  Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { upsellApi } from '../../api/upsell.api';
import { productApi } from '../../api/product.api';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { formatPrice } from '../../utils/formatPrice';

const EMPTY_FORM = {
  title: '',
  description: '',
  badgeText: '',
  isActive: true,
  priority: 10,
  product: '',
  variantId: '',
  maxQuantity: 1,
  discountType: 'PERCENTAGE',
  discountValue: 15,
  triggerType: 'ALL',
  minOrderAmount: 0,
  maxOrderAmount: 0,
  triggerProducts: [],
  allowedPaymentMethods: ['COD', 'SSLCOMMERZ'],
  excludeIfAlreadyInOrder: true,
  timerMinutes: 0,
  startsAt: '',
  expiresAt: '',
  maxRedemptions: 0,
  customHeading: '',
  customSubheading: '',
  customImage: '',
  acceptButtonText: '',
  declineButtonText: '',
  accentColor: '',
};

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
const PAYMENT_METHODS = ['COD', 'SSLCOMMERZ'];

function getProductBasePrice(product) {
  if (!product) return 0;
  if (
    product.discountPrice !== null &&
    product.discountPrice !== undefined &&
    Number(product.discountPrice) > 0 &&
    Number(product.discountPrice) < Number(product.basePrice)
  ) {
    return Number(product.discountPrice);
  }
  return Number(product.basePrice || 0);
}

function getOfferPreviewPrice(basePrice, discountType, discountValue) {
  const base = Math.max(0, Number(basePrice) || 0);
  const val = Math.max(0, Number(discountValue) || 0);
  if (discountType === 'PERCENTAGE') return Math.round(base * (1 - Math.min(99, val) / 100));
  if (discountType === 'FIXED') return Math.max(0, Math.round(base - val));
  if (discountType === 'SPECIAL_PRICE') return Math.max(0, Math.round(val));
  return base;
}

function getProductImage(product) {
  const imgs = Array.isArray(product?.images) ? product.images : [];
  const primary = imgs.find((i) => i?.isPrimary);
  return primary?.url || imgs[0]?.url || '';
}

export function AdminUpsellsPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [activeTab, setActiveTab] = useState('offers'); // 'offers' | 'settings' | 'orders'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [productSearch, setProductSearch] = useState('');
  const [configDraft, setConfigDraft] = useState(null);

  const { data: offers = [], isLoading: loadingOffers } = useQuery({
    queryKey: ['admin', 'upsells'],
    queryFn: upsellApi.listOffers,
  });

  const { data: config } = useQuery({
    queryKey: ['admin', 'upsells-config'],
    queryFn: upsellApi.getConfig,
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin', 'upsells-analytics'],
    queryFn: upsellApi.getAnalytics,
  });

  const { data: productsRes } = useQuery({
    queryKey: ['admin', 'upsell-products-picker'],
    queryFn: () => productApi.getProducts({ limit: 200 }),
  });

  const allProducts = useMemo(() => {
    if (Array.isArray(productsRes)) return productsRes;
    return productsRes?.products || productsRes?.items || [];
  }, [productsRes]);

  useEffect(() => {
    if (config && !configDraft) {
      setConfigDraft(config);
    }
  }, [config, configDraft]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return allProducts;
    return allProducts.filter(
      (p) =>
        String(p.title || '').toLowerCase().includes(q) ||
        String(p.slug || '').toLowerCase().includes(q)
    );
  }, [allProducts, productSearch]);

  const selectedProductObj = useMemo(
    () => allProducts.find((p) => String(p._id) === String(form.product)) || null,
    [allProducts, form.product]
  );

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'upsells'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'upsells-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'upsells-config'] });
  };

  const saveOfferMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? upsellApi.updateOffer(editingId, payload) : upsellApi.createOffer(payload),
    onSuccess: () => {
      toast.success(editingId ? 'Upsell offer updated' : 'Upsell offer created');
      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      invalidateAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to save offer'),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }) => upsellApi.updateOffer(id, { isActive }),
    onSuccess: () => {
      toast.success('Offer status updated');
      invalidateAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to update status'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => upsellApi.deleteOffer(id),
    onSuccess: () => {
      toast.success('Upsell offer deleted');
      invalidateAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to delete offer'),
  });

  const saveConfigMutation = useMutation({
    mutationFn: (payload) => upsellApi.updateConfig(payload),
    onSuccess: (updated) => {
      setConfigDraft(updated);
      toast.success('Post-purchase upsell settings saved');
      invalidateAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to save settings'),
  });

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setProductSearch('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title || '',
      description: item.description || '',
      badgeText: item.badgeText || '',
      isActive: Boolean(item.isActive),
      priority: Number(item.priority ?? 10),
      product: String(item.product?._id || item.product || ''),
      variantId: item.variantId ? String(item.variantId) : '',
      maxQuantity: Number(item.maxQuantity ?? 1),
      discountType: item.discountType || 'PERCENTAGE',
      discountValue: Number(item.discountValue ?? 15),
      triggerType: item.triggerType || 'ALL',
      minOrderAmount: Number(item.minOrderAmount ?? 0),
      maxOrderAmount: Number(item.maxOrderAmount ?? 0),
      triggerProducts: (item.triggerProducts || []).map((p) => String(p._id || p)),
      allowedPaymentMethods: item.allowedPaymentMethods?.length
        ? item.allowedPaymentMethods
        : ['COD', 'SSLCOMMERZ'],
      excludeIfAlreadyInOrder: item.excludeIfAlreadyInOrder !== false,
      timerMinutes: Number(item.timerMinutes ?? 0),
      startsAt: item.startsAt ? new Date(item.startsAt).toISOString().slice(0, 16) : '',
      expiresAt: item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '',
      maxRedemptions: Number(item.maxRedemptions ?? 0),
      customHeading: item.customHeading || '',
      customSubheading: item.customSubheading || '',
      customImage: item.customImage || '',
      acceptButtonText: item.acceptButtonText || '',
      declineButtonText: item.declineButtonText || '',
      accentColor: item.accentColor || '',
    });
    setProductSearch('');
    setModalOpen(true);
  };

  const handleDuplicate = (item) => {
    setEditingId(null);
    setForm({
      title: `${item.title} (Copy)`,
      description: item.description || '',
      badgeText: item.badgeText || '',
      isActive: false,
      priority: Number(item.priority ?? 10),
      product: String(item.product?._id || item.product || ''),
      variantId: item.variantId ? String(item.variantId) : '',
      maxQuantity: Number(item.maxQuantity ?? 1),
      discountType: item.discountType || 'PERCENTAGE',
      discountValue: Number(item.discountValue ?? 15),
      triggerType: item.triggerType || 'ALL',
      minOrderAmount: Number(item.minOrderAmount ?? 0),
      maxOrderAmount: Number(item.maxOrderAmount ?? 0),
      triggerProducts: (item.triggerProducts || []).map((p) => String(p._id || p)),
      allowedPaymentMethods: item.allowedPaymentMethods?.length
        ? item.allowedPaymentMethods
        : ['COD', 'SSLCOMMERZ'],
      excludeIfAlreadyInOrder: item.excludeIfAlreadyInOrder !== false,
      timerMinutes: Number(item.timerMinutes ?? 0),
      startsAt: '',
      expiresAt: '',
      maxRedemptions: Number(item.maxRedemptions ?? 0),
      customHeading: item.customHeading || '',
      customSubheading: item.customSubheading || '',
      customImage: item.customImage || '',
      acceptButtonText: item.acceptButtonText || '',
      declineButtonText: item.declineButtonText || '',
      accentColor: item.accentColor || '',
    });
    setModalOpen(true);
  };

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: 'Delete Upsell Offer?',
      message: `Are you sure you want to permanently delete "${item.title}"?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'danger',
    });
    if (ok) deleteMutation.mutate(item._id);
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Please enter an offer title');
    if (!form.product) return toast.error('Please select a product');

    const payload = {
      ...form,
      priority: Number(form.priority) || 10,
      maxQuantity: Math.max(1, Number(form.maxQuantity) || 1),
      discountValue: Math.max(0, Number(form.discountValue) || 0),
      minOrderAmount: Math.max(0, Number(form.minOrderAmount) || 0),
      maxOrderAmount: Math.max(0, Number(form.maxOrderAmount) || 0),
      timerMinutes: Math.max(0, Number(form.timerMinutes) || 0),
      maxRedemptions: Math.max(0, Number(form.maxRedemptions) || 0),
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      variantId: form.variantId || null,
    };
    saveOfferMutation.mutate(payload);
  };

  const toggleConfigArray = (field, value) => {
    setConfigDraft((prev) => {
      const current = Array.isArray(prev?.[field]) ? prev[field] : [];
      const exists = current.includes(value);
      const next = exists ? current.filter((v) => v !== value) : [...current, value];
      return { ...prev, [field]: next };
    });
  };

  const summary = analytics?.summary || {
    totalOffers: offers.length,
    activeOffers: offers.filter((o) => o.isActive).length,
    impressions: 0,
    accepted: 0,
    declined: 0,
    revenue: 0,
    conversionRate: 0,
  };
  const recentOrders = analytics?.recentOrders || [];

  const effectiveConfig = configDraft || config || {
    enabled: true,
    defaultTimerMinutes: 15,
    layout: 'card',
    accentColor: '#B85C6E',
    badgeText: 'EXCLUSIVE POST-ORDER OFFER',
    heading: 'Wait! Add This To Your Order Before We Ship',
    subheading: 'No extra delivery charge — we will pack it together with your confirmed order.',
    acceptButtonText: 'Yes, Add To My Order',
    declineButtonText: 'No thanks, skip this offer',
    successMessage: 'Added to your order! Your updated total is ready.',
    showCountdown: true,
    showStockBadge: true,
    showSavingsBadge: true,
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <BadgePercent className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">After-Confirm Order Upsells</h1>
            <p className="text-xs text-slate-500">
              Show one-click discounted offers on the Thank You page after order confirmation to increase average order value.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              saveConfigMutation.mutate({
                ...(configDraft || config),
                enabled: !effectiveConfig.enabled,
              })
            }
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              effectiveConfig.enabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            {effectiveConfig.enabled ? (
              <>
                <ToggleRight className="h-4 w-4 text-emerald-600" /> System Active
              </>
            ) : (
              <>
                <ToggleLeft className="h-4 w-4 text-slate-400" /> System Paused
              </>
            )}
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Create Upsell Offer
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Offers</span>
            <Package className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summary.activeOffers}
            <span className="ml-1 text-xs font-medium text-slate-400">/ {summary.totalOffers}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Impressions</span>
            <Eye className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{summary.impressions}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Accepted (Conv.)</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summary.accepted}
            <span className="ml-1.5 text-xs font-semibold text-emerald-600">
              {summary.conversionRate}%
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Extra Revenue</span>
            <ShoppingBag className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatPrice(summary.revenue)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'offers', label: `Upsell Offers (${offers.length})`, icon: BadgePercent },
          { id: 'settings', label: 'Design & Global Settings', icon: Palette },
          { id: 'orders', label: `Upsell Orders (${recentOrders.length})`, icon: CheckCircle2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Offers List */}
      {activeTab === 'offers' && (
        loadingOffers ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : offers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <BadgePercent className="mx-auto mb-3 h-9 w-9 text-indigo-300" />
            <h3 className="text-sm font-bold text-slate-800">No post-purchase upsell offers yet</h3>
            <p className="mt-1 text-xs text-slate-500">
              Create your first offer to show customers a special add-on deal right after they place an order.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Create First Offer
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {offers.map((item) => {
              const prod = item.product;
              const basePrice = getProductBasePrice(prod);
              const offerPrice = getOfferPreviewPrice(
                basePrice,
                item.discountType,
                item.discountValue
              );
              const img = item.customImage || getProductImage(prod);
              const conv =
                item.stats?.impressions > 0
                  ? ((item.stats.accepted / item.stats.impressions) * 100).toFixed(1)
                  : '0.0';

              return (
                <div
                  key={item._id}
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-white transition hover:shadow-md ${
                    item.isActive ? 'border-slate-200' : 'border-slate-200 opacity-70'
                  }`}
                >
                  <div className="flex gap-3 p-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                      {img ? (
                        <img src={img} alt={item.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-300">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate text-sm font-bold text-slate-900">{item.title}</h3>
                        <button
                          type="button"
                          onClick={() =>
                            toggleActiveMutation.mutate({
                              id: item._id,
                              isActive: !item.isActive,
                            })
                          }
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            item.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {item.isActive ? 'Active' : 'Paused'}
                        </button>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {prod?.title || 'Product removed'}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-indigo-700">
                          {formatPrice(offerPrice)}
                        </span>
                        {offerPrice < basePrice && (
                          <span className="text-xs text-slate-400 line-through">
                            {formatPrice(basePrice)}
                          </span>
                        )}
                        <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                          {item.discountType === 'PERCENTAGE'
                            ? `-${item.discountValue}%`
                            : item.discountType === 'FIXED'
                            ? `-${formatPrice(item.discountValue)}`
                            : 'Special Price'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-slate-50/60 px-4 py-2 text-[11px] text-slate-600">
                    <span className="rounded-md bg-white px-2 py-0.5 border border-slate-200">
                      Priority: {item.priority}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 border border-slate-200">
                      Trigger: {item.triggerType}
                    </span>
                    {item.minOrderAmount > 0 && (
                      <span className="rounded-md bg-white px-2 py-0.5 border border-slate-200">
                        Min: {formatPrice(item.minOrderAmount)}
                      </span>
                    )}
                    {item.timerMinutes > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 border border-slate-200">
                        <Clock className="h-3 w-3" /> {item.timerMinutes}m
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 border-t border-slate-100 text-center text-[11px] sm:grid-cols-4 sm:divide-y-0">
                    <div className="py-2">
                      <p className="font-bold text-slate-900">{item.stats?.impressions || 0}</p>
                      <p className="text-[10px] text-slate-400">Views</p>
                    </div>
                    <div className="py-2">
                      <p className="font-bold text-emerald-700">{item.stats?.accepted || 0}</p>
                      <p className="text-[10px] text-slate-400">Added</p>
                    </div>
                    <div className="py-2">
                      <p className="font-bold text-indigo-700">{conv}%</p>
                      <p className="text-[10px] text-slate-400">Conv.</p>
                    </div>
                    <div className="py-2">
                      <p className="font-bold text-slate-900">
                        {formatPrice(item.stats?.revenue || 0)}
                      </p>
                      <p className="text-[10px] text-slate-400">Rev.</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t border-slate-100 p-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(item)}
                      title="Duplicate offer"
                      className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-slate-600 transition hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="Delete offer"
                      className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Tab 2: Global Settings & Design Customizer with Live Preview */}
      {activeTab === 'settings' && configDraft && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                Rules & Behavior
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Default Offer Timer (minutes)</span>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={configDraft.defaultTimerMinutes}
                    onChange={(e) =>
                      setConfigDraft((p) => ({
                        ...p,
                        defaultTimerMinutes: Number(e.target.value) || 15,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Max Offers Shown Per Order</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={configDraft.maxOffersToShow}
                    onChange={(e) =>
                      setConfigDraft((p) => ({
                        ...p,
                        maxOffersToShow: Number(e.target.value) || 3,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {[
                  { key: 'enabled', label: 'Enable Post-Purchase Upsells' },
                  { key: 'freeExtraShipping', label: 'No Extra Shipping Charge Note' },
                  { key: 'allowMultipleAccepts', label: 'Allow Accepting Multiple Offers' },
                  { key: 'allowOnPaidOrders', label: 'Allow on Already-Paid Online Orders' },
                  { key: 'showCountdown', label: 'Show Countdown Timer' },
                  { key: 'showStockBadge', label: 'Show Low Stock Badge' },
                  { key: 'showSavingsBadge', label: 'Show Savings Percentage Badge' },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-indigo-50/40"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(configDraft[opt.key])}
                      onChange={(e) =>
                        setConfigDraft((p) => ({ ...p, [opt.key]: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-2 pt-2">
                <span className="text-xs font-semibold text-slate-700">Eligible Order Statuses</span>
                <div className="flex flex-wrap gap-2">
                  {ORDER_STATUSES.map((st) => {
                    const active = (configDraft.eligibleOrderStatuses || []).includes(st);
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => toggleConfigArray('eligibleOrderStatuses', st)}
                        className={`rounded-lg border px-3 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-white text-slate-500'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700">Eligible Payment Methods</span>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = (configDraft.eligiblePaymentMethods || []).includes(pm);
                    return (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => toggleConfigArray('eligiblePaymentMethods', pm)}
                        className={`rounded-lg border px-3 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-white text-slate-500'
                        }`}
                      >
                        {pm}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Palette className="h-4 w-4 text-rose-500" />
                Thank You Page Design & Copy
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Layout Style</span>
                  <select
                    value={configDraft.layout}
                    onChange={(e) => setConfigDraft((p) => ({ ...p, layout: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <option value="card">Horizontal Card (Classic)</option>
                    <option value="banner">Spotlight Banner (High Impact)</option>
                    <option value="grid">Compact Grid (Multi-Offer)</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Accent Color</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={configDraft.accentColor || '#B85C6E'}
                      onChange={(e) =>
                        setConfigDraft((p) => ({ ...p, accentColor: e.target.value }))
                      }
                      className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={configDraft.accentColor || ''}
                      onChange={(e) =>
                        setConfigDraft((p) => ({ ...p, accentColor: e.target.value }))
                      }
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  </div>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Badge Text</span>
                  <input
                    type="text"
                    value={configDraft.badgeText || ''}
                    onChange={(e) =>
                      setConfigDraft((p) => ({ ...p, badgeText: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Accept Button Text</span>
                  <input
                    type="text"
                    value={configDraft.acceptButtonText || ''}
                    onChange={(e) =>
                      setConfigDraft((p) => ({ ...p, acceptButtonText: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Section Heading</span>
                <input
                  type="text"
                  value={configDraft.heading || ''}
                  onChange={(e) => setConfigDraft((p) => ({ ...p, heading: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Subheading</span>
                <textarea
                  rows={2}
                  value={configDraft.subheading || ''}
                  onChange={(e) =>
                    setConfigDraft((p) => ({ ...p, subheading: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Decline / Skip Text</span>
                  <input
                    type="text"
                    value={configDraft.declineButtonText || ''}
                    onChange={(e) =>
                      setConfigDraft((p) => ({ ...p, declineButtonText: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Success Toast Message</span>
                  <input
                    type="text"
                    value={configDraft.successMessage || ''}
                    onChange={(e) =>
                      setConfigDraft((p) => ({ ...p, successMessage: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={saveConfigMutation.isPending}
                  onClick={() => saveConfigMutation.mutate(configDraft)}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {saveConfigMutation.isPending ? 'Saving...' : 'Save Settings & Design'}
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview */}
          <div className="lg:col-span-5">
            <div className="sticky top-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Live Thank You Page Preview
              </p>
              <div
                className="overflow-hidden rounded-2xl border-2 bg-white shadow-sm"
                style={{ borderColor: configDraft.accentColor || '#B85C6E' }}
              >
                <div
                  className="px-4 py-3 text-white"
                  style={{ backgroundColor: configDraft.accentColor || '#B85C6E' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-95">
                      {configDraft.badgeText || 'EXCLUSIVE OFFER'}
                    </span>
                    {configDraft.showCountdown && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 font-mono text-[10px] font-bold">
                        <Clock className="h-3 w-3" /> {String(configDraft.defaultTimerMinutes || 15).padStart(2, '0')}:00
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-sm font-bold leading-snug">
                    {configDraft.heading || 'Wait! Add This To Your Order'}
                  </h3>
                  <p className="mt-0.5 text-[11px] opacity-90">
                    {configDraft.subheading || 'No extra delivery charge.'}
                  </p>
                </div>

                <div
                  className={`p-4 ${
                    configDraft.layout === 'banner'
                      ? 'space-y-3 text-center'
                      : 'flex flex-col gap-3 sm:flex-row'
                  }`}
                >
                  <div
                    className={`relative shrink-0 overflow-hidden rounded-xl bg-slate-100 ${
                      configDraft.layout === 'banner' ? 'mx-auto h-32 w-full' : 'h-24 w-24'
                    }`}
                  >
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <Package className="h-8 w-8" />
                    </div>
                    {configDraft.showSavingsBadge && (
                      <span
                        className="absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: configDraft.accentColor || '#B85C6E' }}
                      >
                        SAVE 25%
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-sm font-bold text-slate-900">Sample Add-On Product</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-base font-extrabold"
                        style={{ color: configDraft.accentColor || '#B85C6E' }}
                      >
                        ৳450
                      </span>
                      <span className="text-xs text-slate-400 line-through">৳600</span>
                      {configDraft.showStockBadge && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                          Only 4 left
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="w-full rounded-xl py-2 text-xs font-bold text-white shadow-sm"
                      style={{ backgroundColor: configDraft.accentColor || '#B85C6E' }}
                    >
                      {configDraft.acceptButtonText || 'Yes, Add To My Order'}
                    </button>
                    <p className="text-center text-[11px] font-medium text-slate-400 underline">
                      {configDraft.declineButtonText || 'No thanks, skip this offer'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Recent Upsell Orders */}
      {activeTab === 'orders' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {recentOrders.length === 0 ? (
            <div className="p-12 text-center">
              <ShoppingBag className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">No upsell orders recorded yet</p>
              <p className="mt-1 text-xs text-slate-500">
                When customers accept a post-purchase offer, those orders will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Upsell Items Added</th>
                    <th className="px-4 py-3">Upsell Value</th>
                    <th className="px-4 py-3">Order Total</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((o) => {
                    const upsellValue = (o.postPurchaseUpsells || []).reduce(
                      (s, u) => s + Number(u.lineTotal || 0),
                      0
                    );
                    return (
                      <tr key={o._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-indigo-700">
                          <Link
                            to={`/admin/orders?search=${encodeURIComponent(o.orderNumber)}`}
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            {o.orderNumber} <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">
                            {o.shippingAddress?.fullName}
                          </p>
                          <p className="text-[11px] text-slate-500">{o.shippingAddress?.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-0.5">
                            {(o.postPurchaseUpsells || []).map((u, idx) => (
                              <p key={idx} className="text-slate-700">
                                {u.titleSnapshot}
                                {u.variantLabel ? ` (${u.variantLabel})` : ''} × {u.quantity}
                              </p>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-700">
                          +{formatPrice(upsellValue)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {formatPrice(o.totalAmount)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {o.orderStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Offer Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2.5 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitForm}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[calc(100dvh-1.25rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90dvh]"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Upsell Offer' : 'Create Post-Purchase Upsell Offer'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              {/* Basics */}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold text-slate-700">Offer Title (Internal & Display) *</span>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Add Matching Gift Box at 30% Off"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Priority (higher shows first)</span>
                  <input
                    type="number"
                    value={form.priority}
                    onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Max Quantity Customer Can Add</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={form.maxQuantity}
                    onChange={(e) => setForm((p) => ({ ...p, maxQuantity: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
              </div>

              {/* Product Picker */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">Select Upsell Product *</span>
                  <div className="relative w-full sm:w-48">
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Filter products..."
                      className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
                <select
                  required
                  value={form.product}
                  onChange={(e) => setForm((p) => ({ ...p, product: e.target.value, variantId: '' }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                >
                  <option value="">-- Choose a product --</option>
                  {filteredProducts.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.title} ({formatPrice(getProductBasePrice(p))})
                    </option>
                  ))}
                </select>

                {selectedProductObj?.variants?.length > 0 && (
                  <select
                    value={form.variantId}
                    onChange={(e) => setForm((p) => ({ ...p, variantId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  >
                    <option value="">Let customer choose variant</option>
                    {selectedProductObj.variants.map((v) => (
                      <option key={v._id} value={v._id}>
                        Lock: {[v.size, v.color, v.material].filter(Boolean).join(' / ') || v.sku} (Stock: {v.stock})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Discount */}
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Discount Type</span>
                  <select
                    value={form.discountType}
                    onChange={(e) => setForm((p) => ({ ...p, discountType: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Discount (৳)</option>
                    <option value="SPECIAL_PRICE">Special Price (৳)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">
                    {form.discountType === 'PERCENTAGE'
                      ? 'Discount (%)'
                      : form.discountType === 'FIXED'
                      ? 'Discount Amount (৳)'
                      : 'Special Unit Price (৳)'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={form.discountValue}
                    onChange={(e) => setForm((p) => ({ ...p, discountValue: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>

                <div className="flex flex-col justify-end rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2">
                  <span className="text-[10px] font-semibold uppercase text-indigo-500">
                    Offer Price Preview
                  </span>
                  <span className="text-sm font-bold text-indigo-800">
                    {selectedProductObj
                      ? formatPrice(
                          getOfferPreviewPrice(
                            getProductBasePrice(selectedProductObj),
                            form.discountType,
                            form.discountValue
                          )
                        )
                      : '—'}
                  </span>
                </div>
              </div>

              {/* Targeting */}
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Trigger Rule</span>
                  <select
                    value={form.triggerType}
                    onChange={(e) => setForm((p) => ({ ...p, triggerType: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <option value="ALL">All Eligible Orders</option>
                    <option value="MIN_ORDER_AMOUNT">Order Amount Range</option>
                    <option value="PRODUCTS">Specific Products Bought</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Min Order Subtotal (৳)</span>
                  <input
                    type="number"
                    min={0}
                    value={form.minOrderAmount}
                    onChange={(e) => setForm((p) => ({ ...p, minOrderAmount: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Timer Override (min, 0=global)</span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={form.timerMinutes}
                    onChange={(e) => setForm((p) => ({ ...p, timerMinutes: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.excludeIfAlreadyInOrder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, excludeIfAlreadyInOrder: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Hide this offer if the customer already bought this product in the order
              </label>

              {/* Optional Custom Copy */}
              <details className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                  Optional: Custom Heading, Button Text, Image & Color Override
                </summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Custom Heading"
                    value={form.customHeading}
                    onChange={(e) => setForm((p) => ({ ...p, customHeading: e.target.value }))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Custom Badge Text"
                    value={form.badgeText}
                    onChange={(e) => setForm((p) => ({ ...p, badgeText: e.target.value }))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Custom Accept Button Text"
                    value={form.acceptButtonText}
                    onChange={(e) => setForm((p) => ({ ...p, acceptButtonText: e.target.value }))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Custom Image URL (optional)"
                    value={form.customImage}
                    onChange={(e) => setForm((p) => ({ ...p, customImage: e.target.value }))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Accent Hex (e.g. #B85C6E)"
                    value={form.accentColor}
                    onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Max Redemptions (0 = unlimited)"
                    value={form.maxRedemptions}
                    onChange={(e) => setForm((p) => ({ ...p, maxRedemptions: e.target.value }))}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </details>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Active immediately
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveOfferMutation.isPending}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saveOfferMutation.isPending
                    ? 'Saving...'
                    : editingId
                    ? 'Save Changes'
                    : 'Create Offer'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
