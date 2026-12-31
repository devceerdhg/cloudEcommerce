import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  ChevronRight,
  ChevronDown,
  Search,
  FolderTree,
  Upload,
  HardDrive,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CategoryTreePicker } from '../../components/common/CategoryTreePicker';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PaginationBar } from '../../components/common/PaginationBar';
import { HERO_BANNER_IMAGE } from '../../utils/defaultImages';
import {
  buildCategoryTree,
  getDescendantCategoryIds,
} from '../../utils/categoryTree';

const EMPTY_CAT = {
  name: '',
  slug: '',
  description: '',
  image: '',
  coverImage: '',
  coverPosition: '50% 50%',
  parentId: '',
  isActive: true,
};

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CAT);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);
  const [libraryPickerField, setLibraryPickerField] = useState(null);

  const [search, setSearch] = useState('');
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => adminApi.getCategories(),
  });

  const { data: mediaFiles = [] } = useQuery({
    queryKey: ['admin', 'media-files'],
    queryFn: () => adminApi.getMediaFiles(),
    enabled: modalOpen && Boolean(libraryPickerField),
  });

  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  const excludedParentIds = useMemo(
    () => (editingId ? getDescendantCategoryIds(categories, editingId) : new Set()),
    [categories, editingId]
  );

  const openCreate = (presetParentId = '') => {
    setEditingId(null);
    setLibraryPickerField(null);
    setForm({ ...EMPTY_CAT, parentId: presetParentId ? String(presetParentId) : '' });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat._id);
    setLibraryPickerField(null);
    setForm({
      name: cat.name,
      slug: cat.slug || '',
      description: cat.description || '',
      image: cat.image || '',
      coverImage: cat.coverImage || '',
      coverPosition: cat.coverPosition || '50% 50%',
      parentId: cat.parentId?._id || cat.parentId || '',
      isActive: cat.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (field, preset, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const uploaded = await adminApi.uploadImages([file], { preset, quality: 78 });
      if (uploaded?.[0]?.url) {
        setForm((prev) => ({ ...prev, [field]: uploaded[0].url }));
        toast.success(
          field === 'coverImage'
            ? 'Cover photo optimized to WebP'
            : 'Category image optimized to WebP'
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        ...(form.slug?.trim() ? { slug: form.slug.trim() } : {}),
        description: form.description,
        image: form.image,
        coverImage: form.coverImage,
        coverPosition: form.coverPosition || '50% 50%',
        parentId: form.parentId || null,
        isActive: form.isActive,
      };
      if (editingId) {
        await adminApi.updateCategory(editingId, payload);
        toast.success('Category updated');
      } else {
        await adminApi.createCategory(payload);
        toast.success('Category created');
      }
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    const ok = await confirm({
      title: 'Delete Category?',
      message: `Are you sure you want to delete category "${cat.name}"?`,
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.deleteCategory(cat._id);
      toast.success('Category deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete category');
    }
  };

  const toggleCollapse = (id) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () =>
    setCollapsedIds(
      new Set(categories.filter((c) => categories.some((x) => String(x.parentId?._id || x.parentId) === String(c._id))).map((c) => String(c._id)))
    );

  const normalizedQuery = search.trim().toLowerCase();

  const visibleRows = useMemo(() => {
    const rows = [];
    const matchesBranch = (node) => {
      if (!normalizedQuery) return true;
      if ((node.name || '').toLowerCase().includes(normalizedQuery)) return true;
      return (node.children || []).some(matchesBranch);
    };

    const walk = (nodes, depth = 0) => {
      nodes.forEach((node) => {
        if (!matchesBranch(node)) return;
        const hasChildren = (node.children || []).length > 0;
        const isCollapsed = !normalizedQuery && collapsedIds.has(String(node._id));
        rows.push({ ...node, depth, hasChildren, isCollapsed });
        if (hasChildren && !isCollapsed) {
          walk(node.children, depth + 1);
        }
      });
    };
    walk(tree, 0);
    return rows;
  }, [tree, normalizedQuery, collapsedIds]);

  const totalPages = Math.max(1, Math.ceil(visibleRows.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const pagedRows = visibleRows.slice((curPage - 1) * pageSize, curPage * pageSize);

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Categories Tree
          </h1>
          <p className="text-xs text-slate-500">
            WordPress-style hierarchical taxonomy · {categories.length} total categories
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreate('')}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
        >
          <Plus className="h-3.5 w-3.5" /> Add Root Category
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search category tree..."
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="min-h-[36px] rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="min-h-[36px] rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Mobile Tree Cards (md:hidden) */}
      <div className="space-y-2.5 md:hidden">
        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Loading category tree...
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            No categories found.
          </div>
        ) : (
          pagedRows.map((cat) => (
            <div
              key={cat._id}
              style={{ marginLeft: `${Math.min(cat.depth, 3) * 14}px` }}
              className="rounded-2xl border border-slate-200 bg-white p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  {cat.hasChildren && (
                    <button
                      type="button"
                      onClick={() => toggleCollapse(String(cat._id))}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
                    >
                      {cat.isCollapsed ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  )}
                  <img loading="lazy" decoding="async"
                    src={cat.image || HERO_BANNER_IMAGE}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {cat.depth > 0 ? '└ ' : ''}
                      {cat.name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-400">
                      /{cat.slug} · {cat.productCount} products
                    </p>
                  </div>
                </div>
                <StatusBadge status={cat.isActive ? 'ACTIVE' : 'INACTIVE'} />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => openCreate(cat._id)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-indigo-600"
                >
                  <Plus className="h-3 w-3" /> Subcategory
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Tree Table (hidden md:block) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3">Category Hierarchy</th>
              <th className="px-5 py-3">Slug</th>
              <th className="px-5 py-3">Products</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                  Loading category tree...
                </td>
              </tr>
            ) : visibleRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                  No categories found.
                </td>
              </tr>
            ) : (
              pagedRows.map((cat) => (
                <tr key={cat._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <div
                      style={{ paddingLeft: `${cat.depth * 24}px` }}
                      className="flex items-center gap-2.5"
                    >
                      {cat.hasChildren ? (
                        <button
                          type="button"
                          onClick={() => toggleCollapse(String(cat._id))}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          title={cat.isCollapsed ? 'Expand' : 'Collapse'}
                        >
                          {cat.isCollapsed ? (
                            <ChevronRight className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      ) : (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center text-slate-300">
                          {cat.depth > 0 ? '└' : <FolderTree className="h-3.5 w-3.5" />}
                        </span>
                      )}

                      <img loading="lazy" decoding="async"
                        src={cat.image || HERO_BANNER_IMAGE}
                        alt=""
                        className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                      <div>
                        <p className="font-semibold text-slate-900">
                          {cat.depth > 0 && (
                            <span className="mr-1 font-normal text-slate-400">
                              {'— '.repeat(cat.depth)}
                            </span>
                          )}
                          {cat.name}
                        </p>
                        {cat.parentId?.name && (
                          <p className="text-[11px] text-slate-400">
                            Parent: {cat.parentId.name}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 font-mono text-[11px] text-slate-500">
                    /{cat.slug}
                  </td>
                  <td className="px-5 py-3 font-semibold text-slate-700 tabular-nums">
                    {cat.productCount}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={cat.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openCreate(cat._id)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                        title="Add Subcategory"
                      >
                        <Plus className="h-3 w-3" /> Sub
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        title="Edit Category"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Category"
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

      <PaginationBar
        page={curPage}
        pageSize={pageSize}
        total={visibleRows.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[15, 25, 50, 100]}
      />

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-5">
          <div className="animate-modal-pop flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:max-h-[90dvh]">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Category' : 'New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden text-xs">
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Slug <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    value={form.slug || ''}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="auto-generated from name"
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px] outline-none focus:border-indigo-500"
                  />
                  <p className="mt-1 text-[10.5px] text-slate-400">
                    Leave blank to auto-generate. Duplicate slugs automatically append a number (e.g. -2, -3).
                  </p>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Parent Category (Tree)
                  </label>
                  <CategoryTreePicker
                    categories={categories}
                    value={form.parentId}
                    onChange={(parentId) => setForm({ ...form, parentId })}
                    multiple={false}
                    excludedIds={excludedParentIds}
                    allowNoneOption
                    noneLabel="None (Root Category)"
                    placeholder="None (Root Category)"
                  />
                </div>

                {/* Category Thumbnail Image */}
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">Category Thumbnail</span>
                    <div className="flex flex-wrap gap-1.5">
                      <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-600">
                        <Upload className="h-3 w-3" />
                        {uploadingField === 'image' ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload('image', 'square', e)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setLibraryPickerField(libraryPickerField === 'image' ? null : 'image')
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                      >
                        <HardDrive className="h-3 w-3" /> Gallery
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {form.image && (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <img loading="lazy" decoding="async" src={form.image} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, image: '' })}
                          className="absolute right-0.5 top-0.5 rounded bg-slate-900/75 p-0.5 text-white"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    )}
                    <input
                      value={form.image}
                      onChange={(e) => setForm({ ...form, image: e.target.value })}
                      placeholder="Paste thumbnail URL or upload..."
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Category Cover Photo + Interactive Focal Point Picker */}
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-slate-800">
                        Cover Banner Photo (Desktop &amp; Mobile)
                      </span>
                      <p className="text-[10px] text-slate-500">
                        Upload full image &amp; click anywhere on it to choose which area stays visible.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-600">
                        <Upload className="h-3 w-3" />
                        {uploadingField === 'coverImage' ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload('coverImage', 'original', e)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setLibraryPickerField(
                            libraryPickerField === 'coverImage' ? null : 'coverImage'
                          )
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                      >
                        <HardDrive className="h-3 w-3" /> Gallery
                      </button>
                    </div>
                  </div>

                  {form.coverImage && (() => {
                    const [fxRaw, fyRaw] = (form.coverPosition || '50% 50%').split(' ');
                    const fx = parseFloat(fxRaw) || 50;
                    const fy = parseFloat(fyRaw) || 50;

                    const updateFocalFromEvent = (e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = Math.min(100, Math.max(0, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
                      const y = Math.min(100, Math.max(0, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
                      setForm((prev) => ({ ...prev, coverPosition: `${x}% ${y}%` }));
                    };

                    return (
                      <div className="space-y-3">
                        {/* Clickable Full Image Focal Picker */}
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-semibold text-slate-600">
                            <span>Click on image to set focal point ({fx}%, {fy}%)</span>
                            <div className="flex flex-wrap gap-1">
                              {[
                                { label: 'Top', val: '50% 15%' },
                                { label: 'Center', val: '50% 50%' },
                                { label: 'Bottom', val: '50% 85%' },
                              ].map((p) => (
                                <button
                                  key={p.label}
                                  type="button"
                                  onClick={() => setForm((prev) => ({ ...prev, coverPosition: p.val }))}
                                  className={`min-h-[30px] rounded px-2.5 py-1 text-[10px] font-semibold ${
                                    form.coverPosition === p.val
                                      ? 'bg-indigo-600 text-white'
                                      : 'bg-white text-slate-600 border border-slate-200'
                                  }`}
                                >
                                  {p.label}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setForm({ ...form, coverImage: '' })}
                                className="min-h-[30px] rounded bg-rose-50 px-2.5 py-1 text-[10px] font-semibold text-rose-600"
                              >
                                Remove
                              </button>
                            </div>
                          </div>

                          <div
                            onClick={updateFocalFromEvent}
                            className="relative max-h-48 w-full cursor-crosshair overflow-hidden rounded-xl border border-slate-300 bg-slate-900"
                          >
                            <img loading="lazy" decoding="async"
                              src={form.coverImage}
                              alt="Set focal point"
                              className="max-h-48 w-full object-contain opacity-90"
                              draggable={false}
                            />
                            <div
                              style={{ left: `${fx}%`, top: `${fy}%` }}
                              className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-rose-500 shadow-[0_0_0_3px_rgba(0,0,0,0.45)]"
                            />
                          </div>
                        </div>

                        {/* Live Desktop & Mobile Crop Previews */}
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <div className="space-y-1 sm:col-span-2">
                            <span className="text-[10px] font-semibold text-slate-500">
                              Desktop Preview
                            </span>
                            <div className="relative h-16 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                              <img loading="lazy" decoding="async"
                                src={form.coverImage}
                                alt=""
                                style={{ objectPosition: form.coverPosition || '50% 50%' }}
                                className="h-full w-full object-cover opacity-70"
                              />
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-serif text-xs font-semibold text-white">
                                {form.name || 'Category'}
                              </span>
                            </div>
                          </div>
                          <div className="col-span-1 space-y-1">
                            <span className="text-[10px] font-semibold text-slate-500">
                              Mobile Preview
                            </span>
                            <div className="relative h-16 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                              <img loading="lazy" decoding="async"
                                src={form.coverImage}
                                alt=""
                                style={{ objectPosition: form.coverPosition || '50% 50%' }}
                                className="h-full w-full object-cover opacity-70"
                              />
                              <span className="absolute left-2 top-1/2 -translate-y-1/2 truncate font-serif text-[11px] font-semibold text-white">
                                {form.name || 'Category'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <input
                    value={form.coverImage}
                    onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                    placeholder="Paste cover banner URL or upload..."
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Server Media Library Picker */}
                {libraryPickerField && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-bold text-indigo-950">
                        Select {libraryPickerField === 'coverImage' ? 'Cover Photo' : 'Thumbnail'} from Library
                      </span>
                      <button
                        type="button"
                        onClick={() => setLibraryPickerField(null)}
                        className="text-indigo-700 underline"
                      >
                        Close
                      </button>
                    </div>
                    {mediaFiles.length === 0 ? (
                      <p className="text-slate-500">No media files uploaded yet.</p>
                    ) : (
                      <div className="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                        {mediaFiles.map((m) => (
                          <button
                            key={m.filename}
                            type="button"
                            onClick={() => {
                              setForm((prev) => ({ ...prev, [libraryPickerField]: m.url }));
                              setLibraryPickerField(null);
                            }}
                            className="aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white hover:border-indigo-500"
                          >
                            <img loading="lazy" decoding="async" src={m.url} alt="" className="h-full w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Description</label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                  />
                </div>

                <label className="flex min-h-[36px] cursor-pointer items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  Active
                </label>
              </div>

              <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
