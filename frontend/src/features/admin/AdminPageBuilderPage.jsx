import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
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
  Maximize2,
  Minimize2,
  Monitor,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Redo2,
  Save,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  AlertTriangle,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { funnelApi } from '../../api/funnel.api';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PageBuilderRenderer } from '../cms/builder/PageBuilderRenderer';
import { TemplateLibraryModal } from '../cms/builder/TemplateLibraryModal';
import { RevisionsDrawer } from '../cms/builder/RevisionsDrawer';
import { buildFunnelBuilderData } from '../cms/builder/funnelBuilderBridge';
import { FunnelCommerceModal } from './components/FunnelCommerceModal';
import { AiFunnelClonerModal } from './components/AiFunnelClonerModal';
import { AiPageGeneratorModal } from '../cms/builder/AiPageGeneratorModal';
import { AiElementCommandBar } from '../cms/builder/AiElementCommandBar';
import { getWidgetIcon } from '../cms/builder/widgetIcons';
import { ACTIVE_THEME_PARTS_KEY } from '../../hooks/useActiveThemeParts';
import { useAdminMockStore } from '../../store/adminMockStore';
import {
  THEME_HOMEPAGE_OPTIONS,
  buildThemeHomepageBuilderData,
  getThemeLabel,
} from '../cms/builder/themeHomepageBuilder';
import { DynamicWidgetInspector } from '../cms/builder/DynamicWidgetInspector';
import { BuilderAssetsSettings } from '../cms/builder/BuilderAssetsSettings';
import {
  ColumnInspectorPanel,
  SectionInspectorPanel,
  WidgetAdvancedPanel,
  WidgetStylePanel,
} from '../cms/builder/InspectorControls';
import {
  SECTION_STARTERS,
  createStarterSection,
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

export function AdminPageBuilderPage({ mode = 'PAGE' }) {
  const isFunnelMode = mode === 'FUNNEL';
  const isTemplateMode = mode === 'TEMPLATE';
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const activeTheme = siteThemeConfig?.activeTheme || 'default';
  const [importThemeId, setImportThemeId] = useState(activeTheme);
  const draftStorageKey = id
    ? `cms_builder_draft_${isFunnelMode ? 'funnel_' : isTemplateMode ? 'tpl_' : 'page_'}${id}`
    : null;
  const backRoute = isFunnelMode
    ? '/admin/funnels'
    : isTemplateMode
    ? '/admin/theme-builder'
    : '/admin/pages';

  const { data: pages = [], isLoading: loadingPages } = useQuery({
    queryKey: ['cms', 'admin', 'pages'],
    queryFn: () => adminApi.getAdminCmsPages(),
    enabled: !isFunnelMode && !isTemplateMode,
  });

  const { data: templates = [], isLoading: loadingTemplates } = useQuery({
    queryKey: ['cms', 'admin', 'templates'],
    queryFn: () => adminApi.getAdminCmsTemplates(),
    enabled: isTemplateMode,
  });

  const { data: funnelRes, isLoading: loadingFunnel } = useQuery({
    queryKey: ['admin', 'funnel', id],
    queryFn: () => funnelApi.getAdminFunnelById(id),
    enabled: isFunnelMode && Boolean(id),
  });

  const isLoading = isFunnelMode
    ? loadingFunnel
    : isTemplateMode
    ? loadingTemplates
    : loadingPages;
  const serverFunnel = isFunnelMode ? funnelRes?.funnel || null : null;
  const serverTemplate = useMemo(
    () => (isTemplateMode ? templates.find((t) => String(t._id) === String(id)) || null : null),
    [isTemplateMode, templates, id]
  );
  const serverPage = useMemo(
    () =>
      isFunnelMode
        ? serverFunnel
        : isTemplateMode
        ? serverTemplate
        : pages.find((p) => String(p._id) === String(id)),
    [isFunnelMode, isTemplateMode, serverFunnel, serverTemplate, pages, id]
  );

  const [meta, setMeta] = useState(null);
  const [builderData, setBuilderData] = useState(null);
  const [historyPast, setHistoryPast] = useState([]);
  const [historyFuture, setHistoryFuture] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [leftTab, setLeftTab] = useState('WIDGETS'); // WIDGETS | NAVIGATOR
  const [mobilePanel, setMobilePanel] = useState(null); // null | 'left' | 'right'
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const isFullCanvas = !leftOpen && !rightOpen;
  const toggleFullCanvas = () => {
    if (isFullCanvas) {
      setLeftOpen(true);
      setRightOpen(true);
    } else {
      setLeftOpen(false);
      setRightOpen(false);
    }
  };
  const [inspectorTab, setInspectorTab] = useState('CONTENT'); // CONTENT | STYLE | ADVANCED
  const [widgetQuery, setWidgetQuery] = useState('');
  const [previewMode, setPreviewMode] = useState('desktop'); // desktop | tablet | mobile
  const [selection, setSelection] = useState(null);
  const [showSectionPicker, setShowSectionPicker] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showRevisionsDrawer, setShowRevisionsDrawer] = useState(false);
  const [showTemplatePreview, setShowTemplatePreview] = useState(false);
  const [showFunnelSetupModal, setShowFunnelSetupModal] = useState(false);
  const [showAiCloner, setShowAiCloner] = useState(false);
  const [showAiGenerator, setShowAiGenerator] = useState(false);
  const [aiWarnings, setAiWarnings] = useState(() =>
    Array.isArray(location.state?.aiWarnings) ? location.state.aiWarnings : []
  );
  const [recoverableDraft, setRecoverableDraft] = useState(null);
  const [copiedStyle, setCopiedStyle] = useState(null);
  const [exitPromptAction, setExitPromptAction] = useState(null); // 'BACK' | 'RELOAD' | null

  useEffect(() => {
    if (!serverPage || meta?._id === serverPage._id) return;
    setMeta({
      _id: serverPage._id,
      title:
        serverPage.title ||
        serverPage.name ||
        (isFunnelMode ? 'Untitled Funnel' : isTemplateMode ? 'Untitled Theme Part' : 'Untitled Page'),
      slug: serverPage.slug || '',
      templateType: isTemplateMode ? serverPage.type || 'SECTION_BLOCK' : '',
      excerpt: serverPage.excerpt || serverPage.description || '',
      status: serverPage.status || 'DRAFT',
      layoutMode: isFunnelMode || isTemplateMode ? 'CANVAS' : serverPage.layoutMode || 'DEFAULT',
      hideAnnouncementBar: Boolean(serverPage.hideAnnouncementBar),
      transparentHeader: Boolean(serverPage.transparentHeader),
      isHomepage: Boolean(serverPage.isHomepage),
      seoTitle: isFunnelMode ? serverPage.seo?.metaTitle || '' : serverPage.seoTitle || '',
      seoDescription: isFunnelMode ? serverPage.seo?.metaDescription || '' : serverPage.seoDescription || '',
    });
    let normalized = normalizeBuilderData(
      serverPage.builderData,
      isFunnelMode ? 'CANVAS' : serverPage.layoutMode || 'DEFAULT'
    );
    if (isFunnelMode && (!normalized.sections || normalized.sections.length === 0)) {
      normalized = buildFunnelBuilderData(serverPage);
    }
    const shouldAutoSeedThemeHome =
      !isFunnelMode &&
      !isTemplateMode &&
      (!normalized.sections || normalized.sections.length === 0) &&
      (Boolean(location.state?.autoSeedTheme) || Boolean(serverPage.isHomepage));
    if (shouldAutoSeedThemeHome) {
      const targetTheme = location.state?.autoSeedTheme || activeTheme;
      normalized = buildThemeHomepageBuilderData(targetTheme, siteThemeConfig);
      setBuilderData(normalized);
      setHistoryPast([]);
      setHistoryFuture([]);
      setDirty(true);
      setImportThemeId(targetTheme);
      toast.success(
        `Loaded "${getThemeLabel(targetTheme)}" homepage layout — customize & click Publish!`
      );
      return;
    }
    setBuilderData(normalized);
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
      const nextBuilderData = {
        ...builderData,
        pageSettings: {
          ...(builderData.pageSettings || {}),
          layoutMode: meta.layoutMode,
        },
      };
      let updated;
      if (isFunnelMode) {
        const mappedStatus =
          overrideStatus === 'PUBLISHED'
            ? 'ACTIVE'
            : overrideStatus === 'DRAFT'
            ? 'DRAFT'
            : meta.status;
        const res = await funnelApi.updateFunnel(meta._id, {
          title: meta.title,
          slug: meta.slug,
          status: mappedStatus,
          seo: {
            ...(serverFunnel?.seo || {}),
            metaTitle: meta.seoTitle,
            metaDescription: meta.seoDescription,
          },
          builderVersion: 2,
          builderData: nextBuilderData,
        });
        updated = res.funnel;
        queryClient.invalidateQueries({ queryKey: ['admin', 'funnel', id] });
        queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
        queryClient.invalidateQueries({ queryKey: ['funnel', 'public'] });
      } else if (isTemplateMode) {
        const mappedStatus =
          overrideStatus === 'PUBLISHED'
            ? 'ACTIVE'
            : overrideStatus === 'DRAFT'
            ? 'DRAFT'
            : meta.status;
        updated = await adminApi.updateAdminCmsTemplate(meta._id, {
          name: meta.title,
          slug: meta.slug,
          description: meta.excerpt,
          status: mappedStatus,
          builderData: {
            ...nextBuilderData,
            pageSettings: {
              ...(nextBuilderData.pageSettings || {}),
              customizedInBuilder: true,
            },
          },
        });
        queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'templates'] });
        queryClient.invalidateQueries({ queryKey: ACTIVE_THEME_PARTS_KEY });
      } else {
        updated = await adminApi.updateAdminCmsPage(meta._id, {
          ...meta,
          status,
          builderData: nextBuilderData,
          revisionLabel: status === 'PUBLISHED' ? 'Published snapshot' : 'Draft snapshot',
        });
        queryClient.invalidateQueries({ queryKey: ['cms'] });
      }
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
      toast.success(
        isFunnelMode
          ? overrideStatus === 'PUBLISHED'
            ? 'Funnel published live!'
            : 'Funnel draft saved'
          : isTemplateMode
          ? overrideStatus === 'PUBLISHED'
            ? 'Theme part saved & LIVE on storefront!'
            : 'Theme part draft saved'
          : status === 'PUBLISHED'
          ? 'Page published live!'
          : 'Draft saved'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save page');
    } finally {
      setSaving(false);
    }
  };

  // --- Layout Operations ---
  const addStarterSection = (starterId) => {
    const sec = createStarterSection(starterId);
    commitBuilderData((draft) => {
      draft.sections.push(sec);
      return draft;
    });
    setSelection({ kind: 'SECTION', id: sec.id });
    setShowSectionPicker(false);
    toast.success('Starter section added');
  };

  const copyWidgetStyle = (widget) => {
    if (!widget) return;
    setCopiedStyle(cloneDeep(widget.style || {}));
    toast.success('Style copied');
  };

  const pasteWidgetStyle = (secId, colId, wId) => {
    if (!copiedStyle) return;
    commitBuilderData((draft) => {
      const col = draft.sections.find((s) => s.id === secId)?.columns?.find((c) => c.id === colId);
      const w = col?.widgets?.find((x) => x.id === wId);
      if (w) w.style = { ...(w.style || {}), ...cloneDeep(copiedStyle) };
      return draft;
    });
    toast.success('Style pasted');
  };

  const resetWidgetStyle = (secId, colId, wId) => {
    commitBuilderData((draft) => {
      const col = draft.sections.find((s) => s.id === secId)?.columns?.find((c) => c.id === colId);
      const w = col?.widgets?.find((x) => x.id === wId);
      if (w) w.style = { align: { desktop: 'left', mobile: 'left' }, color: '#1F171A' };
      return draft;
    });
  };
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
      const files = await adminApi.uploadImages([file], {
        preset: 'original',
        fit: 'inside',
        quality: 82,
      });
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
    const contextCatalog = WIDGET_CATALOG.filter((w) => {
      if (w.onlyContext === 'FUNNEL' && !isFunnelMode) return false;
      return true;
    });
    const q = widgetQuery.trim().toLowerCase();
    if (!q) return contextCatalog;
    return contextCatalog.filter(
      (w) => w.label.toLowerCase().includes(q) || w.desc.toLowerCase().includes(q)
    );
  }, [widgetQuery, isFunnelMode]);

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
          to={backRoute}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {isFunnelMode ? 'Back to Funnels' : isTemplateMode ? 'Back to Theme Builder' : 'Back to Pages'}
        </Link>
      </div>
    );
  }

  const canvasMaxWidth =
    previewMode === 'mobile' ? '390px' : previewMode === 'tablet' ? '768px' : '100%';

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#EFECE9]">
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
              navigate(backRoute);
            }}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            title={isFunnelMode ? 'Back to Funnels' : isTemplateMode ? 'Back to Theme Builder' : 'Back to Pages'}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-bold text-slate-900">{meta.title}</h1>
              {isTemplateMode && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                  {meta.templateType || 'THEME'} · {meta.status}
                </span>
              )}
              {isFunnelMode && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    meta.status === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : meta.status === 'PAUSED'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-[#F9EEF1] text-[#C25972]'
                  }`}
                >
                  Funnel · {meta.status}
                </span>
              )}
              {dirty && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                  Unsaved
                </span>
              )}
            </div>
            <p className="truncate font-mono text-[10px] text-slate-400">
              {isFunnelMode ? `/lp/${meta.slug}` : isTemplateMode ? `theme-part/${meta.templateType}` : `/page/${meta.slug}`}
            </p>
          </div>
        </div>

        {/* Center Controls: Layout Mode + Viewport Toggle */}
        <div className="hidden items-center gap-2 md:flex">
          {!isFunnelMode && !isTemplateMode && (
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
          )}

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
          <div className="hidden items-center gap-0.5 border-l border-slate-200 pl-2 lg:flex">
            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              title={leftOpen ? 'Hide Widgets Panel' : 'Show Widgets Panel'}
              className={`rounded-lg p-1.5 transition ${
                leftOpen ? 'text-slate-600 hover:bg-slate-100' : 'bg-slate-900 text-white'
              }`}
            >
              {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleFullCanvas}
              title={isFullCanvas ? 'Exit Full Page Canvas' : 'Full Page Canvas (Elementor Mode)'}
              className={`rounded-lg p-1.5 transition ${
                isFullCanvas ? 'bg-[#B76E79] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {isFullCanvas ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRightOpen((v) => !v)}
              title={rightOpen ? 'Hide Inspector Panel' : 'Show Inspector Panel'}
              className={`hidden rounded-lg p-1.5 transition xl:inline-flex ${
                rightOpen ? 'text-slate-600 hover:bg-slate-100' : 'bg-slate-900 text-white'
              }`}
            >
              {rightOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAiGenerator(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#1F171A] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#C25972]"
            title="Generate full page or sections from an AI command"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Generate</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAiCloner(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E8CBD3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#C25972] hover:bg-[#F9EEF1]"
            title="AI Clone Design from URL, Screenshot, or HTML"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Clone</span>
          </button>
          {isFunnelMode && (
            <button
              type="button"
              onClick={() => setShowFunnelSetupModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                (serverFunnel?.packages?.length || 0) === 0
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'border-[#E8CBD3] bg-[#F9EEF1] text-[#1F171A] hover:bg-[#F3E2E7]'
              }`}
              title="Configure Funnel Packages, Order Bumps & Shipping"
            >
              <Package className="h-3.5 w-3.5 text-[#C25972]" />
              <span className="hidden sm:inline">Packages &amp; Checkout</span>
              <span className="rounded-full bg-white px-1.5 py-0.2 text-[10px] font-bold text-[#C25972]">
                {serverFunnel?.packages?.length || 0}
              </span>
            </button>
          )}
          {!isFunnelMode && !isTemplateMode && (
            <button
              type="button"
              onClick={async () => {
                const hasExisting = (builderData?.sections?.length || 0) > 0;
                if (hasExisting) {
                  const ok = await confirm({
                    title: `Sync with "${getThemeLabel(activeTheme)}"?`,
                    message: `Replace current ${builderData.sections.length} section(s) with the exact editable "${getThemeLabel(activeTheme)}" homepage design? (You can Undo anytime before publishing.)`,
                    confirmLabel: 'Sync Theme Design',
                    danger: false,
                  });
                  if (!ok) return;
                }
                const seeded = buildThemeHomepageBuilderData(activeTheme, siteThemeConfig);
                commitBuilderData(() => seeded);
                setSelection(null);
                toast.success(
                  `Synced "${getThemeLabel(activeTheme)}" design — click Publish to go live!`
                );
              }}
              className="hidden items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 md:inline-flex"
              title={`Load exact "${getThemeLabel(activeTheme)}" theme homepage layout`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Match Theme
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 md:inline-flex"
            title="Template Library & JSON Export/Import"
          >
            <LayoutTemplate className="h-3.5 w-3.5" /> Templates
          </button>
          {!isFunnelMode && !isTemplateMode && (
            <button
              type="button"
              onClick={() => setShowRevisionsDrawer(true)}
              className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:inline-flex"
              title="Revision History"
            >
              <History className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelection(null)}
            className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            title={isFunnelMode ? 'Funnel Settings' : isTemplateMode ? 'Theme Part Settings' : 'Page Settings'}
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
          {isTemplateMode ? (
            <button
              type="button"
              onClick={() => setShowTemplatePreview(true)}
              className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
              title="Live Preview (includes unsaved changes)"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Preview
            </button>
          ) : (
            <a
              href={
                isFunnelMode
                  ? `/lp/${meta.slug}${meta.status !== 'ACTIVE' ? '?preview=1' : ''}`
                  : meta.isHomepage
                  ? '/'
                  : `/page/${meta.slug}`
              }
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Preview
            </a>
          )}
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
            className="inline-flex items-center gap-1 rounded-lg bg-[#1F171A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#C25972] disabled:opacity-50"
          >
            {saving
              ? 'Saving...'
              : isFunnelMode
              ? meta.status === 'ACTIVE'
                ? 'Update Live'
                : 'Publish Live'
              : 'Publish'}
          </button>
        </div>
      </header>

      {/* AI CLONE WARNINGS BANNER */}
      {aiWarnings.length > 0 && (
        <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2 text-xs text-amber-950">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <div className="min-w-0 space-y-0.5">
                <p className="font-bold">
                  AI Clone Notes &amp; Builder Limitations ({aiWarnings.length})
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-amber-900">
                  {aiWarnings.map((w, idx) => (
                    <span key={idx}>
                      • <strong>{w.feature}</strong>
                      {w.reason ? `: ${w.reason}` : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAiWarnings([])}
              className="rounded p-1 text-amber-700 hover:bg-amber-100"
              title="Dismiss notes"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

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

      {/* Mobile drawer toggle strip */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold xl:hidden">
        <button
          type="button"
          onClick={() => setMobilePanel((p) => (p === 'left' ? null : 'left'))}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 lg:hidden ${
            mobilePanel === 'left'
              ? 'border-[#B76E79] bg-[#F9EEF1] text-[#1F171A]'
              : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" /> Widgets
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel((p) => (p === 'right' ? null : 'right'))}
          className={`ml-auto inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
            mobilePanel === 'right'
              ? 'border-[#B76E79] bg-[#F9EEF1] text-[#1F171A]'
              : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          Inspector
        </button>
      </div>

      {/* 3-PANEL STUDIO BODY */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {mobilePanel && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/40 xl:hidden"
            onClick={() => setMobilePanel(null)}
          />
        )}
        {/* LEFT PANEL: WIDGETS / NAVIGATOR */}
        <aside
          className={`${
            mobilePanel === 'left'
              ? 'fixed inset-y-0 left-0 z-40 flex w-[85vw] max-w-[300px] shadow-2xl lg:static lg:z-auto lg:w-64 lg:shadow-none'
              : leftOpen
                ? 'hidden lg:flex lg:w-64'
                : 'hidden'
          } shrink-0 flex-col border-r border-slate-200 bg-white`}
        >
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
        <main
          className={`relative flex min-h-0 min-w-0 flex-1 flex-col items-center overflow-y-auto ${
            isFullCanvas && previewMode === 'desktop'
              ? 'p-0 pb-16'
              : 'p-3 pb-16 sm:p-5 sm:pb-20'
          }`}
        >
          {/* Elementor-style Floating Edge Toggle Handles (Desktop) */}
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            title={leftOpen ? 'Hide Widgets Panel' : 'Open Widgets Panel'}
            className="fixed left-0 top-1/2 z-30 hidden h-12 w-5 -translate-y-1/2 items-center justify-center rounded-r-lg border border-l-0 border-slate-300 bg-white/95 text-slate-500 shadow-md backdrop-blur-sm transition hover:w-6 hover:bg-slate-900 hover:text-white lg:flex"
            style={leftOpen ? { left: '16rem' } : { left: '0' }}
          >
            {leftOpen ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            title={rightOpen ? 'Hide Inspector Panel' : 'Open Inspector Panel'}
            className="fixed right-0 top-1/2 z-30 hidden h-12 w-5 -translate-y-1/2 items-center justify-center rounded-l-lg border border-r-0 border-slate-300 bg-white/95 text-slate-500 shadow-md backdrop-blur-sm transition hover:w-6 hover:bg-slate-900 hover:text-white xl:flex"
            style={rightOpen ? { right: '18rem' } : { right: '0' }}
          >
            {rightOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
          </button>
          <div
            className={`w-full shrink-0 bg-white transition-all duration-200 ${
              isFullCanvas && previewMode === 'desktop'
                ? 'border-0 shadow-none'
                : 'rounded-2xl border border-slate-300/70 shadow-sm'
            }`}
            style={{ maxWidth: canvasMaxWidth }}
          >
            <PageBuilderRenderer
              builderData={builderData}
              pageId={meta._id}
              pageSlug={meta.slug}
              previewMode={previewMode}
              isEditing
              funnelContext={
                isFunnelMode
                  ? {
                      funnel: serverFunnel,
                      onOpenFunnelSetup: () => setShowFunnelSetupModal(true),
                    }
                  : null
              }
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
              copiedStyle={copiedStyle}
              onCopyWidgetStyle={copyWidgetStyle}
              onPasteWidgetStyle={pasteWidgetStyle}
              onResetWidgetStyle={resetWidgetStyle}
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
                <div className="mx-auto max-w-2xl space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Ready Section Starters
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {SECTION_STARTERS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => addStarterSection(st.id)}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-[#C25972]"
                      >
                        <p className="text-xs font-bold text-[#1F171A]">{st.label}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{st.desc}</p>
                      </button>
                    ))}
                  </div>
                  <p className="pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Or Blank Column Structure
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
        <aside
          className={`${
            mobilePanel === 'right'
              ? 'fixed inset-y-0 right-0 z-40 flex w-[88vw] max-w-[320px] shadow-2xl xl:static xl:z-auto xl:w-72 xl:shadow-none'
              : rightOpen
                ? 'hidden xl:flex xl:w-72'
                : 'hidden'
          } shrink-0 flex-col border-l border-slate-200 bg-white`}
        >
          <div className="border-b border-slate-200 px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#C25972]">
              {selected ? `${selected.kind} Inspector` : isFunnelMode ? 'Funnel Settings' : isTemplateMode ? 'Theme Part Settings' : 'Page Settings'}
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
              <div className="space-y-2 rounded-xl border border-[#E8CBD3] bg-[#F9EEF1]/80 p-3">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1F171A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#C25972]" /> AI Page Generator
                </p>
                <p className="text-[11px] text-[#6B5B61]">
                  কমান্ড লিখে সম্পূর্ণ পেজ বা নতুন সেকশন জেনারেট করুন।
                </p>
                <button
                  type="button"
                  onClick={() => setShowAiGenerator(true)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1F171A] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#C25972]"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Generate with AI
                </button>
              </div>
              {isTemplateMode && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                  {meta.templateType || 'THEME'} · {meta.status}
                </span>
              )}
              {isFunnelMode && (
                <div className="space-y-2 rounded-xl border border-[#E8CBD3] bg-[#F9EEF1] p-3">
                  <p className="text-[11px] font-bold text-[#1F171A]">
                    Commerce &amp; Checkout ({serverFunnel?.packages?.length || 0} pkgs ·{' '}
                    {serverFunnel?.orderBumps?.length || 0} bumps)
                  </p>
                  <p className="text-[11px] text-[#6B5B61]">
                    Configure offer tiers, order bumps, delivery charges, and WhatsApp/Call hotlines.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowFunnelSetupModal(true)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1F171A] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#C25972]"
                  >
                    <Package className="h-3.5 w-3.5" /> Configure Packages &amp; Checkout
                  </button>
                </div>
              )}

              <Field label={isFunnelMode ? 'Funnel Title' : 'Page Title'}>
                <input
                  value={meta.title}
                  onChange={(e) => {
                    setMeta((m) => ({ ...m, title: e.target.value }));
                    setDirty(true);
                  }}
                  className={inputCls}
                />
              </Field>
              <Field label={isFunnelMode ? 'Funnel URL Slug (/lp/...)' : 'URL Slug'}>
                <input
                  value={meta.slug}
                  onChange={(e) => {
                    setMeta((m) => ({ ...m, slug: e.target.value }));
                    setDirty(true);
                  }}
                  className={`${inputCls} font-mono`}
                />
              </Field>

              {isFunnelMode ? (
                <Field label="Funnel Status">
                  <CustomSelect
                    value={meta.status || 'DRAFT'}
                    onChange={(v) => {
                      setMeta((m) => ({ ...m, status: v }));
                      setDirty(true);
                    }}
                    options={[
                      { value: 'DRAFT', label: 'Draft (Preview Only)' },
                      { value: 'ACTIVE', label: 'Active (Publicly Live)' },
                      { value: 'PAUSED', label: 'Paused (Temporarily Closed)' },
                    ]}
                  />
                </Field>
              ) : isTemplateMode ? null : (
                <>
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
                  <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
                    <p className="text-[11px] font-bold text-indigo-950">
                      Import Theme Homepage Layout
                    </p>
                    <p className="text-[10px] text-indigo-900/75">
                      Load editable sections matching any storefront theme (uses your saved colors, hero text &amp; images).
                    </p>
                    <CustomSelect
                      value={importThemeId}
                      onChange={setImportThemeId}
                      options={THEME_HOMEPAGE_OPTIONS.map((opt) => ({
                        value: opt.id,
                        label: `${opt.label}${opt.id === activeTheme ? ' (Active)' : ''}`,
                      }))}
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const hasExisting = (builderData?.sections?.length || 0) > 0;
                        if (hasExisting) {
                          const ok = await confirm({
                            title: 'Replace canvas with theme layout?',
                            message: `Current ${builderData.sections.length} section(s) will be replaced with "${getThemeLabel(importThemeId)}" sections. You can Undo or revert before publishing.`,
                            confirmLabel: 'Load Theme Layout',
                            danger: true,
                          });
                          if (!ok) return;
                        }
                        const seeded = buildThemeHomepageBuilderData(
                          importThemeId,
                          siteThemeConfig
                        );
                        commitBuilderData(() => seeded);
                        setSelection(null);
                        toast.success(
                          `Loaded "${getThemeLabel(importThemeId)}" layout — click Publish to go live!`
                        );
                      }}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-bold text-white hover:bg-indigo-700"
                    >
                      <LayoutTemplate className="h-3.5 w-3.5" /> Load Selected Theme
                    </button>
                  </div>
                </>
              )}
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
              <BuilderAssetsSettings
                pageSettings={builderData.pageSettings || {}}
                onPatchPageSettings={(patch) =>
                  commitBuilderData((d) => {
                    d.pageSettings = { ...(d.pageSettings || {}), ...patch };
                    return d;
                  })
                }
              />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <AiElementCommandBar
                kind={selected.kind}
                element={
                  selected.kind === 'WIDGET'
                    ? selected.widget
                    : selected.kind === 'SECTION'
                    ? selected.section
                    : selected.column
                }
                onApplied={(updatedElement) => {
                  updateSelected((target) => {
                    Object.keys(target).forEach((k) => {
                      if (!(k in updatedElement)) delete target[k];
                    });
                    Object.assign(target, updatedElement);
                  });
                }}
              />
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
                  <SectionInspectorPanel
                    section={selected.section}
                    tab={inspectorTab}
                    previewMode={previewMode}
                    onPreviewModeChange={setPreviewMode}
                    onUpdate={updateSelected}
                    onUploadImage={handleUploadImage}
                    uploading={uploading}
                    onChangeColumnsPreset={(presetId) =>
                      commitBuilderData((draft) => {
                        const idx = draft.sections.findIndex((s) => s.id === selected.section.id);
                        if (idx >= 0) {
                          draft.sections[idx] = applySectionColumnPreset(draft.sections[idx], presetId);
                        }
                        return draft;
                      })
                    }
                  />
                )}

                {/* COLUMN INSPECTOR */}
                {selected.kind === 'COLUMN' && (
                  <ColumnInspectorPanel
                    column={selected.column}
                    tab={inspectorTab}
                    previewMode={previewMode}
                    onPreviewModeChange={setPreviewMode}
                    onUpdate={updateSelected}
                    onUploadImage={handleUploadImage}
                    uploading={uploading}
                  />
                )}

                {/* WIDGET INSPECTOR */}
                {selected.kind === 'WIDGET' && (
                  <>
                    {inspectorTab === 'CONTENT' && (
                      <DynamicWidgetInspector
                        widget={selected.widget}
                        onUploadImage={handleUploadImage}
                        uploading={uploading}
                        onOpenFunnelSetup={
                          isFunnelMode ? () => setShowFunnelSetupModal(true) : undefined
                        }
                        onPatch={(patch) =>
                          updateSelected((w) => {
                            w.content = { ...(w.content || {}), ...patch };
                          })
                        }
                      />
                    )}
                    {inspectorTab === 'STYLE' && (
                      <WidgetStylePanel
                        widget={selected.widget}
                        previewMode={previewMode}
                        onPreviewModeChange={setPreviewMode}
                        onUpdate={updateSelected}
                        onUploadImage={handleUploadImage}
                        uploading={uploading}
                      />
                    )}
                    {inspectorTab === 'ADVANCED' && (
                      <WidgetAdvancedPanel
                        widget={selected.widget}
                        previewMode={previewMode}
                        onPreviewModeChange={setPreviewMode}
                        onUpdate={updateSelected}
                      />
                    )}
                  </>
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
        isFunnelMode={isFunnelMode}
        onApplyLocal={
          isFunnelMode
            ? (sections, applyMode, nextPageSettings) => {
                commitBuilderData((draft) => {
                  if (applyMode === 'APPEND') {
                    draft.sections = [...(draft.sections || []), ...sections];
                  } else {
                    draft.sections = sections;
                    if (nextPageSettings?.background) {
                      draft.pageSettings.background = nextPageSettings.background;
                    }
                  }
                  return draft;
                });
                setSelection(null);
              }
            : undefined
        }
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

      <AiPageGeneratorModal
        open={showAiGenerator}
        onClose={() => setShowAiGenerator(false)}
        mode={isFunnelMode ? 'FUNNEL' : 'PAGE'}
        existingTitle={meta.title}
        existingSectionsCount={builderData?.sections?.length || 0}
        onApply={(sections, applyMode, nextPageSettings) => {
          commitBuilderData((draft) => {
            if (applyMode === 'APPEND') {
              draft.sections = [...(draft.sections || []), ...sections];
            } else {
              draft.sections = sections;
              if (nextPageSettings?.background) {
                draft.pageSettings.background = nextPageSettings.background;
              }
              if (typeof nextPageSettings?.customCss === 'string' && nextPageSettings.customCss) {
                draft.pageSettings.customCss = nextPageSettings.customCss;
              }
            }
            return draft;
          });
          setSelection(null);
        }}
      />

      <AiFunnelClonerModal
        open={showAiCloner}
        onClose={() => setShowAiCloner(false)}
        targetContext={isFunnelMode ? 'FUNNEL' : 'PAGE'}
        insideBuilder
        onApplyToCanvas={(sections, applyMode, nextPageSettings, warnings) => {
          commitBuilderData((draft) => {
            if (applyMode === 'APPEND') {
              draft.sections = [...(draft.sections || []), ...sections];
            } else {
              draft.sections = sections;
              if (nextPageSettings?.background) {
                draft.pageSettings.background = nextPageSettings.background;
              }
            }
            return draft;
          });
          setSelection(null);
          setAiWarnings(Array.isArray(warnings) ? warnings : []);
          toast.success(
            applyMode === 'APPEND'
              ? 'AI sections appended to canvas!'
              : 'AI page design loaded onto canvas!'
          );
        }}
      />

      {isFunnelMode && (
        <FunnelCommerceModal
          open={showFunnelSetupModal}
          onClose={() => setShowFunnelSetupModal(false)}
          initialFunnel={serverFunnel}
          insideBuilder
          onSaved={(saved) => {
            setMeta((m) => ({
              ...m,
              title: saved.title || m.title,
              slug: saved.slug || m.slug,
              seoTitle: saved.seo?.metaTitle || m.seoTitle,
              seoDescription: saved.seo?.metaDescription || m.seoDescription,
            }));
            queryClient.invalidateQueries({ queryKey: ['admin', 'funnel', id] });
            queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
            queryClient.invalidateQueries({ queryKey: ['funnel', 'public'] });
          }}
        />
      )}

      {!isFunnelMode && (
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
      )}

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
                      navigate(backRoute);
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
                      navigate(backRoute);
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

      {showTemplatePreview && (
        <div className="fixed inset-0 z-[120] flex flex-col bg-slate-100">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shadow-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-bold text-slate-900">
                Live Preview: {meta.title}
              </span>
              <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                {meta.type || 'TEMPLATE'}
              </span>
            </div>

            <div className="flex items-center gap-2">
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
              <button
                type="button"
                onClick={() => setShowTemplatePreview(false)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" /> Close
              </button>
            </div>
          </div>

          <div className="flex flex-1 justify-center overflow-y-auto p-0 sm:p-4">
            <div
              className="w-full bg-white shadow-sm transition-all duration-200"
              style={{
                maxWidth:
                  previewMode === 'mobile' ? '390px' : previewMode === 'tablet' ? '768px' : '100%',
              }}
            >
              <PageBuilderRenderer
                builderData={builderData}
                pageId={meta._id}
                pageSlug={meta.slug}
                previewMode={previewMode}
                isEditing={false}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
