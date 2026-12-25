import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Images,
  Link2,
  Loader2,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { apiClient } from '../../api/axios';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { IconPickerButton, StyledSelect as BaseStyledSelect } from '../../components/common/StyledControls';
import { MediaPickerModal } from '../../features/admin/components/MediaPickerModal';
import { ReviewShowcaseCustomizerSection } from '../../features/admin/components/ReviewShowcaseCustomizerSection';
import { PRESETS, DEFAULTS } from './defaults';
import {
  ROSE_BASE_FONT_OPTIONS,
  ROSE_FONT_OPTIONS,
  ROSE_SHADOW_OPTIONS,
  ROSE_WEIGHT_OPTIONS,
} from './globalStyles';

const TABS = [
  { id: 'global', label: 'Global' },
  { id: 'home', label: 'Home' },
  { id: 'header', label: 'Header' },
  { id: 'footer', label: 'Footer' },
  { id: 'archive', label: 'Archive' },
  { id: 'product', label: 'Product' },
  { id: 'cart', label: 'Cart' },
  { id: 'checkout', label: 'Checkout' },
  { id: 'thankyou', label: 'Thank You' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'account', label: 'Account' },
  { id: 'auth', label: 'Auth' },
];

const PAYMENT_METHOD_OPTIONS = [
  { id: 'cod', label: 'Cash on Delivery' },
  { id: 'bkash', label: 'bKash' },
  { id: 'nagad', label: 'Nagad' },
  { id: 'rocket', label: 'Rocket' },
  { id: 'visa', label: 'Visa' },
  { id: 'mastercard', label: 'Mastercard' },
  { id: 'sslcommerz', label: 'SSLCommerz' },
];

const CARD_STYLE_OPTIONS = [
  { value: 'theme-default', label: 'Theme Default (Rose Editorial)' },
  { value: 'default', label: 'Classic Minimal (Circular Quick Add)' },
  { value: 'action-buttons', label: 'Add to Cart + Quick Order' },
  { value: 'editorial-overlay', label: 'Boutique Editorial (Portrait 4:5)' },
  { value: 'compact-dual', label: 'Compact Spec + Dual Pill CTA' },
];

const FOOTER_WIDGET_TYPES = [
  { value: 'brand', label: 'Brand / About & Logo' },
  { value: 'menu', label: 'Menu Links / Menu Group' },
  { value: 'payments', label: 'Payment Badges & Info' },
  { value: 'icon-list', label: 'Icon / Trust List' },
  { value: 'map', label: 'Google Map Embed' },
];

function StyledSelect({ label, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">{label}</label>}
      <BaseStyledSelect {...props} />
    </div>
  );
}

function ColorField({ label, value, fallback, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">{label}</label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={value || fallback || '#BA566F'}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-8 shrink-0 cursor-pointer rounded border border-slate-200 bg-white"
        />
        <input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={fallback}
          className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-[11px] outline-none focus:border-[#BA566F]"
        />
      </div>
    </div>
  );
}

function SectionCard({ title, children }) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">{title}</h3>
      {children}
    </div>
  );
}

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
      <div className="min-w-0">
        <span className="block text-[11px] font-semibold text-slate-800">{label}</span>
        {hint && <span className="block text-[10px] text-slate-500">{hint}</span>}
      </div>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 rounded border-slate-300 text-[#BA566F] focus:ring-[#BA566F]"
      />
    </label>
  );
}

function NumberField({ label, value, min, max, step = 1, placeholder, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-[#BA566F]"
      />
    </div>
  );
}

function TextField({ label, value, placeholder, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">{label}</label>
      <input
        type="text"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-[#BA566F]"
      />
    </div>
  );
}

export default function RoseEditorialCustomizer() {
  const { confirm } = useConfirm();
  const [tab, setTab] = useState('global');
  const [typoTag, setTypoTag] = useState('h1');
  const [uploadingKey, setUploadingKey] = useState('');
  const [mediaTarget, setMediaTarget] = useState(null);
  const [openLinkKey, setOpenLinkKey] = useState(null);

  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const storefrontCms = useAdminMockStore((s) => s.storefrontCms) || {};
  const heroSliders = Array.isArray(storefrontCms.heroSliders) ? storefrontCms.heroSliders : [];
  const updateRoseConfig = useAdminMockStore((s) => s.updateRoseConfig);
  const applyRoseColorPreset = useAdminMockStore((s) => s.applyRoseColorPreset);
  const resetRoseConfig = useAdminMockStore((s) => s.resetRoseConfig);

  const cfg = {
    ...DEFAULTS,
    ...(siteThemeConfig?.default || {}),
    globalTypography: {
      ...DEFAULTS.globalTypography,
      ...(siteThemeConfig?.default?.globalTypography || {}),
    },
  };
  const upd = (patch) => updateRoseConfig(patch);
  const typo = cfg.globalTypography || {};
  const updTypo = (tag, patch) =>
    upd({
      globalTypography: {
        ...typo,
        [tag]: { ...(DEFAULTS.globalTypography?.[tag] || {}), ...(typo[tag] || {}), ...patch },
      },
    });

  const { data: cmsBootstrap } = useQuery({
    queryKey: ['cms', 'public', 'bootstrap'],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get('/cms/public/bootstrap');
        return data?.data || null;
      } catch {
        return null;
      }
    },
    staleTime: 60 * 1000,
  });

  const dynamicMenuGroupOptions = Object.values(cmsBootstrap?.menus || {}).map((m) => ({
    value: m.location,
    label: `Menu Group: ${m.name || m.location}`,
  }));
  const menuGroupOptions = [
    { value: 'default', label: 'Default Categories Nav' },
    ...(dynamicMenuGroupOptions.length > 0
      ? dynamicMenuGroupOptions
      : [
          { value: 'HEADER', label: 'Menu Group: Header Navigation' },
          { value: 'FOOTER_QUICK', label: 'Menu Group: Footer Quick Links' },
          { value: 'FOOTER_POLICY', label: 'Menu Group: Footer Policies' },
        ]),
  ];

  const handleUpload = async (key, e, onUrl) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(key);
    try {
      const files = await adminApi.uploadImages([file], {
        preset: key.startsWith('flogo-') ? 'logo' : key.startsWith('fpay-') ? 'badge' : 'original',
        fit: 'inside',
        quality: 88,
      });
      const url = files?.[0]?.url;
      if (url) {
        onUrl(url);
        toast.success('Image uploaded');
      } else {
        toast.error('Upload succeeded without a URL');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingKey('');
      e.target.value = '';
    }
  };

  const applyMediaSelection = (url) => {
    if (!mediaTarget || !url) return;
    if (mediaTarget.type === 'field') {
      upd({ [mediaTarget.field]: url });
    } else if (mediaTarget.type === 'promo') {
      const next = [...(cfg.homeDualPromos || DEFAULTS.homeDualPromos)];
      next[mediaTarget.idx] = { ...next[mediaTarget.idx], imageUrl: url };
      upd({ homeDualPromos: next });
    } else if (mediaTarget.type === 'logoShowcase') {
      const next = [...(cfg.homeLogoShowcaseItems || [])];
      next.push({ id: `lg-${Date.now()}`, imageUrl: url, name: '', url: '' });
      upd({ homeLogoShowcaseItems: next });
    } else if (mediaTarget.type === 'footerLogo') {
      const cols = [...(cfg.footerColumns || DEFAULTS.footerColumns)];
      cols[mediaTarget.idx] = { ...cols[mediaTarget.idx], useSiteLogo: false, logoUrl: url };
      upd({ footerColumns: cols });
    } else if (mediaTarget.type === 'footerPaymentBadge') {
      const cols = [...(cfg.footerColumns || DEFAULTS.footerColumns)];
      const existing = Array.isArray(cols[mediaTarget.idx]?.customBadges)
        ? cols[mediaTarget.idx].customBadges
        : [];
      cols[mediaTarget.idx] = {
        ...cols[mediaTarget.idx],
        customBadges: [...existing, { id: `pb-${Date.now()}`, imageUrl: url, label: '' }],
      };
      upd({ footerColumns: cols });
    }
    setMediaTarget(null);
  };

  const footerColumns =
    Array.isArray(cfg.footerColumns) && cfg.footerColumns.length > 0
      ? cfg.footerColumns
      : DEFAULTS.footerColumns;

  const updateFooterCol = (idx, patch) => {
    const next = [...footerColumns];
    next[idx] = { ...next[idx], ...patch };
    upd({ footerColumns: next });
  };

  const moveFooterItem = (arr, from, to) => {
    const copy = [...arr];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    return copy;
  };

  const activeTypoTag = typo[typoTag] || {};

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <Palette className="h-4.5 w-4.5 shrink-0" style={{ color: cfg.primaryColor || '#BA566F' }} />
          <div className="min-w-0">
            <h2 className="truncate text-xs font-bold text-slate-900">Rose Editorial Boutique</h2>
            <p className="truncate text-[10.5px] text-slate-500">Theme Customizer</p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            const ok = await confirm({
              title: 'Reset Rose Editorial to default?',
              message:
                'All customized colors, typography, header, footer, homepage, archive, product, cart, and auth settings for Rose Editorial will be restored to default.',
              confirmLabel: 'Reset to Default',
              danger: true,
            });
            if (!ok) return;
            resetRoseConfig();
            toast.success('Rose Editorial restored to defaults');
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              tab === t.id
                ? 'text-white shadow-2xs'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            style={tab === t.id ? { backgroundColor: cfg.primaryColor || '#BA566F' } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== GLOBAL ==================== */}
      {tab === 'global' && (
        <div className="space-y-3.5">
          <SectionCard title="Color Presets">
            <div className="grid gap-2">
              {PRESETS.map((preset) => {
                const isSelected = cfg.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyRoseColorPreset(preset.id);
                      toast.success(`Applied "${preset.name}"`);
                    }}
                    className={`rounded-xl border-2 p-2.5 text-left transition ${
                      isSelected ? 'border-[#BA566F] bg-[#F9F0F2]/70' : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {[preset.primaryColor, preset.primaryDarkColor, preset.tintColor, preset.canvasColor, preset.inkColor].map((hex) => (
                        <span
                          key={hex}
                          className="h-3.5 w-3.5 rounded-full border border-slate-300"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-slate-900">{preset.name}</p>
                    <p className="text-[10px] text-slate-500">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title="Brand & Surface Palette">
            <div className="grid grid-cols-2 gap-2.5">
              <ColorField label="Primary (Rose)" value={cfg.primaryColor} fallback="#BA566F" onChange={(v) => upd({ primaryColor: v })} />
              <ColorField label="Primary Deep" value={cfg.primaryDarkColor} fallback="#9C4258" onChange={(v) => upd({ primaryDarkColor: v })} />
              <ColorField label="Soft Tint" value={cfg.tintColor} fallback="#F9F0F2" onChange={(v) => upd({ tintColor: v })} />
              <ColorField label="Canvas Ivory" value={cfg.canvasColor} fallback="#FAF8F6" onChange={(v) => upd({ canvasColor: v })} />
              <ColorField label="Ink Charcoal" value={cfg.inkColor} fallback="#272023" onChange={(v) => upd({ inkColor: v })} />
              <ColorField label="Muted Text" value={cfg.mutedColor} fallback="#5C4F54" onChange={(v) => upd({ mutedColor: v })} />
              <ColorField label="Border Line" value={cfg.lineColor} fallback="#E8E0E3" onChange={(v) => upd({ lineColor: v })} />
              <ColorField label="Surface / Card" value={cfg.surfaceColor} fallback="#FFFFFF" onChange={(v) => upd({ surfaceColor: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Base Typography & Layout">
            <div className="grid grid-cols-2 gap-2.5">
              <StyledSelect
                label="Body Font"
                value={cfg.globalBodyFont || 'DM Sans'}
                onChange={(v) => upd({ globalBodyFont: v })}
                options={ROSE_BASE_FONT_OPTIONS}
              />
              <StyledSelect
                label="Heading Font"
                value={cfg.globalHeadingFont || 'Lora'}
                onChange={(v) => upd({ globalHeadingFont: v })}
                options={ROSE_BASE_FONT_OPTIONS}
              />
              <NumberField label="Body Size (px)" value={cfg.globalBodySize} min={12} max={22} onChange={(v) => upd({ globalBodySize: v })} />
              <StyledSelect
                label="Body Weight"
                value={String(cfg.globalBodyWeight || '400')}
                onChange={(v) => upd({ globalBodyWeight: v })}
                options={ROSE_WEIGHT_OPTIONS}
              />
              <NumberField label="Line Height" value={cfg.globalBodyLineHeight} min={1} max={2.5} step={0.05} onChange={(v) => upd({ globalBodyLineHeight: v })} />
              <NumberField label="Container Width (px)" value={cfg.globalContainerMaxWidth} min={960} max={1680} step={20} onChange={(v) => upd({ globalContainerMaxWidth: v })} />
              <ColorField label="Body Text Color" value={cfg.globalBodyColor} fallback={cfg.inkColor || '#272023'} onChange={(v) => upd({ globalBodyColor: v })} />
              <ColorField label="Link Color" value={cfg.globalLinkColor} fallback={cfg.primaryColor || '#BA566F'} onChange={(v) => upd({ globalLinkColor: v })} />
              <ColorField label="Link Hover Color" value={cfg.globalLinkHoverColor} fallback={cfg.primaryDarkColor || '#9C4258'} onChange={(v) => upd({ globalLinkHoverColor: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Tag-Level Typography (H1–H4, P)">
            <div className="flex gap-1">
              {['h1', 'h2', 'h3', 'h4', 'p'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTypoTag(tag)}
                  className={`flex-1 rounded-lg border py-1.5 text-[11px] font-bold uppercase transition ${
                    typoTag === tag
                      ? 'border-[#BA566F] bg-[#F9F0F2] text-[#9C4258]'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <StyledSelect
                label={`${typoTag.toUpperCase()} Font Family`}
                value={activeTypoTag.fontFamily || ''}
                onChange={(v) => updTypo(typoTag, { fontFamily: v })}
                options={ROSE_FONT_OPTIONS}
              />
              <StyledSelect
                label="Font Weight"
                value={activeTypoTag.fontWeight || ''}
                onChange={(v) => updTypo(typoTag, { fontWeight: v })}
                options={[{ value: '', label: 'Default' }, ...ROSE_WEIGHT_OPTIONS]}
              />
              <NumberField label="Font Size (px)" value={activeTypoTag.fontSize} min={10} max={96} placeholder="Auto" onChange={(v) => updTypo(typoTag, { fontSize: v })} />
              <NumberField label="Line Height" value={activeTypoTag.lineHeight} min={0.9} max={2.5} step={0.05} placeholder="Auto" onChange={(v) => updTypo(typoTag, { lineHeight: v })} />
              <NumberField label="Letter Spacing (em)" value={activeTypoTag.letterSpacing} min={-0.1} max={0.3} step={0.01} placeholder="Auto" onChange={(v) => updTypo(typoTag, { letterSpacing: v })} />
              <ColorField label="Color" value={activeTypoTag.color} fallback={cfg.inkColor || '#272023'} onChange={(v) => updTypo(typoTag, { color: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Global Buttons, Cards, Inputs & Badges">
            <div className="grid grid-cols-2 gap-2.5">
              <ColorField label="Primary Btn Bg" value={cfg.globalBtnPrimaryBg} fallback={cfg.primaryColor} onChange={(v) => upd({ globalBtnPrimaryBg: v })} />
              <ColorField label="Primary Btn Hover" value={cfg.globalBtnPrimaryHoverBg} fallback={cfg.primaryDarkColor} onChange={(v) => upd({ globalBtnPrimaryHoverBg: v })} />
              <ColorField label="Primary Btn Text" value={cfg.globalBtnPrimaryText} fallback="#FFFFFF" onChange={(v) => upd({ globalBtnPrimaryText: v })} />
              <NumberField label="Primary Btn Radius" value={cfg.globalBtnPrimaryRadius} min={0} max={999} onChange={(v) => upd({ globalBtnPrimaryRadius: v })} />
              <NumberField label="Card Radius (px)" value={cfg.globalCardRadius} min={0} max={48} onChange={(v) => upd({ globalCardRadius: v })} />
              <StyledSelect
                label="Card Shadow"
                value={cfg.globalCardShadow || 'soft'}
                onChange={(v) => upd({ globalCardShadow: v })}
                options={ROSE_SHADOW_OPTIONS}
              />
              <ColorField label="Card Background" value={cfg.globalCardBg} fallback="#FFFFFF" onChange={(v) => upd({ globalCardBg: v })} />
              <ColorField label="Card Border" value={cfg.globalCardBorderColor} fallback={cfg.lineColor} onChange={(v) => upd({ globalCardBorderColor: v })} />
              <ColorField label="Input Background" value={cfg.globalInputBg} fallback="#FFFFFF" onChange={(v) => upd({ globalInputBg: v })} />
              <ColorField label="Input Focus Border" value={cfg.globalInputFocusBorderColor} fallback={cfg.primaryColor} onChange={(v) => upd({ globalInputFocusBorderColor: v })} />
              <NumberField label="Input Radius (px)" value={cfg.globalInputRadius} min={0} max={999} onChange={(v) => upd({ globalInputRadius: v })} />
              <ColorField label="Badge Tint Bg" value={cfg.globalBadgeBg} fallback={cfg.tintColor} onChange={(v) => upd({ globalBadgeBg: v })} />
            </div>
          </SectionCard>
          <SectionCard title="Status / Success Pill (Toast)">
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'dark-pill', name: '1. Classic Dark Pill', desc: 'Espresso pill, clean glow' },
                { id: 'ivory-card', name: '2. Ivory Accent Card', desc: 'White card, left accent bar' },
                { id: 'glass-blur', name: '3. Frosted Glass Pill', desc: 'Soft blur, rose border' },
                { id: 'rose-gradient', name: '4. Rosewood Gradient', desc: 'Bold editorial gradient' },
              ].map((opt) => {
                const active = (cfg.toastStyle || 'dark-pill') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ toastStyle: opt.id })}
                    className={`rounded-xl border px-2.5 py-2 text-left transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[10.5px] font-bold leading-tight">{opt.name}</p>
                    <p className={`mt-0.5 text-[9px] ${active ? 'text-white/75' : 'text-slate-500'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <StyledSelect
                label="Screen Position"
                value={cfg.toastPosition || 'top-right'}
                onChange={(v) => upd({ toastPosition: v })}
                options={[
                  { value: 'top-right', label: 'Top Right' },
                  { value: 'top-center', label: 'Top Center' },
                  { value: 'top-left', label: 'Top Left' },
                  { value: 'bottom-right', label: 'Bottom Right' },
                  { value: 'bottom-center', label: 'Bottom Center' },
                  { value: 'bottom-left', label: 'Bottom Left' },
                ]}
              />
              <StyledSelect
                label="Auto-Close Duration"
                value={String(cfg.toastDurationMs || 3000)}
                onChange={(v) => upd({ toastDurationMs: Number(v) })}
                options={[
                  { value: '1800', label: '1.8s (Fast)' },
                  { value: '3000', label: '3s (Normal)' },
                  { value: '4500', label: '4.5s (Relaxed)' },
                  { value: '6000', label: '6s (Long)' },
                ]}
              />
            </div>
            <ToggleRow
              label="Show Dismiss (×) Close Button"
              checked={Boolean(cfg.toastShowClose)}
              onChange={(v) => upd({ toastShowClose: v })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => toast.success('Added to cart successfully!')}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-700 transition hover:bg-emerald-100"
              >
                Preview Success
              </button>
              <button
                type="button"
                onClick={() => toast.error('Removed from cart')}
                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10.5px] font-bold text-rose-700 transition hover:bg-rose-100"
              >
                Preview Error
              </button>
            </div>
          </SectionCard>
        </div>
      )}

      {/* ==================== HOME ==================== */}
      {tab === 'home' && (
        <div className="space-y-3.5">
          <SectionCard title="Hero Banner">
            <StyledSelect
              label="Hero Mode"
              value={cfg.homeHeroMode || 'slider'}
              onChange={(v) => upd({ homeHeroMode: v })}
              options={[
                { value: 'slider', label: 'Slider (from Sliders & Layouts)' },
                { value: 'editorial', label: 'Built-in Editorial Hero' },
              ]}
            />
            {cfg.homeHeroMode === 'slider' ? (
              <StyledSelect
                label="Select Slider"
                value={cfg.homeHeroSliderId || ''}
                onChange={(v) => upd({ homeHeroSliderId: v })}
                options={[
                  { value: '', label: 'Default Storefront Hero Slides' },
                  ...heroSliders.map((s) => ({ value: s.id, label: s.name || s.id })),
                ]}
              />
            ) : (
              <div className="space-y-2.5">
                <StyledSelect
                  label="Editorial Design Variant"
                  value={cfg.homeHeroEditorialVariant || 'split'}
                  onChange={(v) => upd({ homeHeroEditorialVariant: v })}
                  options={[
                    { value: 'split', label: '1. Split Porcelain (Text + Image)' },
                    { value: 'centered', label: '2. Centered Luxe Typography' },
                    { value: 'fullbleed', label: '3. Full-Bleed Image Overlay' },
                  ]}
                />
                <TextField label="Eyebrow" value={cfg.homeHeroEyebrow} onChange={(v) => upd({ homeHeroEyebrow: v })} />
                <TextField label="Headline" value={cfg.homeHeroTitle} onChange={(v) => upd({ homeHeroTitle: v })} />
                <TextField label="Subtitle" value={cfg.homeHeroSubtitle} onChange={(v) => upd({ homeHeroSubtitle: v })} />
                <div className="grid grid-cols-2 gap-2">
                  <TextField label="CTA Text" value={cfg.homeHeroCtaText} onChange={(v) => upd({ homeHeroCtaText: v })} />
                  <TextField label="CTA URL" value={cfg.homeHeroCtaUrl} onChange={(v) => upd({ homeHeroCtaUrl: v })} />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10.5px] font-semibold text-slate-600">Hero Image</label>
                  <div className="flex gap-1.5">
                    <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                      {uploadingKey === 'hero' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      Upload
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload('hero', e, (url) => upd({ homeHeroImageUrl: url }))} />
                    </label>
                    <button
                      type="button"
                      onClick={() => setMediaTarget({ type: 'field', field: 'homeHeroImageUrl' })}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Images className="h-3.5 w-3.5" /> Gallery
                    </button>
                  </div>
                  {cfg.homeHeroImageUrl && (
                    <div className="relative overflow-hidden rounded-lg border border-slate-200">
                      <img src={cfg.homeHeroImageUrl} alt="Hero" className="h-20 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => upd({ homeHeroImageUrl: '' })}
                        className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
                {cfg.homeHeroEditorialVariant === 'fullbleed' && (
                  <div className="grid grid-cols-2 gap-2">
                    <ColorField label="Overlay Color" value={cfg.homeHeroOverlayColor} fallback="#272023" onChange={(v) => upd({ homeHeroOverlayColor: v })} />
                    <NumberField label="Overlay Opacity (%)" value={cfg.homeHeroOverlayOpacity} min={0} max={95} onChange={(v) => upd({ homeHeroOverlayOpacity: v })} />
                  </div>
                )}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Live Campaigns Section">
            <ToggleRow label="Show Campaigns Section" checked={cfg.homeShowCampaigns !== false} onChange={(v) => upd({ homeShowCampaigns: v })} />
            <div className="grid grid-cols-2 gap-2">
              <TextField label="Section Title" value={cfg.homeCampaignsTitle} onChange={(v) => upd({ homeCampaignsTitle: v })} />
              <TextField label="View All Label" value={cfg.homeCampaignsViewAllLabel} onChange={(v) => upd({ homeCampaignsViewAllLabel: v })} />
            </div>
            <StyledSelect
              label="Campaigns Layout"
              value={cfg.homeCampaignsLayout || 'single-row'}
              onChange={(v) => upd({ homeCampaignsLayout: v })}
              options={[
                { value: 'single-row', label: '1 Row (Responsive 1 / 2 / 3 cols)' },
                { value: 'two-row', label: '2 Rows (2 × 2 Grid)' },
              ]}
            />
            <ToggleRow label="Show View All Offers Link" checked={cfg.homeCampaignsShowViewAll !== false} onChange={(v) => upd({ homeCampaignsShowViewAll: v })} />
          </SectionCard>

          <SectionCard title="Best Categories Section">
            <ToggleRow label="Show Categories Section" checked={cfg.homeShowCategories !== false} onChange={(v) => upd({ homeShowCategories: v })} />
            <TextField label="Section Title" value={cfg.homeCategoriesTitle} onChange={(v) => upd({ homeCategoriesTitle: v })} />
            <div className="grid grid-cols-2 gap-2">
              <StyledSelect
                label="Card Design"
                value={cfg.homeCategoriesDesign || 'card'}
                onChange={(v) => upd({ homeCategoriesDesign: v })}
                options={[
                  { value: 'card', label: 'Editorial Card' },
                  { value: 'small', label: 'Small Thumbnail' },
                  { value: 'round', label: 'Round Avatar' },
                ]}
              />
              <StyledSelect
                label="Layout Mode"
                value={cfg.homeCategoriesLayout || 'carousel'}
                onChange={(v) => upd({ homeCategoriesLayout: v })}
                options={[
                  { value: 'carousel', label: 'Smooth Carousel' },
                  { value: 'grid-1row', label: '1 Row Grid' },
                  { value: 'grid-wrap', label: 'Multi-Row Wrap Grid' },
                ]}
              />
            </div>
          </SectionCard>

          <SectionCard title="Dual Editorial Promo Cards">
            <ToggleRow label="Show Dual Promo Cards" checked={Boolean(cfg.homeShowDualPromos)} onChange={(v) => upd({ homeShowDualPromos: v })} />
            {(cfg.homeDualPromos || DEFAULTS.homeDualPromos).map((promo, idx) => (
              <div key={promo.id || idx} className="space-y-2 rounded-lg border border-slate-200 bg-white p-2.5">
                <p className="text-[10.5px] font-bold text-slate-700">Promo Card {idx + 1}</p>
                <div className="grid grid-cols-2 gap-2">
                  <TextField
                    label="Eyebrow"
                    value={promo.eyebrow}
                    onChange={(v) => {
                      const next = [...(cfg.homeDualPromos || DEFAULTS.homeDualPromos)];
                      next[idx] = { ...next[idx], eyebrow: v };
                      upd({ homeDualPromos: next });
                    }}
                  />
                  <TextField
                    label="Title"
                    value={promo.title}
                    onChange={(v) => {
                      const next = [...(cfg.homeDualPromos || DEFAULTS.homeDualPromos)];
                      next[idx] = { ...next[idx], title: v };
                      upd({ homeDualPromos: next });
                    }}
                  />
                  <TextField
                    label="CTA Label"
                    value={promo.ctaText}
                    onChange={(v) => {
                      const next = [...(cfg.homeDualPromos || DEFAULTS.homeDualPromos)];
                      next[idx] = { ...next[idx], ctaText: v };
                      upd({ homeDualPromos: next });
                    }}
                  />
                  <TextField
                    label="CTA URL"
                    value={promo.ctaUrl}
                    onChange={(v) => {
                      const next = [...(cfg.homeDualPromos || DEFAULTS.homeDualPromos)];
                      next[idx] = { ...next[idx], ctaUrl: v };
                      upd({ homeDualPromos: next });
                    }}
                  />
                  <ColorField
                    label="Overlay Color"
                    value={promo.overlayColor}
                    fallback="#272023"
                    onChange={(v) => {
                      const next = [...(cfg.homeDualPromos || DEFAULTS.homeDualPromos)];
                      next[idx] = { ...next[idx], overlayColor: v };
                      upd({ homeDualPromos: next });
                    }}
                  />
                  <NumberField
                    label="Overlay Opacity %"
                    value={promo.overlayOpacity ?? 45}
                    min={0}
                    max={95}
                    onChange={(v) => {
                      const next = [...(cfg.homeDualPromos || DEFAULTS.homeDualPromos)];
                      next[idx] = { ...next[idx], overlayOpacity: v };
                      upd({ homeDualPromos: next });
                    }}
                  />
                </div>
                <div className="flex gap-1.5">
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10.5px] font-semibold">
                    <Upload className="h-3 w-3" /> Upload Bg
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUpload(`promo-${idx}`, e, (url) => {
                          const next = [...(cfg.homeDualPromos || DEFAULTS.homeDualPromos)];
                          next[idx] = { ...next[idx], imageUrl: url };
                          upd({ homeDualPromos: next });
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setMediaTarget({ type: 'promo', idx })}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10.5px] font-semibold"
                  >
                    <Images className="h-3 w-3" /> Gallery
                  </button>
                </div>
              </div>
            ))}
          </SectionCard>

          <SectionCard title="Product Showcase Grid">
            <ToggleRow label="Show Products Section" checked={cfg.homeShowProducts !== false} onChange={(v) => upd({ homeShowProducts: v })} />
            <div className="grid grid-cols-2 gap-2">
              <TextField label="Section Title" value={cfg.homeProductsTitle} onChange={(v) => upd({ homeProductsTitle: v })} />
              <TextField label="See All Label" value={cfg.homeProductsSeeAllLabel} onChange={(v) => upd({ homeProductsSeeAllLabel: v })} />
              <StyledSelect
                label="Product Count"
                value={String(cfg.homeProductsLimit || 8)}
                onChange={(v) => upd({ homeProductsLimit: Number(v) })}
                options={[
                  { value: '4', label: '4 Products' },
                  { value: '8', label: '8 Products' },
                  { value: '12', label: '12 Products' },
                  { value: '16', label: '16 Products' },
                ]}
              />
              <StyledSelect
                label="Sort Order"
                value={cfg.homeProductsSort || 'newest'}
                onChange={(v) => upd({ homeProductsSort: v })}
                options={[
                  { value: 'newest', label: 'Newest First' },
                  { value: 'popular', label: 'Most Popular' },
                  { value: 'price_asc', label: 'Price: Low → High' },
                  { value: 'price_desc', label: 'Price: High → Low' },
                ]}
              />
            </div>
            <StyledSelect
              label="Product Card Design"
              value={cfg.homeProductsCardStyle || 'theme-default'}
              onChange={(v) => upd({ homeProductsCardStyle: v })}
              options={CARD_STYLE_OPTIONS}
            />
            <div className="grid grid-cols-2 gap-2">
              <StyledSelect
                label="Desktop Columns"
                value={String(cfg.homeProductsColsDesktop || 4)}
                onChange={(v) => upd({ homeProductsColsDesktop: Number(v) })}
                options={[
                  { value: '2', label: '2 Columns' },
                  { value: '3', label: '3 Columns' },
                  { value: '4', label: '4 Columns' },
                  { value: '5', label: '5 Columns' },
                ]}
              />
              <StyledSelect
                label="Mobile Columns"
                value={String(cfg.homeProductsColsMobile || 2)}
                onChange={(v) => upd({ homeProductsColsMobile: Number(v) })}
                options={[
                  { value: '1', label: '1 Column' },
                  { value: '2', label: '2 Columns' },
                ]}
              />
            </div>
            <ToggleRow label="Show Quick Filter Tabs" checked={Boolean(cfg.homeProductsShowFilterTabs)} onChange={(v) => upd({ homeProductsShowFilterTabs: v })} />
            <StyledSelect
              label="Out-of-Stock Products"
              value={cfg.homeProductsOutOfStock || 'inherit'}
              onChange={(v) => upd({ homeProductsOutOfStock: v })}
              options={[
                { value: 'inherit', label: 'Follow Global Setting (Sliders & Layouts)' },
                { value: 'hide', label: 'Hide Out-of-Stock' },
                { value: 'show', label: 'Show Out-of-Stock' },
              ]}
            />
          </SectionCard>

          <SectionCard title="Logo / Brand Showcase">
            <ToggleRow label="Show Logo Showcase" checked={Boolean(cfg.homeShowLogoShowcase)} onChange={(v) => upd({ homeShowLogoShowcase: v })} />
            <div className="grid grid-cols-2 gap-2">
              <TextField label="Title" value={cfg.homeLogoShowcaseTitle} onChange={(v) => upd({ homeLogoShowcaseTitle: v })} />
              <StyledSelect
                label="Style"
                value={cfg.homeLogoShowcaseStyle || 'auto-slide'}
                onChange={(v) => upd({ homeLogoShowcaseStyle: v })}
                options={[
                  { value: 'auto-slide', label: 'Auto Slide Marquee' },
                  { value: 'grid', label: 'Static Grid' },
                ]}
              />
              <NumberField label="Border Width (px)" value={cfg.homeLogoShowcaseBorderWidth ?? 1} min={0} max={6} onChange={(v) => upd({ homeLogoShowcaseBorderWidth: v })} />
              <NumberField label="Corner Radius (px)" value={cfg.homeLogoShowcaseRadius ?? 12} min={0} max={48} onChange={(v) => upd({ homeLogoShowcaseRadius: v })} />
            </div>
            <ColorField label="Border Color" value={cfg.homeLogoShowcaseBorderColor} fallback="#E8E0E3" onChange={(v) => upd({ homeLogoShowcaseBorderColor: v })} />
            <div className="flex gap-1.5">
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold">
                <Upload className="h-3.5 w-3.5" /> Add Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleUpload('logo-sc', e, (url) =>
                      upd({
                        homeLogoShowcaseItems: [
                          ...(cfg.homeLogoShowcaseItems || []),
                          { id: `lg-${Date.now()}`, imageUrl: url, name: '', url: '' },
                        ],
                      })
                    )
                  }
                />
              </label>
              <button
                type="button"
                onClick={() => setMediaTarget({ type: 'logoShowcase' })}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
              >
                <Images className="h-3.5 w-3.5" /> From Gallery
              </button>
            </div>
            {(cfg.homeLogoShowcaseItems || []).length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {cfg.homeLogoShowcaseItems.map((it, idx) => (
                  <div key={it.id || idx} className="relative rounded-lg border border-slate-200 bg-white p-1.5">
                    <img src={it.imageUrl} alt={it.name || 'Logo'} className="h-10 w-full object-contain" />
                    <button
                      type="button"
                      onClick={() =>
                        upd({
                          homeLogoShowcaseItems: cfg.homeLogoShowcaseItems.filter((_, i) => i !== idx),
                        })
                      }
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-600 p-0.5 text-white"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Guarantee / Trust Strip">
            <ToggleRow label="Show Guarantee Strip" checked={Boolean(cfg.homeShowGuaranteeStrip)} onChange={(v) => upd({ homeShowGuaranteeStrip: v })} />
            {(cfg.homeGuaranteeItems || DEFAULTS.homeGuaranteeItems).map((item, idx) => (
              <div key={item.id || idx} className="space-y-2 rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="flex items-center gap-2">
                  <IconPickerButton
                    value={item.icon || 'ShieldCheck'}
                    onChange={(icon) => {
                      const next = [...(cfg.homeGuaranteeItems || DEFAULTS.homeGuaranteeItems)];
                      next[idx] = { ...next[idx], icon };
                      upd({ homeGuaranteeItems: next });
                    }}
                  />
                  <input
                    value={item.title || ''}
                    placeholder="Title"
                    onChange={(e) => {
                      const next = [...(cfg.homeGuaranteeItems || DEFAULTS.homeGuaranteeItems)];
                      next[idx] = { ...next[idx], title: e.target.value };
                      upd({ homeGuaranteeItems: next });
                    }}
                    className="flex-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    value={item.subtitle || ''}
                    placeholder="Subtitle"
                    onChange={(e) => {
                      const next = [...(cfg.homeGuaranteeItems || DEFAULTS.homeGuaranteeItems)];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      upd({ homeGuaranteeItems: next });
                    }}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                  />
                  <input
                    value={item.url || ''}
                    placeholder="Optional URL"
                    onChange={(e) => {
                      const next = [...(cfg.homeGuaranteeItems || DEFAULTS.homeGuaranteeItems)];
                      next[idx] = { ...next[idx], url: e.target.value };
                      upd({ homeGuaranteeItems: next });
                    }}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                  />
                </div>
              </div>
            ))}
          </SectionCard>
        </div>
      )}

      {/* ==================== HEADER ==================== */}
      {tab === 'header' && (
        <div className="space-y-3.5">
          <SectionCard title="Announcement Bar">
            <ToggleRow label="Show Announcement Bar" checked={cfg.showAnnouncementBar !== false} onChange={(v) => upd({ showAnnouncementBar: v })} />
            <TextField label="Announcement Text" value={cfg.announcementText} onChange={(v) => upd({ announcementText: v })} />
            <div className="flex items-center gap-2">
              <div className="shrink-0">
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Icon</label>
                <IconPickerButton value={cfg.announcementIcon || 'Sparkles'} onChange={(icon) => upd({ announcementIcon: icon })} />
              </div>
              <div className="flex-1">
                <ColorField label="Icon Color" value={cfg.announcementIconColor} fallback="#F9F0F2" onChange={(v) => upd({ announcementIconColor: v })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Background" value={cfg.announcementBgColor} fallback="#272023" onChange={(v) => upd({ announcementBgColor: v })} />
              <ColorField label="Text Color" value={cfg.announcementTextColor} fallback="#FAF8F6" onChange={(v) => upd({ announcementTextColor: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Header Behavior & Navigation">
            <StyledSelect
              label="Header Design"
              value={cfg.headerStyle || 'default'}
              onChange={(v) => upd({ headerStyle: v })}
              options={[
                { value: 'default', label: 'Editorial Default (Rose)' },
                { value: 'classic-bar', label: 'Classic Gradient Bar (Nakful Style)' },
              ]}
            />
            <StyledSelect
              label="Scroll Behavior"
              value={cfg.headerBehavior || 'sticky'}
              onChange={(v) => upd({ headerBehavior: v })}
              options={[
                { value: 'sticky', label: 'Sticky (Always visible)' },
                { value: 'semi-sticky', label: 'Semi-Sticky (Hide down, show up)' },
                { value: 'regular', label: 'Regular (Scrolls with page)' },
              ]}
            />
            <StyledSelect
              label="Desktop Menu Source"
              value={cfg.headerNavSource || 'default'}
              onChange={(v) => upd({ headerNavSource: v })}
              options={menuGroupOptions}
            />
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Header Bg (Top)" value={cfg.headerBgColor} fallback="#FAF8F6" onChange={(v) => upd({ headerBgColor: v })} />
              <ColorField label="Header Bg (Bottom)" value={cfg.headerBgEndColor} fallback={cfg.headerBgColor || '#FAF8F6'} onChange={(v) => upd({ headerBgEndColor: v })} />
              <ColorField label="Border Color" value={cfg.headerBorderColor} fallback="#E8E0E3" onChange={(v) => upd({ headerBorderColor: v })} />
              <ColorField label="Nav Link Color" value={cfg.headerNavTextColor} fallback="#5C4F54" onChange={(v) => upd({ headerNavTextColor: v })} />
              <ColorField label="Nav Hover Color" value={cfg.headerNavHoverColor} fallback="#BA566F" onChange={(v) => upd({ headerNavHoverColor: v })} />
              <ColorField label="Circle Icon Bg" value={cfg.headerIconBgColor} fallback="#2c2c7c" onChange={(v) => upd({ headerIconBgColor: v })} />
              <ColorField label="Circle Icon Color" value={cfg.headerIconColor} fallback="#FFFFFF" onChange={(v) => upd({ headerIconColor: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Submenu Dropdown Style">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Background" value={cfg.headerSubmenuBg} fallback="#FFFFFF" onChange={(v) => upd({ headerSubmenuBg: v })} />
              <ColorField label="Text Color" value={cfg.headerSubmenuTextColor} fallback="#272023" onChange={(v) => upd({ headerSubmenuTextColor: v })} />
              <ColorField label="Hover Bg" value={cfg.headerSubmenuHoverBg} fallback="#F9F0F2" onChange={(v) => upd({ headerSubmenuHoverBg: v })} />
              <ColorField label="Border" value={cfg.headerSubmenuBorderColor} fallback="#E8E0E3" onChange={(v) => upd({ headerSubmenuBorderColor: v })} />
              <NumberField label="Corner Radius (px)" value={cfg.headerSubmenuRadius ?? 14} min={0} max={28} onChange={(v) => upd({ headerSubmenuRadius: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Header Icons & Bag Button">
            <ToggleRow label="Show Wishlist Icon" checked={cfg.headerShowWishlist !== false} onChange={(v) => upd({ headerShowWishlist: v })} />
            <ToggleRow label="Show Language Switcher" checked={cfg.headerShowLanguageSwitcher !== false} onChange={(v) => upd({ headerShowLanguageSwitcher: v })} />
            <ToggleRow label="Show Customer Photo when Logged In" checked={cfg.headerAccountShowPhoto !== false} onChange={(v) => upd({ headerAccountShowPhoto: v })} />
            <StyledSelect
              label="Bag Click Action"
              value={cfg.headerBagAction || 'mini-cart'}
              onChange={(v) => upd({ headerBagAction: v })}
              options={[
                { value: 'mini-cart', label: 'Open Mini Cart Drawer' },
                { value: 'default-cart', label: 'Go to Default Cart Page' },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <TextField label="Bag Button Text" value={cfg.headerBagLabel} placeholder="Bag" onChange={(v) => upd({ headerBagLabel: v })} />
              <ToggleRow label="Show Text" checked={cfg.headerBagShowLabel !== false} onChange={(v) => upd({ headerBagShowLabel: v })} />
              <ColorField label="Bag Bg" value={cfg.headerBagBg} fallback="#BA566F" onChange={(v) => upd({ headerBagBg: v })} />
              <ColorField label="Bag Text/Icon" value={cfg.headerBagTextColor} fallback="#FFFFFF" onChange={(v) => upd({ headerBagTextColor: v })} />
              <ColorField label="Qty Badge Bg" value={cfg.headerBagBadgeBg} fallback="#272023" onChange={(v) => upd({ headerBagBadgeBg: v })} />
              <ColorField label="Qty Badge Text" value={cfg.headerBagBadgeText} fallback="#FFFFFF" onChange={(v) => upd({ headerBagBadgeText: v })} />
              <ColorField label="Search Icon" value={cfg.headerSearchIconColor} fallback="#272023" onChange={(v) => upd({ headerSearchIconColor: v })} />
              <ColorField label="Wishlist Icon" value={cfg.headerWishlistIconColor} fallback="#272023" onChange={(v) => upd({ headerWishlistIconColor: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Mobile Hamburger Drawer">
            <TextField label="Custom Drawer Title" value={cfg.mobileDrawerTitle} placeholder="Uses Store Name" onChange={(v) => upd({ mobileDrawerTitle: v })} />
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Background" value={cfg.mobileDrawerBg} fallback="#FAF8F6" onChange={(v) => upd({ mobileDrawerBg: v })} />
              <ColorField label="Text Color" value={cfg.mobileDrawerTextColor} fallback="#272023" onChange={(v) => upd({ mobileDrawerTextColor: v })} />
              <ColorField label="Border Color" value={cfg.mobileDrawerBorderColor} fallback="#E8E0E3" onChange={(v) => upd({ mobileDrawerBorderColor: v })} />
              <ColorField label="Hover Bg" value={cfg.mobileDrawerHoverBg} fallback="#F9F0F2" onChange={(v) => upd({ mobileDrawerHoverBg: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Mini Cart / Side Cart Drawer">
            <div className="space-y-1.5">
              {[
                {
                  id: 'editorial',
                  name: '1. Editorial Classic',
                  desc: 'Clean slide drawer with bordered cards & 2-button footer',
                },
                {
                  id: 'boutique-receipt',
                  name: '2. Luxury Atelier Receipt',
                  desc: 'Floating rounded panel, compact rows & collapsible coupon',
                },
                {
                  id: 'express-gradient',
                  name: '3. Express Gradient Drawer',
                  desc: 'Gradient header with embedded shipping bar & trust strip',
                },
              ].map((opt) => {
                const active = (cfg.miniCartLayoutStyle || 'editorial') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ miniCartLayoutStyle: opt.id })}
                    className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[11px] font-bold">{opt.name}</p>
                    <p className={`mt-0.5 text-[9.5px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
            <StyledSelect
              label="Slide-In Side"
              value={cfg.miniCartSide || 'right'}
              onChange={(v) => upd({ miniCartSide: v })}
              options={[
                { value: 'right', label: 'Right Side (Default)' },
                { value: 'left', label: 'Left Side' },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <TextField label="Drawer Title" value={cfg.miniCartTitle} placeholder="Your Cart" onChange={(v) => upd({ miniCartTitle: v })} />
              <TextField label="Checkout Button" value={cfg.miniCartCheckoutBtnLabel} placeholder="Checkout" onChange={(v) => upd({ miniCartCheckoutBtnLabel: v })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Header Bg" value={cfg.miniCartHeaderBg} fallback="#FAF8F6" onChange={(v) => upd({ miniCartHeaderBg: v })} />
              <ColorField label="Header Text" value={cfg.miniCartHeaderTextColor} fallback="#272023" onChange={(v) => upd({ miniCartHeaderTextColor: v })} />
              <ColorField label="Body Bg" value={cfg.miniCartBodyBg} fallback="#FFFFFF" onChange={(v) => upd({ miniCartBodyBg: v })} />
              <ColorField label="Accent Color" value={cfg.miniCartAccentColor} fallback="#BA566F" onChange={(v) => upd({ miniCartAccentColor: v })} />
            </div>
            <ToggleRow label="Show Free Delivery Progress Bar" checked={cfg.miniCartShowFreeShipBar !== false} onChange={(v) => upd({ miniCartShowFreeShipBar: v })} />
            <ToggleRow label="Show Promo / Coupon Box" checked={cfg.miniCartShowCoupon !== false} onChange={(v) => upd({ miniCartShowCoupon: v })} />
            {cfg.miniCartShowCoupon !== false && (
              <ToggleRow
                label="Collapse Coupon Behind Toggle"
                hint="Shows 'Have a promo code?' until clicked"
                checked={
                  cfg.miniCartCollapseCoupon !== undefined
                    ? Boolean(cfg.miniCartCollapseCoupon)
                    : (cfg.miniCartLayoutStyle || 'editorial') === 'boutique-receipt'
                }
                onChange={(v) => upd({ miniCartCollapseCoupon: v })}
              />
            )}
            <ToggleRow label="Show 'View Cart' Button" checked={cfg.miniCartShowViewCartBtn !== false} onChange={(v) => upd({ miniCartShowViewCartBtn: v })} />
            <ToggleRow
              label="Show Trust Note Strip"
              checked={
                cfg.miniCartShowTrustNote !== undefined
                  ? Boolean(cfg.miniCartShowTrustNote)
                  : (cfg.miniCartLayoutStyle || 'editorial') === 'express-gradient'
              }
              onChange={(v) => upd({ miniCartShowTrustNote: v })}
            />
            {((cfg.miniCartShowTrustNote !== undefined && cfg.miniCartShowTrustNote) ||
              (cfg.miniCartShowTrustNote === undefined && (cfg.miniCartLayoutStyle || 'editorial') === 'express-gradient')) && (
              <TextField
                label="Trust Note Text"
                value={cfg.miniCartTrustNoteText}
                placeholder="Cash on Delivery · Fast Nationwide Shipping"
                onChange={(v) => upd({ miniCartTrustNoteText: v })}
              />
            )}
          </SectionCard>
        </div>
      )}

      {/* ==================== FOOTER ==================== */}
      {tab === 'footer' && (
        <div className="space-y-3.5">
          <SectionCard title="Footer Palette & Columns">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Background Top" value={cfg.footerBgColor} fallback="#272023" onChange={(v) => upd({ footerBgColor: v })} />
              <ColorField label="Background Bottom" value={cfg.footerBgEndColor} fallback="#1A1316" onChange={(v) => upd({ footerBgEndColor: v })} />
              <ColorField label="Heading Color" value={cfg.footerHeadingColor} fallback="#FFFFFF" onChange={(v) => upd({ footerHeadingColor: v })} />
              <ColorField label="Text Color" value={cfg.footerTextColor} fallback="#FAF8F6" onChange={(v) => upd({ footerTextColor: v })} />
              <ColorField label="Muted Text" value={cfg.footerMutedColor} fallback="#CFC5C9" onChange={(v) => upd({ footerMutedColor: v })} />
              <ColorField label="Link Hover" value={cfg.footerLinkHoverColor} fallback="#E89AB0" onChange={(v) => upd({ footerLinkHoverColor: v })} />
            </div>
            <StyledSelect
              label="Number of Columns"
              value={String(cfg.footerColumnsCount || footerColumns.length)}
              onChange={(v) => {
                const count = Number(v);
                const next = [...footerColumns];
                while (next.length < count) {
                  next.push({ id: `col-${Date.now()}-${next.length}`, type: 'menu', title: 'Quick Links', menuLocation: 'CUSTOM', links: [] });
                }
                upd({ footerColumnsCount: count, footerColumns: next.slice(0, count) });
              }}
              options={[
                { value: '2', label: '2 Columns' },
                { value: '3', label: '3 Columns' },
                { value: '4', label: '4 Columns' },
              ]}
            />
          </SectionCard>

          {footerColumns.map((col, idx) => (
            <SectionCard key={col.id || idx} title={`Column ${idx + 1}`}>
              <StyledSelect
                label="Widget Type"
                value={col.type || 'menu'}
                onChange={(v) => updateFooterCol(idx, { type: v })}
                options={FOOTER_WIDGET_TYPES}
              />
              {col.type !== 'brand' && (
                <TextField label="Column Heading" value={col.title} onChange={(v) => updateFooterCol(idx, { title: v })} />
              )}

              {col.type === 'brand' && (
                <div className="space-y-2">
                  <ToggleRow
                    label="Use Site Logo Automatically"
                    checked={col.useSiteLogo !== false}
                    onChange={(v) => updateFooterCol(idx, { useSiteLogo: v })}
                  />
                  {col.useSiteLogo === false && (
                    <div className="space-y-2">
                      {col.logoUrl && (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-900/90 p-2">
                          <img
                            src={col.logoUrl}
                            alt="Footer logo preview"
                            style={{ maxHeight: `${Math.min(64, Number(col.logoMaxHeight) || 40)}px` }}
                            className="w-auto max-w-[160px] object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => updateFooterCol(idx, { logoUrl: '' })}
                            title="Remove custom logo"
                            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-rose-700"
                          >
                            <X className="h-3 w-3" /> Remove
                          </button>
                        </div>
                      )}
                      <div className="flex gap-1.5">
                        <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold">
                          <Upload className="h-3 w-3" /> Upload Logo
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(`flogo-${idx}`, e, (url) => updateFooterCol(idx, { logoUrl: url }))} />
                        </label>
                        <button
                          type="button"
                          onClick={() => setMediaTarget({ type: 'footerLogo', idx })}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold"
                        >
                          <Images className="h-3 w-3" /> Gallery
                        </button>
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-700">
                      <span>Logo Max Height</span>
                      <span className="font-mono text-[10.5px] text-slate-600">{Number(col.logoMaxHeight) || 40}px</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={140}
                      step={1}
                      value={Number(col.logoMaxHeight) || 40}
                      onChange={(e) => updateFooterCol(idx, { logoMaxHeight: Number(e.target.value) })}
                      className="w-full accent-slate-900"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={col.description || ''}
                    placeholder="About your store..."
                    onChange={(e) => updateFooterCol(idx, { description: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none"
                  />
                  <TextField label="Hotline" value={col.hotline} placeholder="+880 1700-000000" onChange={(v) => updateFooterCol(idx, { hotline: v })} />
                  <TextField label="Email" value={col.email} placeholder="support@store.com" onChange={(v) => updateFooterCol(idx, { email: v })} />
                  <TextField label="Address" value={col.address} placeholder="Dhaka, Bangladesh" onChange={(v) => updateFooterCol(idx, { address: v })} />
                  <div className="space-y-1.5 border-t border-slate-100 pt-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Social Icons (under logo)</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <TextField
                        label="Facebook URL"
                        value={col.socialLinks?.facebook || ''}
                        placeholder="https://facebook.com/..."
                        onChange={(v) => updateFooterCol(idx, { socialLinks: { ...(col.socialLinks || {}), facebook: v } })}
                      />
                      <TextField
                        label="Instagram URL"
                        value={col.socialLinks?.instagram || ''}
                        placeholder="https://instagram.com/..."
                        onChange={(v) => updateFooterCol(idx, { socialLinks: { ...(col.socialLinks || {}), instagram: v } })}
                      />
                      <TextField
                        label="WhatsApp / Number"
                        value={col.socialLinks?.whatsapp || ''}
                        placeholder="8801XXXXXXXXX"
                        onChange={(v) => updateFooterCol(idx, { socialLinks: { ...(col.socialLinks || {}), whatsapp: v } })}
                      />
                      <TextField
                        label="YouTube URL"
                        value={col.socialLinks?.youtube || ''}
                        placeholder="https://youtube.com/..."
                        onChange={(v) => updateFooterCol(idx, { socialLinks: { ...(col.socialLinks || {}), youtube: v } })}
                      />
                      <TextField
                        label="TikTok URL"
                        value={col.socialLinks?.tiktok || ''}
                        placeholder="https://tiktok.com/@..."
                        onChange={(v) => updateFooterCol(idx, { socialLinks: { ...(col.socialLinks || {}), tiktok: v } })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {col.type === 'menu' && (
                <div className="space-y-2">
                  <StyledSelect
                    label="Link Source"
                    value={col.menuLocation || 'CUSTOM'}
                    onChange={(v) => updateFooterCol(idx, { menuLocation: v })}
                    options={[
                      { value: 'CUSTOM', label: 'Custom Links Below' },
                      ...menuGroupOptions.filter((o) => o.value !== 'default'),
                    ]}
                  />
                  {(col.menuLocation || 'CUSTOM') === 'CUSTOM' && (
                    <div className="space-y-1.5">
                      {(col.links || []).map((lnk, lIdx) => (
                        <div key={lIdx} className="flex gap-1.5">
                          <input
                            value={lnk.label || ''}
                            placeholder="Label"
                            onChange={(e) => {
                              const next = [...(col.links || [])];
                              next[lIdx] = { ...next[lIdx], label: e.target.value };
                              updateFooterCol(idx, { links: next });
                            }}
                            className="w-1/2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                          />
                          <input
                            value={lnk.url || ''}
                            placeholder="/shop"
                            onChange={(e) => {
                              const next = [...(col.links || [])];
                              next[lIdx] = { ...next[lIdx], url: e.target.value };
                              updateFooterCol(idx, { links: next });
                            }}
                            className="w-1/2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => updateFooterCol(idx, { links: (col.links || []).filter((_, i) => i !== lIdx) })}
                            className="rounded p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => updateFooterCol(idx, { links: [...(col.links || []), { label: 'New Link', url: '/' }] })}
                        className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-slate-600"
                      >
                        <Plus className="h-3 w-3" /> Add Link
                      </button>
                    </div>
                  )}
                </div>
              )}

              {col.type === 'payments' && (
                <div className="space-y-2">
                  <textarea
                    rows={2}
                    value={col.description || ''}
                    placeholder="Payment & delivery note..."
                    onChange={(e) => updateFooterCol(idx, { description: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {PAYMENT_METHOD_OPTIONS.map((pm) => {
                      const active = (col.methods || []).includes(pm.id);
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => {
                            const curr = col.methods || [];
                            updateFooterCol(idx, {
                              methods: active ? curr.filter((x) => x !== pm.id) : [...curr, pm.id],
                            });
                          }}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                            active ? 'bg-[#BA566F] text-white' : 'border border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {pm.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-1.5">
                    <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold">
                      <Upload className="h-3 w-3" /> Custom Badge (max 36px h)
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUpload(`fpay-${idx}`, e, (url) =>
                            updateFooterCol(idx, {
                              customBadges: [...(col.customBadges || []), { id: `pb-${Date.now()}`, imageUrl: url, label: '' }],
                            })
                          )
                        }
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setMediaTarget({ type: 'footerPaymentBadge', idx })}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-semibold"
                    >
                      <Images className="h-3 w-3" /> Gallery
                    </button>
                  </div>
                  {(col.customBadges || []).length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[10px] font-semibold text-slate-500">
                        Uploaded Custom Badges ({(col.customBadges || []).length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(col.customBadges || []).map((badge, bIdx) => {
                          const imgUrl = typeof badge === 'string' ? badge : badge?.imageUrl;
                          if (!imgUrl) return null;
                          return (
                            <div
                              key={badge?.id || `${imgUrl}-${bIdx}`}
                              className="group relative flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1 pr-1.5 shadow-xs"
                            >
                              <img
                                src={imgUrl}
                                alt={badge?.label || 'Payment badge'}
                                className="h-7 w-auto max-w-[84px] rounded object-contain"
                              />
                              <button
                                type="button"
                                title="Remove badge"
                                aria-label="Remove custom badge"
                                onClick={() =>
                                  updateFooterCol(idx, {
                                    customBadges: (col.customBadges || []).filter((_, j) => j !== bIdx),
                                  })
                                }
                                className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {col.type === 'icon-list' && (
                <div className="space-y-2">
                  {(col.items || []).map((it, iIdx) => {
                    const lk = `${idx}-${iIdx}`;
                    return (
                      <div key={it.id || iIdx} className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2">
                        <div className="flex items-center gap-1.5">
                          <IconPickerButton
                            value={it.icon || 'CheckCircle2'}
                            onChange={(icon) => {
                              const next = [...(col.items || [])];
                              next[iIdx] = { ...next[iIdx], icon };
                              updateFooterCol(idx, { items: next });
                            }}
                          />
                          <input
                            value={it.text || ''}
                            placeholder="List item text"
                            onChange={(e) => {
                              const next = [...(col.items || [])];
                              next[iIdx] = { ...next[iIdx], text: e.target.value };
                              updateFooterCol(idx, { items: next });
                            }}
                            className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 text-[11px]"
                          />
                          <button type="button" onClick={() => setOpenLinkKey(openLinkKey === lk ? null : lk)} className="rounded p-1 text-slate-500 hover:text-[#BA566F]" title="Add link">
                            <Link2 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" disabled={iIdx === 0} onClick={() => updateFooterCol(idx, { items: moveFooterItem(col.items, iIdx, iIdx - 1) })} className="rounded p-1 text-slate-400 disabled:opacity-30">
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button type="button" disabled={iIdx === (col.items || []).length - 1} onClick={() => updateFooterCol(idx, { items: moveFooterItem(col.items, iIdx, iIdx + 1) })} className="rounded p-1 text-slate-400 disabled:opacity-30">
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button type="button" onClick={() => updateFooterCol(idx, { items: (col.items || []).filter((_, i) => i !== iIdx) })} className="rounded p-1 text-slate-400 hover:text-rose-600">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        {openLinkKey === lk && (
                          <input
                            value={it.url || ''}
                            placeholder="https://... or /page"
                            onChange={(e) => {
                              const next = [...(col.items || [])];
                              next[iIdx] = { ...next[iIdx], url: e.target.value };
                              updateFooterCol(idx, { items: next });
                            }}
                            className="w-full rounded border border-slate-200 px-2 py-1 text-[10.5px]"
                          />
                        )}
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => updateFooterCol(idx, { items: [...(col.items || []), { id: `il-${Date.now()}`, icon: 'CheckCircle2', text: 'New Item', url: '' }] })}
                    className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-slate-600"
                  >
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>
              )}

              {col.type === 'map' && (
                <TextField
                  label="Google Maps Embed URL (iframe src)"
                  value={col.mapUrl}
                  placeholder="https://www.google.com/maps/embed?..."
                  onChange={(v) => updateFooterCol(idx, { mapUrl: v })}
                />
              )}
            </SectionCard>
          ))}

          <SectionCard title="Bottom Copyright Bar">
            <StyledSelect
              label="Alignment"
              value={cfg.footerBottomAlign || 'between'}
              onChange={(v) => upd({ footerBottomAlign: v })}
              options={[
                { value: 'between', label: 'Space Between' },
                { value: 'center', label: 'Centered' },
                { value: 'left', label: 'Left Aligned' },
                { value: 'right', label: 'Right Aligned' },
              ]}
            />
            <TextField label="Left / Copyright Text" value={cfg.footerBottomLeftText} placeholder="© 2026 Store Name. All rights reserved." onChange={(v) => upd({ footerBottomLeftText: v })} />
            <TextField label="Right Note" value={cfg.footerBottomRightText} placeholder="Fast Delivery Across Bangladesh" onChange={(v) => upd({ footerBottomRightText: v })} />
          </SectionCard>
        </div>
      )}

      {/* ==================== ARCHIVE ==================== */}
      {tab === 'archive' && (
        <div className="space-y-3.5">
          <SectionCard title="Shop / Archive Header">
            <StyledSelect
              label="Banner Design Style"
              value={cfg.archiveBannerStyle || 'overlay'}
              onChange={(v) => upd({ archiveBannerStyle: v })}
              options={[
                { value: 'overlay', label: '1. Classic Image Overlay' },
                { value: 'minimal', label: '2. Minimal Clean Typographic' },
                { value: 'split', label: '3. Split Editorial (Text + Image)' },
                { value: 'centered', label: '4. Centered Luxe Banner' },
              ]}
            />
            <TextField label="Eyebrow" value={cfg.archiveEyebrow} placeholder="Uses Store Name" onChange={(v) => upd({ archiveEyebrow: v })} />
            <TextField label="Archive Title" value={cfg.archiveTitle} placeholder="All Products" onChange={(v) => upd({ archiveTitle: v })} />
            <TextField label="Subtitle" value={cfg.archiveSubtitle} placeholder="Optional subtitle" onChange={(v) => upd({ archiveSubtitle: v })} />
          </SectionCard>
          <SectionCard title="Sorting & Filters">
            <div className="grid grid-cols-2 gap-2">
              <StyledSelect
                label="Default Sort"
                value={cfg.archiveDefaultSort || 'newest'}
                onChange={(v) => upd({ archiveDefaultSort: v })}
                options={[
                  { value: 'newest', label: 'Newest' },
                  { value: 'price', label: 'Price' },
                  { value: 'popular', label: 'Popular' },
                  { value: 'title', label: 'Name' },
                ]}
              />
              <StyledSelect
                label="Direction"
                value={cfg.archiveDefaultSortDir || 'desc'}
                onChange={(v) => upd({ archiveDefaultSortDir: v })}
                options={[
                  { value: 'desc', label: 'Descending' },
                  { value: 'asc', label: 'Ascending' },
                ]}
              />
            </div>
            <ToggleRow label="Show Sort Dropdown" checked={cfg.archiveShowSortDropdown !== false} onChange={(v) => upd({ archiveShowSortDropdown: v })} />
            {cfg.archiveShowSortDropdown !== false && (
              <StyledSelect
                label="Sort Dropdown Position"
                value={cfg.archiveSortPosition || 'after-banner'}
                onChange={(v) => upd({ archiveSortPosition: v })}
                options={[
                  { value: 'after-banner', label: 'After Banner (Default)' },
                  { value: 'inside-banner', label: 'Inside Banner (Right Side)' },
                ]}
              />
            )}
            <ToggleRow label="Show Filter Sidebar" checked={cfg.archiveShowFilterSidebar !== false} onChange={(v) => upd({ archiveShowFilterSidebar: v })} />
            <StyledSelect
              label="Out-of-Stock Products"
              value={cfg.archiveOutOfStock || 'inherit'}
              onChange={(v) => upd({ archiveOutOfStock: v })}
              options={[
                { value: 'inherit', label: 'Follow Global Setting (Sliders & Layouts)' },
                { value: 'hide', label: 'Hide Out-of-Stock' },
                { value: 'show', label: 'Show Out-of-Stock' },
              ]}
            />
          </SectionCard>
          <SectionCard title="Category Chips & Grid">
            <ToggleRow label="Show Category Chips" checked={cfg.archiveShowCategoryChips !== false} onChange={(v) => upd({ archiveShowCategoryChips: v })} />
            {cfg.archiveShowCategoryChips !== false && (
              <>
                <StyledSelect
                  label="Chips Design"
                  value={cfg.archiveChipsDesign || 'pill'}
                  onChange={(v) => upd({ archiveChipsDesign: v })}
                  options={[
                    { value: 'pill', label: 'Pill' },
                    { value: 'card', label: 'Card' },
                    { value: 'soft', label: 'Soft' },
                    { value: 'underline', label: 'Underline' },
                    { value: 'avatar', label: 'Avatar' },
                  ]}
                />
                <ToggleRow label="Sticky Category Chips" checked={Boolean(cfg.archiveChipsSticky)} onChange={(v) => upd({ archiveChipsSticky: v })} />
                {cfg.archiveChipsSticky && (
                  <NumberField label="Sticky Bottom Radius (px)" value={cfg.archiveChipsStickyBottomRadius ?? 16} min={0} max={36} onChange={(v) => upd({ archiveChipsStickyBottomRadius: v })} />
                )}
              </>
            )}
            <StyledSelect label="Product Card Design" value={cfg.archiveProductCardStyle || 'theme-default'} onChange={(v) => upd({ archiveProductCardStyle: v })} options={CARD_STYLE_OPTIONS} />
            <div className="grid grid-cols-3 gap-2">
              <NumberField label="Desktop Cols" value={cfg.archiveGridColsDesktop ?? 4} min={2} max={5} onChange={(v) => upd({ archiveGridColsDesktop: v })} />
              <NumberField label="Mobile Cols" value={cfg.archiveGridColsMobile ?? 2} min={1} max={2} onChange={(v) => upd({ archiveGridColsMobile: v })} />
              <NumberField label="Gap (px)" value={cfg.archiveGridGap ?? 20} min={6} max={40} onChange={(v) => upd({ archiveGridGap: v })} />
            </div>
          </SectionCard>
        </div>
      )}

      {/* ==================== PRODUCT ==================== */}
      {tab === 'product' && (
        <div className="space-y-3.5">
          <SectionCard title="Gallery & Display">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-700">
                <span>Image / Info Column Split</span>
                <span className="font-mono text-[10.5px] text-slate-600">
                  {Number(cfg.productGalleryWidth) || 42}% / {100 - (Number(cfg.productGalleryWidth) || 42)}%
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={65}
                step={1}
                value={Number(cfg.productGalleryWidth) || 42}
                onChange={(e) => upd({ productGalleryWidth: Number(e.target.value) })}
                className="w-full accent-slate-900"
              />
              <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-500">
                <span>Compact Image (30%)</span>
                {cfg.productGalleryWidth && cfg.productGalleryWidth !== 42 && (
                  <button
                    type="button"
                    onClick={() => upd({ productGalleryWidth: 42 })}
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    Reset
                  </button>
                )}
                <span>Wide Image (65%)</span>
              </div>
            </div>
            <StyledSelect
              label="Image Box Height"
              value={cfg.productGalleryAspect || 'auto'}
              onChange={(v) => upd({ productGalleryAspect: v })}
              options={[
                { value: 'auto', label: 'Auto (Fit Image Ratio)' },
                { value: 'fixed', label: 'Fixed Square / Portrait' },
              ]}
            />
            <ToggleRow label="Enable Fullscreen Lightbox Zoom" checked={cfg.productEnableLightbox !== false} onChange={(v) => upd({ productEnableLightbox: v })} />
            <ToggleRow label="Show SKU Badge" checked={cfg.productShowSku !== false} onChange={(v) => upd({ productShowSku: v })} />
            <ToggleRow label="Show Short Description" checked={cfg.productShowShortDesc !== false} onChange={(v) => upd({ productShowShortDesc: v })} />
            <ToggleRow label="Show Share Icons Bar" checked={cfg.productShowShareBar !== false} onChange={(v) => upd({ productShowShareBar: v })} />
            <ToggleRow label="Show Sticky Mobile Add Bar" checked={cfg.productShowStickyMobileBar !== false} onChange={(v) => upd({ productShowStickyMobileBar: v })} />
            {cfg.productShowStickyMobileBar !== false && (
              <StyledSelect
                label="Sticky Mobile Bar Design"
                value={cfg.productStickyBarStyle || 'notch'}
                onChange={(v) => upd({ productStickyBarStyle: v })}
                options={[
                  { value: 'notch', label: '1. Curved Notch (Inverted Cradle)' },
                  { value: 'pill', label: '2. Floating Pill Bar' },
                ]}
              />
            )}
          </SectionCard>
          <SectionCard title="Delivery & Payment Summary">
            <ToggleRow label="Show Summary Block" checked={cfg.productShowDeliverySummary !== false} onChange={(v) => upd({ productShowDeliverySummary: v })} />
            <TextField label="Line 1 (Delivery)" value={cfg.productDeliveryLine1} placeholder="Fast nationwide delivery" onChange={(v) => upd({ productDeliveryLine1: v })} />
            <TextField label="Line 2 (Returns)" value={cfg.productDeliveryLine2} placeholder="7-day easy exchange policy" onChange={(v) => upd({ productDeliveryLine2: v })} />
            <TextField label="Line 3 (Payment)" value={cfg.productDeliveryLine3} placeholder="Cash on Delivery & Online Payment" onChange={(v) => upd({ productDeliveryLine3: v })} />
          </SectionCard>
          <ReviewShowcaseCustomizerSection cfg={cfg} onUpdate={upd} />
        </div>
      )}

      {/* ==================== CART ==================== */}
      {tab === 'cart' && (
        <div className="space-y-3.5">
          <SectionCard title="Cart Page Design Style">
            <div className="space-y-1.5">
              {[
                {
                  id: 'editorial',
                  name: '1. Editorial Classic',
                  desc: 'Clean header, progress card & spacious horizontal item cards',
                },
                {
                  id: 'boutique-table',
                  name: '2. Luxury Atelier Table',
                  desc: 'Centered serif title, clean row table & dashed receipt summary',
                },
                {
                  id: 'split-banner',
                  name: '3. Modern Split Banner',
                  desc: 'Bold hero banner with embedded progress bar & 2-column item grid',
                },
              ].map((opt) => {
                const active = (cfg.cartLayoutStyle || 'editorial') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ cartLayoutStyle: opt.id })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[11.5px] font-bold">{opt.name}</p>
                    <p className={`mt-0.5 text-[10px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </SectionCard>
          <SectionCard title="Cart Page Text & Progress">
            <TextField label="Eyebrow" value={cfg.cartEyebrow} placeholder="Uses Store Name" onChange={(v) => upd({ cartEyebrow: v })} />
            <TextField label="Cart Title" value={cfg.cartTitle} placeholder="Shopping Cart" onChange={(v) => upd({ cartTitle: v })} />
            <TextField label="Subtitle" value={cfg.cartSubtitle} placeholder="Dynamic shipping note" onChange={(v) => upd({ cartSubtitle: v })} />
            <TextField label="Clear Button Label" value={cfg.cartClearLabel} placeholder="Clear Cart" onChange={(v) => upd({ cartClearLabel: v })} />
            <TextField label="Summary Heading" value={cfg.cartSummaryTitle} placeholder="Order Summary" onChange={(v) => upd({ cartSummaryTitle: v })} />
            <TextField label="Checkout Button Label" value={cfg.cartCheckoutBtnLabel} placeholder="Proceed to Checkout" onChange={(v) => upd({ cartCheckoutBtnLabel: v })} />
            <ToggleRow label="Show Promo / Coupon Box" checked={cfg.cartShowCoupon !== false} onChange={(v) => upd({ cartShowCoupon: v })} />
            <ToggleRow label="Show Security Trust Note" checked={cfg.cartShowTrustNote !== false} onChange={(v) => upd({ cartShowTrustNote: v })} />
            {cfg.cartShowTrustNote !== false && (
              <TextField label="Trust Note Text" value={cfg.cartTrustNoteText} placeholder="100% Secure Checkout · Cash on Delivery Available" onChange={(v) => upd({ cartTrustNoteText: v })} />
            )}
            <ToggleRow label="Show Free Delivery Progress Bar" checked={cfg.cartShowFreeShipBar !== false} onChange={(v) => upd({ cartShowFreeShipBar: v })} />
            <TextField label="Unlocked Message" value={cfg.cartFreeShipUnlockedText} placeholder="You unlocked free delivery!" onChange={(v) => upd({ cartFreeShipUnlockedText: v })} />
          </SectionCard>
          <SectionCard title="Empty Cart State">
            <TextField label="Empty Title" value={cfg.cartEmptyTitle} placeholder="Your bag is empty" onChange={(v) => upd({ cartEmptyTitle: v })} />
            <TextField label="Empty Subtitle" value={cfg.cartEmptySubtitle} placeholder="Curated editorial essentials..." onChange={(v) => upd({ cartEmptySubtitle: v })} />
            <TextField label="Button Label" value={cfg.cartEmptyBtnLabel} placeholder="Explore Collection" onChange={(v) => upd({ cartEmptyBtnLabel: v })} />
          </SectionCard>
        </div>
      )}

      {/* ==================== CHECKOUT ==================== */}
      {tab === 'checkout' && (
        <div className="space-y-3.5">
          <SectionCard title="Checkout Design & Behavior">
            <div className="space-y-1.5">
              {[
                {
                  id: 'editorial',
                  name: '1. Editorial Classic',
                  desc: 'Single-page split layout with sticky summary & full visible cards',
                },
                {
                  id: 'stepped',
                  name: '2. Guided 3-Step Flow',
                  desc: 'Interactive Shipping → Payment → Review steps with field validation',
                },
                {
                  id: 'express',
                  name: '3. Express One-Page',
                  desc: 'Compact hero strip, collapsible optional fields & sticky mobile CTA',
                },
              ].map((opt) => {
                const active = (cfg.checkoutLayoutStyle || 'editorial') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ checkoutLayoutStyle: opt.id })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[11.5px] font-bold">{opt.name}</p>
                    <p className={`mt-0.5 text-[10px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title="Checkout Behavior & Sections">
            <ToggleRow
              label="Show Step Progress Indicator"
              hint="Displays 1. Shipping → 2. Payment → 3. Confirm"
              checked={cfg.checkoutShowStepper !== false}
              onChange={(v) => upd({ checkoutShowStepper: v })}
            />
            <ToggleRow
              label="Show Guest Sign-In / Sign-Up Banner"
              checked={cfg.checkoutShowGuestBanner !== false}
              onChange={(v) => upd({ checkoutShowGuestBanner: v })}
            />
            <ToggleRow
              label="Collapse Optional Fields"
              hint="Tucks email, postal code & order notes behind an expand toggle"
              checked={
                cfg.checkoutCollapseOptionals !== undefined
                  ? Boolean(cfg.checkoutCollapseOptionals)
                  : (cfg.checkoutLayoutStyle || 'editorial') === 'express'
              }
              onChange={(v) => upd({ checkoutCollapseOptionals: v })}
            />
            <ToggleRow
              label="Show Promo / Coupon Box"
              checked={cfg.checkoutShowCoupon !== false}
              onChange={(v) => upd({ checkoutShowCoupon: v })}
            />
            <ToggleRow
              label="Show Sticky Mobile Place Order Bar"
              hint="Keeps total & Place Order button pinned above mobile bottom nav"
              checked={
                cfg.checkoutShowStickyMobileCta !== undefined
                  ? Boolean(cfg.checkoutShowStickyMobileCta)
                  : (cfg.checkoutLayoutStyle || 'editorial') === 'express'
              }
              onChange={(v) => upd({ checkoutShowStickyMobileCta: v })}
            />
            <ToggleRow
              label="Show Security Trust Note"
              checked={cfg.checkoutShowTrustNote !== false}
              onChange={(v) => upd({ checkoutShowTrustNote: v })}
            />
          </SectionCard>

          <SectionCard title="Checkout Text & Labels">
            <TextField label="Eyebrow" value={cfg.checkoutEyebrow} placeholder="Uses Store Name" onChange={(v) => upd({ checkoutEyebrow: v })} />
            <TextField label="Page Title" value={cfg.checkoutTitle} placeholder="Checkout" onChange={(v) => upd({ checkoutTitle: v })} />
            <TextField label="Subtitle (Optional)" value={cfg.checkoutSubtitle} placeholder="Complete your order in seconds" onChange={(v) => upd({ checkoutSubtitle: v })} />
            <TextField label="Summary Heading" value={cfg.checkoutSummaryTitle} placeholder="Order Summary" onChange={(v) => upd({ checkoutSummaryTitle: v })} />
            <TextField label="Place Order Button Label" value={cfg.checkoutPlaceOrderLabel} placeholder="Place Order" onChange={(v) => upd({ checkoutPlaceOrderLabel: v })} />
            {cfg.checkoutShowTrustNote !== false && (
              <TextField label="Trust Note Text" value={cfg.checkoutTrustNoteText} placeholder="Encrypted checkout · Atomic stock reservation" onChange={(v) => upd({ checkoutTrustNoteText: v })} />
            )}
          </SectionCard>
        </div>
      )}

      {/* ==================== THANK YOU ==================== */}
      {tab === 'thankyou' && (
        <div className="space-y-3.5">
          <SectionCard title="Thank You Page Design">
            <div className="space-y-1.5">
              {[
                {
                  id: 'editorial',
                  name: '1. Editorial Classic',
                  desc: 'Centered boutique card with timeline strip & clean summary box',
                },
                {
                  id: 'receipt',
                  name: '2. Luxury Boutique Receipt',
                  desc: 'Perforated dashed receipt with itemized invoice table & totals',
                },
                {
                  id: 'celebration',
                  name: '3. Celebration Hero Split',
                  desc: 'Gradient hero banner with 2-column order journey & summary split',
                },
              ].map((opt) => {
                const active = (cfg.thankYouLayoutStyle || 'editorial') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ thankYouLayoutStyle: opt.id })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[11.5px] font-bold">{opt.name}</p>
                    <p className={`mt-0.5 text-[10px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title="Sections & Options">
            <ToggleRow
              label="Show Ordered Items List"
              checked={cfg.thankYouShowItems !== false}
              onChange={(v) => upd({ thankYouShowItems: v })}
            />
            <ToggleRow
              label="Show Delivery Journey Timeline"
              checked={cfg.thankYouShowTimeline !== false}
              onChange={(v) => upd({ thankYouShowTimeline: v })}
            />
            <ToggleRow
              label="Show Copy Order Number Button"
              checked={cfg.thankYouShowCopyOrder !== false}
              onChange={(v) => upd({ thankYouShowCopyOrder: v })}
            />
            <ToggleRow
              label="Show Post-Purchase Upsell Offer"
              checked={cfg.thankYouShowUpsell !== false}
              onChange={(v) => upd({ thankYouShowUpsell: v })}
            />
            <ToggleRow
              label="Show Support Note"
              checked={cfg.thankYouShowSupportNote !== false}
              onChange={(v) => upd({ thankYouShowSupportNote: v })}
            />
          </SectionCard>

          <SectionCard title="Thank You Page Text">
            <TextField label="Eyebrow" value={cfg.thankYouEyebrow} placeholder="Uses Store Name · Thank You" onChange={(v) => upd({ thankYouEyebrow: v })} />
            <TextField label="Headline" value={cfg.thankYouTitle} placeholder="Order Confirmed" onChange={(v) => upd({ thankYouTitle: v })} />
            <TextField label="Subtitle Message" value={cfg.thankYouSubtitle} placeholder="Thank you for shopping with us..." onChange={(v) => upd({ thankYouSubtitle: v })} />
            <TextField label="Track Order Button Label" value={cfg.thankYouTrackBtnLabel} placeholder="Track Order" onChange={(v) => upd({ thankYouTrackBtnLabel: v })} />
            <TextField label="Continue Button Label" value={cfg.thankYouContinueBtnLabel} placeholder="Continue Shopping" onChange={(v) => upd({ thankYouContinueBtnLabel: v })} />
            {cfg.thankYouShowSupportNote !== false && (
              <TextField label="Support Note" value={cfg.thankYouSupportNote} placeholder="Questions about your order?..." onChange={(v) => upd({ thankYouSupportNote: v })} />
            )}
          </SectionCard>
        </div>
      )}

      {/* ==================== WISHLIST ==================== */}
      {tab === 'wishlist' && (
        <div className="space-y-3.5">
          <SectionCard title="Wishlist Page Design">
            <div className="space-y-1.5">
              {[
                {
                  id: 'editorial-grid',
                  name: '1. Editorial Gallery Grid',
                  desc: 'Clean header with standard product cards & quick actions bar',
                },
                {
                  id: 'boutique-list',
                  name: '2. Boutique Atelier List',
                  desc: 'Centered serif header with horizontal rows, stock status & Add to Cart',
                },
                {
                  id: 'split-banner',
                  name: '3. Curated Hero Banner',
                  desc: 'Gradient hero banner with saved total value & Move to Cart grid',
                },
              ].map((opt) => {
                const active = (cfg.wishlistLayoutStyle || 'editorial-grid') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ wishlistLayoutStyle: opt.id })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[11.5px] font-bold">{opt.name}</p>
                    <p className={`mt-0.5 text-[10px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title="Layout & Actions">
            <StyledSelect
              label="Desktop Columns (Grid & Banner)"
              value={String(cfg.wishlistColsDesktop || 4)}
              onChange={(v) => upd({ wishlistColsDesktop: Number(v) })}
              options={[
                { value: '2', label: '2 Columns' },
                { value: '3', label: '3 Columns' },
                { value: '4', label: '4 Columns' },
                { value: '5', label: '5 Columns' },
              ]}
            />
            <ToggleRow
              label="Show 'Add All to Cart' Button"
              checked={cfg.wishlistShowAddAllBtn !== false}
              onChange={(v) => upd({ wishlistShowAddAllBtn: v })}
            />
            <ToggleRow
              label="Show 'Clear Wishlist' Button"
              checked={cfg.wishlistShowClearBtn !== false}
              onChange={(v) => upd({ wishlistShowClearBtn: v })}
            />
            <ToggleRow
              label="Show Total Saved Value"
              checked={cfg.wishlistShowSummaryValue !== false}
              onChange={(v) => upd({ wishlistShowSummaryValue: v })}
            />
          </SectionCard>

          <SectionCard title="Wishlist Page Text">
            <TextField label="Eyebrow" value={cfg.wishlistEyebrow} placeholder="Uses Store Name · Saved Pieces" onChange={(v) => upd({ wishlistEyebrow: v })} />
            <TextField label="Page Title" value={cfg.wishlistTitle} placeholder="Wishlist" onChange={(v) => upd({ wishlistTitle: v })} />
            <TextField label="Subtitle" value={cfg.wishlistSubtitle} placeholder="Your favorite picks saved in one place..." onChange={(v) => upd({ wishlistSubtitle: v })} />
          </SectionCard>

          <SectionCard title="Empty Wishlist State">
            <TextField label="Empty Title" value={cfg.wishlistEmptyTitle} placeholder="Your wishlist is empty" onChange={(v) => upd({ wishlistEmptyTitle: v })} />
            <TextField label="Empty Subtitle" value={cfg.wishlistEmptySubtitle} placeholder="Tap the heart icon on any product..." onChange={(v) => upd({ wishlistEmptySubtitle: v })} />
            <TextField label="Button Label" value={cfg.wishlistEmptyBtnLabel} placeholder="Explore Shop" onChange={(v) => upd({ wishlistEmptyBtnLabel: v })} />
          </SectionCard>
        </div>
      )}

      {/* ==================== ACCOUNT ==================== */}
      {tab === 'account' && (
        <div className="space-y-3.5">
          <SectionCard title="User Account Page Design">
            <div className="space-y-1.5">
              {[
                {
                  id: 'sidebar-hero',
                  name: '1. Editorial Hero + Sidebar',
                  desc: 'Light editorial profile header, KPI cards & sticky left navigation',
                },
                {
                  id: 'top-tabs',
                  name: '2. Centered Profile + Top Pill Tabs',
                  desc: 'Centered avatar header with horizontal pill tabs & full-width view',
                },
                {
                  id: 'gradient-dashboard',
                  name: '3. Boutique Gradient Dashboard',
                  desc: 'Dark-rose gradient hero banner with frosted KPI cards & sidebar',
                },
              ].map((opt) => {
                const active = (cfg.accountLayoutStyle || 'sidebar-hero') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ accountLayoutStyle: opt.id })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[11.5px] font-bold">{opt.name}</p>
                    <p className={`mt-0.5 text-[10px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title="Account Options & Text">
            <ToggleRow
              label="Show KPI Summary Strip"
              hint="Total Orders, Active Orders, Spent & Wishlist"
              checked={cfg.accountShowKpiStrip !== false}
              onChange={(v) => upd({ accountShowKpiStrip: v })}
            />
            <ToggleRow
              label="Show Sidebar Quick Links"
              hint="Continue Shopping & View Cart links"
              checked={cfg.accountShowQuickLinks !== false}
              onChange={(v) => upd({ accountShowQuickLinks: v })}
            />
            <TextField
              label="Eyebrow Label"
              value={cfg.accountEyebrow}
              placeholder="Uses Store Name · Member Account"
              onChange={(v) => upd({ accountEyebrow: v })}
            />
            <TextField
              label="Welcome Prefix (Optional)"
              value={cfg.accountWelcomePrefix}
              placeholder="e.g. Welcome back,"
              onChange={(v) => upd({ accountWelcomePrefix: v })}
            />
          </SectionCard>
        </div>
      )}

      {/* ==================== AUTH ==================== */}
      {tab === 'auth' && (
        <div className="space-y-3.5">
          <SectionCard title="Auth Pages Design Style (Login & Register)">
            <div className="space-y-1.5">
              {[
                {
                  id: 'split-editorial',
                  name: '1. Editorial Split Card',
                  desc: '2-column split card with full-height photo panel & form',
                },
                {
                  id: 'centered-minimal',
                  name: '2. Minimal Centered Luxe',
                  desc: 'Distraction-free centered card with rosewood top accent line',
                },
                {
                  id: 'hero-banner',
                  name: '3. Gradient Banner Card',
                  desc: 'Single-column card topped with dark-rose banner & optional photo',
                },
              ].map((opt) => {
                const active = (cfg.authLayoutStyle || 'split-editorial') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ authLayoutStyle: opt.id })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[11.5px] font-bold">{opt.name}</p>
                    <p className={`mt-0.5 text-[10px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <TextField label="Side/Banner Badge" value={cfg.authSideBadge} placeholder="Store Name" onChange={(v) => upd({ authSideBadge: v })} />
              <TextField label="Tagline" value={cfg.authSideTagline} placeholder="Brand tagline..." onChange={(v) => upd({ authSideTagline: v })} />
            </div>
          </SectionCard>
          <SectionCard title="Login Page">
            <TextField label="Heading" value={cfg.authLoginTitle} placeholder="Sign in" onChange={(v) => upd({ authLoginTitle: v })} />
            <TextField label="Subtitle" value={cfg.authLoginSubtitle} placeholder="Access your saved bag and order history." onChange={(v) => upd({ authLoginSubtitle: v })} />
            {cfg.authLoginImage && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-1.5">
                <img src={cfg.authLoginImage} alt="Login preview" className="h-10 w-16 rounded object-cover" />
                <button
                  type="button"
                  onClick={() => upd({ authLoginImage: '' })}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-rose-700"
                >
                  <X className="h-3 w-3" /> Remove
                </button>
              </div>
            )}
            <div className="flex gap-1.5">
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold">
                <Upload className="h-3.5 w-3.5" /> Upload Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload('auth-login', e, (url) => upd({ authLoginImage: url }))} />
              </label>
              <button
                type="button"
                onClick={() => setMediaTarget({ type: 'field', field: 'authLoginImage' })}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
              >
                <Images className="h-3.5 w-3.5" /> Gallery
              </button>
            </div>
          </SectionCard>
          <SectionCard title="Register Page">
            <TextField label="Heading" value={cfg.authRegisterTitle} placeholder="Create Account" onChange={(v) => upd({ authRegisterTitle: v })} />
            <TextField label="Subtitle" value={cfg.authRegisterSubtitle} placeholder="Enjoy faster checkout & order tracking." onChange={(v) => upd({ authRegisterSubtitle: v })} />
            {cfg.authRegisterImage && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-1.5">
                <img src={cfg.authRegisterImage} alt="Register preview" className="h-10 w-16 rounded object-cover" />
                <button
                  type="button"
                  onClick={() => upd({ authRegisterImage: '' })}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-rose-700"
                >
                  <X className="h-3 w-3" /> Remove
                </button>
              </div>
            )}
            <div className="flex gap-1.5">
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold">
                <Upload className="h-3.5 w-3.5" /> Upload Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload('auth-reg', e, (url) => upd({ authRegisterImage: url }))} />
              </label>
              <button
                type="button"
                onClick={() => setMediaTarget({ type: 'field', field: 'authRegisterImage' })}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
              >
                <Images className="h-3.5 w-3.5" /> Gallery
              </button>
            </div>
          </SectionCard>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        onClose={() => setMediaTarget(null)}
        onSelect={(item) => applyMediaSelection(typeof item === 'string' ? item : item?.url)}
      />
    </div>
  );
}
