import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Plus,
  Upload,
  Image as ImageIcon,
  Layers,
  Sliders,
  Globe,
  Tag,
  ArrowLeft,
  ArrowRight,
  HardDrive,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomSelect } from '../../../components/common/FormControls';
import { CategoryTreePicker } from '../../../components/common/CategoryTreePicker';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { ProductVariantsBuilder } from './ProductVariantsBuilder';
import { GlobalAttributesPicker } from './GlobalAttributesPicker';
import { formatPrice } from '../../../utils/formatPrice';
import { useAuthStore } from '../../../store/authStore';
import { getPolicy, hasPermission } from '../../../utils/permissions';

const STUDIO_TABS = [
  { id: 'basic', label: 'Basic & Pricing', icon: Tag },
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'variants', label: 'Variants', icon: Layers },
  { id: 'specs', label: 'Specs & Shipping', icon: Sliders },
  { id: 'seo', label: 'SEO', icon: Globe },
];

const PRODUCT_TYPES = [
  { value: 'SIMPLE', label: 'Simple Product' },
  { value: 'VARIABLE', label: 'Variable (Size / Color / Material)' },
  { value: 'BUNDLE', label: 'Bundle / Combo Set' },
  { value: 'DIGITAL', label: 'Digital / Downloadable' },
];

const SPEC_PRESETS = [
  { key: 'Fabric / Material', value: '' },
  { key: 'Origin', value: 'Bangladesh' },
  { key: 'Care Instructions', value: 'Hand wash / Dry clean' },
  { key: 'Warranty', value: '7 Days Replacement' },
];

export function ProductStudioDrawer({
  open,
  editingId,
  form,
  setForm,
  categories,
  saving,
  onClose,
  onSubmit,
}) {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const currentUser = useAuthStore((s) => s.user);
  const hideCostPolicy = Boolean(getPolicy(currentUser, 'masking.hideProductCostAndProfit', false));
  const canCreate = hasPermission(currentUser, 'products.create');
  const canEditContent = hasPermission(currentUser, 'products.edit_content');
  const canEditPricing = hasPermission(currentUser, 'products.edit_pricing');
  const canViewCost =
    !hideCostPolicy &&
    (hasPermission(currentUser, 'products.view_cost') ||
      hasPermission(currentUser, 'products.edit_cost'));
  const canEditCost = !hideCostPolicy && hasPermission(currentUser, 'products.edit_cost');
  const canPublishToggle = hasPermission(currentUser, 'products.publish_toggle');
  const canAdjustStock = hasPermission(currentUser, 'inventory.adjust_stock');
  const canUploadMedia = hasPermission(currentUser, 'media.upload');
  const canManageCategories = hasPermission(currentUser, 'categories.manage');

  const isNew = !editingId;
  const canModifyContent = isNew ? canCreate : canEditContent;
  const canModifyPricing = isNew ? canCreate || canEditPricing : canEditPricing;
  const canModifyCost = isNew ? (canCreate && !hideCostPolicy) || canEditCost : canEditCost;
  const canModifyStock = isNew ? canCreate || canAdjustStock : canAdjustStock;
  const canModifyPublish = isNew ? canCreate || canPublishToggle : canPublishToggle;
  const canSave = isNew
    ? canCreate
    : canEditContent || canEditPricing || canEditCost || canPublishToggle || canAdjustStock;
  const [studioTab, setStudioTab] = useState('basic');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadPreset, setUploadPreset] = useState('product');
  const [uploading, setUploading] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);

  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [prevOpenKey, setPrevOpenKey] = useState('');
  const openKey = open ? `${editingId || 'new'}` : '';

  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (open) {
      setStudioTab('basic');
      setInitialSnapshot(JSON.stringify(form));
    }
  }

  const effectiveTab = form.productType !== 'VARIABLE' && studioTab === 'variants' ? 'basic' : studioTab;
  const isDirty = open && initialSnapshot !== JSON.stringify(form);

  const requestClose = async () => {
    if (!isDirty) {
      onClose();
      return;
    }
    const ok = await confirm({
      title: 'Discard unsaved changes?',
      message:
        'You have entered or modified product details. Closing now will discard your unsaved changes.',
      confirmText: 'Discard & Close',
      cancelText: 'Keep Editing',
      tone: 'danger',
    });
    if (ok) {
      onClose();
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isDirty]);

  const { data: serverMedia = [] } = useQuery({
    queryKey: ['admin', 'media-files'],
    queryFn: () => adminApi.getMediaFiles(),
    enabled: open && showMediaPicker,
  });

  if (!open) return null;

  const visibleTabs = STUDIO_TABS.filter(
    (tab) => tab.id !== 'variants' || form.productType === 'VARIABLE'
  );

  const effectiveSellPrice = Number(form.discountPrice || form.basePrice || 0);
  const costVal = Number(form.costPrice || 0);
  const hasMargin = form.costPrice !== '' && effectiveSellPrice > 0;
  const profitAmount = hasMargin ? effectiveSellPrice - costVal : 0;
  const marginPct =
    hasMargin && effectiveSellPrice > 0
      ? Math.round((profitAmount / effectiveSellPrice) * 100)
      : 0;

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = await adminApi.uploadImages(files, {
        preset: uploadPreset,
        quality: 78,
      });
      setForm((prev) => ({
        ...prev,
        images: [
          ...prev.images,
          ...uploaded.map((u, idx) => ({
            url: u.url,
            publicId: u.publicId,
            isPrimary: prev.images.length === 0 && idx === 0,
          })),
        ],
      }));
      toast.success(`${uploaded.length} image(s) optimized to WebP`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addImageUrl = () => {
    if (!imageUrlInput.trim()) return;
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        { url: imageUrlInput.trim(), isPrimary: prev.images.length === 0 },
      ],
    }));
    setImageUrlInput('');
  };

  const moveImage = (idx, dir) => {
    setForm((prev) => {
      const next = [...prev.images];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, images: next };
    });
  };

  const setPrimaryImage = (targetIdx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, idx) => ({ ...img, isPrimary: idx === targetIdx })),
    }));
  };

  const addSpecRow = (key = '', value = '') => {
    setForm((prev) => ({
      ...prev,
      specifications: [...prev.specifications, { key, value }],
    }));
  };

  const updateSpec = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.specifications];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, specifications: next };
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
        onClick={requestClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in relative flex max-h-[calc(100dvh-1.25rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[92dvh] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              {isDirty && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Unsaved
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              Manage product details, media, pricing, and variants
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Studio Section Tabs */}
        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto overflow-y-hidden border-b border-slate-200 bg-slate-50/80 px-4 py-2.5 sm:px-6">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = effectiveTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStudioTab(tab.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.id === 'variants' && form.variants.length > 0 && (
                  <span className="rounded-full bg-indigo-500 px-1.5 py-0.5 text-[10px] text-white">
                    {form.variants.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-6">
            {/* TAB 1: BASIC & PRICING */}
            {effectiveTab === 'basic' && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Product Type
                    </label>
                    <CustomSelect
                      value={form.productType}
                      onChange={(productType) => setForm({ ...form, productType })}
                      options={PRODUCT_TYPES}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Master SKU *</label>
                    <input
                      type="text"
                      required
                      disabled={!canModifyContent}
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      placeholder="SKU-1001"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">
                      Categories * (Tree · Select Multiple — first is Primary)
                    </label>
                    <CategoryTreePicker
                      categories={categories}
                      value={form.categories}
                      multiple
                      placeholder="Select one or more categories from tree..."
                      onChange={(nextIds) =>
                        setForm({
                          ...form,
                          categories: nextIds,
                          category: nextIds[0] || '',
                        })
                      }
                      onQuickCreate={
                        canManageCategories
                          ? async ({ name, parentId }) => {
                              try {
                                const res = await adminApi.createCategory({
                                  name,
                                  parentId,
                                  isActive: true,
                                });
                                await queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
                                toast.success(`Category "${name}" created`);
                                return res.category;
                              } catch (err) {
                                toast.error(err.response?.data?.message || 'Unable to create category');
                                return null;
                              }
                            }
                          : undefined
                      }
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">
                      Product Title *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!canModifyContent}
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Handwoven Jamdani Rose Saree"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      URL Slug (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      placeholder="auto-generated-from-title"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Brand</label>
                    <input
                      type="text"
                      value={form.brand}
                      onChange={(e) => setForm({ ...form, brand: e.target.value })}
                      placeholder="Generic / House Brand"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">
                      Tags (Comma separated)
                    </label>
                    <input
                      type="text"
                      value={form.tagsText}
                      onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                      placeholder="eid, silk, bestseller"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Pricing & Profit Margin Box */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <h3 className="font-bold text-slate-900">
                    {canViewCost ? 'Pricing & Margin' : 'Pricing & Stock'}
                  </h3>
                  <div className={`mt-3 grid gap-3 ${canViewCost ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Regular Price (৳) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        disabled={!canModifyPricing}
                        value={form.basePrice}
                        onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Sale Price (৳)
                      </label>
                      <input
                        type="number"
                        min="0"
                        disabled={!canModifyPricing}
                        value={form.discountPrice}
                        onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    </div>
                    {canViewCost && (
                      <div>
                        <label className="mb-1 block font-medium text-slate-600">
                          Cost Price (৳)
                        </label>
                        <input
                          type="number"
                          min="0"
                          disabled={!canModifyCost}
                          value={form.costPrice}
                          onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                          className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
                        />
                      </div>
                    )}
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Stock {form.variants.length > 0 && '(Auto)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        disabled={form.variants.length > 0 || !canModifyStock}
                        value={
                          form.variants.length > 0
                            ? form.variants.reduce((s, v) => s + Number(v.stock || 0), 0)
                            : form.totalStock
                        }
                        onChange={(e) => setForm({ ...form, totalStock: e.target.value })}
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  {canViewCost && hasMargin && (
                    <div className="mt-3 flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-[11px]">
                      <span className="text-slate-500">Estimated Unit Profit:</span>
                      <span
                        className={`font-bold ${
                          profitAmount >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {formatPrice(profitAmount)} ({marginPct}% margin)
                      </span>
                    </div>
                  )}
                </div>

                {/* Descriptions */}
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Short Highlight (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={form.shortDescription}
                      onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                      placeholder="One-line summary shown on cards or quick view"
                      className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Full Description *
                    </label>
                    <textarea
                      rows={4}
                      required
                      disabled={!canModifyContent}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Detailed product story, sizing, fabric, and care details..."
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>
                </div>

                {/* Visibility */}
                <div className="flex flex-wrap gap-6 rounded-2xl border border-slate-200 p-4">
                  <label className="flex min-h-[36px] cursor-pointer items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      disabled={!canModifyPublish}
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 accent-indigo-600 disabled:opacity-50"
                    />
                    Active (Published in Store)
                  </label>
                  <label className="flex min-h-[36px] cursor-pointer items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      disabled={!canModifyPublish}
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="h-4 w-4 accent-indigo-600 disabled:opacity-50"
                    />
                    Featured on Homepage
                  </label>
                </div>
              </div>
            )}

            {/* TAB 2: MEDIA */}
            {effectiveTab === 'media' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">Upload &amp; Auto-WebP</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <CustomSelect
                        value={uploadPreset}
                        onChange={setUploadPreset}
                        className="w-full sm:w-auto sm:min-w-[175px]"
                        options={[
                          { value: 'product', label: 'Crop 4:5 (1000×1250)' },
                          { value: 'square', label: 'Crop 1:1 (800×800)' },
                          { value: 'original', label: 'Max 1600px (No Crop)' },
                        ]}
                      />
                      {canUploadMedia && (
                        <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 font-semibold text-white hover:bg-indigo-600">
                          <Upload className="h-3.5 w-3.5" />
                          {uploading ? 'Optimizing...' : 'Upload Files'}
                          <input
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowMediaPicker((v) => !v)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <HardDrive className="h-3.5 w-3.5 text-indigo-600" />
                        {showMediaPicker ? 'Hide Library' : 'Pick from Library'}
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste image URL / Google Drive direct link..."
                      className="min-h-[40px] flex-1 rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={addImageUrl}
                      className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {showMediaPicker && (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
                    <p className="mb-2.5 text-xs font-bold text-indigo-950">
                      Click any WebP image from your Server Library to attach:
                    </p>
                    {serverMedia.length === 0 ? (
                      <p className="text-xs text-slate-500">No files in Media Library yet.</p>
                    ) : (
                      <div className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-6">
                        {serverMedia.map((m) => (
                          <button
                            key={m.filename}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                images: [
                                  ...prev.images,
                                  {
                                    url: m.url,
                                    publicId: m.filename,
                                    isPrimary: prev.images.length === 0,
                                  },
                                ],
                              }))
                            }
                            className="aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-indigo-500"
                          >
                            <img loading="lazy" decoding="async" src={m.url} alt="" className="h-full w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {form.images.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {form.images.map((img, idx) => (
                      <div
                        key={idx}
                        className={`overflow-hidden rounded-2xl border-2 bg-white ${
                          img.isPrimary ? 'border-indigo-500' : 'border-slate-200'
                        }`}
                      >
                        <div className="relative aspect-square bg-slate-100">
                          <img loading="lazy" decoding="async" src={img.url} alt="" className="h-full w-full object-cover" />
                          {img.isPrimary && (
                            <span className="absolute left-1.5 top-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              Main
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                images: prev.images.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/80 p-1.5 text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-1 p-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            className="flex h-8 w-8 items-center justify-center rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrimaryImage(idx)}
                            className="text-[10px] font-bold text-indigo-600 hover:underline"
                          >
                            {img.isPrimary ? 'Primary' : 'Set Main'}
                          </button>
                          <button
                            type="button"
                            disabled={idx === form.images.length - 1}
                            onClick={() => moveImage(idx, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: VARIANTS & ATTRIBUTES */}
            {effectiveTab === 'variants' && (
              <ProductVariantsBuilder form={form} setForm={setForm} />
            )}

            {/* TAB 4: SPECIFICATIONS & SHIPPING */}
            {effectiveTab === 'specs' && (
              <div className="space-y-5">
                {/* Global Filterable Attributes */}
                <GlobalAttributesPicker
                  value={form.productAttributes || []}
                  onChange={(nextAttrs) =>
                    setForm((prev) => ({ ...prev, productAttributes: nextAttrs }))
                  }
                />

                {/* Specifications */}
                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">Product Specifications</span>
                    <div className="flex flex-wrap gap-1.5">
                      {SPEC_PRESETS.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => addSpecRow(preset.key, preset.value)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          + {preset.key}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => addSpecRow('', '')}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <Plus className="h-3 w-3" /> Custom
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    {form.specifications.map((spec, idx) => (
                      <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.3fr_auto]">
                        <input
                          placeholder="Attribute (e.g. Fabric)"
                          value={spec.key}
                          onChange={(e) => updateSpec(idx, 'key', e.target.value)}
                          className="min-h-[38px] min-w-0 rounded-lg border border-slate-200 px-3 py-1.5"
                        />
                        <input
                          placeholder="Value (e.g. 100% Muslin)"
                          value={spec.value}
                          onChange={(e) => updateSpec(idx, 'value', e.target.value)}
                          className="min-h-[38px] min-w-0 rounded-lg border border-slate-200 px-3 py-1.5"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              specifications: prev.specifications.filter((_, i) => i !== idx),
                            }))
                          }
                          className="flex h-[38px] w-full shrink-0 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 sm:w-[38px]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Inventory Rules & Pre-Order */}
                <div className="rounded-2xl border border-slate-200 p-4">
                  <h3 className="font-bold text-slate-900">Inventory, Limits &amp; Pre-Order</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Low Stock Alert At
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={form.lowStockThreshold}
                        onChange={(e) =>
                          setForm({ ...form, lowStockThreshold: Number(e.target.value) })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Min Order Qty
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={form.minOrderQty}
                        onChange={(e) =>
                          setForm({ ...form, minOrderQty: Math.max(1, Number(e.target.value)) })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Max Order Qty (Optional)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={form.maxOrderQty}
                        onChange={(e) => setForm({ ...form, maxOrderQty: e.target.value })}
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-5">
                    <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.allowBackorder}
                        onChange={(e) => setForm({ ...form, allowBackorder: e.target.checked })}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      Allow Backorder when out of stock
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={form.isPreOrder}
                        onChange={(e) => setForm({ ...form, isPreOrder: e.target.checked })}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      Pre-Order Item
                    </label>
                  </div>

                  {form.isPreOrder && (
                    <div className="mt-3">
                      <label className="mb-1 block font-medium text-slate-600">
                        Estimated Dispatch / Delivery Date
                      </label>
                      <input
                        type="text"
                        value={form.preOrderDate}
                        onChange={(e) => setForm({ ...form, preOrderDate: e.target.value })}
                        placeholder="e.g. Ships within 7–10 business days"
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                    </div>
                  )}
                </div>

                {/* Shipping & Dimensions */}
                <div className="rounded-2xl border border-slate-200 p-4">
                  <h3 className="font-bold text-slate-900">Shipping &amp; Dimensions</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-5">
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">Weight (g)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.shipping.weightGrams}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            shipping: { ...form.shipping, weightGrams: e.target.value },
                          })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">Length (cm)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.shipping.lengthCm}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            shipping: { ...form.shipping, lengthCm: e.target.value },
                          })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">Width (cm)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.shipping.widthCm}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            shipping: { ...form.shipping, widthCm: e.target.value },
                          })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">Height (cm)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.shipping.heightCm}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            shipping: { ...form.shipping, heightCm: e.target.value },
                          })
                        }
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Shipping Class
                      </label>
                      <CustomSelect
                        value={form.shipping.shippingClass}
                        align="right"
                        onChange={(shippingClass) =>
                          setForm({
                            ...form,
                            shipping: { ...form.shipping, shippingClass },
                          })
                        }
                        options={[
                          { value: 'STANDARD', label: 'Standard' },
                          { value: 'HEAVY', label: 'Heavy / Bulky' },
                          { value: 'FREE_SHIPPING', label: 'Free Shipping' },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: SEO */}
            {effectiveTab === 'seo' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Google Search Preview
                  </p>
                  <p className="mt-1 text-sm font-semibold text-indigo-700">
                    {form.seo.metaTitle || form.title || 'Product Title Preview'}
                  </p>
                  <p className="break-all text-[11px] text-emerald-700">
                    https://new.nakfulhouse.com/product/{form.slug || 'product-slug'}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {form.seo.metaDescription ||
                      form.shortDescription ||
                      form.description ||
                      'Product meta description will appear here...'}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Meta Title</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.seo.metaTitle}
                    onChange={(e) =>
                      setForm({ ...form, seo: { ...form.seo, metaTitle: e.target.value } })
                    }
                    placeholder="Optional custom SEO title"
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Meta Description
                  </label>
                  <textarea
                    rows={3}
                    maxLength={320}
                    value={form.seo.metaDescription}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        seo: { ...form.seo, metaDescription: e.target.value },
                      })
                    }
                    placeholder="Concise search summary (up to 160 chars recommended)"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Meta Keywords
                  </label>
                  <input
                    type="text"
                    maxLength={250}
                    value={form.seo.metaKeywords}
                    onChange={(e) =>
                      setForm({ ...form, seo: { ...form.seo, metaKeywords: e.target.value } })
                    }
                    placeholder="rose saree, jamdani, dhaka fashion"
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3.5 py-2"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-white px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
            <span className="text-[11px] text-slate-500">
              {form.variants.length > 0
                ? `${form.variants.length} variant(s) · Total stock ${form.variants.reduce(
                    (s, v) => s + Number(v.stock || 0),
                    0
                  )}`
                : 'Simple / Standard inventory'}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={requestClose}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              {canSave && (
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
