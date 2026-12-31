import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Save,
  Eye,
  EyeOff,
  Smartphone,
  Monitor,
  Upload,
  Images,
  Plus,
  Trash2,
  Search,
  Check,
  Tag,
  ShieldCheck,
  Palette,
  Layers,
  Clock,
  Sliders,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import {
  CAMPAIGN_THEMES,
  CAMPAIGN_TYPES,
  getCampaignTheme,
  summarizeCampaignRules,
} from '../../../utils/campaignThemes';
import { formatPrice } from '../../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';
import { CampaignLandingView } from '../../../components/campaign/CampaignLandingView';
import { CustomDateTimePicker, CustomSelect } from '../../../components/common/FormControls';
import { MediaPickerModal } from './MediaPickerModal';

const TABS = [
  { id: 'basics', label: 'Basics & Type', icon: Layers },
  { id: 'offer', label: 'Offer & Products', icon: Tag },
  { id: 'rules', label: 'Logic & Rules', icon: ShieldCheck },
  { id: 'banner', label: 'Banner & Countdown', icon: Clock },
  { id: 'themes', label: 'Ready-Made Themes', icon: Palette },
];

function toLocalDateTimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CampaignEditorStudio({
  initialData,
  products = [],
  categories = [],
  onSave,
  onCancel,
  saving = false,
}) {
  const [form, setForm] = useState(() => ({
    title: initialData?.title || '',
    slug: initialData?.slug || '',
    description: initialData?.description || '',
    campaignType: initialData?.campaignType || 'DISCOUNT',
    status: initialData?.status || 'ACTIVE',
    startsAt: toLocalDateTimeInput(initialData?.startsAt),
    endsAt: toLocalDateTimeInput(
      initialData?.endsAt || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
    ),
    priority: initialData?.priority ?? 10,
    showOnHome: initialData?.showOnHome ?? true,
    showInNavbar: initialData?.showInNavbar ?? false,
    targetScope: initialData?.targetScope || 'SELECTED_PRODUCTS',
    productIds: (initialData?.productIds || []).map((p) => String(p._id || p)),
    categoryIds: (initialData?.categoryIds || []).map((c) => String(c._id || c)),
    offer: {
      discountType: initialData?.offer?.discountType || 'PERCENTAGE',
      discountValue: initialData?.offer?.discountValue ?? 15,
      maxDiscount: initialData?.offer?.maxDiscount ?? '',
      buyQty: initialData?.offer?.buyQty ?? 1,
      getQty: initialData?.offer?.getQty ?? 1,
      getDiscountPercent: initialData?.offer?.getDiscountPercent ?? 100,
      rewardProductId: initialData?.offer?.rewardProductId
        ? String(initialData.offer.rewardProductId._id || initialData.offer.rewardProductId)
        : '',
      specialProductId: initialData?.offer?.specialProductId
        ? String(initialData.offer.specialProductId._id || initialData.offer.specialProductId)
        : '',
      specialPrice: initialData?.offer?.specialPrice ?? 19,
      specialMaxQty: initialData?.offer?.specialMaxQty ?? 1,
      bumpHeadline: initialData?.offer?.bumpHeadline || '',
      bumpDescription: initialData?.offer?.bumpDescription || '',
      showBumpInCart: initialData?.offer?.showBumpInCart ?? true,
      showBumpInCheckout: initialData?.offer?.showBumpInCheckout ?? true,
      bundlePrice: initialData?.offer?.bundlePrice ?? '',
      tiers: initialData?.offer?.tiers || [],
    },
    rules: {
      minOrderAmountToCheckout: initialData?.rules?.minOrderAmountToCheckout ?? '',
      enforceCheckoutGlobally: initialData?.rules?.enforceCheckoutGlobally ?? false,
      minQtyToCheckout: initialData?.rules?.minQtyToCheckout ?? '',
      maxQtyPerOrder: initialData?.rules?.maxQtyPerOrder ?? '',
      nominalMinQualifyingSpend: initialData?.rules?.nominalMinQualifyingSpend ?? '',
      nominalConditionMode: initialData?.rules?.nominalConditionMode || 'OTHER_ITEMS_SUBTOTAL',
      enforceNominalGate: initialData?.rules?.enforceNominalGate ?? true,
      requiredPaymentMethod: initialData?.rules?.requiredPaymentMethod || 'ANY',
      requireLoggedIn: initialData?.rules?.requireLoggedIn ?? false,
      firstOrderOnly: initialData?.rules?.firstOrderOnly ?? false,
      freeShippingAbove: initialData?.rules?.freeShippingAbove ?? '',
      requiredCategoryIds: (initialData?.rules?.requiredCategoryIds || []).map((c) =>
        String(c._id || c)
      ),
      usageLimit: initialData?.rules?.usageLimit ?? '',
      stackableWithCoupon: initialData?.rules?.stackableWithCoupon ?? true,
      customRules: initialData?.rules?.customRules || [],
    },
    design: {
      themeId: initialData?.design?.themeId || 'rose-editorial',
      bannerImageUrl: initialData?.design?.bannerImageUrl || '',
      mobileBannerImageUrl: initialData?.design?.mobileBannerImageUrl || '',
      bannerOverlayOpacity: initialData?.design?.bannerOverlayOpacity ?? 45,
      bannerHeight: initialData?.design?.bannerHeight || 'STANDARD',
      announcementBarText: initialData?.design?.announcementBarText || '',
      badgeText: initialData?.design?.badgeText || 'LIMITED CAMPAIGN',
      headline: initialData?.design?.headline || '',
      subheadline: initialData?.design?.subheadline || '',
      ctaText: initialData?.design?.ctaText || 'Shop Offer Now',
      showCountdown: initialData?.design?.showCountdown ?? true,
      countdownLabel: initialData?.design?.countdownLabel || 'Offer Ends In',
      countdownStyle: initialData?.design?.countdownStyle || 'CARDS',
      expiredAction: initialData?.design?.expiredAction || 'SHOW_ENDED',
      showLogicBanner: initialData?.design?.showLogicBanner ?? true,
      highlights: initialData?.design?.highlights || [],
      termsText: initialData?.design?.termsText || '',
      accentColor: initialData?.design?.accentColor || '',
    },
  }));

  const [activeTab, setActiveTab] = useState('basics');
  const [showPreview, setShowPreview] = useState(true);
  const [mobileStudioPane, setMobileStudioPane] = useState('controls');
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [productSearch, setProductSearch] = useState('');
  const [specialSearch, setSpecialSearch] = useState('');
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerPickerField, setBannerPickerField] = useState('');
  const [newHighlight, setNewHighlight] = useState('');
  const [newCustomRuleLabel, setNewCustomRuleLabel] = useState('');

  const updateField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));
  const updateOffer = (patch) =>
    setForm((prev) => ({ ...prev, offer: { ...prev.offer, ...patch } }));
  const updateRules = (patch) =>
    setForm((prev) => ({ ...prev, rules: { ...prev.rules, ...patch } }));
  const updateDesign = (patch) =>
    setForm((prev) => ({ ...prev, design: { ...prev.design, ...patch } }));

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 30);
    return products
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.brand && p.brand.toLowerCase().includes(q))
      )
      .slice(0, 30);
  }, [products, productSearch]);

  const filteredSpecialProducts = useMemo(() => {
    const q = specialSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 20);
    return products
      .filter((p) => p.title.toLowerCase().includes(q) || (p.sku && p.sku.toLowerCase().includes(q)))
      .slice(0, 20);
  }, [products, specialSearch]);

  const previewProducts = useMemo(() => {
    if (form.targetScope === 'ALL_PRODUCTS') return products.slice(0, 4);
    if (form.targetScope === 'CATEGORIES') {
      const catSet = new Set(form.categoryIds);
      return products
        .filter((p) => {
          const pc = [
            p.category?._id || p.category,
            ...(p.categories || []).map((c) => c._id || c),
          ].map(String);
          return pc.some((id) => catSet.has(id));
        })
        .slice(0, 4);
    }
    const prodSet = new Set(form.productIds);
    return products.filter((p) => prodSet.has(String(p._id)));
  }, [form.targetScope, form.productIds, form.categoryIds, products]);

  const previewCampaignObject = useMemo(() => {
    const specialObj = products.find((p) => String(p._id) === form.offer.specialProductId) || null;
    const rewardObj = products.find((p) => String(p._id) === form.offer.rewardProductId) || null;
    return {
      ...form,
      _id: initialData?._id || 'preview',
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      offer: {
        ...form.offer,
        specialProductId: specialObj,
        rewardProductId: rewardObj,
      },
      rules: {
        ...form.rules,
        minOrderAmountToCheckout: form.rules.minOrderAmountToCheckout
          ? Number(form.rules.minOrderAmountToCheckout)
          : null,
        nominalMinQualifyingSpend: form.rules.nominalMinQualifyingSpend
          ? Number(form.rules.nominalMinQualifyingSpend)
          : null,
        freeShippingAbove:
          form.rules.freeShippingAbove !== '' && form.rules.freeShippingAbove !== null
            ? Number(form.rules.freeShippingAbove)
            : null,
      },
    };
  }, [form, products, initialData]);

  const ruleChips = useMemo(() => summarizeCampaignRules(previewCampaignObject), [previewCampaignObject]);

  const handleBannerUpload = async (e, targetKey = 'bannerImageUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const files = await adminApi.uploadImages([file], { preset: 'banner', quality: 84 });
      if (files?.[0]?.url) {
        updateDesign({ [targetKey]: files[0].url });
        toast.success('Banner image uploaded & optimized');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Banner upload failed');
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  const toggleInArray = (arr, id) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const handleAddTier = () => {
    const nextMin =
      form.offer.tiers.length > 0
        ? Number(form.offer.tiers[form.offer.tiers.length - 1].minSpend) + 1000
        : 1000;
    updateOffer({
      tiers: [
        ...form.offer.tiers,
        { minSpend: nextMin, discountType: 'PERCENTAGE', discountValue: 10, label: '' },
      ],
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Campaign title is required');
      setActiveTab('basics');
      return;
    }

    const payload = {
      ...form,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      priority: Number(form.priority || 10),
      offer: {
        ...form.offer,
        discountValue: Number(form.offer.discountValue || 0),
        maxDiscount: form.offer.maxDiscount !== '' ? Number(form.offer.maxDiscount) : null,
        buyQty: Number(form.offer.buyQty || 1),
        getQty: Number(form.offer.getQty || 1),
        getDiscountPercent: Number(form.offer.getDiscountPercent || 100),
        rewardProductId: form.offer.rewardProductId || null,
        specialProductId: form.offer.specialProductId || null,
        specialPrice: form.offer.specialPrice !== '' ? Number(form.offer.specialPrice) : null,
        specialMaxQty: Number(form.offer.specialMaxQty || 1),
        bundlePrice: form.offer.bundlePrice !== '' ? Number(form.offer.bundlePrice) : null,
        tiers: (form.offer.tiers || []).map((t) => ({
          ...t,
          minSpend: Number(t.minSpend || 0),
          discountValue: Number(t.discountValue || 0),
        })),
      },
      rules: {
        ...form.rules,
        minOrderAmountToCheckout:
          form.rules.minOrderAmountToCheckout !== '' ? Number(form.rules.minOrderAmountToCheckout) : null,
        minQtyToCheckout:
          form.rules.minQtyToCheckout !== '' ? Number(form.rules.minQtyToCheckout) : null,
        maxQtyPerOrder:
          form.rules.maxQtyPerOrder !== '' ? Number(form.rules.maxQtyPerOrder) : null,
        nominalMinQualifyingSpend:
          form.rules.nominalMinQualifyingSpend !== ''
            ? Number(form.rules.nominalMinQualifyingSpend)
            : null,
        freeShippingAbove:
          form.rules.freeShippingAbove !== '' ? Number(form.rules.freeShippingAbove) : null,
        usageLimit: form.rules.usageLimit !== '' ? Number(form.rules.usageLimit) : null,
      },
    };

    onSave(payload);
  };

  const selectedTheme = getCampaignTheme(form.design.themeId);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              {initialData?._id ? `Edit: ${form.title || 'Campaign'}` : 'New Campaign Studio'}
            </h1>
            <p className="text-[11px] text-slate-500">
              Theme: <span className="font-semibold text-indigo-600">{selectedTheme.name}</span> ·{' '}
              {ruleChips.length} active rule(s)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {initialData?.slug && (
            <a
              href={`/campaign/${initialData.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Live Page
            </a>
          )}

          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="hidden h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 xl:inline-flex"
          >
            {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
          </button>

          <CustomSelect
            value={form.status}
            onChange={(val) => updateField('status', val)}
            className="w-36"
            options={[
              { value: 'ACTIVE', label: 'Status: ACTIVE' },
              { value: 'DRAFT', label: 'Status: DRAFT' },
              { value: 'PAUSED', label: 'Status: PAUSED' },
              { value: 'ENDED', label: 'Status: ENDED' },
            ]}
          />

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Campaign'}</span>
          </button>
        </div>
      </div>

      {/* Mobile/Tablet Segmented Toggle: Editor Controls | Live Preview */}
      <div className="sticky top-14 z-20 flex items-center rounded-2xl border border-slate-200 bg-white p-1 shadow-xs xl:hidden">
        <button
          type="button"
          onClick={() => setMobileStudioPane('controls')}
          className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            mobileStudioPane === 'controls'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Editor Controls
        </button>
        <button
          type="button"
          onClick={() => setMobileStudioPane('preview')}
          className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            mobileStudioPane === 'preview'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Eye className="h-3.5 w-3.5" /> Live Preview
        </button>
      </div>

      {/* Sub-Tabs */}
      <div
        className={`no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 ${
          mobileStudioPane === 'preview' ? 'hidden xl:flex' : ''
        }`}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Workspace: Editor + Optional Live Preview */}
      <div className={`grid gap-6 ${showPreview ? 'xl:grid-cols-12' : ''}`}>
        {/* Left Editor Panel */}
        <div
          className={`${showPreview ? 'xl:col-span-7' : ''} min-w-0 space-y-5 ${
            mobileStudioPane === 'preview' ? 'hidden xl:block' : ''
          }`}
        >
          {/* TAB 1: BASICS & TYPE */}
          {activeTab === 'basics' && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Campaign Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="e.g., Winter Mega BOGO & ৳19 Unlock Deal"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Landing Page Slug (Optional)
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <span className="border-r border-slate-200 px-2.5 text-[11px] font-medium text-slate-500">
                      /campaign/
                    </span>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => updateField('slug', e.target.value)}
                      placeholder="auto-generated-from-title"
                      className="w-full bg-white px-3 py-2 text-xs outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Priority (Higher wins) &amp; Usage Limit
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={form.priority}
                      onChange={(e) => updateField('priority', e.target.value)}
                      placeholder="Priority (10)"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      value={form.rules.usageLimit}
                      onChange={(e) => updateRules({ usageLimit: e.target.value })}
                      placeholder="Max uses (∞)"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Campaign Type
                  </label>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {CAMPAIGN_TYPES.map((ct) => {
                      const active = form.campaignType === ct.id;
                      return (
                        <button
                          key={ct.id}
                          type="button"
                          onClick={() => updateField('campaignType', ct.id)}
                          className={`rounded-xl border p-3 text-left transition ${
                            active
                              ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">{ct.label}</span>
                            <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                              {ct.bnLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">{ct.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Starts At (Optional)
                  </label>
                  <CustomDateTimePicker
                    value={form.startsAt}
                    onChange={(val) => updateField('startsAt', val)}
                    placeholder="Start date"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Ends At (For Countdown)
                  </label>
                  <CustomDateTimePicker
                    value={form.endsAt}
                    onChange={(val) => updateField('endsAt', val)}
                    placeholder="End date"
                  />
                  <div className="mt-1.5 flex gap-1.5">
                    {[
                      { label: '+24h', hrs: 24 },
                      { label: '+48h', hrs: 48 },
                      { label: '+7d', hrs: 168 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() =>
                          updateField(
                            'endsAt',
                            toLocalDateTimeInput(
                              new Date(Date.now() + p.hrs * 60 * 60 * 1000).toISOString()
                            )
                          )
                        }
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-indigo-100 hover:text-indigo-700"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Internal / Short Description
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    placeholder="Short summary of this campaign..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex flex-wrap gap-5 sm:col-span-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.showOnHome}
                      onChange={(e) => updateField('showOnHome', e.target.checked)}
                    />
                    Feature on Storefront Home &amp; Campaigns Hub
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.showInNavbar}
                      onChange={(e) => updateField('showInNavbar', e.target.checked)}
                    />
                    Show quick link in Storefront Navbar
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: OFFER & PRODUCTS */}
          {activeTab === 'offer' && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              {/* Offer Mechanism based on Campaign Type */}
              {(form.campaignType === 'DISCOUNT' || form.campaignType === 'FLASH_SALE') && (
                <div className="space-y-4 border-b border-slate-100 pb-5">
                  <h3 className="text-sm font-bold text-slate-900">Discount Offer Settings</h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Discount Type
                      </label>
                      <CustomSelect
                        value={form.offer.discountType}
                        onChange={(val) => updateOffer({ discountType: val })}
                        options={[
                          { value: 'PERCENTAGE', label: 'Percentage (%)' },
                          { value: 'FIXED', label: 'Fixed Amount (৳)' },
                          { value: 'NONE', label: 'None (Rule / Tier only)' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Discount Value
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.offer.discountValue}
                        onChange={(e) => updateOffer({ discountValue: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Max Cap (৳ Optional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.offer.maxDiscount}
                        onChange={(e) => updateOffer({ maxDiscount: e.target.value })}
                        placeholder="Unlimited"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>

                  {/* Tiered Spend Rewards */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Tiered Spend Rewards (Optional)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Overrides flat discount when tiers exist (e.g. Spend ৳1,000 → 10%, Spend ৳2,500 → 20%).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddTier}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-600"
                      >
                        <Plus className="h-3 w-3" /> Add Tier
                      </button>
                    </div>

                    {form.offer.tiers.map((tier, idx) => (
                      <div key={idx} className="grid grid-cols-2 items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:grid-cols-12">
                        <input
                          type="number"
                          value={tier.minSpend}
                          onChange={(e) => {
                            const next = [...form.offer.tiers];
                            next[idx] = { ...tier, minSpend: e.target.value };
                            updateOffer({ tiers: next });
                          }}
                          placeholder="Min ৳"
                          className="col-span-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs sm:col-span-3"
                        />
                        <CustomSelect
                          value={tier.discountType}
                          onChange={(val) => {
                            const next = [...form.offer.tiers];
                            next[idx] = { ...tier, discountType: val };
                            updateOffer({ tiers: next });
                          }}
                          className="col-span-1 sm:col-span-3"
                          options={[
                            { value: 'PERCENTAGE', label: '%' },
                            { value: 'FIXED', label: '৳' },
                          ]}
                        />
                        <input
                          type="number"
                          value={tier.discountValue}
                          onChange={(e) => {
                            const next = [...form.offer.tiers];
                            next[idx] = { ...tier, discountValue: e.target.value };
                            updateOffer({ tiers: next });
                          }}
                          placeholder="Value"
                          className="col-span-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs sm:col-span-2"
                        />
                        <input
                          type="text"
                          value={tier.label}
                          onChange={(e) => {
                            const next = [...form.offer.tiers];
                            next[idx] = { ...tier, label: e.target.value };
                            updateOffer({ tiers: next });
                          }}
                          placeholder="Tier label"
                          className="col-span-2 rounded-lg border border-slate-200 px-2 py-1.5 text-xs sm:col-span-3"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateOffer({
                              tiers: form.offer.tiers.filter((_, i) => i !== idx),
                            })
                          }
                          className="col-span-2 flex justify-end text-rose-500 hover:text-rose-700 sm:col-span-1 sm:justify-center"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* BOGO Settings */}
              {form.campaignType === 'BOGO' && (
                <div className="space-y-4 border-b border-slate-100 pb-5">
                  <h3 className="text-sm font-bold text-slate-900">BOGO Rule (Buy X Get Y)</h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Buy Quantity (X)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.offer.buyQty}
                        onChange={(e) => updateOffer({ buyQty: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Get Quantity (Y)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.offer.getQty}
                        onChange={(e) => updateOffer({ getQty: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Reward Discount % (100 = Free)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={form.offer.getDiscountPercent}
                        onChange={(e) => updateOffer({ getDiscountPercent: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Specific Gift / Reward Product (Optional — leave blank for cheapest item in qualifying pool)
                    </label>
                    <CustomSelect
                      value={form.offer.rewardProductId}
                      onChange={(val) => updateOffer({ rewardProductId: val })}
                      options={[
                        { value: '', label: 'Same Qualifying Pool (Cheapest item free/discounted)' },
                        ...products.map((p) => ({
                          value: p._id,
                          label: `${p.title} (${formatPrice(p.discountPrice ?? p.basePrice)})`,
                        })),
                      ]}
                    />
                  </div>
                </div>
              )}

              {/* Order Bump & Nominal Unlock Settings */}
              {(form.campaignType === 'ORDER_BUMP' || form.campaignType === 'NOMINAL_UNLOCK') && (
                <div className="space-y-4 border-b border-slate-100 pb-5">
                  <h3 className="text-sm font-bold text-slate-900">
                    {form.campaignType === 'NOMINAL_UNLOCK'
                      ? 'Nominal Price Product'
                      : 'Order Bump Add-on Offer'}
                  </h3>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Select Special / Bump Product *
                    </label>
                    <input
                      type="text"
                      value={specialSearch}
                      onChange={(e) => setSpecialSearch(e.target.value)}
                      placeholder="Search product by title or SKU..."
                      className="mb-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                    />
                    <div className="grid max-h-44 gap-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 sm:grid-cols-2">
                      {filteredSpecialProducts.map((p) => {
                        const selected = form.offer.specialProductId === String(p._id);
                        return (
                          <button
                            key={p._id}
                            type="button"
                            onClick={() => updateOffer({ specialProductId: String(p._id) })}
                            className={`flex items-center gap-2.5 rounded-lg border p-2 text-left text-xs transition ${
                              selected
                                ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <img
                              src={p.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                              alt=""
                              className="h-9 w-9 shrink-0 rounded-md object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-slate-900">{p.title}</p>
                              <p className="text-[10px] text-slate-500">
                                Regular: {formatPrice(p.discountPrice ?? p.basePrice)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Special / Nominal Price (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.offer.specialPrice}
                        onChange={(e) => updateOffer({ specialPrice: e.target.value })}
                        placeholder="e.g. 19"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Max Special Units per Order
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.offer.specialMaxQty}
                        onChange={(e) => updateOffer({ specialMaxQty: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Offer Box Headline
                      </label>
                      <input
                        type="text"
                        value={form.offer.bumpHeadline}
                        onChange={(e) => updateOffer({ bumpHeadline: e.target.value })}
                        placeholder="e.g., Add this exclusive gift for only ৳19!"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Offer Box Description
                      </label>
                      <input
                        type="text"
                        value={form.offer.bumpDescription}
                        onChange={(e) => updateOffer({ bumpDescription: e.target.value })}
                        placeholder="e.g., Condition: Spend at least ৳1,500 on regular items."
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>

                  {form.campaignType === 'ORDER_BUMP' && (
                    <div className="flex flex-wrap gap-5 pt-1">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={form.offer.showBumpInCart}
                          onChange={(e) => updateOffer({ showBumpInCart: e.target.checked })}
                        />
                        Show Order Bump inside Cart Drawer &amp; Cart Page
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={form.offer.showBumpInCheckout}
                          onChange={(e) => updateOffer({ showBumpInCheckout: e.target.checked })}
                        />
                        Show Order Bump inside Checkout Page
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Bundle Price */}
              {form.campaignType === 'BUNDLE' && (
                <div className="space-y-3 border-b border-slate-100 pb-5">
                  <h3 className="text-sm font-bold text-slate-900">Combo Bundle Price</h3>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Combined Bundle Price (৳) when all selected products are bought together
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.offer.bundlePrice}
                      onChange={(e) => updateOffer({ bundlePrice: e.target.value })}
                      placeholder="e.g. 2499"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none sm:w-64"
                    />
                  </div>
                </div>
              )}

              {/* Target Scope & Product/Category Selection */}
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Qualifying Products Scope
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {[
                      { id: 'SELECTED_PRODUCTS', label: 'Selected Products' },
                      { id: 'CATEGORIES', label: 'Categories' },
                      { id: 'ALL_PRODUCTS', label: 'All Store Products' },
                    ].map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => updateField('targetScope', sc.id)}
                        className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                          form.targetScope === sc.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>

                {form.targetScope === 'SELECTED_PRODUCTS' && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        Pick Products ({form.productIds.length} selected)
                      </span>
                      <div className="relative w-full sm:w-56">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="Search products..."
                          className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-2.5 text-xs outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid max-h-60 gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-2">
                      {filteredProducts.map((p) => {
                        const pid = String(p._id);
                        const checked = form.productIds.includes(pid);
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() =>
                              updateField('productIds', toggleInArray(form.productIds, pid))
                            }
                            className={`flex items-center gap-2.5 rounded-xl border p-2 text-left text-xs transition ${
                              checked
                                ? 'border-indigo-600 bg-indigo-50'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <img
                              src={p.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-lg object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-slate-900">{p.title}</p>
                              <p className="text-[11px] text-slate-500">
                                {formatPrice(p.discountPrice ?? p.basePrice)} · Stock {p.totalStock}
                              </p>
                            </div>
                            {checked && <Check className="h-4 w-4 shrink-0 text-indigo-600" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {form.targetScope === 'CATEGORIES' && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-700">
                      Select Categories ({form.categoryIds.length} selected)
                    </span>
                    <div className="grid max-h-52 gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-2">
                      {categories.map((cat) => {
                        const cid = String(cat._id);
                        const checked = form.categoryIds.includes(cid);
                        return (
                          <button
                            key={cid}
                            type="button"
                            onClick={() =>
                              updateField('categoryIds', toggleInArray(form.categoryIds, cid))
                            }
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold ${
                              checked
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            <span>{cat.name}</span>
                            {checked && <Check className="h-3.5 w-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: LOGIC & RULES BUILDER */}
          {activeTab === 'rules' && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Sliders className="h-4 w-4 text-indigo-600" />
                    Composable Logic &amp; Checkout Rules Engine
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Rules are enforced in Cart, Checkout UI, and authoritatively on the backend order API.
                  </p>
                </div>
              </div>

              {/* Rule 1: Minimum Checkout Amount */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      1. Minimum Order Amount to Checkout
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Customers must reach this subtotal before checkout is allowed.
                    </p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Minimum Checkout Subtotal (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.rules.minOrderAmountToCheckout}
                      onChange={(e) => updateRules({ minOrderAmountToCheckout: e.target.value })}
                      placeholder="Leave empty for no minimum"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.rules.enforceCheckoutGlobally}
                        onChange={(e) =>
                          updateRules({ enforceCheckoutGlobally: e.target.checked })
                        }
                      />
                      Enforce globally on ALL store checkouts (not just campaign items)
                    </label>
                  </div>
                </div>
              </div>

              {/* Rule 2: Conditional Nominal Price Gate */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    2. Nominal / Bump Conditional Spend Gate
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Offer a special nominal-priced item only when the customer spends at least the minimum amount.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Minimum Qualifying Spend / Pay Amount (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.rules.nominalMinQualifyingSpend}
                      onChange={(e) => updateRules({ nominalMinQualifyingSpend: e.target.value })}
                      placeholder="e.g. 1500"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Condition Calculation Mode
                    </label>
                    <CustomSelect
                      value={form.rules.nominalConditionMode}
                      onChange={(val) => updateRules({ nominalConditionMode: val })}
                      options={[
                        { value: 'OTHER_ITEMS_SUBTOTAL', label: 'Other Products Subtotal ≥ Minimum (Recommended)' },
                        { value: 'PAYABLE_TOTAL', label: 'Total Order Payable ≥ Minimum' },
                      ]}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.rules.enforceNominalGate}
                    onChange={(e) => updateRules({ enforceNominalGate: e.target.checked })}
                  />
                  Block checkout if customer adds the nominal item without meeting the spend condition
                </label>
              </div>

              {/* Rule 3: Quantity, Payment Method & Shipping Guards */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-slate-900">3. Quantity Guards</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600">
                        Min Cart Items
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.rules.minQtyToCheckout}
                        onChange={(e) => updateRules({ minQtyToCheckout: e.target.value })}
                        placeholder="Any"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600">
                        Max Units / Order
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.rules.maxQtyPerOrder}
                        onChange={(e) => updateRules({ maxQtyPerOrder: e.target.value })}
                        placeholder="No cap"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-slate-900">4. Payment &amp; Shipping</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600">
                        Payment Restriction
                      </label>
                      <CustomSelect
                        value={form.rules.requiredPaymentMethod}
                        onChange={(val) => updateRules({ requiredPaymentMethod: val })}
                        options={[
                          { value: 'ANY', label: 'Any (COD / Online)' },
                          { value: 'SSLCOMMERZ', label: 'Prepaid Online Only' },
                          { value: 'COD', label: 'COD Only' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-600">
                        Free Shipping ≥ (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.rules.freeShippingAbove}
                        onChange={(e) => updateRules({ freeShippingAbove: e.target.value })}
                        placeholder="0 = Always Free"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Rule 4: Category Combo & Audience */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-bold text-slate-900">
                  5. Combo Category Guard &amp; Customer Eligibility
                </p>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                    Require at least 1 item from these categories to checkout (Optional):
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => {
                      const cid = String(cat._id);
                      const active = form.rules.requiredCategoryIds.includes(cid);
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() =>
                            updateRules({
                              requiredCategoryIds: toggleInArray(
                                form.rules.requiredCategoryIds,
                                cid
                              ),
                            })
                          }
                          className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 pt-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.rules.requireLoggedIn}
                      onChange={(e) => updateRules({ requireLoggedIn: e.target.checked })}
                    />
                    Logged-in Customers Only
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.rules.firstOrderOnly}
                      onChange={(e) => updateRules({ firstOrderOnly: e.target.checked })}
                    />
                    First Order Only
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.rules.stackableWithCoupon}
                      onChange={(e) => updateRules({ stackableWithCoupon: e.target.checked })}
                    />
                    Allow Stacking with Promo Coupons
                  </label>
                </div>
              </div>

              {/* Extra Custom Rule Flags */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                <p className="text-xs font-bold text-slate-900">6. Custom Campaign Badges / Notes</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCustomRuleLabel}
                    onChange={(e) => setNewCustomRuleLabel(e.target.value)}
                    placeholder="e.g., No return on ৳19 flash items"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCustomRuleLabel.trim()) return;
                      updateRules({
                        customRules: [
                          ...form.rules.customRules,
                          {
                            id: `cr-${Date.now()}`,
                            type: 'NOTE',
                            label: newCustomRuleLabel.trim(),
                            enabled: true,
                          },
                        ],
                      });
                      setNewCustomRuleLabel('');
                    }}
                    className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600"
                  >
                    Add
                  </button>
                </div>
                {form.rules.customRules.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {form.rules.customRules.map((cr) => (
                      <span
                        key={cr.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-700"
                      >
                        {cr.label}
                        <button
                          type="button"
                          onClick={() =>
                            updateRules({
                              customRules: form.rules.customRules.filter((x) => x.id !== cr.id),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: BANNER, TEXT & COUNTDOWN */}
          {activeTab === 'banner' && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Desktop Banner Image URL
                  </label>
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <input
                      type="text"
                      value={form.design.bannerImageUrl}
                      onChange={(e) => updateDesign({ bannerImageUrl: e.target.value })}
                      placeholder="Leave empty to use the selected theme's default banner"
                      className="min-w-0 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none sm:w-auto sm:flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setBannerPickerField('bannerImageUrl')}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Images className="h-3.5 w-3.5" />
                      <span>Gallery</span>
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-600">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploadingBanner ? 'Uploading...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleBannerUpload(e, 'bannerImageUrl')}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Mobile Banner Image URL (Optional)
                  </label>
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <input
                      type="text"
                      value={form.design.mobileBannerImageUrl}
                      onChange={(e) => updateDesign({ mobileBannerImageUrl: e.target.value })}
                      placeholder="Same as desktop if empty"
                      className="min-w-0 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none sm:w-auto sm:flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setBannerPickerField('mobileBannerImageUrl')}
                      title="Select from Gallery"
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Images className="h-3.5 w-3.5" />
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleBannerUpload(e, 'mobileBannerImageUrl')}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Banner Height
                    </label>
                    <CustomSelect
                      value={form.design.bannerHeight}
                      onChange={(val) => updateDesign({ bannerHeight: val })}
                      options={[
                        { value: 'COMPACT', label: 'Compact' },
                        { value: 'STANDARD', label: 'Standard' },
                        { value: 'TALL', label: 'Tall Hero' },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Overlay ({form.design.bannerOverlayOpacity}%)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={85}
                      value={form.design.bannerOverlayOpacity}
                      onChange={(e) => updateDesign({ bannerOverlayOpacity: Number(e.target.value) })}
                      className="mt-2 w-full accent-indigo-600"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Top Announcement Ticker Text
                  </label>
                  <input
                    type="text"
                    value={form.design.announcementBarText}
                    onChange={(e) => updateDesign({ announcementBarText: e.target.value })}
                    placeholder="e.g., FLASH SALE LIVE NOW · EXTRA PERKS OVER ৳1,500"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Badge / Eyebrow Pill
                  </label>
                  <input
                    type="text"
                    value={form.design.badgeText}
                    onChange={(e) => updateDesign({ badgeText: e.target.value })}
                    placeholder="LIMITED CAMPAIGN"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={form.design.ctaText}
                    onChange={(e) => updateDesign({ ctaText: e.target.value })}
                    placeholder="Shop Offer Now"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Hero Headline Text
                  </label>
                  <input
                    type="text"
                    value={form.design.headline}
                    onChange={(e) => updateDesign({ headline: e.target.value })}
                    placeholder="Defaults to Campaign Title if left blank"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Hero Subheadline Text
                  </label>
                  <textarea
                    rows={2}
                    value={form.design.subheadline}
                    onChange={(e) => updateDesign({ subheadline: e.target.value })}
                    placeholder="Compelling subheadline explaining the offer..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                  />
                </div>

                {/* Countdown Settings */}
                <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Countdown Timer Customization
                    </span>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.design.showCountdown}
                        onChange={(e) => updateDesign({ showCountdown: e.target.checked })}
                      />
                      Show Countdown
                    </label>
                  </div>

                  {form.design.showCountdown && (
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Timer Label
                        </label>
                        <input
                          type="text"
                          value={form.design.countdownLabel}
                          onChange={(e) => updateDesign({ countdownLabel: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Timer Style
                        </label>
                        <CustomSelect
                          value={form.design.countdownStyle}
                          onChange={(val) => updateDesign({ countdownStyle: val })}
                          options={[
                            { value: 'CARDS', label: 'Flip Boxes (Cards)' },
                            { value: 'PILL', label: 'Compact Pill' },
                            { value: 'URGENT', label: 'Urgent Colon Strip' },
                            { value: 'MINIMAL', label: 'Minimal Inline' },
                          ]}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          When Expired
                        </label>
                        <CustomSelect
                          value={form.design.expiredAction}
                          onChange={(val) => updateDesign({ expiredAction: val })}
                          options={[
                            { value: 'SHOW_ENDED', label: 'Show Ended Badge' },
                            { value: 'HIDE_OFFER', label: 'Hide Offer' },
                          ]}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Highlights & Terms */}
                <div className="sm:col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Feature Highlight Cards
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.design.showLogicBanner}
                        onChange={(e) => updateDesign({ showLogicBanner: e.target.checked })}
                      />
                      Show Auto Rule Progress Banner
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      placeholder="e.g., Authentic Warranty · Same-Day Dispatch"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newHighlight.trim()) return;
                        updateDesign({
                          highlights: [...form.design.highlights, newHighlight.trim()],
                        });
                        setNewHighlight('');
                      }}
                      className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </div>
                  {form.design.highlights.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {form.design.highlights.map((h, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-700"
                        >
                          {h}
                          <button
                            type="button"
                            onClick={() =>
                              updateDesign({
                                highlights: form.design.highlights.filter((_, idx) => idx !== i),
                              })
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Terms &amp; Conditions Footer Note
                  </label>
                  <textarea
                    rows={2}
                    value={form.design.termsText}
                    onChange={(e) => updateDesign({ termsText: e.target.value })}
                    placeholder="Optional terms & conditions shown at bottom of campaign page..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: READY-MADE THEMES GALLERY */}
          {activeTab === 'themes' && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Ready-Made Campaign Page Themes ({CAMPAIGN_THEMES.length} Styles)
                </h3>
                <p className="text-xs text-slate-500">
                  Pick a theme tailored for Discount, BOGO, Order Bump, Flash Sale, Festive, or Luxury drops.
                </p>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {CAMPAIGN_THEMES.map((theme) => {
                  const selected = form.design.themeId === theme.id;
                  const isRecommended = theme.recommendedFor.includes(form.campaignType);
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => updateDesign({ themeId: theme.id })}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/30'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{theme.name}</span>
                          {selected ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              <Check className="h-3 w-3" /> Active
                            </span>
                          ) : isRecommended ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              Recommended
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">{theme.description}</p>
                        {theme.layoutLabel && (
                          <p className="mt-1.5 text-[10px] font-semibold text-indigo-600">
                            Layout: {theme.layoutLabel}
                          </p>
                        )}

                        {/* Structural Wireframe Preview */}
                        <div
                          className="mt-2.5 overflow-hidden rounded-xl border border-slate-200/80 p-2"
                          style={{ backgroundColor: theme.swatches[0] }}
                        >
                          {theme.layoutVariant === 'editorial-split' && (
                            <div className="space-y-1.5">
                              <div className="grid grid-cols-12 gap-1">
                                <div className="col-span-7 rounded p-1.5" style={{ backgroundColor: theme.swatches[3] }}>
                                  <div className="h-1 w-6 rounded" style={{ backgroundColor: theme.swatches[2] }} />
                                  <div className="mt-1 h-2 w-14 rounded bg-white/90" />
                                </div>
                                <div className="col-span-5 rounded bg-slate-400/40" />
                              </div>
                              <div className="grid grid-cols-4 gap-1">
                                {[0, 1, 2, 3].map((n) => (
                                  <div key={n} className="h-5 rounded border border-black/10" style={{ backgroundColor: theme.swatches[1] }} />
                                ))}
                              </div>
                            </div>
                          )}

                          {theme.layoutVariant === 'spotlight-center' && (
                            <div className="space-y-1.5">
                              <div className="flex flex-col items-center rounded p-2" style={{ backgroundColor: theme.swatches[1] }}>
                                <div className="h-1 w-8 rounded" style={{ backgroundColor: theme.swatches[2] }} />
                                <div className="mt-1 h-2 w-16 rounded bg-white/85" />
                                <div className="mt-1.5 h-2.5 w-14 rounded-full border border-white/20" style={{ backgroundColor: theme.swatches[2] }} />
                              </div>
                              <div className="grid grid-cols-3 gap-1">
                                {[0, 1, 2].map((n) => (
                                  <div key={n} className="h-5 rounded border border-white/10" style={{ backgroundColor: theme.swatches[1] }} />
                                ))}
                              </div>
                            </div>
                          )}

                          {theme.layoutVariant === 'bento-funnel' && (
                            <div className="space-y-1.5">
                              <div className="grid grid-cols-12 gap-1">
                                <div className="col-span-8 h-9 rounded p-1.5" style={{ backgroundColor: theme.swatches[3] }}>
                                  <div className="h-1.5 w-12 rounded bg-white/85" />
                                </div>
                                <div className="col-span-4 h-9 rounded border border-black/10 p-1" style={{ backgroundColor: theme.swatches[1] }}>
                                  <div className="h-1 w-full rounded" style={{ backgroundColor: theme.swatches[2] }} />
                                  <div className="mt-1 h-1 w-3/4 rounded bg-slate-300" />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-1">
                                {[0, 1].map((n) => (
                                  <div key={n} className="flex h-4 items-center gap-1 rounded border border-black/10 px-1" style={{ backgroundColor: theme.swatches[1] }}>
                                    <div className="h-2.5 w-2.5 rounded-xs bg-slate-300" />
                                    <div className="h-1 flex-1 rounded" style={{ backgroundColor: theme.swatches[2] }} />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {theme.layoutVariant === 'urgency-sidebar' && (
                            <div className="space-y-1.5">
                              <div className="h-5 rounded p-1" style={{ backgroundColor: theme.swatches[3] }}>
                                <div className="h-1.5 w-16 rounded" style={{ backgroundColor: theme.swatches[2] }} />
                              </div>
                              <div className="grid grid-cols-12 gap-1">
                                <div className="col-span-8 grid grid-cols-3 gap-1">
                                  {[0, 1, 2].map((n) => (
                                    <div key={n} className="h-6 rounded border border-black/10" style={{ backgroundColor: theme.swatches[1] }} />
                                  ))}
                                </div>
                                <div className="col-span-4 h-6 rounded border border-black/10 p-1" style={{ backgroundColor: theme.swatches[1] }}>
                                  <div className="h-1 w-full rounded" style={{ backgroundColor: theme.swatches[2] }} />
                                </div>
                              </div>
                            </div>
                          )}

                          {theme.layoutVariant === 'magazine-minimal' && (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between border-b border-black/15 pb-1">
                                <div className="h-2 w-16 rounded" style={{ backgroundColor: theme.swatches[2] }} />
                                <div className="h-1.5 w-8 rounded bg-slate-400/60" />
                              </div>
                              <div className="h-4 rounded bg-slate-400/40" />
                              <div className="grid grid-cols-3 gap-1">
                                {[0, 1, 2].map((n) => (
                                  <div key={n} className="h-5 rounded border border-black/15" style={{ backgroundColor: theme.swatches[1] }} />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                        <div className="flex items-center gap-1">
                          {theme.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="h-4 w-4 rounded-full border border-slate-300/70"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          {theme.categoryTag}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Live Preview Column */}
        {(showPreview || mobileStudioPane === 'preview') && (
          <div
            className={`min-w-0 xl:col-span-5 ${
              mobileStudioPane === 'controls' ? 'hidden' : 'block'
            } ${showPreview ? 'xl:block' : 'xl:hidden'}`}
          >
            <div className="sticky top-20 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-xs font-bold text-slate-900">Live Theme Preview</p>
                  <p className="text-[11px] text-slate-500">{selectedTheme.name}</p>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      previewDevice === 'desktop' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      previewDevice === 'mobile' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div
                className={`mx-auto max-h-[75dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-slate-100 p-2 transition-all ${
                  previewDevice === 'mobile' ? 'max-w-full sm:max-w-[340px]' : 'w-full'
                }`}
              >
                <CampaignLandingView
                  campaign={previewCampaignObject}
                  products={previewProducts}
                  cartSubtotal={0}
                  previewMode
                  compactPreview
                  onAddProduct={() => toast.success('Preview: Add to Bag clicked')}
                  onClaimSpecial={() => toast.success('Preview: Claim Special clicked')}
                  onAddBundle={() => toast.success('Preview: Add Bundle clicked')}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <MediaPickerModal
        open={Boolean(bannerPickerField)}
        onClose={() => setBannerPickerField('')}
        title="Select Banner Image from Gallery"
        onSelect={(url) => {
          if (bannerPickerField) {
            updateDesign({ [bannerPickerField]: url });
          }
          setBannerPickerField('');
        }}
      />
    </form>
  );
}
