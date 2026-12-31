import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Images,
  Layers,
  LayoutTemplate,
  Package,
  Plus,
  Save,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi } from '../../../api/product.api';
import { adminApi } from '../../../api/admin.api';
import { funnelApi } from '../../../api/funnel.api';
import {
  FUNNEL_NICHES,
  createStarterFunnelDraft,
  getFunnelTemplate,
} from '../../../utils/funnelTemplates';
import { formatPrice } from '../../../utils/formatPrice';
import { CustomSelect } from '../../../components/common/FormControls';
import { SearchableSelect } from '../../../components/common/SearchableSelect';
import { MediaPickerModal } from './MediaPickerModal';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { buildFunnelBuilderData } from '../../cms/builder/funnelBuilderBridge';
import {
  DEFAULT_FUNNEL_SOCIAL_PROOF,
  SAMPLE_CUSTOMER_NAMES_BN,
  parseOrderProofSegments,
} from '../../../utils/bdDistrictsBn';

const getUid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

function formatVariantOption(v) {
  if (!v) return 'Variant';
  if (Array.isArray(v.attributes) && v.attributes.length > 0) {
    return v.attributes.map((a) => `${a.name}: ${a.value}`).join(' · ');
  }
  return [v.color, v.size, v.material, v.sku].filter(Boolean).join(' · ') || 'Variant';
}

function normalizeForCommerceModal(initialFunnel) {
  const tpl = getFunnelTemplate(initialFunnel?.templateId || 'organic-honey-pure');
  const starter = createStarterFunnelDraft(tpl.id);
  if (!initialFunnel) return starter;

  return {
    ...starter,
    ...initialFunnel,
    packages: (initialFunnel.packages || []).map((pkg) => ({
      ...pkg,
      items: (pkg.items || []).map((it) => ({
        ...it,
        productId:
          typeof it.productId === 'object' && it.productId ? it.productId._id : it.productId,
      })),
    })),
    orderBumps: (initialFunnel.orderBumps || []).map((b) => ({
      ...b,
      productId:
        typeof b.productId === 'object' && b.productId ? b.productId._id : b.productId,
    })),
    checkout: {
      ...starter.checkout,
      ...(initialFunnel.checkout || {}),
    },
    socialProof: {
      ...DEFAULT_FUNNEL_SOCIAL_PROOF,
      ...(initialFunnel.socialProof || {}),
      fakeNames: Array.isArray(initialFunnel.socialProof?.fakeNames)
        ? initialFunnel.socialProof.fakeNames
        : [],
      fakeDistricts: Array.isArray(initialFunnel.socialProof?.fakeDistricts)
        ? initialFunnel.socialProof.fakeDistricts
        : [],
    },
    seo: {
      ...starter.seo,
      ...(initialFunnel.seo || {}),
    },
    style: {
      ...tpl.defaultStyle,
      ...(initialFunnel.style || {}),
    },
  };
}

const MODAL_TABS = [
  { id: 'packages', label: 'Packages & Bundles', icon: Package },
  { id: 'bumps', label: 'Order Bumps (Add-Ons)', icon: Tag },
  { id: 'checkout', label: 'Checkout, Shipping & SEO', icon: Settings },
  { id: 'socialProof', label: 'Social Proof & Urgency', icon: TrendingUp },
];

export function FunnelCommerceModal({
  open,
  onClose,
  initialFunnel,
  onSaved,
  onOpenBuilder,
  insideBuilder = false,
}) {
  const isEdit = Boolean(initialFunnel?._id);
  const [form, setForm] = useState(() => normalizeForCommerceModal(initialFunnel));
  const [activeTab, setActiveTab] = useState('packages');
  const [productSearch, setProductSearch] = useState('');
  const debouncedProductSearch = useDebouncedValue(productSearch, 250);
  const [quickProductId, setQuickProductId] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [mediaTarget, setMediaTarget] = useState(null);
  const [expandedPkgId, setExpandedPkgId] = useState(null);

  useEffect(() => {
    if (open) {
      setForm(normalizeForCommerceModal(initialFunnel));
      setActiveTab('packages');
      setProductSearch('');
    }
  }, [open, initialFunnel]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape' && !mediaTarget) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, mediaTarget, onClose]);

  const { data: catalogData } = useQuery({
    queryKey: ['admin', 'funnel-products-catalog'],
    queryFn: () => productApi.getProducts({ limit: 48 }),
    enabled: open,
  });

  const { data: searchData } = useQuery({
    queryKey: ['admin', 'funnel-products-search', debouncedProductSearch],
    queryFn: () => productApi.getProducts({ q: debouncedProductSearch, limit: 48 }),
    enabled: open && Boolean(debouncedProductSearch.trim()),
  });

  const products = useMemo(() => {
    const map = new Map();
    (catalogData?.products || []).forEach((p) => map.set(String(p._id), p));
    (searchData?.products || []).forEach((p) => map.set(String(p._id), p));
    return Array.from(map.values());
  }, [catalogData?.products, searchData?.products]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [String(p._id), p])),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    const fromSearch = searchData?.products || [];
    const local = products.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q)
    );
    const merged = new Map();
    fromSearch.forEach((p) => merged.set(String(p._id), p));
    local.forEach((p) => merged.set(String(p._id), p));
    return Array.from(merged.values());
  }, [products, productSearch, searchData?.products]);

  const productOptions = useMemo(
    () =>
      filteredProducts.map((p) => ({
        value: String(p._id),
        label: p.title,
        sublabel: `${formatPrice(p.discountPrice ?? p.basePrice)} · Stock: ${p.totalStock ?? 0}${p.sku ? ` · ${p.sku}` : ''}`,
        image: p.images?.find((i) => i.isPrimary)?.url || p.images?.[0]?.url || '',
        keywords: `${p.sku || ''} ${p.brand || ''}`,
      })),
    [filteredProducts]
  );

  const allProductOptions = useMemo(
    () =>
      products.map((p) => ({
        value: String(p._id),
        label: p.title,
        sublabel: `${formatPrice(p.discountPrice ?? p.basePrice)} · Stock: ${p.totalStock ?? 0}${p.sku ? ` · ${p.sku}` : ''}`,
        image: p.images?.find((i) => i.isPrimary)?.url || p.images?.[0]?.url || '',
        keywords: `${p.sku || ''} ${p.brand || ''}`,
      })),
    [products]
  );

  if (!open) return null;

  const handleImageUpload = async (file, onUrl, key) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const files = await adminApi.uploadImages([file], {
        preset: 'original',
        fit: 'inside',
        quality: 85,
      });
      if (files?.[0]?.url) {
        onUrl(files[0].url);
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingKey('');
    }
  };

  const addSingleProduct = () => {
    const prod = productMap.get(String(quickProductId)) || filteredProducts[0] || products[0];
    if (!prod) {
      toast.error('No active products available in catalog');
      return;
    }
    const unitRegular = Number(prod.basePrice || prod.discountPrice || 500);
    const unitOffer = Number(prod.discountPrice || prod.basePrice || 500);
    const imgUrl =
      prod.images?.find((i) => i.isPrimary)?.url || prod.images?.[0]?.url || '';
    const firstVariantId = prod.variants?.[0]?._id || null;

    const newId = getUid('pkg');
    setForm((prev) => {
      const existing = prev.packages || [];
      return {
        ...prev,
        packages: [
          ...existing,
          {
            id: newId,
            name: prod.title,
            subtitle: 'Single Product',
            badgeText: existing.length === 0 ? 'RECOMMENDED' : '',
            isDefault: existing.length === 0,
            isPopular: existing.length === 0,
            items: [{ productId: prod._id, variantId: firstVariantId, quantity: 1 }],
            regularPrice: unitRegular,
            offerPrice: unitOffer,
            freeShipping: false,
            imageUrl: imgUrl,
          },
        ],
      };
    });
    setExpandedPkgId(newId);
    toast.success(`Added "${prod.title}" as a single product`);
  };

  const generateQuickPacks = () => {
    const prod = productMap.get(String(quickProductId)) || filteredProducts[0] || products[0];
    if (!prod) {
      toast.error('No active products available in catalog');
      return;
    }
    const unitRegular = Number(prod.basePrice || prod.discountPrice || 500);
    const unitOffer = Number(prod.discountPrice || prod.basePrice || 500);
    const imgUrl =
      prod.images?.find((i) => i.isPrimary)?.url || prod.images?.[0]?.url || '';
    const firstVariantId = prod.variants?.[0]?._id || null;

    const packs = [
      {
        id: getUid('pkg'),
        name: `1× ${prod.title}`,
        subtitle: 'Single Starter Pack',
        badgeText: '',
        isDefault: false,
        isPopular: false,
        items: [{ productId: prod._id, variantId: firstVariantId, quantity: 1 }],
        regularPrice: unitRegular,
        offerPrice: unitOffer,
        freeShipping: false,
        imageUrl: imgUrl,
      },
      {
        id: getUid('pkg'),
        name: `2× ${prod.title} (Duo Saver)`,
        subtitle: 'Extra 10% Off + Free Delivery',
        badgeText: 'MOST POPULAR',
        isDefault: true,
        isPopular: true,
        items: [{ productId: prod._id, variantId: firstVariantId, quantity: 2 }],
        regularPrice: unitRegular * 2,
        offerPrice: Math.round(unitOffer * 2 * 0.9),
        freeShipping: true,
        imageUrl: imgUrl,
      },
      {
        id: getUid('pkg'),
        name: `3× ${prod.title} (Family Combo)`,
        subtitle: 'Maximum Savings + Free Delivery',
        badgeText: 'BEST VALUE',
        isDefault: false,
        isPopular: false,
        items: [{ productId: prod._id, variantId: firstVariantId, quantity: 3 }],
        regularPrice: unitRegular * 3,
        offerPrice: Math.round(unitOffer * 3 * 0.82),
        freeShipping: true,
        imageUrl: imgUrl,
      },
    ];

    setForm((prev) => ({
      ...prev,
      packages: packs,
    }));
    toast.success(`Generated 3 bundle tiers for "${prod.title}"`);
  };

  const addEmptyPackage = () => {
    const firstProd = products[0];
    if (!firstProd) {
      toast.error('Create a product in your catalog first');
      return;
    }
    const unitOffer = Number(firstProd.discountPrice || firstProd.basePrice || 0);
    setForm((prev) => ({
      ...prev,
      packages: [
        ...(prev.packages || []),
        {
          id: getUid('pkg'),
          name: `${firstProd.title} Offer Pack`,
          subtitle: '',
          badgeText: prev.packages.length === 0 ? 'RECOMMENDED' : '',
          isDefault: prev.packages.length === 0,
          isPopular: prev.packages.length === 0,
          items: [
            {
              productId: firstProd._id,
              variantId: firstProd.variants?.[0]?._id || null,
              quantity: 1,
            },
          ],
          regularPrice: Number(firstProd.basePrice || unitOffer),
          offerPrice: unitOffer,
          freeShipping: false,
          imageUrl: '',
        },
      ],
    }));
  };

  const updatePackageField = (pkgId, patch) => {
    setForm((prev) => ({
      ...prev,
      packages: (prev.packages || []).map((p) => {
        if (p.id !== pkgId) {
          return patch.isDefault ? { ...p, isDefault: false } : p;
        }
        return { ...p, ...patch };
      }),
    }));
  };

  const addOrderBump = () => {
    const prod = products[Math.min(1, Math.max(0, products.length - 1))];
    if (!prod) {
      toast.error('Create a product in your catalog first');
      return;
    }
    const base = Number(prod.basePrice || prod.discountPrice || 300);
    const offer = Math.round(Number(prod.discountPrice || base) * 0.8);
    setForm((prev) => ({
      ...prev,
      orderBumps: [
        ...(prev.orderBumps || []),
        {
          id: getUid('bump'),
          productId: prod._id,
          variantId: prod.variants?.[0]?._id || null,
          quantity: 1,
          badgeText: 'ONE-TIME OFFER',
          headline: `Add ${prod.title} at 20% Off!`,
          description: `Grab ${prod.title} with this order and pay zero extra delivery fee.`,
          regularPrice: base,
          offerPrice: offer,
          imageUrl: '',
          preChecked: false,
          enabled: true,
        },
      ],
    }));
  };

  const handleSave = async ({ goBuilder = false } = {}) => {
    if (!form.title?.trim()) {
      toast.error('Funnel title is required');
      setActiveTab('checkout');
      return;
    }

    const cleanedPackages = (form.packages || [])
      .map((p) => ({
        ...p,
        items: (p.items || []).filter((it) => it.productId),
      }))
      .filter((p) => p.items.length > 0);

    const sp = { ...DEFAULT_FUNNEL_SOCIAL_PROOF, ...(form.socialProof || {}) };
    const visitorMin = Math.max(1, Math.min(50000, Number(sp.visitorMin) || 12));
    const visitorMax = Math.max(visitorMin, Math.min(50000, Number(sp.visitorMax) || 48));
    const parseList = (arr) =>
      (Array.isArray(arr) ? arr : String(arr || '').split(/[\n,]+/))
        .map((s) => String(s || '').trim())
        .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      slug: form.slug?.trim() || undefined,
      niche: form.niche || 'ORGANIC',
      templateId: form.templateId || 'organic-honey-pure',
      packages: cleanedPackages,
      orderBumps: (form.orderBumps || []).filter((b) => b.productId),
      checkout: form.checkout,
      socialProof: {
        visitorCounterEnabled: Boolean(sp.visitorCounterEnabled),
        visitorMin,
        visitorMax,
        visitorLabel: String(sp.visitorLabel || '').trim() || 'জন এখন এই পেজটি দেখছেন',
        orderPopupEnabled: Boolean(sp.orderPopupEnabled),
        orderPopupMode: sp.orderPopupMode === 'REAL' ? 'REAL' : 'FAKE',
        orderPopupIntervalSec:
          Number(sp.orderPopupIntervalSec) === 0
            ? 0
            : Math.max(3, Math.min(120, Number(sp.orderPopupIntervalSec) || 10)),
        orderPopupDurationSec: Math.max(2, Math.min(30, Number(sp.orderPopupDurationSec) || 5)),
        orderPopupTemplate:
          String(sp.orderPopupTemplate || '').trim() || '{name}, {district} থেকে এখনই অর্ডার করলেন',
        orderPopupImageUrl: String(sp.orderPopupImageUrl || '').trim(),
        fakeNames: parseList(sp.fakeNames),
        useAll64Districts: sp.useAll64Districts !== false,
        fakeDistricts: parseList(sp.fakeDistricts),
      },
      seo: form.seo,
      style: form.style,
    };

    if (!isEdit) {
      payload.status = 'DRAFT';
      payload.builderVersion = 2;
      payload.builderData =
        form.builderData?.sections?.length > 0
          ? form.builderData
          : buildFunnelBuilderData(form);
    }

    setSaving(true);
    try {
      const res = isEdit
        ? await funnelApi.updateFunnel(form._id, payload)
        : await funnelApi.createFunnel(payload);
      const saved = res.funnel;
      toast.success(isEdit ? 'Funnel packages & checkout updated!' : 'Funnel created!');
      onSaved?.(saved);
      if (goBuilder && onOpenBuilder) {
        onOpenBuilder(saved);
      } else {
        onClose?.();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save funnel setup');
    } finally {
      setSaving(false);
    }
  };

  const nicheOptions = FUNNEL_NICHES.filter((n) => n.id !== 'ALL').map((n) => ({
    value: n.id,
    label: n.label,
  }));

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-2 sm:p-5">
      <div
        className="fixed inset-0 bg-[#1F171A]/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative flex max-h-[calc(100dvh-1rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E6DCDF] bg-[#FAF7F5] shadow-2xl sm:max-h-[92dvh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E6DCDF] bg-white px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#F9EEF1] text-[#C25972] sm:h-10 sm:w-10">
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-serif text-base font-bold text-[#1F171A] sm:text-lg">
                {isEdit ? 'Funnel Packages, Order Bumps & Checkout' : 'Create New Sales Funnel'}
              </h2>
              <p className="hidden text-xs text-[#6B5B61] sm:block">
                Configure bundle tiers, 1-click order bumps, delivery fees, checkout rules, and social proof.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="no-scrollbar flex shrink-0 flex-nowrap gap-1.5 overflow-x-auto border-b border-[#E6DCDF] bg-white px-4 py-2 sm:flex-wrap sm:px-5 sm:py-2.5">
          {MODAL_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            const count =
              t.id === 'packages'
                ? form.packages?.length || 0
                : t.id === 'bumps'
                ? form.orderBumps?.length || 0
                : null;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#1F171A] text-white'
                    : 'bg-[#FAF7F5] text-[#4A3F43] hover:bg-[#F9EEF1]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                {count !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-[#C25972]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden p-4 text-xs sm:p-6">
          {/* Funnel Title Bar (inside scrollable body so mobile keyboard never starves content) */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E6DCDF] bg-white p-3.5 text-xs sm:grid-cols-12">
            <div className="col-span-2 min-w-0 sm:col-span-6">
              <label className="mb-1 block text-[11px] font-bold text-[#4A3F43]">
                Funnel Campaign Title *
              </label>
              <input
                type="text"
                value={form.title || ''}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Sundarban Raw Honey Offer"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 outline-none focus:border-[#C25972]"
              />
            </div>
            <div className="col-span-1 min-w-0 sm:col-span-3">
              <label className="mb-1 block text-[11px] font-bold text-[#4A3F43]">
                URL Slug (/lp/...)
              </label>
              <input
                type="text"
                value={form.slug || ''}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="auto-generated"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-slate-800 outline-none focus:border-[#C25972]"
              />
            </div>
            <div className="col-span-1 min-w-0 sm:col-span-3">
              <label className="mb-1 block text-[11px] font-bold text-[#4A3F43]">Category</label>
              <CustomSelect
                value={form.niche || 'ORGANIC'}
                onChange={(v) => setForm((p) => ({ ...p, niche: v }))}
                options={nicheOptions}
              />
            </div>
          </div>
          {/* TAB 1: PACKAGES & BUNDLES */}
          {activeTab === 'packages' && (
            <div className="space-y-5">
              {/* 1-Click Product / Bundle Generator */}
              <div className="rounded-2xl border border-[#E8CBD3] bg-[#F9EEF1]/80 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A44259]">
                  Quick Add Product or Bundle Tiers
                </p>
                <p className="mt-1 text-xs text-[#4A3F43]">
                  Search &amp; select any catalog product to add it as a <strong>Single Product</strong> or instantly generate 1×, 2×, and 3× bundle tiers.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <SearchableSelect
                    value={quickProductId || filteredProducts[0]?._id || products[0]?._id || ''}
                    onChange={(val) => setQuickProductId(val)}
                    onSearchChange={setProductSearch}
                    options={productOptions}
                    placeholder="Select a product..."
                    searchPlaceholder="Search product name or SKU..."
                    emptyText="No products found"
                    className="w-full min-w-0 sm:min-w-[240px] sm:flex-1"
                  />
                  <button
                    type="button"
                    onClick={addSingleProduct}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C25972] bg-white px-3.5 text-xs font-bold text-[#A44259] transition hover:bg-[#C25972] hover:text-white sm:flex-none"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Single Product
                  </button>
                  <button
                    type="button"
                    onClick={generateQuickPacks}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C25972] px-4 text-xs font-bold text-white transition hover:bg-[#A44259] sm:flex-none"
                  >
                    <Layers className="h-3.5 w-3.5" /> Generate 3 Tiers
                  </button>
                </div>
              </div>

              {/* Multi-Select Mode Toggle */}
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E6DCDF] bg-white p-3.5 transition hover:border-[#C25972]/50">
                <input
                  type="checkbox"
                  checked={form.checkout?.allowMultiSelect !== false}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      checkout: { ...p.checkout, allowMultiSelect: e.target.checked },
                    }))
                  }
                  className="mt-0.5 h-4 w-4 accent-[#C25972]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#1F171A]">
                    Allow customers to select multiple products/packages at once
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6B5B61]">
                    When enabled, customers can check multiple items and set quantities for each. Uncheck for single-choice radio selection.
                  </p>
                </div>
              </label>

              {/* Packages List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#1F171A]">
                    Configured Packages ({(form.packages || []).length})
                  </h3>
                  <button
                    type="button"
                    onClick={addEmptyPackage}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#D8CDD0] bg-white px-3 py-1.5 text-xs font-bold text-[#1F171A] hover:border-[#C25972]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Custom Package
                  </button>
                </div>

                {(form.packages || []).length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-[#D8CDD0] bg-white p-8 text-center">
                    <Package className="mx-auto h-8 w-8 text-[#C25972]/60" />
                    <p className="mt-2 font-semibold text-[#1F171A]">No product packages yet</p>
                    <p className="mt-1 text-xs text-[#6B5B61]">
                      Use “Generate 3 Tiers” above or click “Add Custom Package” to attach store products to your funnel checkout.
                    </p>
                  </div>
                ) : (
                  (form.packages || []).map((pkg, pkgIdx) => {
                    const isExpanded = expandedPkgId === pkg.id;
                    const firstItemProd = productMap.get(String(pkg.items?.[0]?.productId));
                    const previewImg =
                      pkg.imageUrl ||
                      firstItemProd?.images?.find((i) => i.isPrimary)?.url ||
                      firstItemProd?.images?.[0]?.url ||
                      '';
                    return (
                    <div
                      key={pkg.id}
                      className={`overflow-hidden rounded-2xl border bg-white transition ${
                        isExpanded
                          ? 'border-[#C25972] shadow-md'
                          : 'border-[#E6DCDF] shadow-2xs hover:border-[#C25972]/50'
                      }`}
                    >
                      {/* Clean CartFlows-style Summary Row */}
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setExpandedPkgId(isExpanded ? null : pkg.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setExpandedPkgId(isExpanded ? null : pkg.id);
                          }
                        }}
                        className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          {previewImg ? (
                            <img
                              src={previewImg}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-xl border border-slate-100 object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F9EEF1] text-xs font-bold text-[#A44259]">
                              #{pkgIdx + 1}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-[#1F171A] sm:text-sm">
                                {pkg.name || `Package #${pkgIdx + 1}`}
                              </span>
                              {pkg.isDefault && (
                                <span className="rounded-full bg-[#1F171A] px-2 py-0.5 text-[9.5px] font-bold text-white">
                                  DEFAULT
                                </span>
                              )}
                              {pkg.isPopular && (
                                <span className="rounded-full bg-[#F9EEF1] px-2 py-0.5 text-[9.5px] font-bold text-[#A44259]">
                                  {pkg.badgeText || 'POPULAR'}
                                </span>
                              )}
                              {pkg.freeShipping && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-bold text-emerald-700">
                                  FREE DELIVERY
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {(pkg.items || []).length} product{(pkg.items || []).length === 1 ? '' : 's'}
                              {pkg.subtitle ? ` · ${pkg.subtitle}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex w-full shrink-0 items-center justify-between gap-2 border-t border-slate-100 pt-2 sm:w-auto sm:justify-end sm:border-0 sm:pt-0">
                          <div className="mr-1 text-right">
                            {Number(pkg.regularPrice) > Number(pkg.offerPrice) && (
                              <span className="mr-1.5 text-[11px] text-slate-400 line-through">
                                {formatPrice(pkg.regularPrice)}
                              </span>
                            )}
                            <span className="text-sm font-extrabold text-[#C25972]">
                              {formatPrice(pkg.offerPrice)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const copyId = getUid('pkg');
                              setForm((prev) => ({
                                ...prev,
                                packages: [
                                  ...(prev.packages || []),
                                  {
                                    ...pkg,
                                    id: copyId,
                                    name: `${pkg.name} (Copy)`,
                                    isDefault: false,
                                  },
                                ],
                              }));
                              setExpandedPkgId(copyId);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            title="Duplicate Package"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setForm((prev) => ({
                                ...prev,
                                packages: prev.packages.filter((p) => p.id !== pkg.id),
                              }));
                            }}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Remove Package"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Expandable Details Editor */}
                      {isExpanded && (
                        <div className="space-y-3.5 border-t border-slate-100 bg-[#FFFCFD] p-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <label
                              className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                                pkg.isDefault
                                  ? 'border-[#1F171A] bg-[#1F171A] text-white'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="hidden"
                                checked={Boolean(pkg.isDefault)}
                                onChange={(e) =>
                                  updatePackageField(pkg.id, { isDefault: e.target.checked })
                                }
                              />
                              <Check className={`h-3 w-3 ${pkg.isDefault ? 'opacity-100' : 'opacity-30'}`} />
                              Default Selected
                            </label>
                            <label
                              className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                                pkg.isPopular
                                  ? 'border-[#C25972] bg-[#F9EEF1] text-[#A44259]'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="hidden"
                                checked={Boolean(pkg.isPopular)}
                                onChange={(e) =>
                                  updatePackageField(pkg.id, { isPopular: e.target.checked })
                                }
                              />
                              <Check className={`h-3 w-3 ${pkg.isPopular ? 'opacity-100' : 'opacity-30'}`} />
                              Popular Highlight
                            </label>
                            <label
                              className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                                pkg.freeShipping
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="hidden"
                                checked={Boolean(pkg.freeShipping)}
                                onChange={(e) =>
                                  updatePackageField(pkg.id, { freeShipping: e.target.checked })
                                }
                              />
                              <Check className={`h-3 w-3 ${pkg.freeShipping ? 'opacity-100' : 'opacity-30'}`} />
                              Free Delivery
                            </label>
                          </div>

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Package Title
                          </label>
                          <input
                            type="text"
                            value={pkg.name}
                            onChange={(e) => updatePackageField(pkg.id, { name: e.target.value })}
                            placeholder="e.g. 2× Duo Saver Pack"
                            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-[#C25972]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Subtitle
                          </label>
                          <input
                            type="text"
                            value={pkg.subtitle || ''}
                            onChange={(e) =>
                              updatePackageField(pkg.id, { subtitle: e.target.value })
                            }
                            placeholder="e.g. Save Extra + Free Delivery"
                            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-[#C25972]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Ribbon Badge
                          </label>
                          <input
                            type="text"
                            value={pkg.badgeText || ''}
                            onChange={(e) =>
                              updatePackageField(pkg.id, { badgeText: e.target.value })
                            }
                            placeholder="e.g. MOST POPULAR"
                            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-[#C25972]"
                          />
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Regular Price (৳)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={pkg.regularPrice}
                            onChange={(e) =>
                              updatePackageField(pkg.id, { regularPrice: Number(e.target.value) })
                            }
                            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Funnel Offer Price (৳)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={pkg.offerPrice}
                            onChange={(e) =>
                              updatePackageField(pkg.id, { offerPrice: Number(e.target.value) })
                            }
                            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-[#C25972]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Custom Thumbnail (Optional)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={pkg.imageUrl || ''}
                              onChange={(e) =>
                                updatePackageField(pkg.id, { imageUrl: e.target.value })
                              }
                              placeholder="Auto from product..."
                              className="h-9 flex-1 rounded-lg border border-slate-200 px-2.5 text-xs"
                            />
                            <button
                              type="button"
                              title="Choose from Gallery"
                              onClick={() => setMediaTarget({ type: 'pkg', id: pkg.id })}
                              className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-slate-600 hover:bg-slate-100"
                            >
                              <Images className="h-3.5 w-3.5" />
                            </button>
                            <label className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-slate-600 hover:bg-slate-100">
                              <Upload className="h-3.5 w-3.5" />
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleImageUpload(
                                    e.target.files?.[0],
                                    (url) => updatePackageField(pkg.id, { imageUrl: url }),
                                    `pkg_${pkg.id}`
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      {/* Included Store Products */}
                      <div className="space-y-2 rounded-xl border border-slate-200 bg-[#FAF7F5] p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[#1F171A]">
                            Included Store Products (Inventory Synced)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const first = products[0];
                              if (!first) return;
                              updatePackageField(pkg.id, {
                                items: [
                                  ...(pkg.items || []),
                                  {
                                    productId: first._id,
                                    variantId: first.variants?.[0]?._id || null,
                                    quantity: 1,
                                  },
                                ],
                              });
                            }}
                            className="text-[11px] font-bold text-[#C25972] hover:underline"
                          >
                            + Add Bundle Product
                          </button>
                        </div>

                        {(pkg.items || []).map((item, itIdx) => {
                          const prod = productMap.get(String(item.productId));
                          return (
                            <div key={itIdx} className="flex flex-wrap items-center gap-2">
                              <SearchableSelect
                                value={String(item.productId || '')}
                                onChange={(val) => {
                                  const picked = productMap.get(String(val));
                                  const next = [...pkg.items];
                                  next[itIdx] = {
                                    ...item,
                                    productId: val,
                                    variantId: picked?.variants?.[0]?._id || null,
                                  };
                                  updatePackageField(pkg.id, { items: next });
                                }}
                                onSearchChange={setProductSearch}
                                options={allProductOptions}
                                placeholder="Select Product..."
                                searchPlaceholder="Search product name or SKU..."
                                className="min-w-[200px] flex-1"
                              />

                              {prod?.variants?.length > 0 && (
                                <SearchableSelect
                                  value={String(item.variantId || '')}
                                  onChange={(val) => {
                                    const next = [...pkg.items];
                                    next[itIdx] = { ...item, variantId: val || null };
                                    updatePackageField(pkg.id, { items: next });
                                  }}
                                  options={[
                                    { value: '', label: 'Default Variant' },
                                    ...prod.variants.map((v) => ({
                                      value: String(v._id),
                                      label: formatVariantOption(v),
                                    })),
                                  ]}
                                  placeholder="Default Variant"
                                  searchPlaceholder="Search variant..."
                                  className="w-full sm:w-48"
                                />
                              )}

                              <div className="flex items-center gap-1">
                                <span className="text-[11px] text-slate-500">Qty:</span>
                                <input
                                  type="number"
                                  min="1"
                                  max="99"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const next = [...pkg.items];
                                    next[itIdx] = {
                                      ...item,
                                      quantity: Math.max(1, Number(e.target.value)),
                                    };
                                    updatePackageField(pkg.id, { items: next });
                                  }}
                                  className="h-9 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-xs font-semibold"
                                />
                              </div>

                              {(pkg.items || []).length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updatePackageField(pkg.id, {
                                      items: pkg.items.filter((_, idx) => idx !== itIdx),
                                    })
                                  }
                                  className="rounded p-1 text-rose-500 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      </div>
                      )}
                    </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ORDER BUMPS */}
          {activeTab === 'bumps' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#1F171A]">
                    1-Click Checkout Order Bumps ({(form.orderBumps || []).length})
                  </h3>
                  <p className="text-xs text-[#6B5B61]">
                    High-converting dashed add-on offer displayed right above the Confirm Order button.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addOrderBump}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F171A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#C25972]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Order Bump
                </button>
              </div>

              {(form.orderBumps || []).length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#D8CDD0] bg-white p-8 text-center">
                  <Tag className="mx-auto h-8 w-8 text-[#C25972]/60" />
                  <p className="mt-2 font-semibold text-[#1F171A]">No Order Bumps Added</p>
                  <p className="mt-1 text-xs text-[#6B5B61]">
                    Add a complementary item (e.g. gift box, extra pouch, travel size) to boost average order value.
                  </p>
                </div>
              ) : (
                (form.orderBumps || []).map((bump) => {
                  const bumpProd = productMap.get(String(bump.productId));
                  return (
                    <div
                      key={bump.id}
                      className="space-y-3 rounded-2xl border-2 border-dashed border-amber-300 bg-white p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <SearchableSelect
                            value={String(bump.productId || '')}
                            onChange={(val) => {
                              const picked = productMap.get(String(val));
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.map((b) =>
                                  b.id === bump.id
                                    ? {
                                        ...b,
                                        productId: val,
                                        variantId: picked?.variants?.[0]?._id || null,
                                      }
                                    : b
                                ),
                              }));
                            }}
                            onSearchChange={setProductSearch}
                            options={allProductOptions}
                            placeholder="Select Product..."
                            searchPlaceholder="Search product name or SKU..."
                            className="min-w-[200px] flex-1"
                          />

                          {bumpProd?.variants?.length > 0 && (
                            <SearchableSelect
                              value={String(bump.variantId || '')}
                              onChange={(val) =>
                                setForm((prev) => ({
                                  ...prev,
                                  orderBumps: prev.orderBumps.map((b) =>
                                    b.id === bump.id
                                      ? { ...b, variantId: val || null }
                                      : b
                                  ),
                                }))
                              }
                              options={[
                                { value: '', label: 'Default Variant' },
                                ...bumpProd.variants.map((v) => ({
                                  value: String(v._id),
                                  label: formatVariantOption(v),
                                })),
                              ]}
                              placeholder="Default Variant"
                              searchPlaceholder="Search variant..."
                              className="w-full sm:w-44"
                            />
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1 text-[11px] font-semibold">
                            <input
                              type="checkbox"
                              checked={bump.enabled !== false}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  orderBumps: prev.orderBumps.map((b) =>
                                    b.id === bump.id ? { ...b, enabled: e.target.checked } : b
                                  ),
                                }))
                              }
                            />
                            Enabled
                          </label>
                          <label className="flex items-center gap-1 text-[11px] font-semibold">
                            <input
                              type="checkbox"
                              checked={Boolean(bump.preChecked)}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  orderBumps: prev.orderBumps.map((b) =>
                                    b.id === bump.id ? { ...b, preChecked: e.target.checked } : b
                                  ),
                                }))
                              }
                            />
                            Pre-Checked
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.filter((b) => b.id !== bump.id),
                              }))
                            }
                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          value={bump.headline || ''}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              orderBumps: prev.orderBumps.map((b) =>
                                b.id === bump.id ? { ...b, headline: e.target.value } : b
                              ),
                            }))
                          }
                          placeholder="Bump Headline (e.g. Yes! Add Gift Box at 20% Off)"
                          className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={bump.badgeText || ''}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              orderBumps: prev.orderBumps.map((b) =>
                                b.id === bump.id ? { ...b, badgeText: e.target.value } : b
                              ),
                            }))
                          }
                          placeholder="Badge (e.g. ONE-TIME OFFER)"
                          className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                        />
                      </div>

                      <textarea
                        rows={2}
                        value={bump.description || ''}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            orderBumps: prev.orderBumps.map((b) =>
                              b.id === bump.id ? { ...b, description: e.target.value } : b
                            ),
                          }))
                        }
                        placeholder="Short persuasive description..."
                        className="w-full rounded-lg border border-slate-200 p-2.5 text-xs"
                      />

                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Quantity
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={bump.quantity || 1}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.map((b) =>
                                  b.id === bump.id
                                    ? { ...b, quantity: Math.max(1, Number(e.target.value)) }
                                    : b
                                ),
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Regular Price (৳)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={bump.regularPrice}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.map((b) =>
                                  b.id === bump.id
                                    ? { ...b, regularPrice: Number(e.target.value) }
                                    : b
                                ),
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Bump Offer Price (৳)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={bump.offerPrice}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.map((b) =>
                                  b.id === bump.id
                                    ? { ...b, offerPrice: Number(e.target.value) }
                                    : b
                                ),
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-bold text-[#C25972]"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: CHECKOUT, SHIPPING & SEO */}
          {activeTab === 'checkout' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E6DCDF] bg-white p-4 space-y-3">
                <h4 className="font-bold text-[#1F171A]">Shipping &amp; Checkout Copy</h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Checkout Section Heading
                    </label>
                    <input
                      type="text"
                      value={form.checkout?.heading || ''}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: { ...p.checkout, heading: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Confirm Order Button Label
                    </label>
                    <input
                      type="text"
                      value={form.checkout?.ctaText || ''}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: { ...p.checkout, ctaText: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-3"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Trust &amp; Guarantee Line
                  </label>
                  <input
                    type="text"
                    value={form.checkout?.guaranteeText || ''}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        checkout: { ...p.checkout, guaranteeText: e.target.value },
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 px-3"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Inside Dhaka Fee (৳)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.checkout?.dhakaShippingFee ?? 70}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: {
                            ...p.checkout,
                            dhakaShippingFee: Number(e.target.value),
                          },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Outside Dhaka Fee (৳)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.checkout?.outsideDhakaShippingFee ?? 120}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: {
                            ...p.checkout,
                            outsideDhakaShippingFee: Number(e.target.value),
                          },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Free Delivery Above (৳, 0 = Off)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.checkout?.freeShippingAbove ?? 0}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: {
                            ...p.checkout,
                            freeShippingAbove: Number(e.target.value),
                          },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-3"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      WhatsApp Order/Support Number
                    </label>
                    <input
                      type="text"
                      value={form.checkout?.whatsappNumber || ''}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: { ...p.checkout, whatsappNumber: e.target.value },
                        }))
                      }
                      placeholder="+88017..."
                      className="h-9 w-full rounded-lg border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Direct Call Hotline
                    </label>
                    <input
                      type="text"
                      value={form.checkout?.callNumber || ''}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: { ...p.checkout, callNumber: e.target.value },
                        }))
                      }
                      placeholder="017..."
                      className="h-9 w-full rounded-lg border border-slate-200 px-3"
                    />
                  </div>
                </div>

                <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Default Delivery Area
                    </label>
                    <select
                      value={form.checkout?.defaultShippingZone || 'NONE'}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: { ...p.checkout, defaultShippingZone: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="NONE">No Default (Customer Must Select)</option>
                      <option value="DHAKA">Inside Dhaka (Default)</option>
                      <option value="OUTSIDE">Outside Dhaka (Default)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Inside Dhaka Label
                    </label>
                    <input
                      type="text"
                      value={form.checkout?.dhakaLabel ?? 'Dhaka City'}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: { ...p.checkout, dhakaLabel: e.target.value },
                        }))
                      }
                      placeholder="Dhaka City"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Outside Dhaka Label
                    </label>
                    <input
                      type="text"
                      value={form.checkout?.outsideDhakaLabel ?? 'Outside Dhaka'}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: { ...p.checkout, outsideDhakaLabel: e.target.value },
                        }))
                      }
                      placeholder="Outside Dhaka"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
                    />
                  </div>
                </div>

                {/* Per-field customization (label, placeholder, required) */}
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Customize Checkout Form Fields
                  </p>
                  <div className="space-y-2">
                    {[
                      { key: 'fullName', defaultLabel: 'Full Name', defaultPlaceholder: 'e.g. Rahim Uddin', locked: true },
                      { key: 'phone', defaultLabel: 'Mobile Number (BD)', defaultPlaceholder: '017XXXXXXXX', locked: true },
                      { key: 'street', defaultLabel: 'Full Delivery Address', defaultPlaceholder: 'House, Road, Block, Thana & District', locked: true },
                      { key: 'deliveryArea', defaultLabel: 'Delivery Area', defaultPlaceholder: '', noPlaceholder: true, locked: true },
                      { key: 'email', defaultLabel: 'Email (Optional)', defaultPlaceholder: 'you@example.com', toggleKey: 'showEmailField' },
                      { key: 'coupon', defaultLabel: 'Coupon Code (Optional)', defaultPlaceholder: 'SAVE10', toggleKey: 'allowCoupon' },
                      { key: 'notes', defaultLabel: 'Order Notes / Size', defaultPlaceholder: 'Size, delivery note, etc.', toggleKey: 'showNotesField' },
                    ].map((f) => {
                      const saved = form.checkout?.fields?.[f.key] || {};
                      const enabled = f.toggleKey ? form.checkout?.[f.toggleKey] !== false : true;
                      const updateField = (patch) =>
                        setForm((p) => ({
                          ...p,
                          checkout: {
                            ...p.checkout,
                            fields: {
                              ...(p.checkout?.fields || {}),
                              [f.key]: {
                                ...(p.checkout?.fields?.[f.key] || {}),
                                ...patch,
                              },
                            },
                          },
                        }));
                      return (
                        <div
                          key={f.key}
                          className={`grid gap-2 rounded-lg border p-2 sm:grid-cols-12 sm:items-center ${
                            enabled ? 'border-slate-200 bg-slate-50/40' : 'border-slate-100 bg-slate-50/20 opacity-60'
                          }`}
                        >
                          <div className="sm:col-span-4">
                            <input
                              type="text"
                              value={saved.label ?? f.defaultLabel}
                              onChange={(e) => updateField({ label: e.target.value })}
                              placeholder={f.defaultLabel}
                              className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            {f.noPlaceholder ? (
                              <span className="text-[10px] text-slate-400">Uses area selector buttons</span>
                            ) : (
                              <input
                                type="text"
                                value={saved.placeholder ?? f.defaultPlaceholder}
                                onChange={(e) => updateField({ placeholder: e.target.value })}
                                placeholder="Placeholder text..."
                                className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-[11px]"
                              />
                            )}
                          </div>
                          <div className="flex items-center justify-end gap-2 sm:col-span-3">
                            {!f.locked && f.toggleKey && (
                              <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                                <input
                                  type="checkbox"
                                  checked={Boolean(
                                    f.toggleKey === 'showEmailField'
                                      ? form.checkout?.[f.toggleKey]
                                      : form.checkout?.[f.toggleKey] !== false
                                  )}
                                  onChange={(e) =>
                                    setForm((p) => ({
                                      ...p,
                                      checkout: { ...p.checkout, [f.toggleKey]: e.target.checked },
                                    }))
                                  }
                                />
                                Show
                              </label>
                            )}
                            {f.locked ? (
                              <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                Required
                              </span>
                            ) : (
                              <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                                <input
                                  type="checkbox"
                                  checked={Boolean(saved.required)}
                                  onChange={(e) => updateField({ required: e.target.checked })}
                                />
                                Req
                              </label>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-2.5 rounded-xl border border-slate-200 bg-[#FAF7F5] p-3 font-semibold sm:grid-cols-2">
                  {[
                    ['allowCod', 'Allow Cash on Delivery (COD)'],
                    ['allowSslcommerz', 'Allow Online Payment (SSLCommerz / bKash)'],
                    ['allowCoupon', 'Show Coupon Code Input'],
                    ['showEmailField', 'Show Optional Email Field'],
                    ['showNotesField', 'Show Delivery Notes / Size Field'],
                    ['showStickyMobileBar', 'Show Sticky Mobile Bottom Order Bar'],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-[#1F171A]">
                      <input
                        type="checkbox"
                        checked={Boolean(form.checkout?.[key])}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            checkout: { ...p.checkout, [key]: e.target.checked },
                          }))
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Thank You & SEO */}
              <div className="rounded-2xl border border-[#E6DCDF] bg-white p-4 space-y-3">
                <h4 className="font-bold text-[#1F171A]">Post-Order Confirmation &amp; SEO</h4>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    After Order Placement
                  </label>
                  <CustomSelect
                    value={form.checkout?.thankYouMode || 'REDIRECT_ORDER_SUCCESS'}
                    onChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        checkout: { ...p.checkout, thankYouMode: v },
                      }))
                    }
                    options={[
                      {
                        value: 'REDIRECT_ORDER_SUCCESS',
                        label: 'Redirect to Store Order Success & Invoice Page',
                      },
                      {
                        value: 'INLINE_THANK_YOU',
                        label: 'Show Branded Inline Thank-You Screen on Funnel URL',
                      },
                    ]}
                  />
                </div>

                {form.checkout?.thankYouMode === 'INLINE_THANK_YOU' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Thank-You Headline
                      </label>
                      <input
                        type="text"
                        value={form.checkout?.thankYouHeadline || ''}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            checkout: { ...p.checkout, thankYouHeadline: e.target.value },
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 px-3"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Thank-You Message
                      </label>
                      <input
                        type="text"
                        value={form.checkout?.thankYouMessage || ''}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            checkout: { ...p.checkout, thankYouMessage: e.target.value },
                          }))
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 px-3"
                      />
                    </div>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      SEO Meta Title
                    </label>
                    <input
                      type="text"
                      value={form.seo?.metaTitle || ''}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          seo: { ...p.seo, metaTitle: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Social Share OG Image
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={form.seo?.ogImage || ''}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            seo: { ...p.seo, ogImage: e.target.value },
                          }))
                        }
                        placeholder="https://..."
                        className="h-9 flex-1 rounded-lg border border-slate-200 px-3"
                      />
                      <button
                        type="button"
                        title="Choose from Gallery"
                        onClick={() => setMediaTarget({ type: 'og' })}
                        className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-slate-600 hover:bg-slate-100"
                      >
                        <Images className="h-3.5 w-3.5" />
                      </button>
                      <label className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-slate-600 hover:bg-slate-100">
                        {uploadingKey === 'og' ? '...' : <Upload className="h-3.5 w-3.5" />}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(
                              e.target.files?.[0],
                              (url) =>
                                setForm((p) => ({
                                  ...p,
                                  seo: { ...p.seo, ogImage: url },
                                })),
                              'og'
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    SEO Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={form.seo?.metaDescription || ''}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        seo: { ...p.seo, metaDescription: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 p-2.5"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SOCIAL PROOF & URGENCY */}
          {activeTab === 'socialProof' && (() => {
            const sp = { ...DEFAULT_FUNNEL_SOCIAL_PROOF, ...(form.socialProof || {}) };
            const updateSp = (patch) =>
              setForm((p) => ({
                ...p,
                socialProof: { ...DEFAULT_FUNNEL_SOCIAL_PROOF, ...(p.socialProof || {}), ...patch },
              }));
            const namesText = Array.isArray(sp.fakeNames) ? sp.fakeNames.join('\n') : String(sp.fakeNames || '');
            const districtsText = Array.isArray(sp.fakeDistricts)
              ? sp.fakeDistricts.join('\n')
              : String(sp.fakeDistricts || '');
            const sampleName = (Array.isArray(sp.fakeNames) && sp.fakeNames[0]) || 'রিমা';
            const sampleDistrict =
              sp.useAll64Districts !== false
                ? 'রংপুর'
                : (Array.isArray(sp.fakeDistricts) && sp.fakeDistricts[0]) || 'রংপুর';
            const previewSegments = parseOrderProofSegments(sp.orderPopupTemplate, sampleName, sampleDistrict);

            return (
              <div className="space-y-4 text-xs">
                {/* Card 1: Dynamic Live Visitor Counter */}
                <div className="space-y-3 rounded-2xl border border-[#E6DCDF] bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <Users className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-[#1F171A]">
                          Dynamic Live Visitor Counter
                        </h3>
                        <p className="text-[11px] text-[#6B5B61]">
                          Show a live fluctuating viewer count within your chosen min–max range.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(sp.visitorCounterEnabled)}
                      onClick={() => updateSp({ visitorCounterEnabled: !sp.visitorCounterEnabled })}
                      className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                        sp.visitorCounterEnabled ? 'justify-end bg-emerald-600' : 'justify-start bg-slate-300'
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>

                  {sp.visitorCounterEnabled && (
                    <div className="space-y-3 border-t border-slate-100 pt-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="sp-visitor-min" className="mb-1 block text-[11px] font-semibold text-slate-600">
                            Min Visitors
                          </label>
                          <input
                            id="sp-visitor-min"
                            type="number"
                            min={1}
                            max={50000}
                            value={sp.visitorMin ?? 12}
                            onChange={(e) => updateSp({ visitorMin: Number(e.target.value) })}
                            className="h-9 w-full rounded-lg border border-slate-200 px-3 tabular-nums"
                          />
                        </div>
                        <div>
                          <label htmlFor="sp-visitor-max" className="mb-1 block text-[11px] font-semibold text-slate-600">
                            Max Visitors
                          </label>
                          <input
                            id="sp-visitor-max"
                            type="number"
                            min={1}
                            max={50000}
                            value={sp.visitorMax ?? 48}
                            onChange={(e) => updateSp({ visitorMax: Number(e.target.value) })}
                            className="h-9 w-full rounded-lg border border-slate-200 px-3 tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="sp-visitor-label" className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Counter Text
                        </label>
                        <input
                          id="sp-visitor-label"
                          type="text"
                          value={sp.visitorLabel || ''}
                          onChange={(e) => updateSp({ visitorLabel: e.target.value })}
                          placeholder="জন এখন এই পেজটি দেখছেন"
                          className="h-9 w-full rounded-lg border border-slate-200 px-3"
                        />
                      </div>

                      <div className="rounded-xl bg-[#FAF7F5] p-3">
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Live Preview
                        </p>
                        <div className="inline-flex items-center gap-2 rounded-full border border-[#E6DCDF] bg-white px-3 py-1.5 text-xs shadow-xs">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                          </span>
                          <span>
                            <strong className="tabular-nums text-[#1F171A]">
                              {Math.round(((Number(sp.visitorMin) || 12) + (Number(sp.visitorMax) || 48)) / 2)}
                            </strong>{' '}
                            <span className="text-[#4F4046]">{sp.visitorLabel || 'জন এখন এই পেজটি দেখছেন'}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Card 2: Sliding Recent Order Popup */}
                <div className="space-y-3 rounded-2xl border border-[#E6DCDF] bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#C25972]">
                        <Bell className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-[#1F171A]">
                          Sliding Recent Order Notification
                        </h3>
                        <p className="text-[11px] text-[#6B5B61]">
                          Slide in real or simulated order alerts with customer name and district.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(sp.orderPopupEnabled)}
                      onClick={() => updateSp({ orderPopupEnabled: !sp.orderPopupEnabled })}
                      className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                        sp.orderPopupEnabled ? 'justify-end bg-emerald-600' : 'justify-start bg-slate-300'
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>

                  {sp.orderPopupEnabled && (
                    <div className="space-y-3.5 border-t border-slate-100 pt-3">
                      {/* Mode selector */}
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold text-slate-600">
                          Counting Mode (অর্ডার কাউন্ট মোড)
                        </span>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => updateSp({ orderPopupMode: 'REAL' })}
                            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                              sp.orderPopupMode === 'REAL'
                                ? 'border-[#C25972] bg-rose-50/50 ring-1 ring-[#C25972]/20'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <Check
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                sp.orderPopupMode === 'REAL' ? 'text-[#C25972]' : 'text-transparent'
                              }`}
                            />
                            <div>
                              <p className="font-bold text-[#1F171A]">Original Orders</p>
                              <p className="text-[10.5px] text-[#6B5B61]">
                                অরিজিনাল কাউন্টিং — real recent customer orders
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => updateSp({ orderPopupMode: 'FAKE' })}
                            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                              sp.orderPopupMode !== 'REAL'
                                ? 'border-[#C25972] bg-rose-50/50 ring-1 ring-[#C25972]/20'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <Check
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                sp.orderPopupMode !== 'REAL' ? 'text-[#C25972]' : 'text-transparent'
                              }`}
                            />
                            <div>
                              <p className="font-bold text-[#1F171A]">Fake Social Proof</p>
                              <p className="text-[10.5px] text-[#6B5B61]">
                                ফেক কাউন্টিং — random names &amp; 64/custom districts
                              </p>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Timing */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                            Slide Interval
                          </label>
                          <CustomSelect
                            size="sm"
                            value={String(sp.orderPopupIntervalSec ?? 10)}
                            onChange={(v) => updateSp({ orderPopupIntervalSec: Number(v) })}
                            options={[
                              { value: '0', label: 'Random (5–25 seconds)' },
                              ...[5, 8, 10, 15, 20, 30, 45, 60].map((sec) => ({
                                value: String(sec),
                                label: `Every ${sec} seconds`,
                              })),
                            ]}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                            Visible Duration
                          </label>
                          <CustomSelect
                            size="sm"
                            value={String(sp.orderPopupDurationSec || 5)}
                            onChange={(v) => updateSp({ orderPopupDurationSec: Number(v) })}
                            options={[3, 4, 5, 7, 10].map((sec) => ({
                              value: String(sec),
                              label: `Show for ${sec} seconds`,
                            }))}
                          />
                        </div>
                      </div>

                      {/* Template */}
                      <div>
                        <label htmlFor="sp-order-template" className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Message Template
                        </label>
                        <input
                          id="sp-order-template"
                          type="text"
                          value={sp.orderPopupTemplate || ''}
                          onChange={(e) => updateSp({ orderPopupTemplate: e.target.value })}
                          placeholder="{name}, {district} থেকে এখনই অর্ডার করলেন"
                          className="h-9 w-full rounded-lg border border-slate-200 px-3"
                        />
                        <p className="mt-1 text-[10px] text-slate-400">
                          Use <code>{'{name}'}</code> and <code>{'{district}'}</code> placeholders.
                        </p>
                      </div>

                      {/* Notification Thumbnail Image */}
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold text-slate-600">
                          Notification Thumbnail Image <span className="font-normal text-slate-400">(optional)</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E6DCDF] bg-[#FAF7F5]">
                            {sp.orderPopupImageUrl ? (
                              <img
                                src={sp.orderPopupImageUrl}
                                alt="Notification thumbnail"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ShoppingBag className="h-5 w-5 text-emerald-600" />
                            )}
                          </div>
                          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={sp.orderPopupImageUrl || ''}
                              onChange={(e) => updateSp({ orderPopupImageUrl: e.target.value })}
                              placeholder="Image URL (or pick from library)"
                              aria-label="Notification thumbnail URL"
                              className="h-9 min-w-[160px] flex-1 rounded-lg border border-slate-200 px-2.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setMediaTarget({ type: 'socialProof' })}
                              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-[#1F171A] transition hover:border-[#C25972]"
                            >
                              <Images className="h-3.5 w-3.5 text-[#C25972]" />
                              Library
                            </button>
                            <label className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-[#FAF7F5] px-2.5 text-[11px] font-semibold text-[#1F171A] transition hover:border-[#C25972]">
                              <Upload className="h-3.5 w-3.5" />
                              {uploadingKey === 'sp-thumb' ? 'Uploading...' : 'Upload'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploadingKey === 'sp-thumb'}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  handleImageUpload(
                                    file,
                                    (url) => updateSp({ orderPopupImageUrl: url }),
                                    'sp-thumb'
                                  );
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            {sp.orderPopupImageUrl && (
                              <button
                                type="button"
                                onClick={() => updateSp({ orderPopupImageUrl: '' })}
                                className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Fake mode lists */}
                      {sp.orderPopupMode !== 'REAL' && (
                        <div className="space-y-3 rounded-xl border border-slate-200 bg-[#FAF7F5] p-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label htmlFor="sp-fake-names" className="text-[11px] font-semibold text-slate-700">
                                Customer Names (one per line or comma separated)
                              </label>
                              <button
                                type="button"
                                onClick={() => updateSp({ fakeNames: SAMPLE_CUSTOMER_NAMES_BN })}
                                className="rounded-lg border border-[#C25972]/30 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#C25972] transition hover:bg-rose-50"
                              >
                                Load 100 Sample Names (BN + EN)
                              </button>
                            </div>
                            <textarea
                              id="sp-fake-names"
                              rows={4}
                              value={namesText}
                              onChange={(e) =>
                                updateSp({
                                  fakeNames: e.target.value.split(/[\n,]+/),
                                })
                              }
                              placeholder={'রিমা\nতানভীর\nনুসরাত\nফাহিম'}
                              className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                            />
                          </div>

                          <div className="space-y-2">
                            <span className="block text-[11px] font-semibold text-slate-700">
                              District Source (জেলার তালিকা)
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => updateSp({ useAll64Districts: true })}
                                className={`rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${
                                  sp.useAll64Districts !== false
                                    ? 'border-[#C25972] bg-white text-[#C25972] shadow-2xs'
                                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
                                }`}
                              >
                                All 64 BD Districts (Built-in)
                              </button>
                              <button
                                type="button"
                                onClick={() => updateSp({ useAll64Districts: false })}
                                className={`rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${
                                  sp.useAll64Districts === false
                                    ? 'border-[#C25972] bg-white text-[#C25972] shadow-2xs'
                                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
                                }`}
                              >
                                Custom Districts
                              </button>
                            </div>

                            {sp.useAll64Districts === false && (
                              <textarea
                                rows={3}
                                value={districtsText}
                                onChange={(e) =>
                                  updateSp({
                                    fakeDistricts: e.target.value.split(/[\n,]+/),
                                  })
                                }
                                placeholder={'ঢাকা\nরংপুর\nচট্টগ্রাম\nসিলেট'}
                                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                              />
                            )}
                          </div>
                        </div>
                      )}

                      {/* Live Toast Preview */}
                      <div className="rounded-xl bg-[#FAF7F5] p-3">
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Notification Preview
                        </p>
                        <div className="inline-flex max-w-full items-start gap-2.5 rounded-2xl border border-[#E6DCDF] bg-white p-3 shadow-sm">
                          {sp.orderPopupImageUrl ? (
                            <img
                              src={sp.orderPopupImageUrl}
                              alt="Preview thumbnail"
                              className="h-10 w-10 shrink-0 rounded-xl border border-[#E6DCDF] bg-white object-cover"
                            />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                              <ShoppingBag className="h-4 w-4" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-normal text-[#4F4046]">
                              {previewSegments.map((seg, i) => {
                                if (seg.type === 'name') {
                                  return (
                                    <strong key={i} className="font-bold text-[#C25972]">
                                      {seg.text}
                                    </strong>
                                  );
                                }
                                if (seg.type === 'district') {
                                  return (
                                    <span key={i} className="font-normal text-emerald-700">
                                      {seg.text}
                                    </span>
                                  );
                                }
                                return <span key={i}>{seg.text}</span>;
                              })}
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> Verified Order
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E6DCDF] bg-white px-4 py-3 sm:px-5 sm:py-3.5">
          <p className="text-[11px] text-[#6B5B61]">
            {(form.packages || []).length} package{(form.packages || []).length === 1 ? '' : 's'} ·{' '}
            {(form.orderBumps || []).length} order bump{(form.orderBumps || []).length === 1 ? '' : 's'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#D8CDD0] bg-white px-4 py-2 text-xs font-semibold text-[#1F171A] hover:border-[#1F171A]"
            >
              Cancel
            </button>

            {(!insideBuilder || !isEdit) && onOpenBuilder && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave({ goBuilder: true })}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C25972] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#A44259] disabled:opacity-60"
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
                {saving
                  ? 'Saving...'
                  : isEdit
                  ? 'Save & Open Visual Builder'
                  : 'Create & Open Visual Builder'}
              </button>
            )}

            {isEdit && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave({ goBuilder: false })}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1F171A] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#C25972] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : insideBuilder ? 'Apply to Funnel' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        onClose={() => setMediaTarget(null)}
        title="Select Image from Gallery"
        onSelect={(url) => {
          if (mediaTarget?.type === 'pkg') {
            updatePackageField(mediaTarget.id, { imageUrl: url });
          } else if (mediaTarget?.type === 'og') {
            setForm((p) => ({
              ...p,
              seo: { ...p.seo, ogImage: url },
            }));
          } else if (mediaTarget?.type === 'socialProof') {
            setForm((p) => ({
              ...p,
              socialProof: {
                ...DEFAULT_FUNNEL_SOCIAL_PROOF,
                ...(p.socialProof || {}),
                orderPopupImageUrl: url,
              },
            }));
          }
          setMediaTarget(null);
        }}
      />
    </div>,
    document.body
  );
}
