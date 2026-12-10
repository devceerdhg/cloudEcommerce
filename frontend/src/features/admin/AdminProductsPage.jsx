import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Upload,
  Star,
  Copy,
  ExternalLink,
  Download,
  CloudDownload,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  Square,
  Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { formatPrice } from '../../utils/formatPrice';
import { CustomSelect } from '../../components/common/FormControls';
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

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Draft' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
  { value: 'featured', label: 'Featured' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'stock_asc', label: 'Stock: Low to High' },
  { value: 'stock_desc', label: 'Stock: High to Low' },
  { value: 'top_selling', label: 'Best Selling' },
];

export function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: prodData, isLoading } = useQuery({
    queryKey: ['admin', 'products', search, stockFilter, categoryFilter, sortBy, page, perPage],
    queryFn: () =>
      adminApi.getProducts({
        q: search,
        status: stockFilter,
        category: categoryFilter,
        sort: sortBy,
        page,
        limit: perPage,
      }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => adminApi.getCategories(),
  });

  const products = prodData?.products || [];
  const stats = prodData?.stats || {
    totalCount: 0,
    activeCount: 0,
    draftCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    featuredCount: 0,
  };
  const pagination = prodData?.pagination || { page: 1, totalPages: 1, total: 0 };

  const invalidateProducts = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allOnPageSelected =
    products.length > 0 && products.every((p) => selectedIds.includes(p._id));

  const toggleSelectAllOnPage = () => {
    if (allOnPageSelected) {
      const pageSet = new Set(products.map((p) => p._id));
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...products.map((p) => p._id)]);
      setSelectedIds([...merged]);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    if (
      action === 'delete' &&
      !window.confirm(`Delete ${selectedIds.length} selected product(s)? This cannot be undone.`)
    ) {
      return;
    }
    if (action === 'set_category' && !bulkCategoryId) {
      toast.error('Choose a target category first');
      return;
    }

    setBulkBusy(true);
    try {
      await adminApi.bulkProducts({
        ids: selectedIds,
        action,
        categoryId: bulkCategoryId || undefined,
      });
      toast.success('Bulk action applied');
      setSelectedIds([]);
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk action failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleQuickToggle = async (product, field) => {
    try {
      await adminApi.updateProduct(product._id, {
        [field]: !product[field],
      });
      toast.success(
        field === 'isActive'
          ? !product.isActive
            ? 'Product published'
            : 'Moved to draft'
          : !product.isFeatured
            ? 'Marked as featured'
            : 'Removed from featured'
      );
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleDuplicate = async (product) => {
    try {
      await adminApi.duplicateProduct(product._id);
      toast.success(`Duplicated "${product.title}" as draft`);
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to duplicate product');
    }
  };

  const handleExportCsv = () => {
    if (products.length === 0) {
      toast.error('No products on this page to export');
      return;
    }
    const headers = ['Title', 'SKU', 'Category', 'BasePrice', 'DiscountPrice', 'Stock', 'Status', 'Featured'];
    const rows = products.map((p) => [
      `"${String(p.title || '').replace(/"/g, '""')}"`,
      `"${p.sku || ''}"`,
      `"${p.category?.name || ''}"`,
      p.basePrice ?? 0,
      p.discountPrice ?? '',
      p.totalStock ?? 0,
      p.isActive ? 'ACTIVE' : 'DRAFT',
      p.isFeatured ? 'YES' : 'NO',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `products-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Exported current view to CSV');
  };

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
      const uploaded = await adminApi.uploadImages(files, { preset: 'product', quality: 78 });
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
      toast.success('Images optimized to WebP & attached');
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

  const setPrimaryImage = (targetIdx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, idx) => ({ ...img, isPrimary: idx === targetIdx })),
    }));
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          size: '',
          color: '',
          colorHex: '#1F171A',
          sku: `${prev.sku || 'SKU'}-V${prev.variants.length + 1}`,
          priceOverride: null,
          stock: 10,
        },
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
    if (!form.category) {
      toast.error('Please select a category');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        brand: form.brand || 'Generic',
        category: form.category,
        sku: form.sku,
        basePrice: Number(form.basePrice),
        discountPrice:
          form.discountPrice === '' || form.discountPrice === null
            ? null
            : Number(form.discountPrice),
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
      invalidateProducts();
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
      setSelectedIds((prev) => prev.filter((id) => id !== product._id));
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const renderPaginationBar = () => {
    const startItem = pagination.total === 0 ? 0 : (pagination.page - 1) * perPage + 1;
    const endItem = Math.min(pagination.total, pagination.page * perPage);

    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 font-medium text-slate-600">
            <span>Per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setPage(1);
              }}
              className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
            >
              {[15, 25, 50, 100, 200].map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </label>
          <span className="text-slate-500">
            Showing <strong className="text-slate-800">{startItem}–{endItem}</strong> of{' '}
            <strong className="text-slate-800">{pagination.total}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="px-1.5 font-semibold text-slate-700">
            {pagination.page} / {Math.max(1, pagination.totalPages)}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Products Catalog
          </h1>
          <p className="text-xs text-slate-500">
            {pagination.total} matching product(s) · Bulk actions, quick toggles, variants &amp; WebP media
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <Link
            to="/admin/wp-sync"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <CloudDownload className="h-3.5 w-3.5 text-indigo-600" /> WP Sync
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" /> Add Product
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setStockFilter('');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-slate-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Catalog
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.totalCount}</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setStockFilter('active');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-emerald-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Active Live
          </p>
          <p className="mt-1 text-xl font-bold text-emerald-600">{stats.activeCount}</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setStockFilter('low_stock');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-amber-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Low / Out Stock
          </p>
          <p className="mt-1 text-xl font-bold text-amber-600">
            {stats.lowStockCount} / {stats.outOfStockCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => {
            setStockFilter('featured');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-indigo-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Featured
          </p>
          <p className="mt-1 text-xl font-bold text-indigo-600">{stats.featuredCount}</p>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => {
                setStockFilter(tab.value);
                setPage(1);
              }}
              className={`min-h-[36px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                stockFilter === tab.value
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, SKU, brand..."
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:bg-white"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
            <span>{selectedIds.length} product(s) selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="font-semibold text-indigo-600 underline"
            >
              Clear
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkAction('activate')}
              className="min-h-[36px] rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm hover:bg-emerald-50"
            >
              Publish
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkAction('deactivate')}
              className="min-h-[36px] rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-100"
            >
              Draft
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkAction('feature')}
              className="min-h-[36px] rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm hover:bg-indigo-100"
            >
              Feature
            </button>
            <div className="flex items-center gap-1.5">
              <select
                value={bulkCategoryId}
                onChange={(e) => setBulkCategoryId(e.target.value)}
                className="min-h-[36px] rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs"
              >
                <option value="">Move category...</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={bulkBusy || !bulkCategoryId}
                onClick={() => handleBulkAction('set_category')}
                className="min-h-[36px] rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                Move
              </button>
            </div>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkAction('delete')}
              className="min-h-[36px] rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Top Pagination & Per Page Bar */}
      {renderPaginationBar()}

      {/* Mobile Cards View (md:hidden) */}
      <div className="space-y-3 md:hidden">
        {products.length > 0 && (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
            <button
              type="button"
              onClick={toggleSelectAllOnPage}
              className="inline-flex items-center gap-2 font-semibold text-slate-700"
            >
              {allOnPageSelected ? (
                <CheckSquare className="h-4 w-4 text-indigo-600" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" />
              )}
              Select All on Page ({products.length})
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <Package className="mx-auto mb-2 h-7 w-7 text-slate-300" />
            <p className="text-xs text-slate-500">No products match the current filters.</p>
          </div>
        ) : (
          products.map((prod) => {
            const isSelected = selectedIds.includes(prod._id);
            return (
              <div
                key={prod._id}
                className={`rounded-2xl border bg-white p-4 transition ${
                  isSelected ? 'border-indigo-400 ring-1 ring-indigo-200' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleSelect(prod._id)}
                    className="mt-1 shrink-0"
                    aria-label={`Select ${prod.title}`}
                  >
                    {isSelected ? (
                      <CheckSquare className="h-5 w-5 text-indigo-600" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-300" />
                    )}
                  </button>

                  <img
                    src={prod.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-slate-900">
                      {prod.title}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {prod.sku} · {prod.category?.name || 'Uncategorized'}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {formatPrice(prod.discountPrice ?? prod.basePrice)}
                      </span>
                      {prod.discountPrice && (
                        <span className="text-xs text-slate-400 line-through">
                          {formatPrice(prod.basePrice)}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          prod.totalStock <= 0
                            ? 'bg-rose-100 text-rose-700'
                            : prod.totalStock <= 8
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {prod.totalStock} in stock
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Toggles & Actions */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickToggle(prod, 'isActive')}
                      className={`min-h-[38px] rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                        prod.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {prod.isActive ? 'Active' : 'Draft'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickToggle(prod, 'isFeatured')}
                      className={`inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                        prod.isFeatured
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${prod.isFeatured ? 'fill-amber-500 text-amber-500' : ''}`}
                      />
                      Featured
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/product/${prod.slug}`}
                      target="_blank"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                      title="View on storefront"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(prod)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                      title="Duplicate product"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(prod)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700"
                      title="Edit product"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(prod)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 text-rose-600"
                      title="Delete product"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table View (hidden md:block) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <button
                    type="button"
                    onClick={toggleSelectAllOnPage}
                    aria-label="Select all products on page"
                  >
                    {allOnPageSelected ? (
                      <CheckSquare className="h-4 w-4 text-indigo-600" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                </th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Inventory</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((prod) => {
                  const isSelected = selectedIds.includes(prod._id);
                  return (
                    <tr
                      key={prod._id}
                      className={isSelected ? 'bg-indigo-50/40' : 'hover:bg-slate-50/70'}
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSelect(prod._id)}
                          aria-label={`Select ${prod.title}`}
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-indigo-600" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-300" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={prod.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                          />
                          <div className="min-w-0">
                            <p className="max-w-[230px] truncate font-semibold text-slate-900">
                              {prod.title}
                            </p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {prod.sku} · {prod.soldCount || 0} sold
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{prod.category?.name || '—'}</td>
                      <td className="px-4 py-3 tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {formatPrice(prod.discountPrice ?? prod.basePrice)}
                        </span>
                        {prod.discountPrice && (
                          <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                            {formatPrice(prod.basePrice)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <span
                          className={`font-semibold ${
                            prod.totalStock <= 0
                              ? 'text-rose-600'
                              : prod.totalStock <= 8
                                ? 'text-amber-700'
                                : 'text-slate-700'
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
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleQuickToggle(prod, 'isActive')}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase transition ${
                              prod.isActive
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {prod.isActive ? 'Active' : 'Draft'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickToggle(prod, 'isFeatured')}
                            title={prod.isFeatured ? 'Unfeature' : 'Mark Featured'}
                            className="rounded-md p-1 hover:bg-amber-50"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                prod.isFeatured
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/product/${prod.slug}`}
                            target="_blank"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                            title="View live product"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(prod)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Duplicate as draft"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(prod)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Edit product"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(prod)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Pagination & Per Page Bar */}
      {renderPaginationBar()}

      {/* Product Studio Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="animate-backdrop-in fixed inset-0 bg-slate-900/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="animate-drawer-right relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
              <h2 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Product' : 'New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs sm:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-medium text-slate-700">Title</label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">Category</label>
                    <CustomSelect
                      value={form.category}
                      placeholder="Select category"
                      onChange={(category) => setForm({ ...form, category })}
                      options={[
                        { value: '', label: 'Select category' },
                        ...categories.map((c) => ({ value: c._id, label: c.name })),
                      ]}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">Brand</label>
                    <input
                      type="text"
                      value={form.brand}
                      onChange={(e) => setForm({ ...form, brand: e.target.value })}
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">SKU</label>
                    <input
                      type="text"
                      required
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 font-mono outline-none focus:border-slate-500"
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
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 outline-none disabled:bg-slate-50"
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
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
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
                      className="min-h-[42px] w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-slate-500"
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      Product Media (Auto-WebP)
                    </span>
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100">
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
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste image URL (https://...)"
                      className="min-h-[40px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 outline-none"
                    />
                    <button
                      type="button"
                      onClick={addImageUrl}
                      className="min-h-[40px] rounded-lg border border-slate-200 px-3.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Add URL
                    </button>
                  </div>

                  {form.images.length > 0 && (
                    <div className="flex flex-wrap gap-2.5">
                      {form.images.map((img, idx) => (
                        <div
                          key={idx}
                          className={`group relative h-20 w-20 overflow-hidden rounded-xl border-2 ${
                            img.isPrimary ? 'border-indigo-500' : 'border-slate-200'
                          }`}
                        >
                          <img
                            src={img.url}
                            alt=""
                            onClick={() => setPrimaryImage(idx)}
                            className="h-full w-full cursor-pointer object-cover"
                            title="Click to set as primary image"
                          />
                          {img.isPrimary && (
                            <span className="absolute bottom-0.5 left-0.5 rounded bg-indigo-600 px-1 text-[9px] font-bold text-white">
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
                            className="absolute right-0.5 top-0.5 rounded bg-slate-900/80 p-1 text-white"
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
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" /> Add Variant
                    </button>
                  </div>

                  {form.variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 sm:grid-cols-5"
                    >
                      <input
                        placeholder="Color"
                        value={v.color}
                        onChange={(e) => updateVariant(idx, 'color', e.target.value)}
                        className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                      />
                      <input
                        placeholder="Size"
                        value={v.size}
                        onChange={(e) => updateVariant(idx, 'size', e.target.value)}
                        className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                      />
                      <input
                        placeholder="SKU"
                        required
                        value={v.sku}
                        onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                        className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        min="0"
                        value={v.stock}
                        onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                        className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            variants: prev.variants.filter((_, i) => i !== idx),
                          }))
                        }
                        className="col-span-2 min-h-[38px] rounded-lg border border-slate-200 bg-white font-semibold text-rose-600 hover:bg-rose-50 sm:col-span-1"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {/* Visibility Toggles */}
                <div className="flex flex-wrap gap-6">
                  <label className="flex min-h-[40px] cursor-pointer items-center gap-2 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                    />
                    Active (Visible in store)
                  </label>
                  <label className="flex min-h-[40px] cursor-pointer items-center gap-2 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                    />
                    Featured on Homepage
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-200 px-5 py-4 sm:px-6">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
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
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
