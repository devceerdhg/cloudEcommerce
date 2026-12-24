import { useMemo, useRef, useState } from 'react';
import {
  Check,
  ClipboardCheck,
  FileText,
  Images,
  LayoutTemplate,
  PackageCheck,
  Palette,
  Printer,
  RotateCcw,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useAdminMockStore } from '../../store/adminMockStore';
import { MediaPickerModal } from './components/MediaPickerModal';
import {
  COURIER_SLIP_LAYOUT_OPTIONS,
  FONT_SIZE_OPTIONS,
  INVOICE_FONT_OPTIONS,
  INVOICE_TEMPLATES,
  PAPER_SIZE_OPTIONS,
  SAMPLE_PREVIEW_ORDERS,
  mergeInvoiceConfig,
} from '../../utils/invoiceDefaults';
import {
  buildCourierSlipsDocumentHtml,
  buildInvoicesDocumentHtml,
  buildPicklistDocumentHtml,
  printCourierPackingSlips,
  printOrderInvoices,
  printOrderPicklist,
} from '../../utils/invoicePrinter';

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
  { key: 'showTaxId', label: 'Show BIN / Tax ID' },
  { key: 'showProductImage', label: 'Show Product Thumbnails' },
  { key: 'showSku', label: 'Show Product SKU' },
  { key: 'showVariant', label: 'Show Variant Details' },
  { key: 'showPaymentInfo', label: 'Show Payment Method & Status' },
  { key: 'showOrderStatus', label: 'Show Order Status' },
  { key: 'showCourierTracking', label: 'Show Courier Tracking' },
  { key: 'showCustomerNote', label: 'Show Customer Note' },
  { key: 'showCustomFields', label: 'Show Custom Checkout Fields' },
  { key: 'showBarcode', label: 'Show Order Barcode' },
  { key: 'showSignature', label: 'Show Signature Line' },
  { key: 'showReturnPolicy', label: 'Show Return Policy Note' },
  { key: 'showThankYou', label: 'Show Thank-You Message' },
];

const ACCENT_PRESETS = ['#0F172A', '#4F46E5', '#C25972', '#0F766E', '#B45309', '#111827'];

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

  const rawConfig = useAdminMockStore((s) => s.invoiceConfig);
  const updateInvoiceConfig = useAdminMockStore((s) => s.updateInvoiceConfig);
  const updateInvoiceContent = useAdminMockStore((s) => s.updateInvoiceContent);
  const updateInvoiceVisibility = useAdminMockStore((s) => s.updateInvoiceVisibility);
  const updatePicklistConfig = useAdminMockStore((s) => s.updatePicklistConfig);
  const updateCourierSlipConfig = useAdminMockStore((s) => s.updateCourierSlipConfig);
  const applyInvoiceTemplate = useAdminMockStore((s) => s.applyInvoiceTemplate);
  const resetInvoiceConfig = useAdminMockStore((s) => s.resetInvoiceConfig);

  const cfg = useMemo(() => mergeInvoiceConfig(rawConfig), [rawConfig]);
  const [activeTab, setActiveTab] = useState('templates');
  const [previewMode, setPreviewMode] = useState('invoice');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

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
        updateInvoiceContent({ logoUrl: uploadedUrl });
        toast.success('Logo uploaded');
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

  const handleTestPrint = () => {
    const ok =
      previewMode === 'picklist'
        ? printOrderPicklist(SAMPLE_PREVIEW_ORDERS, cfg)
        : previewMode === 'slip'
          ? printCourierPackingSlips(SAMPLE_PREVIEW_ORDERS, cfg)
          : printOrderInvoices([SAMPLE_PREVIEW_ORDERS[0]], cfg);
    if (!ok) toast.error('Please allow pop-ups to print preview');
  };

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Invoice & Print Settings?',
      message: 'This will restore default templates, labels, and layout options.',
      confirmText: 'Reset Defaults',
      tone: 'danger',
    });
    if (!ok) return;
    resetInvoiceConfig();
    toast.success('Print templates reset to default');
  };

  const previewHtml = useMemo(() => {
    if (previewMode === 'picklist') {
      return buildPicklistDocumentHtml(SAMPLE_PREVIEW_ORDERS, cfg, { previewMode: true });
    }
    if (previewMode === 'slip') {
      return buildCourierSlipsDocumentHtml(SAMPLE_PREVIEW_ORDERS, cfg, { previewMode: true });
    }
    return buildInvoicesDocumentHtml([SAMPLE_PREVIEW_ORDERS[0]], cfg, { previewMode: true });
  }, [cfg, previewMode]);

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Invoices &amp; Print Studio
          </h1>
          <p className="text-xs text-slate-500">
            Customize invoice templates, static content, warehouse picklists, and courier packing slips
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" /> Auto-saved
          </span>
          <button
            type="button"
            onClick={handleTestPrint}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Printer className="h-3.5 w-3.5" /> Test Print
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Main Split: Controls + Sticky Live Preview */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Controls */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {/* Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabSwitch(t.id)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap transition ${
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
                    const selected = cfg.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          applyInvoiceTemplate(tpl.id);
                          toast.success(`Applied ${tpl.name}`);
                        }}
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
                  <Palette className="h-4 w-4 text-indigo-600" /> Colors &amp; Typography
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
                        onClick={() => updateInvoiceConfig({ accentColor: hex })}
                        aria-label={`Set accent color ${hex}`}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          cfg.accentColor.toUpperCase() === hex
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
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Accent Color
                    </label>
                    <input
                      type="color"
                      value={cfg.accentColor}
                      onChange={(e) => updateInvoiceConfig({ accentColor: e.target.value })}
                      className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Surface Tint
                    </label>
                    <input
                      type="color"
                      value={cfg.secondaryColor}
                      onChange={(e) => updateInvoiceConfig({ secondaryColor: e.target.value })}
                      className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-0.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Text Color
                    </label>
                    <input
                      type="color"
                      value={cfg.textColor}
                      onChange={(e) => updateInvoiceConfig({ textColor: e.target.value })}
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
                      value={cfg.fontFamily}
                      onChange={(val) => updateInvoiceConfig({ fontFamily: val })}
                      options={INVOICE_FONT_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Paper Size
                    </label>
                    <CustomSelect
                      value={cfg.paperSize}
                      onChange={(val) => updateInvoiceConfig({ paperSize: val })}
                      options={PAPER_SIZE_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Font Scale
                    </label>
                    <CustomSelect
                      value={cfg.fontSize}
                      onChange={(val) => updateInvoiceConfig({ fontSize: val })}
                      options={FONT_SIZE_OPTIONS}
                    />
                  </div>
                  <div className="flex flex-col justify-end gap-2 pb-1 text-xs font-medium text-slate-700">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={cfg.tableStriped}
                        onChange={(e) => updateInvoiceConfig({ tableStriped: e.target.checked })}
                      />
                      Striped Item Rows
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={cfg.roundedCorners}
                        onChange={(e) => updateInvoiceConfig({ roundedCorners: e.target.checked })}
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
                <h2 className="text-sm font-bold text-slate-900">Store Header &amp; Logo</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={cfg.content.logoUrl}
                    onChange={(e) => updateInvoiceContent({ logoUrl: e.target.value })}
                    placeholder="Logo Image URL (https://...)"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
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
                </div>

                <div>
                  <label className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
                    <span>Logo Height</span>
                    <span>{cfg.content.logoHeight}px</span>
                  </label>
                  <input
                    type="range"
                    min={24}
                    max={80}
                    value={cfg.content.logoHeight}
                    onChange={(e) =>
                      updateInvoiceContent({ logoHeight: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ['companyName', 'Store / Company Name'],
                    ['documentTitle', 'Document Title (e.g. INVOICE)'],
                    ['tagline', 'Tagline / Subtitle'],
                    ['taxId', 'BIN / VAT / Trade License ID'],
                    ['phone', 'Phone Number'],
                    ['email', 'Support Email'],
                    ['website', 'Website'],
                    ['address', 'Business Address'],
                  ].map(([field, label]) => (
                    <div key={field} className={field === 'address' ? 'sm:col-span-2' : ''}>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        {label}
                      </label>
                      <input
                        type="text"
                        value={cfg.content[field] ?? ''}
                        onChange={(e) => updateInvoiceContent({ [field]: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Editable Labels & Footer Notes */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Section Headings &amp; Table Labels
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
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
                  ].map(([field, label]) => (
                    <div key={field}>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        {label}
                      </label>
                      <input
                        type="text"
                        value={cfg.content[field] ?? ''}
                        onChange={(e) => updateInvoiceContent({ [field]: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 pt-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Thank-You Note
                    </label>
                    <input
                      type="text"
                      value={cfg.content.thankYouNote ?? ''}
                      onChange={(e) => updateInvoiceContent({ thankYouNote: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Return Policy / Terms Note
                    </label>
                    <textarea
                      rows={2}
                      value={cfg.content.returnPolicyNote ?? ''}
                      onChange={(e) => updateInvoiceContent({ returnPolicyNote: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Signature Line Label
                      </label>
                      <input
                        type="text"
                        value={cfg.content.signatureLabel ?? ''}
                        onChange={(e) => updateInvoiceContent({ signatureLabel: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Extra Footer Text
                      </label>
                      <input
                        type="text"
                        value={cfg.content.extraFooterText ?? ''}
                        onChange={(e) => updateInvoiceContent({ extraFooterText: e.target.value })}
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
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                  {VISIBILITY_FIELDS.map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-1.5 hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={Boolean(cfg.visibility[key])}
                        onChange={(e) => updateInvoiceVisibility({ [key]: e.target.checked })}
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

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Picklist Header Title
                </label>
                <input
                  type="text"
                  value={cfg.picklist.title ?? ''}
                  onChange={(e) => updatePicklistConfig({ title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2 text-xs font-medium text-slate-700">
                {[
                  ['showAggregatedSummary', 'Include Aggregated Pick Table (total qty per product/variant)'],
                  ['showPerOrderChecklist', 'Include Per-Order Packing Checklist cards'],
                  ['showProductImage', 'Show Product Thumbnails in Picklist'],
                  ['showSku', 'Show Product SKUs'],
                  ['showSignoffBox', 'Show Picked / Packed / QC Sign-Off Lines'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3">
                    <input
                      type="checkbox"
                      checked={Boolean(cfg.picklist[key])}
                      onChange={(e) => updatePicklistConfig({ [key]: e.target.checked })}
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
                  Parcel shipping label showing sender address, recipient phone/address, COD collection amount, and barcode.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Slip Paper Layout
                </label>
                <CustomSelect
                  value={cfg.courierSlip.layout}
                  onChange={(val) => updateCourierSlipConfig({ layout: val })}
                  options={COURIER_SLIP_LAYOUT_OPTIONS}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ['senderHeading', 'Sender Section Heading'],
                  ['recipientHeading', 'Recipient Section Heading'],
                  ['codHeading', 'COD Box Heading'],
                  ['prepaidBadgeText', 'Prepaid Order Badge Text'],
                  ['handlingNote', 'Bottom Handling Instruction'],
                ].map(([field, label]) => (
                  <div key={field} className={field === 'handlingNote' ? 'sm:col-span-2' : ''}>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={cfg.courierSlip[field] ?? ''}
                      onChange={(e) => updateCourierSlipConfig({ [field]: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                {[
                  ['showBarcode', 'Show Tracking / Order Barcode'],
                  ['showItemList', 'Show Contents List'],
                  ['showCustomerNote', 'Show Customer Delivery Note'],
                  ['showWeightBox', 'Show Parcel Weight Box'],
                  ['showOrderDate', 'Show Order Date'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-2 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={Boolean(cfg.courierSlip[key])}
                      onChange={(e) => updateCourierSlipConfig({ [key]: e.target.checked })}
                    />
                    <span className="truncate">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Live Preview */}
        <div className="min-w-0 lg:col-span-7">
          <div className="sticky top-20 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Live Print Preview
              </span>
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
              className="h-[680px] w-full rounded-xl border border-slate-200 bg-slate-100"
            />
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        title="Select Invoice Logo from Gallery"
        onSelect={(url) => {
          updateInvoiceContent({ logoUrl: url });
          setMediaPickerOpen(false);
        }}
      />
    </div>
  );
}
