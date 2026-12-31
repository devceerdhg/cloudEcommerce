import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ClipboardCheck,
  FileText,
  Images,
  Languages,
  LayoutTemplate,
  PackageCheck,
  Palette,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { storeConfigApi } from '../../api/storeConfig.api';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';
import { MediaPickerModal } from './components/MediaPickerModal';
import {
  BORDER_STYLE_OPTIONS,
  COURIER_SLIP_LAYOUT_OPTIONS,
  DEFAULT_INVOICE_CONFIG,
  FONT_SIZE_OPTIONS,
  FOOTER_ALIGN_OPTIONS,
  HEADER_LAYOUT_OPTIONS,
  INVOICE_FONT_OPTIONS,
  INVOICE_LABEL_PRESETS,
  INVOICE_TEMPLATES,
  PAGE_MARGIN_OPTIONS,
  PAPER_SIZE_OPTIONS,
  buildSamplePreviewOrders,
  extractStoreBrandDefaults,
  resolveInvoiceConfig,
} from '../../utils/invoiceDefaults';
import {
  buildCourierSlipsDocumentHtml,
  buildInvoicesDocumentHtml,
  buildPicklistDocumentHtml,
  printCourierPackingSlips,
  printOrderInvoices,
  printOrderPicklist,
} from '../../utils/invoicePrinter';

const CONFIG_CACHE_KEY = 'maison-rose-store-config-v1';

const TABS = [
  { id: 'templates', label: 'Templates & Design', icon: LayoutTemplate },
  { id: 'content', label: 'Invoice Content', icon: FileText },
  { id: 'picklist', label: 'Picklist / Checklist', icon: ClipboardCheck },
  { id: 'courier-slip', label: 'Courier Slip', icon: PackageCheck },
];

const VISIBILITY_FIELDS = [
  { key: 'showLogo', label: 'Show Store Logo' },
  { key: 'showTagline', label: 'Show Tagline' },
  { key: 'showCompanyAddress', label: 'Show Business Address' },
  { key: 'showPhone', label: 'Show Phone Number' },
  { key: 'showEmail', label: 'Show Support Email' },
  { key: 'showWebsite', label: 'Show Website' },
  { key: 'showTaxId', label: 'Show BIN / Tax ID' },
  { key: 'showItemIndex', label: 'Show Item Serial (#)' },
  { key: 'showProductImage', label: 'Show Product Thumbnails' },
  { key: 'showSku', label: 'Show Product SKU' },
  { key: 'showVariant', label: 'Show Variant Details' },
  { key: 'showUnitPrice', label: 'Show Unit Price Column' },
  { key: 'showPaymentInfo', label: 'Show Payment Method & Status' },
  { key: 'showPaymentSummary', label: 'Show Paid & Amount Due' },
  { key: 'showOrderStatus', label: 'Show Order Status' },
  { key: 'showCourierTracking', label: 'Show Courier Tracking' },
  { key: 'showCustomerNote', label: 'Show Customer Note' },
  { key: 'showCustomFields', label: 'Show Custom Checkout Fields' },
  { key: 'showBarcode', label: 'Show Order Barcode' },
  { key: 'showWatermark', label: 'Show Watermark Text' },
  { key: 'showSignature', label: 'Show Signature Line' },
  { key: 'showReturnPolicy', label: 'Show Return Policy Note' },
  { key: 'showThankYou', label: 'Show Thank-You Message' },
];

const ACCENT_PRESETS = ['#0F172A', '#4F46E5', '#C25972', '#0F766E', '#B45309', '#111827'];

function persistInvoiceCache(invoiceConfig) {
  try {
    const raw = localStorage.getItem(CONFIG_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    localStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify({ ...parsed, invoiceConfig }));
  } catch {
    // ignore storage quota errors
  }
}

function getPaperBadgeLabel(previewMode, cfg) {
  if (previewMode === 'picklist') return 'A4 Picklist';
  if (previewMode === 'slip') {
    const map = {
      LABEL_4X6: '4×6" Label',
      A5: 'A5 Slip',
      A4_TWO_UP: 'A4 (2 Slips)',
    };
    return map[cfg.courierSlip?.layout] || '4×6" Label';
  }
  const map = {
    A4: 'A4 Page',
    A5: 'A5 Compact',
    THERMAL_80: '80mm Thermal',
  };
  return cfg.templateId === 'thermal-compact' ? '80mm Thermal' : map[cfg.paperSize] || 'A4 Page';
}

function TemplateThumbnail({ tpl }) {
  const [primary, tint] = tpl.swatches;
  const isThermal = tpl.id === 'thermal-compact';
  const isModern = tpl.id === 'modern-band';
  const isCorporate = tpl.id === 'corporate-ledger';

  return (
    <div className="flex h-16 w-14 shrink-0 flex-col justify-between overflow-hidden rounded-lg border border-slate-200 bg-white p-1.5">
      {isThermal ? (
        <>
          <div className="mx-auto h-1.5 w-8 rounded-full" style={{ backgroundColor: primary }} />
          <div className="border-t border-dashed border-slate-300" />
          <div className="space-y-1">
            <div className="h-1 w-full rounded bg-slate-200" />
            <div className="h-1 w-4/5 rounded bg-slate-200" />
          </div>
          <div className="border-t border-dashed border-slate-300" />
          <div className="ml-auto h-1.5 w-6 rounded" style={{ backgroundColor: primary }} />
        </>
      ) : (
        <>
          <div
            className="h-3 w-full rounded-xs"
            style={{
              backgroundColor: isModern ? primary : tint,
              borderBottom: isModern ? 'none' : `2px solid ${primary}`,
            }}
          />
          <div className="space-y-1">
            <div
              className="h-1.5 w-full rounded-xs"
              style={{
                backgroundColor: tint,
                border: isCorporate ? `1px solid ${primary}` : 'none',
              }}
            />
            <div className="h-1 w-4/5 rounded bg-slate-200" />
            <div className="h-1 w-3/5 rounded bg-slate-200" />
          </div>
          <div className="ml-auto h-2 w-5 rounded-xs" style={{ backgroundColor: primary }} />
        </>
      )}
    </div>
  );
}

export function AdminPrintStudioPage() {
  const { confirm } = useConfirm();
  const logoInputRef = useRef(null);

  const currentUser = useAuthStore((s) => s.user);
  const canEdit = hasPermission(currentUser, 'print.templates_manage');
  const canPrint = hasPermission(currentUser, 'print.invoices_labels');

  const rawConfig = useAdminMockStore((s) => s.invoiceConfig);
  const generalSettings = useAdminMockStore((s) => s.generalSettings);
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const hydrated = useAdminMockStore((s) => s.hydrated);

  const storeDefaults = useMemo(
    () => extractStoreBrandDefaults(generalSettings, siteThemeConfig),
    [generalSettings, siteThemeConfig]
  );

  const savedConfig = useMemo(
    () => resolveInvoiceConfig(rawConfig, generalSettings, siteThemeConfig),
    [rawConfig, generalSettings, siteThemeConfig]
  );

  const savedJson = useMemo(() => JSON.stringify(savedConfig), [savedConfig]);

  const [draft, setDraft] = useState(() => savedConfig);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('templates');
  const [previewMode, setPreviewMode] = useState('invoice');
  const [mobilePane, setMobilePane] = useState('controls');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const draftJson = useMemo(() => JSON.stringify(draft), [draft]);
  const isDirty = draftJson !== savedJson;

  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  // Sync draft cleanly when store config hydrates from server, without overwriting active edits
  useEffect(() => {
    if (!isDirtyRef.current) {
      setDraft(savedConfig);
    }
  }, [savedJson, hydrated, savedConfig]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    if (!isDirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const patchDraft = (patch) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const patchContent = (patch) => {
    setDraft((prev) => ({
      ...prev,
      content: { ...prev.content, ...patch },
    }));
  };

  const patchVisibility = (patch) => {
    setDraft((prev) => ({
      ...prev,
      visibility: { ...prev.visibility, ...patch },
    }));
  };

  const patchPicklist = (patch) => {
    setDraft((prev) => ({
      ...prev,
      picklist: { ...prev.picklist, ...patch },
    }));
  };

  const patchCourierSlip = (patch) => {
    setDraft((prev) => ({
      ...prev,
      courierSlip: { ...prev.courierSlip, ...patch },
    }));
  };

  const applyTemplateToDraft = (templateId) => {
    const tpl = INVOICE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setDraft((prev) => ({
      ...prev,
      templateId: tpl.id,
      ...tpl.defaults,
    }));
    toast.success(`Previewing ${tpl.name} — click Save Changes to apply`);
  };

  const handleSyncFromSettings = () => {
    setDraft((prev) => ({
      ...prev,
      currencySymbol: storeDefaults.currencySymbol || prev.currencySymbol,
      content: {
        ...prev.content,
        companyName: storeDefaults.companyName || prev.content.companyName,
        tagline: storeDefaults.tagline || prev.content.tagline,
        logoUrl: storeDefaults.logoUrl || prev.content.logoUrl,
        phone: storeDefaults.phone || prev.content.phone,
        email: storeDefaults.email || prev.content.email,
        website: storeDefaults.website || prev.content.website,
        address: storeDefaults.address || prev.content.address,
      },
    }));
    toast.success('Synced store info from Settings — click Save Changes to apply');
  };

  const handleApplyLabelPreset = (lang) => {
    const preset = INVOICE_LABEL_PRESETS[lang];
    if (!preset) return;
    patchContent(preset);
    toast.success(
      lang === 'bn'
        ? 'বাংলা লেবেল প্রয়োগ করা হয়েছে — সেভ করতে Save Changes চাপুন'
        : 'English labels applied — click Save Changes to apply'
    );
  };

  const handleTabSwitch = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'picklist') setPreviewMode('picklist');
    else if (tabId === 'courier-slip') setPreviewMode('slip');
    else setPreviewMode('invoice');
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const files = await adminApi.uploadImages([file], { preset: 'logo' });
      const uploadedUrl = files?.[0]?.url;
      if (uploadedUrl) {
        patchContent({ logoUrl: uploadedUrl });
        toast.success('Logo uploaded — click Save Changes to apply');
      } else {
        toast.error('Upload succeeded without a URL');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to upload logo');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    if (!canEdit || !isDirty || saving) return;
    setSaving(true);
    try {
      await storeConfigApi.updateConfig({ invoiceConfig: draft });
      useAdminMockStore.setState({ invoiceConfig: draft });
      persistInvoiceCache(draft);
      toast.success('Print templates saved successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save print templates');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(savedConfig);
    toast('Unsaved changes discarded');
  };

  const handleTestPrint = () => {
    const ok =
      previewMode === 'picklist'
        ? printOrderPicklist(sampleOrders, draft)
        : previewMode === 'slip'
          ? printCourierPackingSlips(sampleOrders, draft)
          : printOrderInvoices([sampleOrders[0]], draft);
    if (!ok) toast.error('Please allow pop-ups to print preview');
  };

  const handleReset = async () => {
    if (!canEdit) return;
    const ok = await confirm({
      title: 'Reset Invoice & Print Settings?',
      message:
        'This will restore default templates, labels, and layout options synced with your current Store Settings.',
      confirmText: 'Reset Defaults',
      tone: 'danger',
    });
    if (!ok) return;

    const freshDefaults = resolveInvoiceConfig(
      DEFAULT_INVOICE_CONFIG,
      generalSettings,
      siteThemeConfig
    );
    setSaving(true);
    try {
      await storeConfigApi.updateConfig({ invoiceConfig: freshDefaults });
      useAdminMockStore.setState({ invoiceConfig: freshDefaults });
      persistInvoiceCache(freshDefaults);
      setDraft(freshDefaults);
      toast.success('Print templates reset to store defaults');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset print templates');
    } finally {
      setSaving(false);
    }
  };

  const sampleOrders = useMemo(
    () => buildSamplePreviewOrders(generalSettings),
    [generalSettings]
  );

  const previewHtml = useMemo(() => {
    if (previewMode === 'picklist') {
      return buildPicklistDocumentHtml(sampleOrders, draft, { previewMode: true });
    }
    if (previewMode === 'slip') {
      return buildCourierSlipsDocumentHtml(sampleOrders, draft, { previewMode: true });
    }
    return buildInvoicesDocumentHtml([sampleOrders[0]], draft, { previewMode: true });
  }, [draft, previewMode, sampleOrders]);

  const slipAccentValue = draft.courierSlip?.accentColor || draft.accentColor;

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Invoices &amp; Print Studio
          </h1>
          <p className="text-xs text-slate-500">
            Customize invoice templates, store identity, warehouse picklists, and courier packing slips
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!canEdit ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-[11px] font-semibold text-slate-600">
              Read-only
            </span>
          ) : isDirty ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
              <AlertCircle className="h-3.5 w-3.5" /> Unsaved changes
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5" /> Saved
            </span>
          )}

          {canEdit && isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={saving}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Undo2 className="h-3.5 w-3.5" /> Discard
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || saving}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          )}

          {canPrint && (
            <button
              type="button"
              onClick={handleTestPrint}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Printer className="h-3.5 w-3.5" /> Test Print
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Mobile Mode Switcher (Edit Controls vs Live Preview) */}
      <div className="sticky top-16 z-20 flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane('controls')}
          className={`min-h-[38px] flex-1 rounded-xl px-3 text-xs font-semibold transition ${
            mobilePane === 'controls'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Edit Controls
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`min-h-[38px] flex-1 rounded-xl px-3 text-xs font-semibold transition ${
            mobilePane === 'preview'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Live Preview
        </button>
      </div>

      {/* Main Split: Controls + Sticky Live Preview */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Controls */}
        <div className={`min-w-0 space-y-4 lg:col-span-5 ${mobilePane === 'controls' ? 'block' : 'hidden lg:block'}`}>
          {/* Tabs */}
          <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabSwitch(t.id)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold whitespace-nowrap transition sm:flex-1 sm:px-2.5 ${
                    active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: TEMPLATES & DESIGN */}
          {activeTab === 'templates' && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Premade Invoice Templates ({INVOICE_TEMPLATES.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Selecting a template updates colors and paper layout while preserving your business text.
                </p>

                <div className="mt-3 space-y-2.5">
                  {INVOICE_TEMPLATES.map((tpl) => {
                    const selected = draft.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplateToDraft(tpl.id)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600/30'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <TemplateThumbnail tpl={tpl} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">{tpl.name}</span>
                            {selected && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                <Check className="h-3 w-3" /> Active
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">{tpl.description}</p>
                          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            {tpl.paperHint}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Colors & Typography */}
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Palette className="h-4 w-4 text-indigo-600" /> Colors, Layout &amp; Typography
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                    Accent Color Quick Presets
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {ACCENT_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => patchDraft({ accentColor: hex })}
                        aria-label={`Set accent color ${hex}`}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          String(draft.accentColor || '').toUpperCase() === hex
                            ? 'scale-110 border-slate-900'
                            : 'border-white shadow-sm'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="inv-accent-color"
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Accent Color
                    </label>
                    <input
                      id="inv-accent-color"
                      type="color"
                      value={draft.accentColor}
                      onChange={(e) => patchDraft({ accentColor: e.target.value })}
                      className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inv-secondary-color"
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Surface Tint
                    </label>
                    <input
                      id="inv-secondary-color"
                      type="color"
                      value={draft.secondaryColor}
                      onChange={(e) => patchDraft({ secondaryColor: e.target.value })}
                      className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inv-text-color"
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Text Color
                    </label>
                    <input
                      id="inv-text-color"
                      type="color"
                      value={draft.textColor}
                      onChange={(e) => patchDraft({ textColor: e.target.value })}
                      className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Font Family (Bengali + English)
                    </label>
                    <CustomSelect
                      value={draft.fontFamily}
                      onChange={(val) => patchDraft({ fontFamily: val })}
                      options={INVOICE_FONT_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Paper Size
                    </label>
                    <CustomSelect
                      value={draft.paperSize}
                      onChange={(val) => patchDraft({ paperSize: val })}
                      options={PAPER_SIZE_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Header Layout
                    </label>
                    <CustomSelect
                      value={draft.headerLayout || 'split'}
                      onChange={(val) => patchDraft({ headerLayout: val })}
                      options={HEADER_LAYOUT_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Page Margins
                    </label>
                    <CustomSelect
                      value={draft.pageMargin || 'normal'}
                      onChange={(val) => patchDraft({ pageMargin: val })}
                      options={PAGE_MARGIN_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Font Scale
                    </label>
                    <CustomSelect
                      value={draft.fontSize}
                      onChange={(val) => patchDraft({ fontSize: val })}
                      options={FONT_SIZE_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Footer Alignment
                    </label>
                    <CustomSelect
                      value={draft.footerAlign || 'left'}
                      onChange={(val) => patchDraft({ footerAlign: val })}
                      options={FOOTER_ALIGN_OPTIONS}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inv-currency-symbol"
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Currency Symbol
                    </label>
                    <input
                      id="inv-currency-symbol"
                      type="text"
                      maxLength={6}
                      value={draft.currencySymbol ?? ''}
                      onChange={(e) => patchDraft({ currencySymbol: e.target.value })}
                      placeholder={storeDefaults.currencySymbol || '৳'}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="flex flex-col justify-end gap-2 pb-1 text-xs font-medium text-slate-700">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.tableStriped)}
                        onChange={(e) => patchDraft({ tableStriped: e.target.checked })}
                      />
                      Striped Item Rows
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.roundedCorners)}
                        onChange={(e) => patchDraft({ roundedCorners: e.target.checked })}
                      />
                      Rounded Boxes &amp; Cards
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INVOICE CONTENT */}
          {activeTab === 'content' && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
              {/* Brand & Logo */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Store Header &amp; Logo</h2>
                  <button
                    type="button"
                    onClick={handleSyncFromSettings}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    <RefreshCw className="h-3 w-3" /> Sync from Store Settings
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {draft.content.logoUrl && (
                    <div className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-1">
                      <img
                        src={draft.content.logoUrl}
                        alt="Invoice logo preview"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    aria-label="Logo Image URL"
                    value={draft.content.logoUrl ?? ''}
                    onChange={(e) => patchContent({ logoUrl: e.target.value })}
                    placeholder="Logo Image URL (https://...)"
                    className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500 sm:w-auto sm:flex-1"
                  />
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                  <button
                    type="button"
                    onClick={() => setMediaPickerOpen(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Images className="h-3.5 w-3.5" />
                    Gallery
                  </button>
                  <button
                    type="button"
                    disabled={uploadingLogo}
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingLogo ? 'Uploading...' : 'Upload'}
                  </button>
                  {draft.content.logoUrl && (
                    <button
                      type="button"
                      onClick={() => patchContent({ logoUrl: '' })}
                      aria-label="Remove logo"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="inv-logo-height"
                    className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600"
                  >
                    <span>Logo Height</span>
                    <span className="tabular-nums">{draft.content.logoHeight}px</span>
                  </label>
                  <input
                    id="inv-logo-height"
                    type="range"
                    min={24}
                    max={80}
                    value={draft.content.logoHeight}
                    onChange={(e) => patchContent({ logoHeight: Number(e.target.value) })}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ['companyName', 'Store / Company Name', storeDefaults.companyName || 'Store Name'],
                    ['documentTitle', 'Document Title', 'INVOICE'],
                    ['tagline', 'Tagline / Subtitle', storeDefaults.tagline || 'Store Tagline'],
                    ['headerBadgeText', 'Header Badge (Optional)', 'e.g. Customer Copy'],
                    ['taxId', 'BIN / VAT / Trade License ID', 'e.g. BIN: 001234567'],
                    ['watermarkText', 'Watermark Text (Optional)', 'e.g. PAID / ORIGINAL'],
                    ['phone', 'Phone Number', storeDefaults.phone || '+880 ...'],
                    ['email', 'Support Email', storeDefaults.email || 'support@store.com'],
                    ['website', 'Website', storeDefaults.website || 'yourdomain.com'],
                    ['address', 'Business Address', storeDefaults.address || 'Street, City'],
                  ].map(([field, label, placeholder]) => (
                    <div key={field} className={field === 'address' ? 'sm:col-span-2' : ''}>
                      <label
                        htmlFor={`inv-content-${field}`}
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        {label}
                      </label>
                      <input
                        id={`inv-content-${field}`}
                        type="text"
                        value={draft.content[field] ?? ''}
                        placeholder={placeholder}
                        onChange={(e) => patchContent({ [field]: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Editable Labels & Footer Notes */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Section Headings &amp; Table Labels
                  </h3>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[10px] font-semibold">
                    <Languages className="ml-1.5 mr-0.5 h-3 w-3 text-slate-500" />
                    <button
                      type="button"
                      onClick={() => handleApplyLabelPreset('en')}
                      className="rounded-md px-2 py-1 text-slate-700 hover:bg-white"
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyLabelPreset('bn')}
                      className="rounded-md px-2 py-1 text-slate-700 hover:bg-white"
                    >
                      বাংলা
                    </button>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    ['orderNumberLabel', 'Order # Label'],
                    ['dateLabel', 'Date Label'],
                    ['paymentLabel', 'Payment Label'],
                    ['statusLabel', 'Status Label'],
                    ['billToLabel', 'Bill & Ship To Heading'],
                    ['courierLabel', 'Courier Heading'],
                    ['itemColumnLabel', 'Item Column Header'],
                    ['qtyColumnLabel', 'Qty Column Header'],
                    ['priceColumnLabel', 'Unit Price Header'],
                    ['totalColumnLabel', 'Total Column Header'],
                    ['subtotalLabel', 'Subtotal Label'],
                    ['shippingLabel', 'Shipping Label'],
                    ['discountLabel', 'Discount Label'],
                    ['grandTotalLabel', 'Grand Total Label'],
                    ['paidLabel', 'Paid Amount Label'],
                    ['dueLabel', 'Amount Due Label'],
                  ].map(([field, label]) => (
                    <div key={field}>
                      <label
                        htmlFor={`inv-label-${field}`}
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        {label}
                      </label>
                      <input
                        id={`inv-label-${field}`}
                        type="text"
                        value={draft.content[field] ?? ''}
                        onChange={(e) => patchContent({ [field]: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 pt-2">
                  <div>
                    <label
                      htmlFor="inv-thank-you"
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Thank-You Note
                    </label>
                    <input
                      id="inv-thank-you"
                      type="text"
                      value={draft.content.thankYouNote ?? ''}
                      onChange={(e) => patchContent({ thankYouNote: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inv-return-policy"
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Return Policy / Terms Note
                    </label>
                    <textarea
                      id="inv-return-policy"
                      rows={2}
                      value={draft.content.returnPolicyNote ?? ''}
                      onChange={(e) => patchContent({ returnPolicyNote: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="inv-signature-label"
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        Signature Line Label
                      </label>
                      <input
                        id="inv-signature-label"
                        type="text"
                        value={draft.content.signatureLabel ?? ''}
                        onChange={(e) => patchContent({ signatureLabel: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="inv-extra-footer"
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        Extra Footer Text
                      </label>
                      <input
                        id="inv-extra-footer"
                        type="text"
                        value={draft.content.extraFooterText ?? ''}
                        onChange={(e) => patchContent({ extraFooterText: e.target.value })}
                        placeholder="Optional footer message"
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section Visibility Toggles */}
              <div className="space-y-2.5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Visible Fields on Invoice
                </h3>
                <div className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
                  {VISIBILITY_FIELDS.map(({ key, label }) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-1.5 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(draft.visibility[key])}
                        onChange={(e) => patchVisibility({ [key]: e.target.checked })}
                      />
                      <span className="truncate">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PICKLIST / CHECKLIST */}
          {activeTab === 'picklist' && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Warehouse Picklist &amp; Packing Checklist
                </h2>
                <p className="text-[11px] text-slate-500">
                  Print an aggregated SKU pick table plus per-order verification checkboxes for warehouse staff.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="pl-title"
                    className="mb-1 block text-[11px] font-semibold text-slate-600"
                  >
                    Picklist Header Title
                  </label>
                  <input
                    id="pl-title"
                    type="text"
                    value={draft.picklist.title ?? ''}
                    onChange={(e) => patchPicklist({ title: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pl-summary-heading"
                    className="mb-1 block text-[11px] font-semibold text-slate-600"
                  >
                    Aggregated Table Heading
                  </label>
                  <input
                    id="pl-summary-heading"
                    type="text"
                    value={draft.picklist.summaryHeading ?? ''}
                    onChange={(e) => patchPicklist({ summaryHeading: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pl-checklist-heading"
                    className="mb-1 block text-[11px] font-semibold text-slate-600"
                  >
                    Per-Order Checklist Heading
                  </label>
                  <input
                    id="pl-checklist-heading"
                    type="text"
                    value={draft.picklist.checklistHeading ?? ''}
                    onChange={(e) => patchPicklist({ checklistHeading: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-2 text-xs font-medium text-slate-700">
                {[
                  ['showLogo', 'Show Store Logo in Picklist Header'],
                  ['showAggregatedSummary', 'Include Aggregated Pick Table (total qty per product/variant)'],
                  ['showPerOrderChecklist', 'Include Per-Order Packing Checklist cards'],
                  ['showProductImage', 'Show Product Thumbnails in Picklist'],
                  ['showSku', 'Show Product SKUs'],
                  ['showCustomerPhone', 'Show Customer Phone on Checklist Cards'],
                  ['showOrderTotal', 'Show Payment & Order Total on Checklist Cards'],
                  ['showOrderNotes', 'Show Customer Delivery Notes'],
                  ['showSignoffBox', 'Show Picked / Packed / QC Sign-Off Lines'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(draft.picklist[key])}
                      onChange={(e) => patchPicklist({ [key]: e.target.checked })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: COURIER PACKING SLIP */}
          {activeTab === 'courier-slip' && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Courier Packing Slip &amp; Label</h2>
                <p className="text-[11px] text-slate-500">
                  Parcel shipping label showing sender address, recipient phone/address, COD amount, items, and barcode.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Slip Paper Layout
                  </label>
                  <CustomSelect
                    value={draft.courierSlip.layout}
                    onChange={(val) => patchCourierSlip({ layout: val })}
                    options={COURIER_SLIP_LAYOUT_OPTIONS}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="cs-title"
                    className="mb-1 block text-[11px] font-semibold text-slate-600"
                  >
                    Top Banner Title (Optional)
                  </label>
                  <input
                    id="cs-title"
                    type="text"
                    value={draft.courierSlip.title ?? ''}
                    placeholder="e.g. PRIORITY PARCEL · DO NOT BEND"
                    onChange={(e) => patchCourierSlip({ title: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Font Scale
                  </label>
                  <CustomSelect
                    value={draft.courierSlip.fontScale || 'normal'}
                    onChange={(val) => patchCourierSlip({ fontScale: val })}
                    options={FONT_SIZE_OPTIONS}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Border Style
                  </label>
                  <CustomSelect
                    value={draft.courierSlip.borderStyle || 'solid'}
                    onChange={(val) => patchCourierSlip({ borderStyle: val })}
                    options={BORDER_STYLE_OPTIONS}
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="cs-accent"
                      className="text-[11px] font-semibold text-slate-600"
                    >
                      Slip Accent Color
                    </label>
                    {draft.courierSlip.accentColor && (
                      <button
                        type="button"
                        onClick={() => patchCourierSlip({ accentColor: '' })}
                        className="text-[10px] font-semibold text-indigo-600 hover:underline"
                      >
                        Inherit Invoice Color
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="cs-accent"
                      type="color"
                      value={slipAccentValue}
                      onChange={(e) => patchCourierSlip({ accentColor: e.target.value })}
                      className="h-9 w-16 cursor-pointer rounded-lg border border-slate-200 p-0.5"
                    />
                    <span className="text-[11px] text-slate-500">
                      {draft.courierSlip.accentColor
                        ? draft.courierSlip.accentColor
                        : `Inheriting invoice color (${draft.accentColor})`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Sender Info Override */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.courierSlip.useCustomSender)}
                    onChange={(e) => patchCourierSlip({ useCustomSender: e.target.checked })}
                  />
                  Use Custom Sender Info (Return Address)
                </label>
                {draft.courierSlip.useCustomSender ? (
                  <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="cs-sender-name"
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        Sender Name
                      </label>
                      <input
                        id="cs-sender-name"
                        type="text"
                        value={draft.courierSlip.senderName ?? ''}
                        placeholder={draft.content.companyName || storeDefaults.companyName}
                        onChange={(e) => patchCourierSlip({ senderName: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cs-sender-phone"
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        Sender Phone
                      </label>
                      <input
                        id="cs-sender-phone"
                        type="text"
                        value={draft.courierSlip.senderPhone ?? ''}
                        placeholder={draft.content.phone || storeDefaults.phone}
                        onChange={(e) => patchCourierSlip({ senderPhone: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="cs-sender-address"
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        Sender Return Address
                      </label>
                      <input
                        id="cs-sender-address"
                        type="text"
                        value={draft.courierSlip.senderAddress ?? ''}
                        placeholder={draft.content.address || storeDefaults.address}
                        onChange={(e) => patchCourierSlip({ senderAddress: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Inheriting from Store / Invoice Content:{' '}
                    <span className="font-semibold text-slate-700">
                      {[draft.content.companyName, draft.content.phone].filter(Boolean).join(' · ') ||
                        'Not set yet'}
                    </span>
                  </p>
                )}
              </div>

              {/* Headings & Notes */}
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ['senderHeading', 'Sender Section Heading'],
                  ['recipientHeading', 'Recipient Section Heading'],
                  ['codHeading', 'COD Box Heading'],
                  ['prepaidBadgeText', 'Prepaid Order Badge Text'],
                  ['contentsHeading', 'Contents Heading'],
                  ['handlingNote', 'Bottom Handling Instruction'],
                ].map(([field, label]) => (
                  <div
                    key={field}
                    className={field === 'handlingNote' ? 'sm:col-span-2' : ''}
                  >
                    <label
                      htmlFor={`cs-field-${field}`}
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      {label}
                    </label>
                    <input
                      id={`cs-field-${field}`}
                      type="text"
                      value={draft.courierSlip[field] ?? ''}
                      onChange={(e) => patchCourierSlip({ [field]: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                ))}
              </div>

              {/* Sliders */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cs-logo-height"
                    className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600"
                  >
                    <span>Slip Logo Height</span>
                    <span className="tabular-nums">{draft.courierSlip.logoHeight ?? 30}px</span>
                  </label>
                  <input
                    id="cs-logo-height"
                    type="range"
                    min={18}
                    max={56}
                    value={draft.courierSlip.logoHeight ?? 30}
                    onChange={(e) => patchCourierSlip({ logoHeight: Number(e.target.value) })}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cs-barcode-height"
                    className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600"
                  >
                    <span>Barcode Height</span>
                    <span className="tabular-nums">{draft.courierSlip.barcodeHeight ?? 34}px</span>
                  </label>
                  <input
                    id="cs-barcode-height"
                    type="range"
                    min={20}
                    max={60}
                    value={draft.courierSlip.barcodeHeight ?? 34}
                    onChange={(e) => patchCourierSlip({ barcodeHeight: Number(e.target.value) })}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
                {[
                  ['showLogo', 'Show Store Logo'],
                  ['showSenderAddress', 'Show Sender Address'],
                  ['showCourierBadge', 'Show Courier Badge'],
                  ['showOrderNumber', 'Show Order Number'],
                  ['showOrderDate', 'Show Order Date'],
                  ['showBarcode', 'Show Tracking / Order Barcode'],
                  ['showCodBox', 'Show COD / Payment Box'],
                  ['showItemList', 'Show Contents List'],
                  ['showItemVariant', 'Show Item Variants'],
                  ['showItemSku', 'Show Item SKUs'],
                  ['showItemPrices', 'Show Item Prices'],
                  ['showCustomerNote', 'Show Customer Delivery Note'],
                  ['showFragileBadge', 'Show Fragile Warning Badge'],
                  ['showWeightBox', 'Show Parcel Weight Box'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-2 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(draft.courierSlip[key])}
                      onChange={(e) => patchCourierSlip({ [key]: e.target.checked })}
                    />
                    <span className="truncate">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Live Preview */}
        <div className={`min-w-0 lg:col-span-7 ${mobilePane === 'preview' ? 'block' : 'hidden lg:block'}`}>
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 lg:sticky lg:top-20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Live Print Preview
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                  {getPaperBadgeLabel(previewMode, draft)}
                </span>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
                {[
                  { id: 'invoice', label: 'Invoice' },
                  { id: 'picklist', label: 'Picklist' },
                  { id: 'slip', label: 'Courier Slip' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewMode(m.id)}
                    className={`rounded-lg px-3 py-1 transition ${
                      previewMode === m.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <iframe
              title="Print template live preview"
              srcDoc={previewHtml}
              className="h-[62dvh] max-h-[520px] w-full rounded-xl border border-slate-200 bg-slate-100 lg:h-[720px] lg:max-h-none"
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        title="Select Invoice Logo from Gallery"
        onSelect={(url) => {
          patchContent({ logoUrl: url });
          setMediaPickerOpen(false);
          toast.success('Logo selected — click Save Changes to apply');
        }}
      />
    </div>
  );
}
