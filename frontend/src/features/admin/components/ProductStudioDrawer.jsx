import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Plus,
  Upload,
  Sparkles,
  Image as ImageIcon,
  Layers,
  Sliders,
  Globe,
  Tag,
  ArrowLeft,
  ArrowRight,
  HardDrive,
  Wand2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomSelect } from '../../../components/common/FormControls';
import { CategoryTreePicker } from '../../../components/common/CategoryTreePicker';
import { formatPrice } from '../../../utils/formatPrice';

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

export const INITIAL_PRODUCT_FORM = {
  title: '',
  slug: '',
  brand: '',
  category: '',
  categories: [],
  productType: 'SIMPLE',
  sku: '',
  basePrice: '',
  discountPrice: '',
  costPrice: '',
  totalStock: '',
  lowStockThreshold: 5,
  allowBackorder: false,
  isPreOrder: false,
  preOrderDate: '',
  minOrderQty: 1,
  maxOrderQty: '',
  shortDescription: '',
  description: '',
  tagsText: '',
  isFeatured: false,
  isActive: true,
  images: [],
  variants: [],
  specifications: [],
  shipping: {
    weightGrams: '',
    lengthCm: '',
    widthCm: '',
    heightCm: '',
    shippingClass: 'STANDARD',
  },
  seo: {
    metaTitle: '',
    metaDescription: '',
    metaKeywords: '',
  },
};

export function mapProductToForm(product) {
  const primaryCat = product.category?._id || product.category || '';
  const multiCats = Array.isArray(product.categories) && product.categories.length > 0
    ? product.categories.map((c) => c?._id || c).filter(Boolean)
    : primaryCat
      ? [primaryCat]
      : [];
  const dedupedCats = [...new Set(multiCats.map(String))];

  return {
    title: product.title || '',
    slug: product.slug || '',
    brand: product.brand || '',
    category: primaryCat ? String(primaryCat) : dedupedCats[0] || '',
    categories: dedupedCats,
    productType: product.productType || (product.variants?.length > 0 ? 'VARIABLE' : 'SIMPLE'),
    sku: product.sku || '',
    basePrice: product.basePrice ?? '',
    discountPrice: product.discountPrice ?? '',
    costPrice: product.costPrice ?? '',
    totalStock: product.totalStock ?? 0,
    lowStockThreshold: product.lowStockThreshold ?? 5,
    allowBackorder: Boolean(product.allowBackorder),
    isPreOrder: Boolean(product.isPreOrder),
    preOrderDate: product.preOrderDate || '',
    minOrderQty: product.minOrderQty ?? 1,
    maxOrderQty: product.maxOrderQty ?? '',
    shortDescription: product.shortDescription || '',
    description: product.description || '',
    tagsText: Array.isArray(product.tags) ? product.tags.join(', ') : '',
    isFeatured: Boolean(product.isFeatured),
    isActive: product.isActive !== false,
    images: product.images || [],
    variants: (product.variants || []).map((v) => ({
      size: v.size || '',
      color: v.color || '',
      colorHex: v.colorHex || '#1F171A',
      material: v.material || '',
      imageUrl: v.imageUrl || '',
      sku: v.sku || '',
      priceOverride: v.priceOverride ?? '',
      stock: v.stock ?? 0,
    })),
    specifications: product.specifications || [],
    shipping: {
      weightGrams: product.shipping?.weightGrams ?? '',
      lengthCm: product.shipping?.lengthCm ?? '',
      widthCm: product.shipping?.widthCm ?? '',
      heightCm: product.shipping?.heightCm ?? '',
      shippingClass: product.shipping?.shippingClass || 'STANDARD',
    },
    seo: {
      metaTitle: product.seo?.metaTitle || '',
      metaDescription: product.seo?.metaDescription || '',
      metaKeywords: product.seo?.metaKeywords || '',
    },
  };
}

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
  const [studioTab, setStudioTab] = useState('basic');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadPreset, setUploadPreset] = useState('product');
  const [uploading, setUploading] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);

  // Matrix Generator state
  const [matrixColors, setMatrixColors] = useState('Rosewood, Ivory');
  const [matrixSizes, setMatrixSizes] = useState('S, M, L');
  const [matrixStock, setMatrixStock] = useState(10);
  const [matrixPrice, setMatrixPrice] = useState('');

  const { data: serverMedia = [] } = useQuery({
    queryKey: ['admin', 'media-files'],
    queryFn: () => adminApi.getMediaFiles(),
    enabled: open && showMediaPicker,
  });

  if (!open) return null;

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

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      productType: prev.productType === 'SIMPLE' ? 'VARIABLE' : prev.productType,
      variants: [
        ...prev.variants,
        {
          size: '',
          color: '',
          colorHex: '#1F171A',
          material: '',
          imageUrl: '',
          sku: `${prev.sku || 'SKU'}-V${prev.variants.length + 1}`,
          priceOverride: '',
          stock: 10,
        },
      ],
    }));
  };

  const generateVariantMatrix = () => {
    const colors = matrixColors
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sizes = matrixSizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (colors.length === 0 && sizes.length === 0) {
      toast.error('Enter at least one color or size');
      return;
    }

    const colorList = colors.length > 0 ? colors : [''];
    const sizeList = sizes.length > 0 ? sizes : [''];
    const baseSku = (form.sku || 'PROD').trim().toUpperCase();

    const generated = [];
    let counter = form.variants.length + 1;
    for (const c of colorList) {
      for (const s of sizeList) {
        const codePart = [c, s]
          .filter(Boolean)
          .map((x) => x.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase())
          .join('-');
        generated.push({
          color: c,
          colorHex: '#C25972',
          size: s,
          material: '',
          imageUrl: '',
          sku: `${baseSku}-${codePart || `V${counter}`}`,
          priceOverride: matrixPrice === '' ? '' : Number(matrixPrice),
          stock: Number(matrixStock || 0),
        });
        counter += 1;
      }
    }

    setForm((prev) => ({
      ...prev,
      productType: 'VARIABLE',
      variants: [...prev.variants, ...generated],
    }));
    toast.success(`Generated ${generated.length} variant combination(s)`);
  };

  const updateVariant = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.variants];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, variants: next };
    });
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
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/45"
        onClick={onClose}
      />
      <aside className="animate-drawer-right relative flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Product Studio' : 'New Product Studio'}
            </h2>
            <p className="text-[11px] text-slate-500">
              Simple, variable, bundle &amp; pre-order product configurator
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Studio Section Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6">
          {STUDIO_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = studioTab === tab.id;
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
        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-6">
            {/* TAB 1: BASIC & PRICING */}
            {studioTab === 'basic' && (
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
                      onQuickCreate={async ({ name, parentId }) => {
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
                      }}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">
                      Product Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Handwoven Jamdani Rose Saree"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 py-2 outline-none focus:border-indigo-500"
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

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Master SKU *</label>
                    <input
                      type="text"
                      required
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      placeholder="SKU-1001"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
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
                  <h3 className="font-bold text-slate-900">Pricing &amp; Margin</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Regular Price (৳) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={form.basePrice}
                        onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Sale Price (৳)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={form.discountPrice}
                        onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Cost Price (৳)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={form.costPrice}
                        onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        Stock {form.variants.length > 0 && '(Auto)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        disabled={form.variants.length > 0}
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

                  {hasMargin && (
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
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Detailed product story, sizing, fabric, and care details..."
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Visibility */}
                <div className="flex flex-wrap gap-6 rounded-2xl border border-slate-200 p-4">
                  <label className="flex min-h-[36px] cursor-pointer items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    Active (Published in Store)
                  </label>
                  <label className="flex min-h-[36px] cursor-pointer items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    Featured on Homepage
                  </label>
                </div>
              </div>
            )}

            {/* TAB 2: MEDIA */}
            {studioTab === 'media' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">Upload &amp; Auto-WebP</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <CustomSelect
                        value={uploadPreset}
                        onChange={setUploadPreset}
                        className="min-w-[175px]"
                        options={[
                          { value: 'product', label: 'Crop 4:5 (1000×1250)' },
                          { value: 'square', label: 'Crop 1:1 (800×800)' },
                          { value: 'original', label: 'Max 1600px (No Crop)' },
                        ]}
                      />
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
                      <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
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
                            <img src={m.url} alt="" className="h-full w-full object-cover" />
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
                          <img src={img.url} alt="" className="h-full w-full object-cover" />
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
                            className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/80 p-1 text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-1 p-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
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
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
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

            {/* TAB 3: VARIANTS & MATRIX GENERATOR */}
            {studioTab === 'variants' && (
              <div className="space-y-4">
                {/* Matrix Generator */}
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
                  <div className="flex items-center gap-2 font-bold text-indigo-950">
                    <Wand2 className="h-4 w-4 text-indigo-600" />
                    Auto-Generate Variant Matrix (Color × Size)
                  </div>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-4">
                    <input
                      type="text"
                      value={matrixColors}
                      onChange={(e) => setMatrixColors(e.target.value)}
                      placeholder="Colors: Red, Black"
                      className="min-h-[38px] rounded-xl border border-indigo-200 bg-white px-3 py-1.5 outline-none"
                    />
                    <input
                      type="text"
                      value={matrixSizes}
                      onChange={(e) => setMatrixSizes(e.target.value)}
                      placeholder="Sizes: S, M, L, XL"
                      className="min-h-[38px] rounded-xl border border-indigo-200 bg-white px-3 py-1.5 outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      value={matrixStock}
                      onChange={(e) => setMatrixStock(e.target.value)}
                      placeholder="Default Stock"
                      className="min-h-[38px] rounded-xl border border-indigo-200 bg-white px-3 py-1.5 outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      value={matrixPrice}
                      onChange={(e) => setMatrixPrice(e.target.value)}
                      placeholder="Price Override (৳)"
                      className="min-h-[38px] rounded-xl border border-indigo-200 bg-white px-3 py-1.5 outline-none"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={generateVariantMatrix}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 font-semibold text-white hover:bg-indigo-700"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Generate Combinations
                    </button>
                    <button
                      type="button"
                      onClick={addVariantRow}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Single Row
                    </button>
                  </div>
                </div>

                {/* Variant Rows */}
                {form.variants.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
                    No variants added yet. Use the matrix generator above or add a single variant row.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {form.variants.map((v, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={v.colorHex || '#1F171A'}
                              onChange={(e) => updateVariant(idx, 'colorHex', e.target.value)}
                              className="h-9 w-9 shrink-0 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                              title="Swatch color"
                            />
                            <input
                              placeholder="Color"
                              value={v.color}
                              onChange={(e) => updateVariant(idx, 'color', e.target.value)}
                              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                            />
                          </div>
                          <input
                            placeholder="Size"
                            value={v.size}
                            onChange={(e) => updateVariant(idx, 'size', e.target.value)}
                            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                          />
                          <input
                            placeholder="Material / Option"
                            value={v.material || ''}
                            onChange={(e) => updateVariant(idx, 'material', e.target.value)}
                            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                          />
                          <input
                            placeholder="SKU *"
                            required
                            value={v.sku}
                            onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono"
                          />
                          <input
                            type="number"
                            placeholder="Price (৳)"
                            min="0"
                            value={v.priceOverride ?? ''}
                            onChange={(e) => updateVariant(idx, 'priceOverride', e.target.value)}
                            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                          />
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              placeholder="Stock"
                              min="0"
                              value={v.stock}
                              onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  variants: prev.variants.filter((_, i) => i !== idx),
                                }))
                              }
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: SPECIFICATIONS & SHIPPING */}
            {studioTab === 'specs' && (
              <div className="space-y-5">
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
                      <div key={idx} className="grid grid-cols-12 gap-2">
                        <input
                          placeholder="Attribute (e.g. Fabric)"
                          value={spec.key}
                          onChange={(e) => updateSpec(idx, 'key', e.target.value)}
                          className="col-span-5 min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5"
                        />
                        <input
                          placeholder="Value (e.g. 100% Muslin)"
                          value={spec.value}
                          onChange={(e) => updateSpec(idx, 'value', e.target.value)}
                          className="col-span-6 min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              specifications: prev.specifications.filter((_, i) => i !== idx),
                            }))
                          }
                          className="col-span-1 flex items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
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
            {studioTab === 'seo' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Google Search Preview
                  </p>
                  <p className="mt-1 text-sm font-semibold text-indigo-700">
                    {form.seo.metaTitle || form.title || 'Product Title Preview'}
                  </p>
                  <p className="text-[11px] text-emerald-700">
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
          <div className="flex items-center justify-between gap-2.5 border-t border-slate-200 px-4 py-3.5 sm:px-6">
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
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
