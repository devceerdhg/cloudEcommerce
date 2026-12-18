import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronRight,
  Columns2,
  ExternalLink,
  History,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Monitor,
  Plus,
  Redo2,
  Save,
  Search,
  Settings,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PageBuilderRenderer } from '../cms/builder/PageBuilderRenderer';
import { TemplateLibraryModal } from '../cms/builder/TemplateLibraryModal';
import { RevisionsDrawer } from '../cms/builder/RevisionsDrawer';
import { getWidgetIcon } from '../cms/builder/widgetIcons';
import { DynamicWidgetInspector } from '../cms/builder/DynamicWidgetInspector';

const INLINE_INSPECTED_TYPES = new Set([
  'HEADING',
  'RICH_TEXT',
  'IMAGE',
  'BUTTON',
  'SPACER',
  'ICON_BOX',
  'MARQUEE',
  'VIDEO',
  'PRODUCT_GRID',
  'CATEGORY_GRID',
  'PRODUCT_SPOTLIGHT',
  'COUNTDOWN',
  'TESTIMONIAL',
  'PRICING',
  'DIVIDER',
  'FAQ',
  'TABS',
  'HERO_SLIDER',
  'FORM',
]);
import {
  COLUMN_PRESETS,
  LAYOUT_MODES,
  WIDGET_CATALOG,
  WIDGET_GROUPS,
  applySectionColumnPreset,
  cloneDeep,
  createSection,
  createWidget,
  duplicateWithNewIds,
  findElementBySelection,
  moveArrayItem,
  normalizeBuilderData,
} from '../cms/builder/builderSchema';

const MAX_HISTORY = 30;

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold text-slate-600">{label}</label>
      {children}
    </div>
  );
}

const inputCls =
  'min-h-[34px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-[#B76E79]';

export function AdminPageBuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const draftStorageKey = id ? `cms_builder_draft_${id}` : null;

  const { data: pages = [], isLoading } = useQuery({
    queryKey: ['cms', 'admin', 'pages'],
    queryFn: () => adminApi.getAdminCmsPages(),
  });

  const serverPage = useMemo(() => pages.find((p) => String(p._id) === String(id)), [pages, id]);

  const [meta, setMeta] = useState(null);
  const [builderData, setBuilderData] = useState(null);
  const [historyPast, setHistoryPast] = useState([]);
  const [historyFuture, setHistoryFuture] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [leftTab, setLeftTab] = useState('WIDGETS'); // WIDGETS | NAVIGATOR
  const [inspectorTab, setInspectorTab] = useState('CONTENT'); // CONTENT | STYLE | ADVANCED
  const [widgetQuery, setWidgetQuery] = useState('');
  const [previewMode, setPreviewMode] = useState('desktop'); // desktop | tablet | mobile
  const [selection, setSelection] = useState(null);
  const [showSectionPicker, setShowSectionPicker] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showRevisionsDrawer, setShowRevisionsDrawer] = useState(false);
  const [recoverableDraft, setRecoverableDraft] = useState(null);
  const [exitPromptAction, setExitPromptAction] = useState(null); // 'BACK' | 'RELOAD' | null

  useEffect(() => {
    if (!serverPage || meta?._id === serverPage._id) return;
    setMeta({
      _id: serverPage._id,
      title: serverPage.title || 'Untitled Page',
      slug: serverPage.slug || '',
      excerpt: serverPage.excerpt || '',
      status: serverPage.status || 'DRAFT',
      layoutMode: serverPage.layoutMode || 'DEFAULT',
      hideAnnouncementBar: Boolean(serverPage.hideAnnouncementBar),
      transparentHeader: Boolean(serverPage.transparentHeader),
      isHomepage: Boolean(serverPage.isHomepage),
      seoTitle: serverPage.seoTitle || '',
      seoDescription: serverPage.seoDescription || '',
    });
    setBuilderData(normalizeBuilderData(serverPage.builderData, serverPage.layoutMode || 'DEFAULT'));
    setHistoryPast([]);
    setHistoryFuture([]);
    setDirty(false);

    if (draftStorageKey) {
      try {
        const raw = localStorage.getItem(draftStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.builderData?.sections) {
            setRecoverableDraft(parsed);
          }
        }
      } catch {
        // ignore corrupt draft
      }
    }
  }, [serverPage, meta?._id, draftStorageKey]);

  // Warn before browser reload / tab close when there are unsaved changes
  // Note: browsers strictly require native UI for tab-close `beforeunload`,
  // while keyboard reload (F5 / Ctrl+R / Cmd+R) shows our custom styled modal.
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    const onReloadKey = (e) => {
      const isReload =
        e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r');
      if (isReload) {
        e.preventDefault();
        setExitPromptAction('RELOAD');
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('keydown', onReloadKey);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('keydown', onReloadKey);
    };
  }, [dirty]);

  // Auto-save unsaved edits to localStorage so crashes/reloads never lose work
  useEffect(() => {
    if (!dirty || !draftStorageKey || !builderData || !meta) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          draftStorageKey,
          JSON.stringify({
            savedAt: Date.now(),
            meta,
            builderData,
          })
        );
      } catch {
        // ignore storage quota errors
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [dirty, draftStorageKey, builderData, meta]);

  const commitBuilderData = useCallback(
    (updater) => {
      setBuilderData((prev) => {
        if (!prev) return prev;
        const next = typeof updater === 'function' ? updater(cloneDeep(prev)) : cloneDeep(updater);
        setHistoryPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneDeep(prev)]);
        setHistoryFuture([]);
        setDirty(true);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (!past.length) return past;
      const previous = past[past.length - 1];
      setBuilderData((cur) => {
        if (cur) setHistoryFuture((f) => [cloneDeep(cur), ...f.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      setDirty(true);
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (!future.length) return future;
      const next = future[0];
      setBuilderData((cur) => {
        if (cur) setHistoryPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneDeep(cur)]);
        return next;
      });
      setDirty(true);
      return future.slice(1);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleSave = async (overrideStatus) => {
    if (!meta || !builderData) return;
    setSaving(true);
    try {
      const status = overrideStatus || meta.status;
      const updated = await adminApi.updateAdminCmsPage(meta._id, {
        ...meta,
        status,
        builderData: {
          ...builderData,
          pageSettings: {
            ...(builderData.pageSettings || {}),
            layoutMode: meta.layoutMode,
          },
        },
        revisionLabel: status === 'PUBLISHED' ? 'Published snapshot' : 'Draft snapshot',
      });
      setMeta((m) => ({ ...m, status: updated.status, slug: updated.slug }));
      setDirty(false);
      setRecoverableDraft(null);
      if (draftStorageKey) {
        try {
          localStorage.removeItem(draftStorageKey);
        } catch {
          // ignore
        }
      }
      queryClient.invalidateQueries({ queryKey: ['cms'] });
      toast.success(status === 'PUBLISHED' ? 'Page published live!' : 'Draft saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save page');
    } finally {
      setSaving(false);
    }
  };

  // --- Layout Operations ---
  const addSection = (presetId = '100') => {
    const sec = createSection(presetId);
    commitBuilderData((draft) => {
      draft.sections.push(sec);
      return draft;
    });
    setSelection({ kind: 'SECTION', id: sec.id });
    setShowSectionPicker(false);
  };

  const addWidgetToTarget = (widgetType, targetSecId, targetColId, insertIndex) => {
    const w = createWidget(widgetType);
    commitBuilderData((draft) => {
      if (!draft.sections.length) {
        const sec = createSection('100');
        sec.columns[0].widgets.push(w);
        draft.sections.push(sec);
        return draft;
      }
      const sec =
        draft.sections.find((s) => s.id === targetSecId) ||
        draft.sections.find((s) => s.id === selection?.sectionId || s.id === selection?.id) ||
        draft.sections[draft.sections.length - 1];
      const col =
        sec.columns.find((c) => c.id === targetColId) ||
        sec.columns.find((c) => c.id === selection?.columnId || c.id === selection?.id) ||
        sec.columns[0];
      if (typeof insertIndex === 'number' && insertIndex >= 0 && insertIndex <= col.widgets.length) {
        col.widgets.splice(insertIndex, 0, w);
      } else {
        col.widgets.push(w);
      }
      return draft;
    });
    setSelection({ kind: 'WIDGET', id: w.id });
    setInspectorTab('CONTENT');
  };

  const handleDropWidget = (payload, toSecId, toColId, insertIndex) => {
    if (payload.source === 'DRAWER' && payload.widgetType) {
      addWidgetToTarget(payload.widgetType, toSecId, toColId, insertIndex);
      return;
    }
    if (payload.source === 'CANVAS' && payload.widgetId) {
      commitBuilderData((draft) => {
        let moved = null;
        let fromIdx = -1;
        const sameCol =
          payload.fromSectionId === toSecId && payload.fromColumnId === toColId;
        const fromSec = draft.sections.find((s) => s.id === payload.fromSectionId);
        const fromCol = fromSec?.columns?.find((c) => c.id === payload.fromColumnId);
        if (fromCol) {
          fromIdx = fromCol.widgets.findIndex((w) => w.id === payload.widgetId);
          if (fromIdx >= 0) [moved] = fromCol.widgets.splice(fromIdx, 1);
        }
        if (!moved) return draft;
        const toSec = draft.sections.find((s) => s.id === toSecId);
        const toCol = toSec?.columns?.find((c) => c.id === toColId);
        if (!toCol) return draft;
        if (typeof insertIndex === 'number') {
          const adjusted =
            sameCol && fromIdx >= 0 && fromIdx < insertIndex ? insertIndex - 1 : insertIndex;
          toCol.widgets.splice(Math.max(0, Math.min(adjusted, toCol.widgets.length)), 0, moved);
        } else {
          toCol.widgets.push(moved);
        }
        return draft;
      });
    }
  };

  const reorderSection = (fromSectionId, insertIndex) => {
    commitBuilderData((draft) => {
      const fromIdx = draft.sections.findIndex((s) => s.id === fromSectionId);
      if (fromIdx < 0) return draft;
      const [moved] = draft.sections.splice(fromIdx, 1);
      const adjusted = fromIdx < insertIndex ? insertIndex - 1 : insertIndex;
      draft.sections.splice(Math.max(0, Math.min(adjusted, draft.sections.length)), 0, moved);
      return draft;
    });
  };

  const moveSection = (secId, dir) => {
    commitBuilderData((draft) => {
      const idx = draft.sections.findIndex((s) => s.id === secId);
      draft.sections = moveArrayItem(draft.sections, idx, idx + dir);
      return draft;
    });
  };

  const duplicateSection = (secId) => {
    commitBuilderData((draft) => {
      const idx = draft.sections.findIndex((s) => s.id === secId);
      if (idx >= 0) {
        draft.sections.splice(idx + 1, 0, duplicateWithNewIds(draft.sections[idx]));
      }
      return draft;
    });
  };

  const deleteSection = (secId) => {
    commitBuilderData((draft) => {
      draft.sections = draft.sections.filter((s) => s.id !== secId);
      return draft;
    });
    if (selection?.id === secId) setSelection(null);
  };

  const moveWidget = (secId, colId, wIdx, dir) => {
    commitBuilderData((draft) => {
      const col = draft.sections.find((s) => s.id === secId)?.columns?.find((c) => c.id === colId);
      if (col) col.widgets = moveArrayItem(col.widgets, wIdx, wIdx + dir);
      return draft;
    });
  };

  const duplicateWidget = (secId, colId, wId) => {
    commitBuilderData((draft) => {
      const col = draft.sections.find((s) => s.id === secId)?.columns?.find((c) => c.id === colId);
      if (!col) return draft;
      const idx = col.widgets.findIndex((w) => w.id === wId);
      if (idx >= 0) col.widgets.splice(idx + 1, 0, duplicateWithNewIds(col.widgets[idx]));
      return draft;
    });
  };

  const deleteWidget = (secId, colId, wId) => {
    commitBuilderData((draft) => {
      const col = draft.sections.find((s) => s.id === secId)?.columns?.find((c) => c.id === colId);
      if (col) col.widgets = col.widgets.filter((w) => w.id !== wId);
      return draft;
    });
    if (selection?.id === wId) setSelection(null);
  };

  const updateWidgetContent = (secId, colId, wId, patch) => {
    commitBuilderData((draft) => {
      const col = draft.sections.find((s) => s.id === secId)?.columns?.find((c) => c.id === colId);
      const widget = col?.widgets?.find((w) => w.id === wId);
      if (widget) {
        widget.content = { ...(widget.content || {}), ...patch };
      }
      return draft;
    });
  };

  const updateSelected = (updater) => {
    if (!selection) return;
    commitBuilderData((draft) => {
      for (const sec of draft.sections) {
        if (selection.kind === 'SECTION' && sec.id === selection.id) {
          updater(sec);
          return draft;
        }
        for (const col of sec.columns || []) {
          if (selection.kind === 'COLUMN' && col.id === selection.id) {
            updater(col, sec);
            return draft;
          }
          for (const w of col.widgets || []) {
            if (selection.kind === 'WIDGET' && w.id === selection.id) {
              updater(w, col, sec);
              return draft;
            }
          }
        }
      }
      return draft;
    });
  };

  const handleUploadImage = async (e, onUrl) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const files = await adminApi.uploadImages([file], { preset: 'banner' });
      const url = files?.[0]?.url;
      if (url) {
        onUrl(url);
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const selected = useMemo(
    () => findElementBySelection(builderData, selection),
    [builderData, selection]
  );

  const filteredWidgets = useMemo(() => {
    const q = widgetQuery.trim().toLowerCase();
    if (!q) return WIDGET_CATALOG;
    return WIDGET_CATALOG.filter(
      (w) => w.label.toLowerCase().includes(q) || w.desc.toLowerCase().includes(q)
    );
  }, [widgetQuery]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F8F9FB] text-sm text-slate-500">
        Loading Visual Builder Studio...
      </div>
    );
  }

  if (!serverPage || !meta || !builderData) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#F8F9FB] p-6 text-center">
        <h1 className="text-lg font-bold text-slate-900">Page not found</h1>
        <p className="mt-1 text-xs text-slate-500">Return to Website Pages to select or create a page.</p>
        <Link
          to="/admin/pages"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Pages
        </Link>
      </div>
    );
  }

  const canvasMaxWidth =
    previewMode === 'mobile' ? '390px' : previewMode === 'tablet' ? '768px' : '100%';

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#EFECE9]">
      {/* TOP BAR */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (dirty) {
                setExitPromptAction('BACK');
                return;
              }
              navigate('/admin/pages');
            }}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            title="Back to Pages"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-bold text-slate-900">{meta.title}</h1>
              {dirty && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                  Unsaved
                </span>
              )}
            </div>
            <p className="truncate font-mono text-[10px] text-slate-400">/page/{meta.slug}</p>
          </div>
        </div>

        {/* Center Controls: Layout Mode + Viewport Toggle */}
        <div className="hidden items-center gap-2 md:flex">
          <div className="w-44">
            <CustomSelect
              value={meta.layoutMode}
              onChange={(v) => {
                setMeta((m) => ({ ...m, layoutMode: v }));
                commitBuilderData((d) => {
                  d.pageSettings.layoutMode = v;
                  return d;
                });
              }}
              options={LAYOUT_MODES.map((m) => ({ value: m.value, label: m.short }))}
            />
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {[
              { id: 'desktop', icon: Monitor, title: 'Desktop' },
              { id: 'tablet', icon: Tablet, title: 'Tablet (768px)' },
              { id: 'mobile', icon: Smartphone, title: 'Mobile (390px)' },
            ].map(({ id: mId, icon: Icon, title }) => (
              <button
                key={mId}
                type="button"
                title={title}
                onClick={() => setPreviewMode(mId)}
                className={`rounded-md p-1.5 transition ${
                  previewMode === mId
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 border-l border-slate-200 pl-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!historyPast.length}
              title="Undo (Ctrl+Z)"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!historyFuture.length}
              title="Redo (Ctrl+Shift+Z)"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 md:inline-flex"
            title="Template Library & JSON Export/Import"
          >
            <LayoutTemplate className="h-3.5 w-3.5" /> Templates
          </button>
          <button
            type="button"
            onClick={() => setShowRevisionsDrawer(true)}
            className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:inline-flex"
            title="Revision History"
          >
            <History className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSelection(null)}
            className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            title="Page Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
          <a
            href={`/page/${meta.slug}`}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Preview
          </a>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('DRAFT')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('PUBLISHED')}
            className="inline-flex items-center gap-1 rounded-lg bg-[#1F171A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B76E79] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Publish'}
          </button>
        </div>
      </header>

      {/* AUTO-DRAFT RECOVERY BANNER */}
      {recoverableDraft && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <span>
            Unsaved auto-backup found from{' '}
            <strong>{new Date(recoverableDraft.savedAt).toLocaleString()}</strong>. Restore it?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (recoverableDraft.meta) setMeta(recoverableDraft.meta);
                setBuilderData(normalizeBuilderData(recoverableDraft.builderData, meta?.layoutMode));
                setDirty(true);
                setRecoverableDraft(null);
                toast.success('Unsaved draft restored');
              }}
              className="rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
            >
              Restore Draft
            </button>
            <button
              type="button"
              onClick={() => {
                setRecoverableDraft(null);
                if (draftStorageKey) {
                  try {
                    localStorage.removeItem(draftStorageKey);
                  } catch {
                    // ignore
                  }
                }
              }}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* 3-PANEL STUDIO BODY */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT PANEL: WIDGETS / NAVIGATOR */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <div className="grid grid-cols-2 border-b border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLeftTab('WIDGETS')}
              className={`flex items-center justify-center gap-1.5 py-2.5 ${
                leftTab === 'WIDGETS'
                  ? 'border-b-2 border-[#B76E79] text-[#1F171A]'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Widgets
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('NAVIGATOR')}
              className={`flex items-center justify-center gap-1.5 py-2.5 ${
                leftTab === 'NAVIGATOR'
                  ? 'border-b-2 border-[#B76E79] text-[#1F171A]'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> Navigator
            </button>
          </div>

          {leftTab === 'WIDGETS' ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="p-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={widgetQuery}
                    onChange={(e) => setWidgetQuery(e.target.value)}
                    placeholder="Search widgets..."
                    className="min-h-[34px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs outline-none focus:border-[#B76E79] focus:bg-white"
                  />
                </div>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto px-2.5 pb-4">
                {WIDGET_GROUPS.map((grp) => {
                  const items = filteredWidgets.filter((w) => w.group === grp.id);
                  if (!items.length) return null;
                  return (
                    <div key={grp.id}>
                      <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {grp.label}
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {items.map((w) => {
                          const Icon = getWidgetIcon(w.type);
                          return (
                            <button
                              key={w.type}
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  'application/json',
                                  JSON.stringify({ source: 'DRAWER', widgetType: w.type })
                                );
                              }}
                              onClick={() => addWidgetToTarget(w.type)}
                              title={w.desc}
                              className="group flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF9F8] px-2 py-3 text-center transition hover:border-[#B76E79] hover:bg-white hover:shadow-xs active:scale-95"
                            >
                              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#1F171A] shadow-2xs ring-1 ring-slate-200/80 transition group-hover:bg-[#FAF7F5] group-hover:text-[#B76E79] group-hover:ring-[#B76E79]/40">
                                <Icon className="h-4 w-4" />
                              </span>
                              <span className="text-[10.5px] font-semibold leading-tight text-slate-700 group-hover:text-[#1F171A]">
                                {w.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5 text-xs">
              {builderData.sections.length === 0 && (
                <p className="py-6 text-center text-slate-400">No sections yet.</p>
              )}
              {builderData.sections.map((sec, sIdx) => (
                <div key={sec.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-1.5">
                  <div
                    onClick={() => setSelection({ kind: 'SECTION', id: sec.id })}
                    className={`flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 font-semibold ${
                      selection?.id === sec.id
                        ? 'bg-[#1F171A] text-white'
                        : 'text-slate-800 hover:bg-slate-200/70'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <ChevronRight className="h-3 w-3" /> Section {sIdx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSection(sec.id);
                      }}
                      className="opacity-70 hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="mt-1 space-y-1 pl-3">
                    {(sec.columns || []).map((col, cIdx) => (
                      <div key={col.id}>
                        <button
                          type="button"
                          onClick={() =>
                            setSelection({ kind: 'COLUMN', id: col.id, sectionId: sec.id })
                          }
                          className={`flex w-full items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            selection?.id === col.id
                              ? 'bg-[#B76E79]/20 text-[#1F171A]'
                              : 'text-slate-500 hover:bg-slate-200/50'
                          }`}
                        >
                          <Columns2 className="h-2.5 w-2.5" /> Col {cIdx + 1} ({Math.round(col.widthPct)}%)
                        </button>
                        <div className="space-y-0.5 pl-3">
                          {(col.widgets || []).map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() =>
                                setSelection({
                                  kind: 'WIDGET',
                                  id: w.id,
                                  sectionId: sec.id,
                                  columnId: col.id,
                                })
                              }
                              className={`flex w-full items-center justify-between rounded px-1.5 py-1 text-[11px] ${
                                selection?.id === w.id
                                  ? 'bg-[#B76E79] text-white'
                                  : 'text-slate-700 hover:bg-slate-200/60'
                              }`}
                            >
                              <span className="truncate">{w.widgetType}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* CENTER CANVAS */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col items-center overflow-y-auto p-3 pb-16 sm:p-5 sm:pb-20">
          <div
            className="w-full shrink-0 rounded-2xl border border-slate-300/70 bg-white shadow-sm transition-all duration-200"
            style={{ maxWidth: canvasMaxWidth }}
          >
            <PageBuilderRenderer
              builderData={builderData}
              pageId={meta._id}
              pageSlug={meta.slug}
              previewMode={previewMode}
              isEditing
              selection={selection}
              onSelect={setSelection}
              onDropWidget={handleDropWidget}
              onMoveSection={moveSection}
              onReorderSection={reorderSection}
              onDuplicateSection={duplicateSection}
              onDeleteSection={deleteSection}
              onMoveWidget={moveWidget}
              onDuplicateWidget={duplicateWidget}
              onDeleteWidget={deleteWidget}
              onUpdateWidgetContent={updateWidgetContent}
              onAddSection={addSection}
            />

            {/* + ADD SECTION BAR */}
            <div className="border-t border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
              {!showSectionPicker ? (
                <button
                  type="button"
                  onClick={() => setShowSectionPicker(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1F171A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B76E79]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Section
                </button>
              ) : (
                <div className="mx-auto max-w-lg space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Choose Column Structure
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {COLUMN_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => addSection(preset.id)}
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-semibold text-slate-700 hover:border-[#B76E79] hover:text-[#1F171A]"
                      >
                        <div className="mb-1.5 flex h-5 gap-1">
                          {preset.widths.map((w, i) => (
                            <div
                              key={i}
                              style={{ width: `${w}%` }}
                              className="rounded bg-[#EAE2E4]"
                            />
                          ))}
                        </div>
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSectionPicker(false)}
                    className="text-[11px] font-medium text-slate-500 hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* RIGHT INSPECTOR PANEL */}
        <aside className="hidden w-72 shrink-0 flex-col border-l border-slate-200 bg-white xl:flex">
          <div className="border-b border-slate-200 px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">
              {selected ? `${selected.kind} Inspector` : 'Page Settings'}
            </p>
            <p className="truncate text-xs font-bold text-slate-900">
              {selected?.kind === 'WIDGET'
                ? selected.widget.widgetType
                : selected?.kind === 'SECTION'
                ? 'Section Container'
                : selected?.kind === 'COLUMN'
                ? 'Column'
                : meta.title}
            </p>
          </div>

          {!selected ? (
            <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
              <Field label="Page Title">
                <input
                  value={meta.title}
                  onChange={(e) => {
                    setMeta((m) => ({ ...m, title: e.target.value }));
                    setDirty(true);
                  }}
                  className={inputCls}
                />
              </Field>
              <Field label="URL Slug">
                <input
                  value={meta.slug}
                  onChange={(e) => {
                    setMeta((m) => ({ ...m, slug: e.target.value }));
                    setDirty(true);
                  }}
                  className={`${inputCls} font-mono`}
                />
              </Field>
              <Field label="Layout Mode (Header / Footer)">
                <CustomSelect
                  value={meta.layoutMode}
                  onChange={(v) => {
                    setMeta((m) => ({ ...m, layoutMode: v }));
                    commitBuilderData((d) => {
                      d.pageSettings.layoutMode = v;
                      return d;
                    });
                  }}
                  options={LAYOUT_MODES.map((m) => ({ value: m.value, label: m.label }))}
                />
              </Field>
              <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2">
                <span className="font-medium text-slate-700">Set as Homepage (/)</span>
                <input
                  type="checkbox"
                  checked={meta.isHomepage}
                  onChange={(e) => {
                    setMeta((m) => ({ ...m, isHomepage: e.target.checked }));
                    setDirty(true);
                  }}
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2">
                <span className="font-medium text-slate-700">Hide Announcement Bar</span>
                <input
                  type="checkbox"
                  checked={meta.hideAnnouncementBar}
                  onChange={(e) => {
                    setMeta((m) => ({ ...m, hideAnnouncementBar: e.target.checked }));
                    setDirty(true);
                  }}
                />
              </label>
              <Field label="Page Background">
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={builderData.pageSettings?.background || '#FAF7F5'}
                    onChange={(e) =>
                      commitBuilderData((d) => {
                        d.pageSettings.background = e.target.value;
                        return d;
                      })
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-slate-200"
                  />
                  <input
                    value={builderData.pageSettings?.background || '#FAF7F5'}
                    onChange={(e) =>
                      commitBuilderData((d) => {
                        d.pageSettings.background = e.target.value;
                        return d;
                      })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </Field>
              <Field label="SEO Title">
                <input
                  value={meta.seoTitle}
                  onChange={(e) => {
                    setMeta((m) => ({ ...m, seoTitle: e.target.value }));
                    setDirty(true);
                  }}
                  className={inputCls}
                />
              </Field>
              <Field label="SEO Description">
                <textarea
                  rows={2}
                  value={meta.seoDescription}
                  onChange={(e) => {
                    setMeta((m) => ({ ...m, seoDescription: e.target.value }));
                    setDirty(true);
                  }}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-[#B76E79]"
                />
              </Field>
              <Field label="Custom Page CSS">
                <textarea
                  rows={4}
                  value={builderData.pageSettings?.customCss || ''}
                  onChange={(e) =>
                    commitBuilderData((d) => {
                      d.pageSettings.customCss = e.target.value;
                      return d;
                    })
                  }
                  placeholder=".my-hero { letter-spacing: -0.02em; }"
                  className="w-full rounded-lg border border-slate-200 p-2 font-mono text-[11px] outline-none focus:border-[#B76E79]"
                />
              </Field>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="grid grid-cols-3 border-b border-slate-200 text-[11px] font-semibold">
                {['CONTENT', 'STYLE', 'ADVANCED'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setInspectorTab(t)}
                    className={`py-2 capitalize ${
                      inspectorTab === t
                        ? 'border-b-2 border-[#B76E79] text-[#1F171A]'
                        : 'text-slate-500'
                    }`}
                  >
                    {t.toLowerCase()}
                  </button>
                ))}
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
                {/* SECTION INSPECTOR */}
                {selected.kind === 'SECTION' && (
                  <>
                    {inspectorTab === 'CONTENT' && (
                      <Field label="Columns Layout">
                        <CustomSelect
                          value={selected.section.settings?.columnsLayout || '100'}
                          onChange={(presetId) =>
                            commitBuilderData((draft) => {
                              const idx = draft.sections.findIndex((s) => s.id === selected.section.id);
                              if (idx >= 0) {
                                draft.sections[idx] = applySectionColumnPreset(
                                  draft.sections[idx],
                                  presetId
                                );
                              }
                              return draft;
                            })
                          }
                          options={COLUMN_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
                        />
                      </Field>
                    )}
                    {inspectorTab === 'STYLE' && (
                      <>
                        <Field label="Background Color">
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={selected.section.settings?.background?.color || '#FFFFFF'}
                              onChange={(e) =>
                                updateSelected((sec) => {
                                  sec.settings.background = {
                                    ...(sec.settings.background || {}),
                                    type: 'color',
                                    color: e.target.value,
                                  };
                                })
                              }
                              className="h-8 w-10 rounded border border-slate-200"
                            />
                            <input
                              value={selected.section.settings?.background?.color || '#FFFFFF'}
                              onChange={(e) =>
                                updateSelected((sec) => {
                                  sec.settings.background = {
                                    ...(sec.settings.background || {}),
                                    type: 'color',
                                    color: e.target.value,
                                  };
                                })
                              }
                              className={`${inputCls} font-mono`}
                            />
                          </div>
                        </Field>
                        <Field label="Border Radius">
                          <input
                            value={selected.section.settings?.borderRadius || '0px'}
                            onChange={(e) =>
                              updateSelected((sec) => {
                                sec.settings.borderRadius = e.target.value;
                              })
                            }
                            className={inputCls}
                          />
                        </Field>
                      </>
                    )}
                    {inspectorTab === 'ADVANCED' && (
                      <>
                        <Field label="Padding (Desktop)">
                          <input
                            value={selected.section.settings?.padding?.desktop || '48px 24px'}
                            onChange={(e) =>
                              updateSelected((sec) => {
                                sec.settings.padding = {
                                  ...(sec.settings.padding || {}),
                                  desktop: e.target.value,
                                };
                              })
                            }
                            className={inputCls}
                          />
                        </Field>
                        <Field label="Column Gap">
                          <input
                            value={selected.section.settings?.gap || '24px'}
                            onChange={(e) =>
                              updateSelected((sec) => {
                                sec.settings.gap = e.target.value;
                              })
                            }
                            className={inputCls}
                          />
                        </Field>
                      </>
                    )}
                  </>
                )}

                {/* WIDGET INSPECTOR */}
                {selected.kind === 'WIDGET' && (
                  <>
                    {inspectorTab === 'CONTENT' && (
                      <>
                        {selected.widget.widgetType === 'HEADING' && (
                          <>
                            <Field label="Heading Text">
                              <input
                                value={selected.widget.content?.text || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.text = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="HTML Tag">
                              <CustomSelect
                                value={selected.widget.content?.tag || 'h2'}
                                onChange={(v) =>
                                  updateSelected((w) => {
                                    w.content.tag = v;
                                  })
                                }
                                options={['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((t) => ({
                                  value: t,
                                  label: t.toUpperCase(),
                                }))}
                              />
                            </Field>
                          </>
                        )}

                        {selected.widget.widgetType === 'RICH_TEXT' && (
                          <Field label="Content (HTML)">
                            <textarea
                              rows={6}
                              value={selected.widget.content?.html || ''}
                              onChange={(e) =>
                                updateSelected((w) => {
                                  w.content.html = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-[#B76E79]"
                            />
                          </Field>
                        )}

                        {selected.widget.widgetType === 'IMAGE' && (
                          <>
                            <Field label="Image URL">
                              <input
                                value={selected.widget.content?.src || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.src = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-2 text-[11px] font-semibold text-slate-700 hover:border-[#B76E79]">
                              <Upload className="h-3.5 w-3.5" />
                              {uploading ? 'Uploading...' : 'Upload Image'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleUploadImage(e, (url) =>
                                    updateSelected((w) => {
                                      w.content.src = url;
                                    })
                                  )
                                }
                              />
                            </label>
                            <Field label="Alt Text">
                              <input
                                value={selected.widget.content?.alt || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.alt = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Caption">
                              <input
                                value={selected.widget.content?.caption || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.caption = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                          </>
                        )}

                        {selected.widget.widgetType === 'BUTTON' && (
                          <>
                            <Field label="Button Label">
                              <input
                                value={selected.widget.content?.label || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.label = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Link URL">
                              <input
                                value={selected.widget.content?.url || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.url = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Variant">
                              <CustomSelect
                                value={selected.widget.content?.variant || 'SOLID'}
                                onChange={(v) =>
                                  updateSelected((w) => {
                                    w.content.variant = v;
                                  })
                                }
                                options={[
                                  { value: 'SOLID', label: 'Solid' },
                                  { value: 'OUTLINE', label: 'Outline' },
                                  { value: 'GHOST', label: 'Ghost Link' },
                                ]}
                              />
                            </Field>
                          </>
                        )}

                        {selected.widget.widgetType === 'SPACER' && (
                          <Field label="Height (px)">
                            <input
                              type="number"
                              value={selected.widget.content?.height || 32}
                              onChange={(e) =>
                                updateSelected((w) => {
                                  w.content.height = Number(e.target.value);
                                })
                              }
                              className={inputCls}
                            />
                          </Field>
                        )}

                        {selected.widget.widgetType === 'ICON_BOX' && (
                          <>
                            <Field label="Title">
                              <input
                                value={selected.widget.content?.title || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.title = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Description">
                              <textarea
                                rows={3}
                                value={selected.widget.content?.description || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.description = e.target.value;
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                              />
                            </Field>
                          </>
                        )}

                        {selected.widget.widgetType === 'MARQUEE' && (
                          <Field label="Ticker Text">
                            <input
                              value={selected.widget.content?.text || ''}
                              onChange={(e) =>
                                updateSelected((w) => {
                                  w.content.text = e.target.value;
                                })
                              }
                              className={inputCls}
                            />
                          </Field>
                        )}

                        {selected.widget.widgetType === 'VIDEO' && (
                          <Field label="Embed URL (YouTube/Vimeo)">
                            <input
                              value={selected.widget.content?.url || ''}
                              onChange={(e) =>
                                updateSelected((w) => {
                                  w.content.url = e.target.value;
                                })
                              }
                              className={inputCls}
                            />
                          </Field>
                        )}

                        {selected.widget.widgetType === 'PRODUCT_GRID' && (
                          <>
                            <Field label="Section Title">
                              <input
                                value={selected.widget.content?.title || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.title = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Filter / Sort">
                              <CustomSelect
                                value={selected.widget.content?.filter || 'FEATURED'}
                                onChange={(v) =>
                                  updateSelected((w) => {
                                    w.content.filter = v;
                                  })
                                }
                                options={[
                                  { value: 'FEATURED', label: 'Featured' },
                                  { value: 'NEWEST', label: 'Newest Arrivals' },
                                  { value: 'PRICE_LOW', label: 'Price: Low to High' },
                                  { value: 'PRICE_HIGH', label: 'Price: High to Low' },
                                  { value: 'TOP_RATED', label: 'Top Rated' },
                                ]}
                              />
                            </Field>
                            <Field label="Category Slug (optional)">
                              <input
                                value={selected.widget.content?.category || ''}
                                placeholder="e.g. jewelry"
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.category = e.target.value;
                                  })
                                }
                                className={`${inputCls} font-mono`}
                              />
                            </Field>
                            <div className="grid grid-cols-2 gap-2">
                              <Field label="Limit">
                                <input
                                  type="number"
                                  min={1}
                                  max={24}
                                  value={selected.widget.content?.limit || 4}
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.limit = Number(e.target.value);
                                    })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                              <Field label="Columns">
                                <input
                                  type="number"
                                  min={1}
                                  max={5}
                                  value={selected.widget.content?.columns || 4}
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.columns = Number(e.target.value);
                                    })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                            </div>
                          </>
                        )}

                        {selected.widget.widgetType === 'CATEGORY_GRID' && (
                          <>
                            <Field label="Section Title">
                              <input
                                value={selected.widget.content?.title || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.title = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <div className="grid grid-cols-2 gap-2">
                              <Field label="Limit">
                                <input
                                  type="number"
                                  min={1}
                                  max={16}
                                  value={selected.widget.content?.limit || 4}
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.limit = Number(e.target.value);
                                    })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                              <Field label="Columns">
                                <input
                                  type="number"
                                  min={2}
                                  max={6}
                                  value={selected.widget.content?.columns || 4}
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.columns = Number(e.target.value);
                                    })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                            </div>
                          </>
                        )}

                        {selected.widget.widgetType === 'PRODUCT_SPOTLIGHT' && (
                          <>
                            <Field label="Product Slug">
                              <input
                                value={selected.widget.content?.productSlug || ''}
                                placeholder="e.g. rose-gold-nose-pin"
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.productSlug = e.target.value;
                                  })
                                }
                                className={`${inputCls} font-mono`}
                              />
                            </Field>
                            <Field label="Badge Label">
                              <input
                                value={selected.widget.content?.badge || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.badge = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="CTA Button Label">
                              <input
                                value={selected.widget.content?.ctaLabel || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.ctaLabel = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                          </>
                        )}

                        {selected.widget.widgetType === 'COUNTDOWN' && (
                          <>
                            <Field label="Heading">
                              <input
                                value={selected.widget.content?.title || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.title = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Target Date & Time">
                              <input
                                type="datetime-local"
                                value={selected.widget.content?.targetDate || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.targetDate = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                          </>
                        )}

                        {selected.widget.widgetType === 'TESTIMONIAL' && (
                          <>
                            <Field label="Quote">
                              <textarea
                                rows={3}
                                value={selected.widget.content?.quote || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.quote = e.target.value;
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                              />
                            </Field>
                            <Field label="Author Name">
                              <input
                                value={selected.widget.content?.author || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.author = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Role / Label">
                              <input
                                value={selected.widget.content?.role || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.role = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                          </>
                        )}

                        {selected.widget.widgetType === 'PRICING' && (
                          <>
                            <Field label="Plan Title">
                              <input
                                value={selected.widget.content?.title || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.title = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <div className="grid grid-cols-2 gap-2">
                              <Field label="Price">
                                <input
                                  value={selected.widget.content?.price || ''}
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.price = e.target.value;
                                    })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                              <Field label="Period">
                                <input
                                  value={selected.widget.content?.period || ''}
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.period = e.target.value;
                                    })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                            </div>
                            <Field label="Features (one per line)">
                              <textarea
                                rows={4}
                                value={(selected.widget.content?.features || []).join('\n')}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.features = e.target.value
                                      .split('\n')
                                      .filter((l) => l.trim().length > 0);
                                  })
                                }
                                className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                              />
                            </Field>
                            <Field label="Button Label">
                              <input
                                value={selected.widget.content?.buttonLabel || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.buttonLabel = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                          </>
                        )}

                        {selected.widget.widgetType === 'DIVIDER' && (
                          <div className="grid grid-cols-2 gap-2">
                            <Field label="Thickness (px)">
                              <input
                                type="number"
                                min={1}
                                max={10}
                                value={selected.widget.content?.thickness || 1}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.thickness = Number(e.target.value);
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Width (%)">
                              <input
                                type="number"
                                min={10}
                                max={100}
                                value={selected.widget.content?.widthPct || 100}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.widthPct = Number(e.target.value);
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                          </div>
                        )}

                        {selected.widget.widgetType === 'FAQ' && (
                          <div className="space-y-2">
                            {(selected.widget.content?.items || []).map((item, idx) => (
                              <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 p-2">
                                <input
                                  value={item.q || ''}
                                  placeholder="Question"
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.items[idx].q = e.target.value;
                                    })
                                  }
                                  className={inputCls}
                                />
                                <textarea
                                  rows={2}
                                  value={item.a || ''}
                                  placeholder="Answer"
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.items[idx].a = e.target.value;
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSelected((w) => {
                                      w.content.items.splice(idx, 1);
                                    })
                                  }
                                  className="text-[10px] font-semibold text-rose-600 hover:underline"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateSelected((w) => {
                                  w.content.items = [
                                    ...(w.content.items || []),
                                    { q: 'New question?', a: 'Answer here.' },
                                  ];
                                })
                              }
                              className="w-full rounded-lg border border-dashed border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#B76E79]"
                            >
                              + Add FAQ Item
                            </button>
                          </div>
                        )}

                        {selected.widget.widgetType === 'TABS' && (
                          <div className="space-y-2">
                            {(selected.widget.content?.tabs || []).map((tab, idx) => (
                              <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 p-2">
                                <input
                                  value={tab.label || ''}
                                  placeholder="Tab Label"
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.tabs[idx].label = e.target.value;
                                    })
                                  }
                                  className={inputCls}
                                />
                                <textarea
                                  rows={2}
                                  value={tab.content || ''}
                                  placeholder="Tab Content"
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.tabs[idx].content = e.target.value;
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSelected((w) => {
                                      w.content.tabs.splice(idx, 1);
                                    })
                                  }
                                  className="text-[10px] font-semibold text-rose-600 hover:underline"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateSelected((w) => {
                                  w.content.tabs = [
                                    ...(w.content.tabs || []),
                                    { label: 'New Tab', content: 'Content here.' },
                                  ];
                                })
                              }
                              className="w-full rounded-lg border border-dashed border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#B76E79]"
                            >
                              + Add Tab
                            </button>
                          </div>
                        )}

                        {selected.widget.widgetType === 'HERO_SLIDER' && (
                          <div className="space-y-2">
                            {(selected.widget.content?.slides || []).map((slide, idx) => (
                              <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 p-2">
                                <p className="text-[10px] font-bold uppercase text-slate-400">
                                  Slide {idx + 1}
                                </p>
                                <input
                                  value={slide.heading || ''}
                                  placeholder="Heading"
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.slides[idx].heading = e.target.value;
                                    })
                                  }
                                  className={inputCls}
                                />
                                <input
                                  value={slide.subtitle || ''}
                                  placeholder="Subtitle"
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.slides[idx].subtitle = e.target.value;
                                    })
                                  }
                                  className={inputCls}
                                />
                                <input
                                  value={slide.image || ''}
                                  placeholder="Background Image URL"
                                  onChange={(e) =>
                                    updateSelected((w) => {
                                      w.content.slides[idx].image = e.target.value;
                                    })
                                  }
                                  className={inputCls}
                                />
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input
                                    value={slide.buttonLabel || ''}
                                    placeholder="Button Text"
                                    onChange={(e) =>
                                      updateSelected((w) => {
                                        w.content.slides[idx].buttonLabel = e.target.value;
                                      })
                                    }
                                    className={inputCls}
                                  />
                                  <input
                                    value={slide.buttonUrl || ''}
                                    placeholder="/shop"
                                    onChange={(e) =>
                                      updateSelected((w) => {
                                        w.content.slides[idx].buttonUrl = e.target.value;
                                      })
                                    }
                                    className={inputCls}
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSelected((w) => {
                                      w.content.slides.splice(idx, 1);
                                    })
                                  }
                                  className="text-[10px] font-semibold text-rose-600 hover:underline"
                                >
                                  Remove Slide
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateSelected((w) => {
                                  w.content.slides = [
                                    ...(w.content.slides || []),
                                    {
                                      heading: 'New Slide',
                                      subtitle: 'Subtitle text',
                                      buttonLabel: 'Shop Now',
                                      buttonUrl: '/shop',
                                      image: '',
                                    },
                                  ];
                                })
                              }
                              className="w-full rounded-lg border border-dashed border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#B76E79]"
                            >
                              + Add Slide
                            </button>
                          </div>
                        )}

                        {selected.widget.widgetType === 'FORM' && (
                          <>
                            <Field label="Form Title">
                              <input
                                value={selected.widget.content?.formName || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.formName = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                            <Field label="Submit Button Label">
                              <input
                                value={selected.widget.content?.submitLabel || ''}
                                onChange={(e) =>
                                  updateSelected((w) => {
                                    w.content.submitLabel = e.target.value;
                                  })
                                }
                                className={inputCls}
                              />
                            </Field>
                          </>
                        )}

                        {!INLINE_INSPECTED_TYPES.has(selected.widget.widgetType) && (
                          <DynamicWidgetInspector
                            widget={selected.widget}
                            onPatch={(patch) =>
                              updateSelected((w) => {
                                w.content = { ...(w.content || {}), ...patch };
                              })
                            }
                          />
                        )}
                      </>
                    )}

                    {inspectorTab === 'STYLE' && (
                      <>
                        <Field label="Alignment (Desktop)">
                          <CustomSelect
                            value={selected.widget.style?.align?.desktop || 'left'}
                            onChange={(v) =>
                              updateSelected((w) => {
                                w.style.align = { ...(w.style.align || {}), desktop: v };
                              })
                            }
                            options={[
                              { value: 'left', label: 'Left' },
                              { value: 'center', label: 'Center' },
                              { value: 'right', label: 'Right' },
                            ]}
                          />
                        </Field>
                        <Field label="Text Color">
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={selected.widget.style?.color || '#1F171A'}
                              onChange={(e) =>
                                updateSelected((w) => {
                                  w.style.color = e.target.value;
                                })
                              }
                              className="h-8 w-10 rounded border border-slate-200"
                            />
                            <input
                              value={selected.widget.style?.color || '#1F171A'}
                              onChange={(e) =>
                                updateSelected((w) => {
                                  w.style.color = e.target.value;
                                })
                              }
                              className={`${inputCls} font-mono`}
                            />
                          </div>
                        </Field>
                        <Field label="Background Color">
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={selected.widget.style?.backgroundColor || '#FFFFFF'}
                              onChange={(e) =>
                                updateSelected((w) => {
                                  w.style.backgroundColor = e.target.value;
                                })
                              }
                              className="h-8 w-10 rounded border border-slate-200"
                            />
                            <input
                              value={selected.widget.style?.backgroundColor || ''}
                              placeholder="transparent"
                              onChange={(e) =>
                                updateSelected((w) => {
                                  w.style.backgroundColor = e.target.value;
                                })
                              }
                              className={`${inputCls} font-mono`}
                            />
                          </div>
                        </Field>
                      </>
                    )}

                    {inspectorTab === 'ADVANCED' && (
                      <>
                        <Field label="Margin">
                          <input
                            value={selected.widget.advanced?.margin || '0 0 12px 0'}
                            onChange={(e) =>
                              updateSelected((w) => {
                                w.advanced = { ...(w.advanced || {}), margin: e.target.value };
                              })
                            }
                            className={`${inputCls} font-mono`}
                          />
                        </Field>
                        <Field label="CSS Class">
                          <input
                            value={selected.widget.advanced?.cssClass || ''}
                            onChange={(e) =>
                              updateSelected((w) => {
                                w.advanced = { ...(w.advanced || {}), cssClass: e.target.value };
                              })
                            }
                            className={`${inputCls} font-mono`}
                          />
                        </Field>
                      </>
                    )}
                  </>
                )}

                {selected.kind === 'COLUMN' && (
                  <p className="text-slate-500">
                    Width: <strong>{Math.round(selected.column.widthPct)}%</strong>. Drag any widget
                    from the left panel directly into this column.
                  </p>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      <TemplateLibraryModal
        open={showTemplatesModal}
        onClose={() => setShowTemplatesModal(false)}
        pageId={meta._id}
        pageTitle={meta.title}
        layoutMode={meta.layoutMode}
        builderData={builderData}
        onApplied={(updated) => {
          setMeta((m) => ({
            ...m,
            layoutMode: updated.layoutMode || m.layoutMode,
          }));
          setBuilderData(normalizeBuilderData(updated.builderData, updated.layoutMode || meta.layoutMode));
          setSelection(null);
          setDirty(false);
        }}
        onImportJson={(importedData) => {
          commitBuilderData(importedData);
          setSelection(null);
        }}
      />

      <RevisionsDrawer
        open={showRevisionsDrawer}
        onClose={() => setShowRevisionsDrawer(false)}
        pageId={meta._id}
        revisions={serverPage?.revisions || []}
        onRestored={(updated) => {
          setBuilderData(normalizeBuilderData(updated.builderData, updated.layoutMode || meta.layoutMode));
          setSelection(null);
          setDirty(false);
          queryClient.invalidateQueries({ queryKey: ['cms'] });
        }}
      />

      {/* CUSTOM UNSAVED CHANGES PROTECTION MODAL */}
      {exitPromptAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#1F171A]/55 backdrop-blur-[2px]"
            onClick={() => setExitPromptAction(null)}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#EAE2E4] bg-[#FAF7F5] shadow-2xl">
            <div className="border-b border-[#EAE2E4] bg-white px-6 py-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B76E79]">
                Edit Protection
              </p>
              <h3 className="mt-0.5 font-serif text-xl font-bold text-[#1F171A]">
                You have unsaved changes
              </h3>
            </div>
            <div className="space-y-4 px-6 py-5 text-xs leading-relaxed text-[#4A3F43]">
              <p>
                {exitPromptAction === 'RELOAD'
                  ? 'Reloading now will discard any unsaved layout edits on this page.'
                  : 'Leaving the visual builder now will discard your latest unsaved edits.'}
              </p>
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setExitPromptAction(null)}
                  className="rounded-full border border-[#D8CDD0] bg-white px-4 py-2 font-semibold text-[#1F171A] hover:border-[#1F171A]"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const action = exitPromptAction;
                    setExitPromptAction(null);
                    setDirty(false);
                    if (action === 'RELOAD') {
                      window.location.reload();
                    } else {
                      navigate('/admin/pages');
                    }
                  }}
                  className="rounded-full border border-rose-200 bg-rose-50 px-4 py-2 font-semibold text-rose-700 hover:bg-rose-100"
                >
                  {exitPromptAction === 'RELOAD' ? 'Reload Anyway' : 'Leave Without Saving'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    const action = exitPromptAction;
                    await handleSave('DRAFT');
                    setExitPromptAction(null);
                    if (action === 'RELOAD') {
                      window.location.reload();
                    } else {
                      navigate('/admin/pages');
                    }
                  }}
                  className="rounded-full bg-[#1F171A] px-5 py-2 font-semibold text-white hover:bg-[#B76E79] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Draft & Exit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
