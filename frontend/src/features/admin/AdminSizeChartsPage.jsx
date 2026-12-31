import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ruler, Plus, Trash2, Edit3, X, Save, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axios';
import { useConfirm } from '../../components/common/ConfirmDialog';

const PRESETS = [
  {
    label: 'Ring Sizes',
    title: 'Ring Size Chart',
    unit: 'mm',
    columns: ['Size', 'Inner Diameter (mm)', 'Circumference (mm)'],
    rows: [
      ['6', '16.5', '51.9'],
      ['7', '17.3', '54.4'],
      ['8', '18.1', '57.0'],
      ['9', '18.9', '59.5'],
    ],
    note: 'Measure the inside diameter of an existing ring or wrap a strip of paper around your finger.',
  },
  {
    label: 'Bangle Sizes',
    title: 'Bangle Size Guide',
    unit: 'in',
    columns: ['Size', 'Inner Diameter (in)', 'Inner Diameter (cm)'],
    rows: [
      ['2.2', '2.125', '5.4'],
      ['2.4', '2.250', '5.7'],
      ['2.6', '2.375', '6.0'],
      ['2.8', '2.500', '6.4'],
    ],
    note: 'Tuck your thumb inside your palm and measure across the widest part of your hand.',
  },
  {
    label: 'Fashion / Apparel',
    title: 'Clothing Size Chart',
    unit: 'in',
    columns: ['Size', 'Chest', 'Waist', 'Length'],
    rows: [
      ['S', '36', '30', '42'],
      ['M', '38', '32', '43'],
      ['L', '40', '34', '44'],
      ['XL', '42', '36', '45'],
    ],
    note: 'All measurements are in inches and may vary by ±0.5 inch.',
  },
];

const EMPTY_FORM = {
  title: '',
  description: '',
  unit: 'in',
  columns: ['Size', 'Measurement'],
  rows: [['S', ''], ['M', ''], ['L', '']],
  note: '',
  imageUrl: '',
  isActive: true,
  applyToAll: false,
  categories: [],
};

export function AdminSizeChartsPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: charts = [], isLoading } = useQuery({
    queryKey: ['admin', 'size-charts'],
    queryFn: async () => {
      const { data } = await apiClient.get('/size-charts');
      return data.data?.charts || [];
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories-for-size-charts'],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/categories');
      return data.data?.categories || data.data || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingId) {
        const { data } = await apiClient.patch(`/size-charts/${editingId}`, payload);
        return data.data.chart;
      }
      const { data } = await apiClient.post('/size-charts', payload);
      return data.data.chart;
    },
    onSuccess: () => {
      toast.success(editingId ? 'Size chart updated!' : 'Size chart created!');
      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      queryClient.invalidateQueries({ queryKey: ['admin', 'size-charts'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to save size chart'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/size-charts/${id}`);
    },
    onSuccess: () => {
      toast.success('Size chart deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'size-charts'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to delete'),
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (chart) => {
    setEditingId(chart._id);
    setForm({
      title: chart.title || '',
      description: chart.description || '',
      unit: chart.unit || 'in',
      columns: chart.columns?.length ? chart.columns : ['Size', 'Measurement'],
      rows: chart.rows?.length ? chart.rows : [['', '']],
      note: chart.note || '',
      imageUrl: chart.imageUrl || '',
      isActive: chart.isActive !== false,
      applyToAll: Boolean(chart.applyToAll),
      categories: (chart.categories || []).map((c) => String(c._id || c)),
    });
    setModalOpen(true);
  };

  const applyPreset = (p) => {
    setForm((prev) => ({
      ...prev,
      title: p.title,
      unit: p.unit,
      columns: [...p.columns],
      rows: p.rows.map((r) => [...r]),
      note: p.note,
    }));
  };

  const addColumn = () => {
    setForm((prev) => ({
      ...prev,
      columns: [...prev.columns, `Col ${prev.columns.length + 1}`],
      rows: prev.rows.map((r) => [...r, '']),
    }));
  };

  const addRow = () => {
    setForm((prev) => ({
      ...prev,
      rows: [...prev.rows, prev.columns.map(() => '')],
    }));
  };

  const handleDelete = async (chart) => {
    const ok = await confirm({
      title: 'Delete Size Chart?',
      message: `Are you sure you want to delete "${chart.title}"?`,
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (ok) deleteMutation.mutate(chart._id);
  };

  const toggleCat = (catId) => {
    setForm((prev) => {
      const exists = prev.categories.includes(catId);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((id) => id !== catId)
          : [...prev.categories, catId],
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Ruler className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Size Chart Builder</h1>
            <p className="text-xs text-slate-500">
              Create reusable size guides for jewelry, rings, bangles, clothing &amp; footwear — shown as a popup on product pages.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Create Size Chart
        </button>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      ) : charts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ruler className="mx-auto mb-2 h-9 w-9 text-slate-300" />
          <p className="text-sm font-bold text-slate-800">No size charts yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create one from scratch or start with a Ring, Bangle, or Apparel preset.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {charts.map((c) => (
            <div key={c._id} className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{c.title}</h3>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                      {c.unit}
                    </span>
                    {c.applyToAll && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        All Products
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {c.rows?.length || 0} rows × {c.columns?.length || 0} columns
                    {!c.applyToAll && c.categories?.length
                      ? ` · Categories: ${c.categories.map((cat) => cat.name).join(', ')}`
                      : ''}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50 font-bold text-slate-600">
                    <tr>
                      {(c.columns || []).map((col, idx) => (
                        <th key={idx} className="whitespace-nowrap px-3 py-2">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(c.rows || []).slice(0, 4).map((r, rIdx) => (
                      <tr key={rIdx}>
                        {(c.columns || []).map((_col, cIdx) => (
                          <td key={cIdx} className="whitespace-nowrap px-3 py-1.5 text-slate-700">
                            {r[cIdx] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Size Chart' : 'Create Size Chart'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {!editingId && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-500">Quick Presets:</span>
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold text-slate-700">Title *</span>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Ring Size Guide"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Unit</span>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <option value="in">Inches (in)</option>
                    <option value="cm">Centimeters (cm)</option>
                    <option value="mm">Millimeters (mm)</option>
                    <option value="standard">Standard</option>
                  </select>
                </label>
              </div>

              {/* Editable Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Measurements Table</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={addColumn}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      + Column
                    </button>
                    <button
                      type="button"
                      onClick={addRow}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      + Row
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full">
                    <thead className="bg-slate-50">
                      <tr>
                        {form.columns.map((col, cIdx) => (
                          <th key={cIdx} className="min-w-[100px] p-1.5">
                            <input
                              type="text"
                              value={col}
                              onChange={(e) =>
                                setForm((p) => {
                                  const nextCols = [...p.columns];
                                  nextCols[cIdx] = e.target.value;
                                  return { ...p, columns: nextCols };
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold"
                            />
                          </th>
                        ))}
                        <th className="w-8" />
                      </tr>
                    </thead>
                    <tbody>
                      {form.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-t border-slate-100">
                          {form.columns.map((_c, cIdx) => (
                            <td key={cIdx} className="min-w-[100px] p-1.5">
                              <input
                                type="text"
                                value={row[cIdx] ?? ''}
                                onChange={(e) =>
                                  setForm((p) => {
                                    const nextRows = p.rows.map((rw) => [...rw]);
                                    nextRows[rIdx][cIdx] = e.target.value;
                                    return { ...p, rows: nextRows };
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                              />
                            </td>
                          ))}
                          <td className="p-1 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  rows: p.rows.filter((_, idx) => idx !== rIdx),
                                }))
                              }
                              className="text-rose-500 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">How-to-Measure Note</span>
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>

              <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.applyToAll}
                  onChange={(e) => setForm((p) => ({ ...p, applyToAll: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Apply this size chart to ALL products
              </label>

              {!form.applyToAll && categories.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-semibold text-slate-700">Assign to Categories</span>
                  <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                    {categories.map((cat) => {
                      const active = form.categories.includes(String(cat._id));
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() => toggleCat(String(cat._id))}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                            active
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {active && <CheckCircle2 className="mr-1 inline h-3 w-3" />}
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate(form)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saveMutation.isPending ? 'Saving...' : 'Save Size Chart'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
