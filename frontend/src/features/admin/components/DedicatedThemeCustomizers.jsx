import { useState } from 'react';
import {
  Palette,
  Type,
  Image as ImageIcon,
  Images,
  Upload,
  RotateCcw,
  ExternalLink,
  Check,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { MediaPickerModal } from './MediaPickerModal';
import { useAdminMockStore } from '../../../store/adminMockStore';
import {
  ROSE_COLOR_PRESETS,
  DEFAULT_ROSE_CONFIG,
  MEGABAZAAR_COLOR_PRESETS,
  DEFAULT_MEGABAZAAR_CONFIG,
  TECHMALL_COLOR_PRESETS,
  DEFAULT_TECHMALL_CONFIG,
  VELVETMART_COLOR_PRESETS,
  DEFAULT_VELVETMART_CONFIG,
  CIRCUITPRO_COLOR_PRESETS,
  DEFAULT_CIRCUITPRO_CONFIG,
  KASA_COLOR_PRESETS,
  DEFAULT_KASA_CONFIG,
  FOLIO_COLOR_PRESETS,
  DEFAULT_FOLIO_CONFIG,
} from '../../../utils/siteThemeDefaults';

// Unified schema describing dedicated customizer controls for each storefront theme
const THEME_CUSTOMIZER_SPECS = {
  default: {
    id: 'default',
    title: 'Rose Editorial Boutique Customizer',
    subtitle: 'Tune the default luxury dusty-rose palette, typography, announcement bar & hotline.',
    badge: 'Default Boutique',
    badgeClass: 'bg-[#F9F0F2] text-[#9C4258]',
    defaults: DEFAULT_ROSE_CONFIG,
    presets: ROSE_COLOR_PRESETS,
    swatchKeys: ['primaryColor', 'primaryDarkColor', 'tintColor', 'canvasColor', 'inkColor'],
    colorFields: [
      { key: 'primaryColor', label: 'Primary Rose / Brand' },
      { key: 'primaryDarkColor', label: 'Hover / Deep Accent' },
      { key: 'tintColor', label: 'Soft Tint Surface' },
      { key: 'canvasColor', label: 'Page Canvas' },
      { key: 'inkColor', label: 'Heading & Body Ink' },
      { key: 'lineColor', label: 'Hairline Border' },
    ],
    textFields: [
      { key: 'announcementText', label: 'Top Announcement Text', colSpan: 2, placeholder: 'Free delivery over ৳2,500...' },
      { key: 'hotlineText', label: 'Support Hotline', placeholder: '+880 1700-000000' },
    ],
    fontOptions: [
      { key: 'headingFont', label: 'Heading Typography', options: [{ value: 'serif', label: 'Editorial Serif (Lora)' }, { value: 'sans', label: 'Modern Sans (DM Sans)' }] },
    ],
    imageFields: [],
    tips: 'Hero slides, banners, and homepage blocks for the default theme are also editable under Storefront CMS → Hero Slides.',
  },
  megabazaar: {
    id: 'megabazaar',
    title: 'MegaBazaar Express Customizer',
    subtitle: 'Control flash-sale coral accents, utility promo strip, search placeholder & hero banner.',
    badge: 'Flash Marketplace',
    badgeClass: 'bg-[#FFF1EE] text-[#EE4D2D]',
    defaults: DEFAULT_MEGABAZAAR_CONFIG,
    presets: MEGABAZAAR_COLOR_PRESETS,
    swatchKeys: ['primaryColor', 'primaryDarkColor', 'accentColor', 'canvasColor', 'inkColor'],
    colorFields: [
      { key: 'primaryColor', label: 'Primary Flash Color' },
      { key: 'primaryDarkColor', label: 'Deep Hover Color' },
      { key: 'accentColor', label: 'Deal Badge Accent' },
      { key: 'tintColor', label: 'Soft Promo Tint' },
      { key: 'canvasColor', label: 'Catalog Background' },
      { key: 'inkColor', label: 'Text Ink' },
    ],
    textFields: [
      { key: 'announcementText', label: 'Flash Sale Strip Text', colSpan: 2 },
      { key: 'hotlineText', label: 'Hotline Number' },
      { key: 'searchPlaceholder', label: 'Search Bar Placeholder' },
      { key: 'heroTitle', label: 'Hero Headline', colSpan: 2 },
      { key: 'heroSubtitle', label: 'Hero Subtitle', colSpan: 2, multiline: true },
    ],
    imageFields: [
      { key: 'heroImageUrl', label: 'Hero Flash Banner Image', hint: 'Recommended 1300×520px wide banner' },
    ],
  },
  techmall: {
    id: 'techmall',
    title: 'NexTech Mall Customizer',
    subtitle: 'Customize cyber-cobalt brand accents, dark tech stage copy & flagship hero media.',
    badge: 'Tech Mall',
    badgeClass: 'bg-[#0F172A] text-[#06B6D4]',
    defaults: DEFAULT_TECHMALL_CONFIG,
    presets: TECHMALL_COLOR_PRESETS,
    swatchKeys: ['darkColor', 'primaryColor', 'accentColor', 'canvasColor'],
    colorFields: [
      { key: 'primaryColor', label: 'Primary Brand Blue' },
      { key: 'primaryDarkColor', label: 'Deep Accent' },
      { key: 'accentColor', label: 'Cyan / Telemetry Glow' },
      { key: 'darkColor', label: 'Dark Stage Surface' },
      { key: 'canvasColor', label: 'Page Background' },
      { key: 'inkColor', label: 'Primary Ink' },
    ],
    textFields: [
      { key: 'announcementText', label: 'Warranty & Dispatch Strip', colSpan: 2 },
      { key: 'hotlineText', label: 'Tech Support Hotline' },
      { key: 'searchPlaceholder', label: 'Search Placeholder' },
      { key: 'heroEyebrow', label: 'Hero Eyebrow Tag' },
      { key: 'heroTitle', label: 'Hero Headline' },
      { key: 'heroSubtitle', label: 'Hero Subtitle', colSpan: 2, multiline: true },
    ],
    imageFields: [
      { key: 'heroImageUrl', label: 'Flagship Hardware Hero Image', hint: 'Recommended 1300×650px sharp studio shot' },
    ],
  },
  velvetmart: {
    id: 'velvetmart',
    title: 'VelvetMart Prime Customizer',
    subtitle: 'Configure royal indigo & gold department-store branding, Prime strip & hero showcase.',
    badge: 'Prime Mall',
    badgeClass: 'bg-[#EEF2FF] text-[#3730A3]',
    defaults: DEFAULT_VELVETMART_CONFIG,
    presets: VELVETMART_COLOR_PRESETS,
    swatchKeys: ['primaryColor', 'secondaryColor', 'accentColor', 'canvasColor'],
    colorFields: [
      { key: 'primaryColor', label: 'Primary Indigo' },
      { key: 'primaryDarkColor', label: 'Deep Header Tone' },
      { key: 'secondaryColor', label: 'Gradient Secondary' },
      { key: 'accentColor', label: 'Gold Prime Accent' },
      { key: 'canvasColor', label: 'Page Background' },
      { key: 'inkColor', label: 'Primary Ink' },
    ],
    textFields: [
      { key: 'announcementText', label: 'Prime Top Strip Text', colSpan: 2 },
      { key: 'hotlineText', label: 'Concierge Hotline' },
      { key: 'searchPlaceholder', label: 'Department Search Placeholder' },
      { key: 'heroEyebrow', label: 'Hero Eyebrow Badge' },
      { key: 'heroTitle', label: 'Hero Headline' },
      { key: 'heroSubtitle', label: 'Hero Subtitle', colSpan: 2, multiline: true },
    ],
    imageFields: [
      { key: 'heroImageUrl', label: 'Prime Showcase Hero Image', hint: 'Recommended 1300×600px lifestyle visual' },
    ],
  },
  circuitpro: {
    id: 'circuitpro',
    title: 'CircuitPro Electro Customizer',
    subtitle: 'Tune WordPress Electro-inspired yellow/cobalt presets, top utility bar & hero showcase.',
    badge: 'Electro Tech',
    badgeClass: 'bg-[#FED700] text-[#333E48]',
    defaults: DEFAULT_CIRCUITPRO_CONFIG,
    presets: CIRCUITPRO_COLOR_PRESETS,
    swatchKeys: ['primaryColor', 'voltColor', 'obsidianColor', 'canvasColor'],
    colorFields: [
      { key: 'primaryColor', label: 'Signature Primary (Yellow)' },
      { key: 'primaryDarkColor', label: 'Primary Hover' },
      { key: 'voltColor', label: 'Product Link Blue' },
      { key: 'obsidianColor', label: 'Charcoal Accent' },
      { key: 'canvasColor', label: 'Page Canvas' },
      { key: 'inkColor', label: 'Heading Ink' },
    ],
    textFields: [
      { key: 'announcementText', label: 'Top Welcome Utility Bar', colSpan: 2 },
      { key: 'hotlineText', label: '24/7 Hotline Number' },
      { key: 'searchPlaceholder', label: 'Pill Search Placeholder' },
      { key: 'heroEyebrow', label: 'Hero Slide 1 Eyebrow' },
      { key: 'heroTitle', label: 'Hero Slide 1 Headline' },
      { key: 'heroSubtitle', label: 'Hero Subtitle', colSpan: 2, multiline: true },
    ],
    imageFields: [
      { key: 'heroImageUrl', label: 'Hero Slide 1 Studio Image', hint: 'Square or 4:3 clean electronics photo' },
    ],
  },
  kasa: {
    id: 'kasa',
    title: 'KASA Atelier Customizer',
    subtitle: 'Shape warm travertine & terracotta presets, editorial hero & Shop-the-Room hotspot scene.',
    badge: 'Home Decor',
    badgeClass: 'bg-[#231F1B] text-[#C49B63]',
    defaults: DEFAULT_KASA_CONFIG,
    presets: KASA_COLOR_PRESETS,
    swatchKeys: ['canvasColor', 'primaryColor', 'sageColor', 'brassColor', 'timberColor'],
    colorFields: [
      { key: 'primaryColor', label: 'Kiln Terracotta Accent' },
      { key: 'primaryDarkColor', label: 'Deep Terracotta' },
      { key: 'sageColor', label: 'Olive Sage' },
      { key: 'brassColor', label: 'Brushed Brass' },
      { key: 'timberColor', label: 'Charred Timber Footer' },
      { key: 'canvasColor', label: 'Travertine Canvas' },
    ],
    textFields: [
      { key: 'announcementText', label: 'White-Glove Announcement Bar', colSpan: 2 },
      { key: 'hotlineText', label: 'Showroom Hotline' },
      { key: 'heroEyebrow', label: 'Edition 01 Eyebrow' },
      { key: 'heroTitle', label: 'Hero Title', colSpan: 2 },
      { key: 'heroSubtitle', label: 'Hero Editorial Lead', colSpan: 2, multiline: true },
    ],
    imageFields: [
      { key: 'heroImageUrl', label: 'Split Hero & Welcome Popup Image', hint: 'Warm interior photograph (1400×900px)' },
      { key: 'hotspotImageUrl', label: 'Shop-the-Room Hotspot Scene', hint: 'Wide styled living room photo for 3 hotspot pins' },
    ],
  },
  folio: {
    id: 'folio',
    title: 'Folio & Quill Customizer',
    subtitle: 'Customize bookcloth forest & parchment presets, Ex-Libris header & stationery feature.',
    badge: 'Books & Paper',
    badgeClass: 'bg-[#1E3F35] text-[#E6C380]',
    defaults: DEFAULT_FOLIO_CONFIG,
    presets: FOLIO_COLOR_PRESETS,
    swatchKeys: ['primaryColor', 'canvasColor', 'ribbonColor', 'goldColor'],
    colorFields: [
      { key: 'primaryColor', label: 'Bookcloth Primary' },
      { key: 'primaryDarkColor', label: 'Library Dark Footer' },
      { key: 'ribbonColor', label: 'Bookmark Ribbon Accent' },
      { key: 'goldColor', label: 'Stamped Foil Gold' },
      { key: 'canvasColor', label: 'Rag Paper Canvas' },
      { key: 'inkColor', label: 'Typography Ink' },
    ],
    textFields: [
      { key: 'announcementText', label: 'Ex-Libris Top Ribbon Text', colSpan: 2 },
      { key: 'hotlineText', label: 'Bookshop Desk Hotline' },
      { key: 'heroEyebrow', label: 'Hero Eyebrow Motto' },
      { key: 'heroTitle', label: 'Hero Headline', colSpan: 2 },
      { key: 'heroSubtitle', label: 'Hero Subtitle', colSpan: 2, multiline: true },
    ],
    imageFields: [
      { key: 'stationeryImageUrl', label: 'Desk & Stationery Feature Image', hint: 'Notebook/pen flatlay photo (1200×900px)' },
    ],
  },
};

export const DEDICATED_CUSTOMIZER_IDS = Object.keys(THEME_CUSTOMIZER_SPECS);

export function DedicatedThemeCustomizer({ themeId }) {
  const spec = THEME_CUSTOMIZER_SPECS[themeId];
  const [tab, setTab] = useState('palette'); // 'palette' | 'content' | 'media'
  const [uploadingKey, setUploadingKey] = useState(null);

  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const updateRoseConfig = useAdminMockStore((s) => s.updateRoseConfig);
  const applyRoseColorPreset = useAdminMockStore((s) => s.applyRoseColorPreset);
  const resetRoseConfig = useAdminMockStore((s) => s.resetRoseConfig);
  const updateMegaBazaarConfig = useAdminMockStore((s) => s.updateMegaBazaarConfig);
  const applyMegaBazaarPreset = useAdminMockStore((s) => s.applyMegaBazaarPreset);
  const resetMegaBazaarConfig = useAdminMockStore((s) => s.resetMegaBazaarConfig);
  const updateTechMallConfig = useAdminMockStore((s) => s.updateTechMallConfig);
  const applyTechMallPreset = useAdminMockStore((s) => s.applyTechMallPreset);
  const resetTechMallConfig = useAdminMockStore((s) => s.resetTechMallConfig);
  const updateVelvetMartConfig = useAdminMockStore((s) => s.updateVelvetMartConfig);
  const applyVelvetMartPreset = useAdminMockStore((s) => s.applyVelvetMartPreset);
  const resetVelvetMartConfig = useAdminMockStore((s) => s.resetVelvetMartConfig);
  const updateCircuitProConfig = useAdminMockStore((s) => s.updateCircuitProConfig);
  const applyCircuitProPreset = useAdminMockStore((s) => s.applyCircuitProPreset);
  const resetCircuitProConfig = useAdminMockStore((s) => s.resetCircuitProConfig);
  const updateKasaConfig = useAdminMockStore((s) => s.updateKasaConfig);
  const applyKasaPreset = useAdminMockStore((s) => s.applyKasaPreset);
  const resetKasaConfig = useAdminMockStore((s) => s.resetKasaConfig);
  const updateFolioConfig = useAdminMockStore((s) => s.updateFolioConfig);
  const applyFolioPreset = useAdminMockStore((s) => s.applyFolioPreset);
  const resetFolioConfig = useAdminMockStore((s) => s.resetFolioConfig);

  const cfg = { ...(spec?.defaults || {}), ...(siteThemeConfig?.[themeId] || {}) };

  const actionsMap = {
    default: { update: updateRoseConfig, preset: applyRoseColorPreset, reset: resetRoseConfig },
    megabazaar: { update: updateMegaBazaarConfig, preset: applyMegaBazaarPreset, reset: resetMegaBazaarConfig },
    techmall: { update: updateTechMallConfig, preset: applyTechMallPreset, reset: resetTechMallConfig },
    velvetmart: { update: updateVelvetMartConfig, preset: applyVelvetMartPreset, reset: resetVelvetMartConfig },
    circuitpro: { update: updateCircuitProConfig, preset: applyCircuitProPreset, reset: resetCircuitProConfig },
    kasa: { update: updateKasaConfig, preset: applyKasaPreset, reset: resetKasaConfig },
    folio: { update: updateFolioConfig, preset: applyFolioPreset, reset: resetFolioConfig },
  };

  if (!spec) return null;
  const actions = actionsMap[themeId];
  const [mediaPickerKey, setMediaPickerKey] = useState('');

  const handleUpload = async (e, fieldKey) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(fieldKey);
    try {
      const uploaded = await adminApi.uploadImages([file], { preset: 'banner', quality: 84 });
      if (uploaded?.[0]?.url) {
        actions.update({ [fieldKey]: uploaded[0].url });
        toast.success('Theme image uploaded & saved');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  const tabs = [
    { id: 'palette', label: 'Palette & Presets', icon: Palette },
    { id: 'content', label: 'Header & Hero Copy', icon: Type },
    ...(spec.imageFields?.length ? [{ id: 'media', label: 'Images & Visuals', icon: ImageIcon }] : []),
  ];

  const effectiveTab = tabs.some((t) => t.id === tab) ? tab : 'palette';

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs"
            style={{ backgroundColor: cfg.primaryColor || '#2563EB' }}
          >
            <Award className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">{spec.title}</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${spec.badgeClass}`}>
                {spec.badge}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{spec.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Preview Store
          </a>
          <button
            type="button"
            onClick={() => {
              actions.reset?.();
              toast.success(`${spec.badge} defaults restored`);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = effectiveTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Palette & Presets */}
      {effectiveTab === 'palette' && (
        <div className="space-y-5">
          <div>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              1-Click Color Presets
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {spec.presets.map((preset) => {
                const isSelected = cfg.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      actions.preset?.(preset.id);
                      toast.success(`Applied "${preset.name}"`);
                    }}
                    className={`rounded-xl border-2 p-3.5 text-left transition ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {spec.swatchKeys.map((sk) =>
                          preset[sk] ? (
                            <span
                              key={sk}
                              className="h-5 w-5 rounded-full border border-slate-300 shadow-2xs"
                              style={{ backgroundColor: preset[sk] }}
                            />
                          ) : null
                        )}
                      </div>
                      {isSelected && (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 text-xs font-bold text-slate-900">{preset.name}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              Custom Brand Colors
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {spec.colorFields.map((cf) => (
                <label
                  key={cf.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5"
                >
                  <span className="min-w-0 flex-1 text-xs font-semibold text-slate-700">{cf.label}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(cfg[cf.key] || '') ? cfg[cf.key] : '#000000'}
                      onChange={(e) => actions.update({ [cf.key]: e.target.value })}
                      className="h-7 w-9 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={cfg[cf.key] || ''}
                      onChange={(e) => actions.update({ [cf.key]: e.target.value })}
                      className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] text-slate-700 outline-none focus:border-indigo-500"
                    />
                  </div>
                </label>
              ))}
            </div>
          </div>

          {spec.fontOptions?.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {spec.fontOptions.map((fo) => (
                <div key={fo.key}>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    {fo.label}
                  </label>
                  <select
                    value={cfg[fo.key] || fo.options[0].value}
                    onChange={(e) => actions.update({ [fo.key]: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  >
                    {fo.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          {spec.tips && (
            <p className="rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-3 text-xs text-indigo-800">
              {spec.tips}
            </p>
          )}
        </div>
      )}

      {/* Tab 2: Header & Hero Copy */}
      {effectiveTab === 'content' && (
        <div className="grid gap-4 md:grid-cols-2">
          {spec.textFields.map((tf) => (
            <div key={tf.key} className={tf.colSpan === 2 ? 'md:col-span-2' : ''}>
              <label className="mb-1 block text-[11.5px] font-bold text-slate-700">
                {tf.label}
              </label>
              {tf.multiline ? (
                <textarea
                  rows={2}
                  value={cfg[tf.key] || ''}
                  placeholder={tf.placeholder || ''}
                  onChange={(e) => actions.update({ [tf.key]: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-indigo-500"
                />
              ) : (
                <input
                  type="text"
                  value={cfg[tf.key] || ''}
                  placeholder={tf.placeholder || ''}
                  onChange={(e) => actions.update({ [tf.key]: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-indigo-500"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Images & Visuals */}
      {effectiveTab === 'media' && spec.imageFields?.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {spec.imageFields.map((imgField) => (
            <div
              key={imgField.key}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900">{imgField.label}</p>
                  {imgField.hint && (
                    <p className="mt-0.5 text-[10.5px] text-slate-500">{imgField.hint}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMediaPickerKey(imgField.key)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <Images className="h-3.5 w-3.5" />
                    <span>Gallery</span>
                  </button>
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-indigo-700">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingKey === imgField.key ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUpload(e, imgField.key)}
                    />
                  </label>
                </div>
              </div>

              {cfg[imgField.key] && (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <img
                    src={cfg[imgField.key]}
                    alt={imgField.label}
                    className="h-40 w-full object-cover"
                  />
                </div>
              )}

              <input
                type="text"
                value={cfg[imgField.key] || ''}
                onChange={(e) => actions.update({ [imgField.key]: e.target.value })}
                placeholder="https://... image URL"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-indigo-500"
              />
            </div>
          ))}
        </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaPickerKey)}
        onClose={() => setMediaPickerKey('')}
        title="Select Theme Image from Gallery"
        onSelect={(url) => {
          if (mediaPickerKey) {
            actions.update({ [mediaPickerKey]: url });
            toast.success('Theme image selected & saved');
          }
          setMediaPickerKey('');
        }}
      />
    </div>
  );
}
