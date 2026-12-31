import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Pencil,
  Trash2,
  Tags,
  Copy,
  Check,
  X,
  Filter,
  Eye,
  Link2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { attributeApi } from '../../api/attribute.api';
import { useConfirm } from '../../components/common/ConfirmDialog';

const slugifyLocal = (str = '') =>
  String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const EMPTY_FORM = {
  name: '',
  slug: '',
  isFilterable: true,
  showOnProduct: true,
  sortOrder: 0,
  isActive: true,
  terms: [],
};

export function AdminAttributesPage() {
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [newTermLabel, setNewTermLabel] = useState('');
  const [newTermHex, setNewTermHex] = useState('');
  const [copiedLink, setCopiedLink] = useState('');

  const { data: attributes = [], isLoading } = useQuery({
    queryKey: ['attributes', 'admin'],
    queryFn: attributeApi.getAdminAttributes,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['attributes'] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId
        ? attributeApi.updateAttribute(editingId, payload)
        : attributeApi.createAttribute(payload),
    onSuccess: () => {
      toast.success(editingId ? 'Attribute updated' : 'Attribute created');
      setEditingId(null);
      setForm(EMPTY_FORM);
      setNewTermLabel('');
      setNewTermHex('');
      refresh();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to save attribute');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: attributeApi.deleteAttribute,
    onSuccess: () => {
      toast.success('Attribute deleted');
      refresh();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to delete attribute');
    },
  });

  const addTerm = () => {
    const raw = newTermLabel.trim();
    if (!raw) return;
    // Allow comma-separated quick entry (e.g. "Gold, Silver, Diamond")
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const existingSlugs = new Set((form.terms || []).map((t) => t.slug));
    const added = [];
    for (const label of parts) {
      const slug = slugifyLocal(label) || label.toLowerCase();
      if (!existingSlugs.has(slug)) {
        existingSlugs.add(slug);
        added.push({ label, slug, colorHex: parts.length === 1 ? newTermHex : '' });
      }
    }
    if (added.length > 0) {
      setForm((prev) => ({ ...prev, terms: [...(prev.terms || []), ...added] }));
    }
    setNewTermLabel('');
    setNewTermHex('');
  };

  const removeTerm = (slug) => {
    setForm((prev) => ({
      ...prev,
      terms: (prev.terms || []).filter((t) => t.slug !== slug),
    }));
  };

  const handleEdit = (attr) => {
    setEditingId(attr._id);
    setForm({
      name: attr.name || '',
      slug: attr.slug || '',
      isFilterable: attr.isFilterable !== false,
      showOnProduct: attr.showOnProduct !== false,
      sortOrder: attr.sortOrder || 0,
      isActive: attr.isActive !== false,
      terms: Array.isArray(attr.terms) ? attr.terms : [],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (attr) => {
    const ok = await confirm({
      title: `Delete "${attr.name}"?`,
      message: 'This will remove this attribute and detach it from all products.',
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    deleteMutation.mutate(attr._id);
  };

  const copyFilterUrl = (attrSlug, termSlug) => {
    const path = `/shop?${attrSlug}=${termSlug}`;
    navigator.clipboard?.writeText(path).catch(() => {});
    setCopiedLink(path);
    toast.success(`Copied ${path}`);
    setTimeout(() => setCopiedLink(''), 1800);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Attribute name is required');
      return;
    }
    saveMutation.mutate({
      ...form,
      name: form.name.trim(),
      slug: form.slug.trim() || slugifyLocal(form.name),
    });
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
            Catalog · Filterable Taxonomy
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Product Attributes
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            Create global attributes like <strong>Material</strong> (Gold, Silver, Diamond) or{' '}
            <strong>Stone Type</strong>. Assign multiple attributes to any product and use clean
            filter URLs like <code className="rounded bg-canvas px-1.5 py-0.5 text-[11px]">/shop?material=gold</code>{' '}
            directly in menus.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-line bg-white p-5 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <Tags className="h-4 w-4 text-rose-brand" />
              {editingId ? 'Edit Attribute' : 'Add New Attribute'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:text-ink"
              >
                <X className="h-3 w-3" /> Cancel
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Attribute Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    name,
                    slug: editingId ? prev.slug : slugifyLocal(name),
                  }));
                }}
                placeholder="e.g. Material"
                className="h-10 w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-rose-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                URL Slug
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((prev) => ({ ...prev, slug: slugifyLocal(e.target.value) }))}
                placeholder="e.g. material"
                className="h-10 w-full rounded-xl border border-line bg-canvas px-3 font-mono text-xs text-ink outline-none focus:border-rose-brand"
              />
            </div>
          </div>

          {/* Terms / Values */}
          <div className="space-y-2 rounded-xl border border-line bg-canvas/60 p-3.5">
            <label className="block text-xs font-semibold text-ink">
              Values / Terms <span className="font-normal text-ink-muted">(comma-separated supported)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTermLabel}
                onChange={(e) => setNewTermLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTerm();
                  }
                }}
                placeholder="Gold, Silver, Diamond"
                className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-xs text-ink outline-none focus:border-rose-brand"
              />
              <input
                type="color"
                value={newTermHex || '#C25972'}
                onChange={(e) => setNewTermHex(e.target.value)}
                title="Optional swatch color"
                className="h-9 w-9 shrink-0 cursor-pointer rounded-lg border border-line bg-white p-0.5"
              />
              <button
                type="button"
                onClick={addTerm}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-ink px-3 text-xs font-semibold text-white transition hover:bg-rose-brand"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            {form.terms.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.terms.map((t) => (
                  <span
                    key={t.slug}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink"
                  >
                    {t.colorHex && (
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/10"
                        style={{ backgroundColor: t.colorHex }}
                      />
                    )}
                    <span>{t.label}</span>
                    <button
                      type="button"
                      onClick={() => removeTerm(t.slug)}
                      className="text-ink-muted hover:text-rose-brand"
                      aria-label={`Remove ${t.label}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-ink-muted">No terms added yet.</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-canvas/50 px-3 py-2 text-xs font-semibold text-ink">
              <span className="inline-flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 shrink-0 text-rose-brand" /> Shop Filter
              </span>
              <input
                type="checkbox"
                checked={form.isFilterable}
                onChange={(e) => setForm((p) => ({ ...p, isFilterable: e.target.checked }))}
                className="h-4 w-4 shrink-0 accent-rose-brand"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-canvas/50 px-3 py-2 text-xs font-semibold text-ink">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 shrink-0 text-rose-brand" /> Show on Product
              </span>
              <input
                type="checkbox"
                checked={form.showOnProduct}
                onChange={(e) => setForm((p) => ({ ...p, showOnProduct: e.target.checked }))}
                className="h-4 w-4 shrink-0 accent-rose-brand"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Sort Order</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) || 0 }))}
                className="h-9 w-full rounded-xl border border-line bg-canvas px-3 text-xs text-ink outline-none focus:border-rose-brand"
              />
            </div>
            <label className="flex h-9 cursor-pointer items-center justify-between rounded-xl border border-line bg-canvas/50 px-3 text-xs font-semibold text-ink">
              <span>Active</span>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="h-4 w-4 accent-rose-brand"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-xs font-bold uppercase tracking-wider text-white transition hover:bg-rose-brand disabled:opacity-50"
          >
            {saveMutation.isPending
              ? 'Saving...'
              : editingId
                ? 'Update Attribute'
                : 'Create Attribute'}
          </button>
        </form>

        {/* List */}
        <div className="space-y-3 lg:col-span-7">
          {isLoading ? (
            <div className="h-40 animate-pulse rounded-2xl bg-line/50" />
          ) : attributes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
              <Tags className="mx-auto mb-2 h-8 w-8 text-ink-muted/60" />
              <p className="text-sm font-semibold text-ink">No global attributes yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                Create <strong>Material</strong> with values Gold, Silver, Diamond to get started.
              </p>
            </div>
          ) : (
            attributes.map((attr) => (
              <div
                key={attr._id}
                className="space-y-3 rounded-2xl border border-line bg-white p-4 transition hover:border-rose-brand/40"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-ink">{attr.name}</h3>
                      <code className="rounded bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                        ?{attr.slug}=...
                      </code>
                      {attr.isFilterable && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          Filterable
                        </span>
                      )}
                      {!attr.isActive && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          Inactive
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEdit(attr)}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-lg border border-line px-2.5 text-xs font-semibold text-ink transition hover:border-rose-brand hover:text-rose-brand"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(attr)}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-line text-ink-muted transition hover:border-rose-600 hover:text-rose-600"
                      title="Delete attribute"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {Array.isArray(attr.terms) && attr.terms.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {attr.terms.map((t) => {
                      const path = `/shop?${attr.slug}=${t.slug}`;
                      const isCopied = copiedLink === path;
                      return (
                        <button
                          key={t.slug}
                          type="button"
                          onClick={() => copyFilterUrl(attr.slug, t.slug)}
                          title={`Click to copy menu link: ${path}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-rose-brand hover:bg-rose-tint"
                        >
                          {t.colorHex && (
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-black/10"
                              style={{ backgroundColor: t.colorHex }}
                            />
                          )}
                          <span>{t.label}</span>
                          {isCopied ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Link2 className="h-3 w-3 text-ink-muted" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
