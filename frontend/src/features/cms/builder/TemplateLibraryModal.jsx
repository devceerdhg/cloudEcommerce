import { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  LayoutTemplate,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { normalizeBuilderData } from './builderSchema';

const TABS = [
  { id: 'PAGE_TEMPLATE', label: 'Page Templates' },
  { id: 'SECTION_BLOCK', label: 'Section Blocks' },
  { id: 'SAVED', label: 'My Saved' },
];

export function TemplateLibraryModal({
  open,
  onClose,
  pageId,
  pageTitle = 'Untitled',
  layoutMode = 'DEFAULT',
  builderData,
  onApplied,
  onImportJson,
}) {
  const queryClient = useQueryClient();
  const fileRef = useRef(null);
  const [tab, setTab] = useState('PAGE_TEMPLATE');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] = useState('Custom');
  const [tplType, setTplType] = useState('PAGE_TEMPLATE');
  const [savingTpl, setSavingTpl] = useState(false);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['cms', 'admin', 'templates'],
    queryFn: () => adminApi.getAdminCmsTemplates(),
    enabled: open,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (tab === 'SAVED' && t.isSystemPreset) return false;
      if (tab !== 'SAVED' && t.type !== tab) return false;
      if (!q) return true;
      return (
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.category || '').toLowerCase().includes(q) ||
        String(t.description || '').toLowerCase().includes(q)
      );
    });
  }, [templates, tab, search]);

  if (!open) return null;

  const handleApply = async (tpl, mode) => {
    if (!pageId) return;
    setBusyId(`${tpl._id}_${mode}`);
    try {
      const updated = await adminApi.applyCmsTemplateToPage(pageId, {
        templateId: tpl._id,
        mode,
      });
      toast.success(
        mode === 'APPEND' ? `Added "${tpl.name}" sections` : `Applied "${tpl.name}"`
      );
      queryClient.invalidateQueries({ queryKey: ['cms'] });
      onApplied?.(updated);
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to apply template');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTemplate = async (tpl) => {
    setBusyId(`del_${tpl._id}`);
    try {
      await adminApi.deleteAdminCmsTemplate(tpl._id);
      toast.success('Template deleted');
      queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'templates'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete template');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveAsTemplate = async (e) => {
    e.preventDefault();
    const name = tplName.trim();
    if (!name) {
      toast.error('Template name is required');
      return;
    }
    setSavingTpl(true);
    try {
      await adminApi.createAdminCmsTemplate({
        name,
        category: tplCategory.trim() || 'Custom',
        type: tplType,
        layoutMode,
        builderData,
        description: `Saved from page "${pageTitle}"`,
      });
      toast.success('Saved to My Templates');
      setTplName('');
      setShowSaveForm(false);
      setTab('SAVED');
      queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'templates'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save template');
    } finally {
      setSavingTpl(false);
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(builderData, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(pageTitle || 'page').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.builder.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported builder JSON');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.sections)) {
        toast.error('Invalid builder JSON (missing sections array)');
        return;
      }
      onImportJson?.(normalizeBuilderData(parsed, layoutMode));
      toast.success('Imported layout JSON to canvas');
      onClose?.();
    } catch {
      toast.error('Could not parse JSON file');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="fixed inset-0 bg-slate-900/55 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF7F5] text-[#B76E79]">
              <LayoutTemplate className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Template Library</h2>
              <p className="text-[11px] text-slate-500">
                Insert starter pages, reusable section blocks, or import/export JSON.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" /> Import JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => setShowSaveForm((s) => !s)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1F171A] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#B76E79]"
            >
              <Plus className="h-3.5 w-3.5" /> Save Current
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Save Current as Template Form */}
        {showSaveForm && (
          <form
            onSubmit={handleSaveAsTemplate}
            className="grid gap-2 border-b border-slate-200 bg-[#FAF7F5] px-5 py-3 text-xs sm:grid-cols-4"
          >
            <input
              required
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              placeholder="Template name (e.g. Eid Promo)"
              className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 sm:col-span-2"
            />
            <input
              value={tplCategory}
              onChange={(e) => setTplCategory(e.target.value)}
              placeholder="Category"
              className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5"
            />
            <div className="flex gap-1.5">
              <select
                value={tplType}
                onChange={(e) => setTplType(e.target.value)}
                className="min-h-[34px] flex-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px]"
              >
                <option value="PAGE_TEMPLATE">Full Page</option>
                <option value="SECTION_BLOCK">Section Block</option>
              </select>
              <button
                type="submit"
                disabled={savingTpl}
                className="rounded-lg bg-[#B76E79] px-3 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {savingTpl ? '...' : 'Save'}
              </button>
            </div>
          </form>
        )}

        {/* Tabs & Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5">
          <div className="flex gap-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-[#1F171A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="min-h-[34px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs outline-none focus:border-[#B76E79] focus:bg-white"
            />
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Loading template library...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              {tab === 'SAVED'
                ? 'No saved templates yet. Click "Save Current" to store this page design.'
                : 'No templates matched your search.'}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((tpl) => {
                const secCount = tpl.builderData?.sections?.length || 0;
                return (
                  <div
                    key={tpl._id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-[#B76E79] hover:shadow-sm"
                  >
                    <div className="flex h-28 flex-col items-center justify-center bg-gradient-to-br from-[#FAF7F5] to-[#EFE6E8] p-4 text-center">
                      <LayoutTemplate className="h-6 w-6 text-[#B76E79]" />
                      <span className="mt-2 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-bold text-[#4A3F43]">
                        {tpl.category || 'General'} • {secCount} section{secCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-xs font-bold text-slate-900">{tpl.name}</h3>
                        {!tpl.isSystemPreset && (
                          <button
                            type="button"
                            disabled={busyId === `del_${tpl._id}`}
                            onClick={() => handleDeleteTemplate(tpl)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete saved template"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      {tpl.description && (
                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                          {tpl.description}
                        </p>
                      )}
                      <div className="mt-auto flex gap-1.5 pt-3">
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => handleApply(tpl, 'APPEND')}
                          className="flex-1 rounded-lg border border-slate-200 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {busyId === `${tpl._id}_APPEND` ? '...' : 'Append'}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => handleApply(tpl, 'REPLACE')}
                          className="flex-1 rounded-lg bg-[#1F171A] py-1.5 text-[11px] font-semibold text-white hover:bg-[#B76E79] disabled:opacity-50"
                        >
                          {busyId === `${tpl._id}_REPLACE` ? '...' : 'Replace'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
