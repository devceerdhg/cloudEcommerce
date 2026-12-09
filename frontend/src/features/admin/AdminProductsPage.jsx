import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Pencil, Trash2, X, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';

const EMPTY_FORM = {
  title: '',
  brand: '',
  category: '',
  sku: '',
  basePrice: '',
  discountPrice: '',
  totalStock: '',
  description: '',
  isFeatured: false,
  isActive: true,
  images: [],
  variants: [],
};

export function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: prodData, isLoading } = useQuery({
    queryKey: ['admin', 'products', search, stockFilter, page],
    queryFn: () => adminApi.getProducts({ q: search, status: stockFilter, page, limit: 15 }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => adminApi.getCategories(),
  });

  const products = prodData?.products || [];
  const pagination = prodData?.pagination || { page: 1, totalPages: 1, total: 0 };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category: categories[0]?._id || '' });
    setDrawerOpen(true);
  };

  const openEdit = (product) => {
    setEditingId(product._id);
    setForm({
      title: product.title || '',
      brand: product.brand || '',
      category: product.category?._id || product.category || '',
      sku: product.sku || '',
      basePrice: product.basePrice ?? '',
      discountPrice: product.discountPrice ?? '',
      totalStock: product.totalStock ?? 0,
      description: product.description || '',
      isFeatured: Boolean(product.isFeatured),
      isActive: product.isActive !== false,
      images: product.images || [],
      variants: product.variants || [],
    });
    setDrawerOpen(true);
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = await adminApi.uploadImages(files);
      setForm((prev) => ({
        ...prev,
        images: [
          ...prev.images,
          ...uploaded.map((u, idx) => ({
            ...u,
            isPrimary: prev.images.length === 0 && idx === 0,
          })),
        ],
      }));
      toast.success('Images uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploading(false);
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

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { size: '', color: '', colorHex: '#1F171A', sku: `${prev.sku || 'SKU'}-V${prev.variants.length + 1}`, priceOverride: null, stock: 10 },
      ],
    }));
  };

  const updateVariant = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.variants];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, variants: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        brand: form.brand || 'Generic',
        category: form.category,
        sku: form.sku,
        basePrice: Number(form.basePrice),
        discountPrice: form.discountPrice === '' || form.discountPrice === null ? null : Number(form.discountPrice),
        totalStock: Number(form.totalStock || 0),
        description: form.description,
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        images: form.images,
        variants: form.variants.map((v) => ({
          size: v.size || '',
          color: v.color || '',
          colorHex: v.colorHex || '',
          sku: v.sku,
          priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
          stock: Number(v.stock || 0),
        })),
      };

      if (editingId) {
        await adminApi.updateProduct(editingId, payload);
        toast.success('Product updated');
      } else {
        await adminApi.createProduct(payload);
        toast.success('Product created');
      }
      setDrawerOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.title}"?`)) return;
    try {
      await adminApi.deleteProduct(product._id);
      toast.success('Product deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Products</h1>
          <p className="text-xs text-slate-500">
            {pagination.total} products in catalog · Manage pricing, variants &amp; stock
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" /> Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1">
          {[
            { value: '', label: 'All' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Draft' },
            { value: 'low_stock', label: 'Low Stock' },
          ].map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => {
                setStockFilter(tab.value);
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                stockFilter === tab.value
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, SKU, brand..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-slate-400 focus:bg-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Inventory</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-md border border-slate-200 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="max-w-[240px] truncate font-medium text-slate-900">
                            {prod.title}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">{prod.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{prod.category?.name || '—'}</td>
                    <td className="px-5 py-3 tabular-nums">
                      <span className="font-semibold text-slate-900">
                        {formatPrice(prod.discountPrice ?? prod.basePrice)}
                      </span>
                      {prod.discountPrice && (
                        <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                          {formatPrice(prod.basePrice)}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 tabular-nums">
                      <span
                        className={`font-medium ${
                          prod.totalStock <= 8 ? 'text-amber-700' : 'text-slate-700'
                        }`}
                      >
                        {prod.totalStock} units
                      </span>
                      {prod.variants?.length > 0 && (
                        <span className="ml-1 text-[11px] text-slate-400">
                          ({prod.variants.length} var)
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={prod.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(prod)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(prod)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Studio Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="animate-backdrop-in fixed inset-0 bg-slate-900/40" onClick={() => setDrawerOpen(false)} />
          <aside className="animate-drawer-right relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Product' : 'New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-medium text-slate-700">Title</label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">Category</label>
                    <select
                      required
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
                    >
                      <option value="">Select category</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">Brand</label>
                    <input
                      type="text"
                      value={form.brand}
                      onChange={(e) => setForm({ ...form, brand: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">SKU</label>
                    <input
                      type="text"
                      required
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">
                      Base Stock {form.variants.length > 0 && '(Auto-summed from variants)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={form.variants.length > 0}
                      value={form.totalStock}
                      onChange={(e) => setForm({ ...form, totalStock: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none disabled:bg-slate-50"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">Base Price (৳)</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={form.basePrice}
                      onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">
                      Discount Price (৳, Optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.discountPrice}
                      onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-medium text-slate-700">Description</label>
                    <textarea
                      rows={3}
                      required
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
                    />
                  </div>
                </div>

                {/* Images */}
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">Product Media</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? 'Uploading...' : 'Upload Files'}
                      <input type="file" multiple accept="image/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste image URL (https://...)"
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 outline-none"
                    />
                    <button
                      type="button"
                      onClick={addImageUrl}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Add URL
                    </button>
                  </div>

                  {form.images.length > 0 && (
                    <div className="flex flex-wrap gap-2.5">
                      {form.images.map((img, idx) => (
                        <div key={idx} className="group relative h-16 w-16 overflow-hidden rounded-lg border border-slate-200">
                          <img src={img.url} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                images: prev.images.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute right-0.5 top-0.5 rounded bg-slate-900/70 p-0.5 text-white opacity-0 transition group-hover:opacity-100"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Variants Builder */}
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">Variants (Size / Color)</span>
                    <button
                      type="button"
                      onClick={addVariantRow}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" /> Add Variant
                    </button>
                  </div>

                  {form.variants.map((v, idx) => (
                    <div key={idx} className="grid grid-cols-5 gap-2 rounded-lg bg-slate-50 p-2">
                      <input
                        placeholder="Color"
                        value={v.color}
                        onChange={(e) => updateVariant(idx, 'color', e.target.value)}
                        className="rounded border border-slate-200 bg-white px-2 py-1"
                      />
                      <input
                        placeholder="Size"
                        value={v.size}
                        onChange={(e) => updateVariant(idx, 'size', e.target.value)}
                        className="rounded border border-slate-200 bg-white px-2 py-1"
                      />
                      <input
                        placeholder="SKU"
                        required
                        value={v.sku}
                        onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                        className="rounded border border-slate-200 bg-white px-2 py-1 font-mono"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        min="0"
                        value={v.stock}
                        onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                        className="rounded border border-slate-200 bg-white px-2 py-1"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.filter((_, i) => i !== idx),
                          }))
                        }
                        className="rounded border border-slate-200 bg-white text-rose-600 hover:bg-rose-50"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {/* Visibility Toggles */}
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    Active (Visible in store)
                  </label>
                  <label className="flex items-center gap-2 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    Featured on Homepage
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-200 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
