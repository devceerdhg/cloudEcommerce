import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ExternalLink, GripVertical, Images, Link2, Loader2, Palette, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { apiClient } from '../../api/axios';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { IconPickerButton, StyledSelect } from '../../components/common/StyledControls';
import { MediaPickerModal } from '../../features/admin/components/MediaPickerModal';
import { ReviewShowcaseCustomizerSection } from '../../features/admin/components/ReviewShowcaseCustomizerSection';
import { PRESETS, DEFAULTS } from './defaults';
import {
  CITRUS_BASE_FONT_OPTIONS,
  CITRUS_FONT_OPTIONS,
  CITRUS_SHADOW_OPTIONS,
  CITRUS_WEIGHT_OPTIONS,
} from './globalStyles';

function ColorField({ label, value, fallback, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">{label}</label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={value || fallback || '#5F9C3F'}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-8 shrink-0 cursor-pointer rounded border border-slate-200 bg-white"
        />
        <input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={fallback}
          className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-[11px] outline-none focus:border-[#5F9C3F]"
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

export default function CitrusMeadowCustomizer() {
  const { confirm } = useConfirm();
  const [tab, setTab] = useState('global');
  const [typoTag, setTypoTag] = useState('h1');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingPayment, setUploadingPayment] = useState(false);
  const [mediaTarget, setMediaTarget] = useState(null); // 'heroImage' | 'footerLogo' | 'paymentLogo' | null
  const [dragState, setDragState] = useState({ colIdx: null, itemIdx: null });
  const [openLinkKey, setOpenLinkKey] = useState(null);
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const storefrontCms = useAdminMockStore((s) => s.storefrontCms) || {};
  const heroSliders = Array.isArray(storefrontCms.heroSliders) ? storefrontCms.heroSliders : [];
  const updateCitrusConfig = useAdminMockStore((s) => s.updateCitrusConfig);
  const applyCitrusColorPreset = useAdminMockStore((s) => s.applyCitrusColorPreset);
  const resetCitrusConfig = useAdminMockStore((s) => s.resetCitrusConfig);

  const ctr = { ...DEFAULTS, ...(siteThemeConfig?.citrus || {}) };
  const upd = (patch) => updateCitrusConfig(patch);
  const typo = ctr.globalTypography || DEFAULTS.globalTypography || {};
  const updTypo = (tag, patch) =>
    upd({
      globalTypography: {
        ...typo,
        [tag]: { ...(DEFAULTS.globalTypography?.[tag] || {}), ...(typo[tag] || {}), ...patch },
      },
    });

  // Dynamically load ALL Menu Groups (including custom ones created in /admin/menus)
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
  const fallbackMenuGroupOptions =
    dynamicMenuGroupOptions.length > 0
      ? dynamicMenuGroupOptions
      : [
          { value: 'HEADER', label: 'Menu Group: Header Navigation' },
          { value: 'FOOTER_QUICK', label: 'Menu Group: Footer Quick Links' },
          { value: 'FOOTER_POLICY', label: 'Menu Group: Footer Policies' },
          { value: 'MOBILE', label: 'Menu Group: Mobile Menu' },
        ];

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <Palette className="h-4.5 w-4.5 shrink-0" style={{ color: ctr.primaryColor }} />
          <div className="min-w-0">
            <h2 className="truncate text-xs font-bold text-slate-900">Citrus Meadow</h2>
            <p className="truncate text-[10.5px] text-slate-500">Theme Customizer</p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            const ok = await confirm({
              title: 'Reset Citrus Meadow to default?',
              message:
                'All customized colors, header/footer styles, menus, archive, and product settings for Citrus Meadow will be restored to their default values.',
              confirmLabel: 'Reset to Default',
              danger: true,
            });
            if (!ok) return;
            resetCitrusConfig();
            toast.success('Citrus Meadow restored to defaults');
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'global', label: 'Global' },
          { id: 'home', label: 'Home' },
          { id: 'header', label: 'Header' },
          { id: 'footer', label: 'Footer' },
          { id: 'archive', label: 'Archive' },
          { id: 'product', label: 'Product' },
          { id: 'cart', label: 'Cart' },
          { id: 'auth', label: 'Auth' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              tab === t.id
                ? 'text-white shadow-2xs'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            style={tab === t.id ? { backgroundColor: ctr.primaryColor || '#5F9C3F' } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* GLOBAL CUSTOMIZATION */}
      {tab === 'global' && (
        <div className="space-y-3.5">
          {/* 1. Quick Color Presets */}
          <SectionCard title="Color Presets">
            <div className="grid gap-2">
              {PRESETS.map((preset) => {
                const isSelected = ctr.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyCitrusColorPreset(preset.id);
                      toast.success(`Applied "${preset.name}"`);
                    }}
                    className={`rounded-xl border-2 p-2.5 text-left transition ${
                      isSelected ? 'border-[#5F9C3F] bg-[#EFF5E8]/60' : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {[preset.primaryColor, preset.secondaryColor, preset.accentColor, preset.sunColor, preset.glowColor].map((hex) => (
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

          {/* 2. Global Palette Colors */}
          <SectionCard title="Global Colors">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Primary Brand" value={ctr.primaryColor} fallback="#5F9C3F" onChange={(v) => upd({ primaryColor: v })} />
              <ColorField label="Primary Dark" value={ctr.primaryDarkColor} fallback="#45782B" onChange={(v) => upd({ primaryDarkColor: v })} />
              <ColorField label="Secondary" value={ctr.secondaryColor} fallback="#7BB662" onChange={(v) => upd({ secondaryColor: v })} />
              <ColorField label="Accent / Promo" value={ctr.accentColor} fallback="#F5BD1E" onChange={(v) => upd({ accentColor: v })} />
              <ColorField label="Page Canvas" value={ctr.canvasColor} fallback="#FAFBF2" onChange={(v) => upd({ canvasColor: v })} />
              <ColorField label="Surface / Card" value={ctr.surfaceColor} fallback="#FFFFFF" onChange={(v) => upd({ surfaceColor: v })} />
              <ColorField label="Soft Tint" value={ctr.tintColor} fallback="#EFF5E8" onChange={(v) => upd({ tintColor: v })} />
              <ColorField label="Border / Line" value={ctr.lineColor} fallback="#D6E4C9" onChange={(v) => upd({ lineColor: v })} />
              <ColorField label="Primary Ink" value={ctr.inkColor} fallback="#1F3314" onChange={(v) => upd({ inkColor: v })} />
              <ColorField label="Muted Text" value={ctr.mutedColor} fallback="#4E6542" onChange={(v) => upd({ mutedColor: v })} />
              <ColorField label="Sun Highlight" value={ctr.sunColor} fallback="#FFE134" onChange={(v) => upd({ sunColor: v })} />
              <ColorField label="Glow Highlight" value={ctr.glowColor} fallback="#FFF347" onChange={(v) => upd({ glowColor: v })} />
            </div>
          </SectionCard>

          {/* 3. Global Layout & Base Typography */}
          <SectionCard title="Base Typography & Layout">
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Global Body Font</label>
                <StyledSelect
                  value={ctr.globalBodyFont || 'DM Sans'}
                  onChange={(v) => upd({ globalBodyFont: v })}
                  options={CITRUS_BASE_FONT_OPTIONS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Global Heading Font</label>
                <StyledSelect
                  value={ctr.globalHeadingFont || 'DM Sans'}
                  onChange={(v) => upd({ globalHeadingFont: v })}
                  options={CITRUS_BASE_FONT_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Body Size (px)</label>
                <input
                  type="number"
                  min={12}
                  max={22}
                  value={ctr.globalBodySize ?? 15}
                  onChange={(e) => upd({ globalBodySize: Number(e.target.value) || 15 })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Line Height</label>
                <input
                  type="number"
                  min={1.1}
                  max={2.2}
                  step={0.05}
                  value={ctr.globalBodyLineHeight ?? 1.6}
                  onChange={(e) => upd({ globalBodyLineHeight: Number(e.target.value) || 1.6 })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Body Weight</label>
                <StyledSelect
                  value={String(ctr.globalBodyWeight || '420')}
                  onChange={(v) => upd({ globalBodyWeight: v })}
                  options={CITRUS_WEIGHT_OPTIONS}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Container Width</label>
                <StyledSelect
                  value={String(ctr.globalContainerMaxWidth || 1280)}
                  onChange={(v) => upd({ globalContainerMaxWidth: Number(v) || 1280 })}
                  options={[
                    { value: '1140', label: '1140px (Compact)' },
                    { value: '1200', label: '1200px (Standard)' },
                    { value: '1280', label: '1280px (Default)' },
                    { value: '1360', label: '1360px (Wide)' },
                    { value: '1440', label: '1440px (Extra Wide)' },
                    { value: '1536', label: '1536px (Full Grid)' },
                  ]}
                />
              </div>
            </div>

            <ColorField label="Global Body Text Override" value={ctr.globalBodyColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ globalBodyColor: v })} />
          </SectionCard>

          {/* 4. Typography by Tag (H1–H4, Paragraph, Links) */}
          <SectionCard title="Typography by Tag">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'h1', label: 'H1' },
                { id: 'h2', label: 'H2' },
                { id: 'h3', label: 'H3' },
                { id: 'h4', label: 'H4' },
                { id: 'p', label: 'Paragraph' },
                { id: 'links', label: 'Links' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTypoTag(item.id)}
                  className={`rounded-lg px-2.5 py-1 text-[10.5px] font-bold transition ${
                    typoTag === item.id
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {typoTag === 'links' ? (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <ColorField label="Link Color" value={ctr.globalLinkColor} fallback="#5F9C3F" onChange={(v) => upd({ globalLinkColor: v })} />
                  <ColorField label="Link Hover" value={ctr.globalLinkHoverColor} fallback="#45782B" onChange={(v) => upd({ globalLinkHoverColor: v })} />
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
                  Sample link:{' '}
                  <span className="font-semibold underline" style={{ color: ctr.globalLinkColor || '#5F9C3F' }}>
                    Explore Fresh Products →
                  </span>
                </div>
              </div>
            ) : (() => {
              const cur = { ...(DEFAULTS.globalTypography?.[typoTag] || {}), ...(typo[typoTag] || {}) };
              return (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
                      Editing &lt;{typoTag}&gt;
                    </span>
                    <button
                      type="button"
                      onClick={() => updTypo(typoTag, DEFAULTS.globalTypography?.[typoTag] || {})}
                      className="text-[10px] font-semibold text-slate-500 hover:text-rose-600"
                    >
                      Reset &lt;{typoTag}&gt;
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Font Family</label>
                    <StyledSelect
                      value={cur.fontFamily || ''}
                      onChange={(v) => updTypo(typoTag, { fontFamily: v })}
                      options={CITRUS_FONT_OPTIONS}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Size (px)</label>
                      <input
                        type="number"
                        min={10}
                        max={84}
                        value={cur.fontSize ?? 16}
                        onChange={(e) => updTypo(typoTag, { fontSize: Number(e.target.value) || 16 })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Weight</label>
                      <StyledSelect
                        value={String(cur.fontWeight || '600')}
                        onChange={(v) => updTypo(typoTag, { fontWeight: v })}
                        options={CITRUS_WEIGHT_OPTIONS}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Line Height</label>
                      <input
                        type="number"
                        min={0.9}
                        max={2.4}
                        step={0.05}
                        value={cur.lineHeight ?? 1.25}
                        onChange={(e) => updTypo(typoTag, { lineHeight: Number(e.target.value) || 1.25 })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Letter Spacing (em)</label>
                      <input
                        type="number"
                        min={-0.1}
                        max={0.25}
                        step={0.005}
                        value={cur.letterSpacing ?? 0}
                        onChange={(e) => updTypo(typoTag, { letterSpacing: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                      />
                    </div>
                  </div>

                  <ColorField
                    label="Text Color"
                    value={cur.color}
                    fallback={ctr.inkColor || '#1F3314'}
                    onChange={(v) => updTypo(typoTag, { color: v })}
                  />

                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white p-2.5">
                    <span
                      style={{
                        fontFamily: cur.fontFamily
                          ? `"${cur.fontFamily}", "Hind Siliguri", sans-serif`
                          : `"${typoTag === 'p' ? ctr.globalBodyFont : ctr.globalHeadingFont || 'DM Sans'}", "Hind Siliguri", sans-serif`,
                        fontSize: `${Math.min(Number(cur.fontSize) || 16, 28)}px`,
                        fontWeight: cur.fontWeight || '600',
                        lineHeight: cur.lineHeight || 1.25,
                        letterSpacing: `${Number(cur.letterSpacing) || 0}em`,
                        color: cur.color || ctr.inkColor || '#1F3314',
                      }}
                    >
                      Fresh Organic · বাংলা টেক্সট
                    </span>
                  </div>
                </div>
              );
            })()}
          </SectionCard>

          {/* 5. Global Buttons */}
          <SectionCard title="Global Buttons">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Primary Button</p>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Bg Color" value={ctr.globalBtnPrimaryBg} fallback="#5F9C3F" onChange={(v) => upd({ globalBtnPrimaryBg: v })} />
              <ColorField label="Text Color" value={ctr.globalBtnPrimaryText} fallback="#FFFFFF" onChange={(v) => upd({ globalBtnPrimaryText: v })} />
              <ColorField label="Hover Bg" value={ctr.globalBtnPrimaryHoverBg} fallback="#45782B" onChange={(v) => upd({ globalBtnPrimaryHoverBg: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={ctr.globalBtnPrimaryRadius ?? 12}
                  onChange={(e) => upd({ globalBtnPrimaryRadius: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Font Size (px)</label>
                <input
                  type="number"
                  min={11}
                  max={22}
                  value={ctr.globalBtnPrimaryFontSize ?? 14}
                  onChange={(e) => upd({ globalBtnPrimaryFontSize: Number(e.target.value) || 14 })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Font Weight</label>
                <StyledSelect
                  value={String(ctr.globalBtnPrimaryFontWeight || '600')}
                  onChange={(v) => upd({ globalBtnPrimaryFontWeight: v })}
                  options={CITRUS_WEIGHT_OPTIONS}
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-2.5">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Secondary Button</p>
              <div className="grid grid-cols-2 gap-2">
                <ColorField label="Bg Color" value={ctr.globalBtnSecondaryBg} fallback="#FFFFFF" onChange={(v) => upd({ globalBtnSecondaryBg: v })} />
                <ColorField label="Text Color" value={ctr.globalBtnSecondaryText} fallback="#1F3314" onChange={(v) => upd({ globalBtnSecondaryText: v })} />
                <ColorField label="Border Color" value={ctr.globalBtnSecondaryBorder} fallback="#D6E4C9" onChange={(v) => upd({ globalBtnSecondaryBorder: v })} />
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Radius (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={ctr.globalBtnSecondaryRadius ?? 12}
                    onChange={(e) => upd({ globalBtnSecondaryRadius: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                  />
                </div>
              </div>
            </div>
          </SectionCard>

          {/* 6. Global Cards & Surfaces */}
          <SectionCard title="Global Cards & Containers">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Card Bg" value={ctr.globalCardBg} fallback="#FFFFFF" onChange={(v) => upd({ globalCardBg: v })} />
              <ColorField label="Card Border" value={ctr.globalCardBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ globalCardBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border Width (px)</label>
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={ctr.globalCardBorderWidth ?? 1}
                  onChange={(e) => upd({ globalCardBorderWidth: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={ctr.globalCardRadius ?? 16}
                  onChange={(e) => upd({ globalCardRadius: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card Shadow</label>
              <StyledSelect
                value={ctr.globalCardShadow || 'soft'}
                onChange={(v) => upd({ globalCardShadow: v })}
                options={CITRUS_SHADOW_OPTIONS}
              />
            </div>
          </SectionCard>

          {/* 7. Global Inputs & Form Controls */}
          <SectionCard title="Global Inputs & Forms">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Input Bg" value={ctr.globalInputBg} fallback="#FFFFFF" onChange={(v) => upd({ globalInputBg: v })} />
              <ColorField label="Input Text" value={ctr.globalInputText} fallback="#1F3314" onChange={(v) => upd({ globalInputText: v })} />
              <ColorField label="Border Color" value={ctr.globalInputBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ globalInputBorderColor: v })} />
              <ColorField label="Focus Border" value={ctr.globalInputFocusBorderColor} fallback="#5F9C3F" onChange={(v) => upd({ globalInputFocusBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={ctr.globalInputRadius ?? 12}
                  onChange={(e) => upd({ globalInputRadius: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Font Size (px)</label>
                <input
                  type="number"
                  min={11}
                  max={20}
                  value={ctr.globalInputFontSize ?? 14}
                  onChange={(e) => upd({ globalInputFontSize: Number(e.target.value) || 14 })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
            </div>
          </SectionCard>

          {/* 8. Global Badges & Pills */}
          <SectionCard title="Global Badges & Pills">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Badge Bg" value={ctr.globalBadgeBg} fallback="#F5BD1E" onChange={(v) => upd({ globalBadgeBg: v })} />
              <ColorField label="Badge Text" value={ctr.globalBadgeText} fallback="#1F3314" onChange={(v) => upd({ globalBadgeText: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={ctr.globalBadgeRadius ?? 999}
                  onChange={(e) => upd({ globalBadgeRadius: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Font Size (px)</label>
                <input
                  type="number"
                  min={9}
                  max={18}
                  value={ctr.globalBadgeFontSize ?? 11}
                  onChange={(e) => upd({ globalBadgeFontSize: Number(e.target.value) || 11 })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                />
              </div>
            </div>
          </SectionCard>
        </div>
      )}

      {/* HOME — FULL SECTION-BY-SECTION CUSTOMIZATION */}
      {tab === 'home' && (
        <div className="space-y-3.5">
          {/* 0. Section Visibility */}
          <SectionCard title="Homepage Sections">
            <div className="grid gap-1.5">
              {[
                ['showHero', 'Hero Banner'],
                ['showTicker', 'Honey-Gold Ticker'],
                ['showCategories', 'Market Categories'],
                ['showProductsSection', 'Fresh Picks (Products)'],
                ['showCampaignsSection', 'Active Campaigns'],
                ['showPromoCards', 'Dual Promo Cards'],
                ['showLogoShowcase', 'Logo / Brand Showcase'],
                ['showGuarantees', 'Guarantee Strip'],
              ].map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                  <span>{label}</span>
                  <input type="checkbox" checked={ctr[key] !== false} onChange={(e) => upd({ [key]: e.target.checked })} />
                </label>
              ))}
            </div>
          </SectionCard>

          {/* 1. Hero Banner */}
          <SectionCard title="Hero Banner">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Hero Mode</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'theme-default', label: 'Theme Default' },
                  { id: 'slider', label: 'Slider' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => upd({ heroMode: m.id })}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-bold transition ${
                      (ctr.heroMode || 'theme-default') === m.id
                        ? 'border-[#5F9C3F] bg-[#5F9C3F] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {ctr.heroMode === 'slider' ? (
              <div className="space-y-2.5 border-t border-slate-200 pt-2.5">
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Select Slider</label>
                  <StyledSelect
                    value={ctr.heroSliderId || heroSliders[0]?.id || ''}
                    onChange={(v) => upd({ heroSliderId: v })}
                    options={
                      heroSliders.length > 0
                        ? heroSliders.map((s) => ({
                            value: s.id,
                            label: `${s.name} (${(s.slides || []).filter((x) => x.active !== false).length} slides)`,
                          }))
                        : [{ value: '', label: 'No sliders created yet' }]
                    }
                  />
                  {heroSliders.length === 0 && (
                    <p className="mt-1 text-[10px] text-amber-700">
                      Create a slider in <strong>Store Themes → Sliders And Layouts</strong> first.
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Autoplay (sec)</label>
                    <input
                      type="number"
                      min={2}
                      max={15}
                      value={ctr.heroSliderAutoplaySec ?? 5}
                      onChange={(e) => upd({ heroSliderAutoplaySec: Number(e.target.value) || 5 })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Corner Radius (px)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={ctr.heroRadius ?? 30}
                      onChange={(e) => upd({ heroRadius: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1.5 border-t border-slate-200 pt-2.5">
                  <label className="block text-[10.5px] font-semibold text-slate-600">Hero Design (3 Styles)</label>
                  <div className="grid gap-1.5">
                    {[
                      { id: 'split', name: '1. Sunlit Split', desc: 'Gradient card · Copy left, framed image right' },
                      { id: 'centered', name: '2. Full-Bleed Centered', desc: 'Full background image with bold centered text' },
                      { id: 'editorial', name: '3. Meadow Editorial', desc: 'Light cream surface · Image left, copy right' },
                    ].map((d) => {
                      const active = (ctr.heroVariant || 'split') === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => upd({ heroVariant: d.id })}
                          className={`rounded-lg border-2 px-3 py-2 text-left transition ${
                            active
                              ? 'border-[#5F9C3F] bg-[#EFF5E8]/70'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <p className="text-[11px] font-bold text-slate-900">{d.name}</p>
                          <p className="text-[10px] text-slate-500">{d.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <ColorField label="Bg Start" value={ctr.heroBgStartColor} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ heroBgStartColor: v })} />
                  <ColorField label="Bg End" value={ctr.heroBgEndColor} fallback={ctr.secondaryColor || '#7BB662'} onChange={(v) => upd({ heroBgEndColor: v })} />
                </div>

                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Corner Radius (px)</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={ctr.heroRadius ?? 30}
                    onChange={(e) => upd({ heroRadius: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#5F9C3F]"
                  />
                </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow Text</label>
                <input value={ctr.heroEyebrow ?? ''} onChange={(e) => upd({ heroEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow Icon</label>
                <IconPickerButton
                  value={ctr.heroEyebrowIcon ?? 'sun'}
                  onChange={(val) => upd({ heroEyebrowIcon: val })}
                  allowNone
                  title="Choose Hero Eyebrow Icon"
                />
              </div>
              <ColorField label="Eyebrow Bg" value={ctr.heroEyebrowBgColor} fallback={ctr.sunColor || '#FFE134'} onChange={(v) => upd({ heroEyebrowBgColor: v })} />
              <ColorField label="Eyebrow Text" value={ctr.heroEyebrowTextColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ heroEyebrowTextColor: v })} />
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Hero Headline</label>
              <textarea rows={2} value={ctr.heroTitle ?? ''} onChange={(e) => upd({ heroTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Hero Subtitle</label>
              <textarea rows={2} value={ctr.heroSubtitle ?? ''} onChange={(e) => upd({ heroSubtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Headline Color" value={ctr.heroTitleColor} fallback="#FFFFFF" onChange={(v) => upd({ heroTitleColor: v })} />
              <ColorField label="Subtitle Color" value={ctr.heroSubtitleColor} fallback="#F1F5F9" onChange={(v) => upd({ heroSubtitleColor: v })} />
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Primary CTA</p>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Label" value={ctr.heroPrimaryCta ?? ''} onChange={(e) => upd({ heroPrimaryCta: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input placeholder="/shop" value={ctr.heroPrimaryUrl ?? ''} onChange={(e) => upd({ heroPrimaryUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <ColorField label="Bg Color" value={ctr.heroPrimaryBgColor} fallback={ctr.accentColor || '#F5BD1E'} onChange={(v) => upd({ heroPrimaryBgColor: v })} />
                <ColorField label="Text Color" value={ctr.heroPrimaryTextColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ heroPrimaryTextColor: v })} />
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Secondary CTA</p>
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Label" value={ctr.heroSecondaryCta ?? ''} onChange={(e) => upd({ heroSecondaryCta: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input placeholder="/campaigns" value={ctr.heroSecondaryUrl ?? ''} onChange={(e) => upd({ heroSecondaryUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <ColorField label="Text Color" value={ctr.heroSecondaryTextColor} fallback="#FFFFFF" onChange={(v) => upd({ heroSecondaryTextColor: v })} />
                <ColorField label="Border Color" value={ctr.heroSecondaryBorderColor} fallback="#FFFFFF" onChange={(v) => upd({ heroSecondaryBorderColor: v })} />
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Hero Image &amp; Floating Badge</p>
              {ctr.heroImageUrl && (
                <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img src={ctr.heroImageUrl} alt="Hero preview" className="aspect-[16/9] w-full object-cover" />
                </div>
              )}
              <input
                value={ctr.heroImageUrl ?? ''}
                onChange={(e) => upd({ heroImageUrl: e.target.value })}
                placeholder="https://... or upload / gallery"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <div className="flex gap-2">
                <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                  {uploadingHero ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  <span>{uploadingHero ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setUploadingHero(true);
                      try {
                        const fd = new FormData();
                        fd.append('image', file);
                        const res = await adminApi.uploadMedia(fd);
                        const url = res?.url || res?.data?.url;
                        if (url) {
                          upd({ heroImageUrl: url });
                          toast.success('Hero image uploaded');
                        }
                      } catch {
                        toast.error('Upload failed');
                      } finally {
                        setUploadingHero(false);
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setMediaTarget('heroImage')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Images className="h-3.5 w-3.5" />
                  <span>Gallery</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Badge Text</label>
                  <input value={ctr.heroBadgeText ?? ''} onChange={(e) => upd({ heroBadgeText: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Badge Icon</label>
                  <IconPickerButton
                    value={ctr.heroBadgeIcon ?? 'sparkles'}
                    onChange={(val) => upd({ heroBadgeIcon: val })}
                    allowNone
                    title="Choose Hero Badge Icon"
                  />
                </div>
                <ColorField label="Badge Bg" value={ctr.heroBadgeBgColor} fallback={ctr.glowColor || '#FFF347'} onChange={(v) => upd({ heroBadgeBgColor: v })} />
                <ColorField label="Badge Text" value={ctr.heroBadgeTextColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ heroBadgeTextColor: v })} />
              </div>
            </div>
              </>
            )}
          </SectionCard>

          {/* 2. Ticker Strip */}
          <SectionCard title="Ticker Strip">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Ticker Text</label>
              <input value={ctr.tickerText ?? ''} onChange={(e) => upd({ tickerText: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Ticker Icon</label>
                <IconPickerButton
                  value={ctr.tickerIcon ?? 'leaf'}
                  onChange={(val) => upd({ tickerIcon: val })}
                  allowNone
                  title="Choose Ticker Icon"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Speed (sec)</label>
                <input
                  type="number"
                  min={8}
                  max={80}
                  value={ctr.tickerSpeedSec ?? 28}
                  onChange={(e) => upd({ tickerSpeedSec: Number(e.target.value) || 28 })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <ColorField label="Bg Color" value={ctr.tickerBgColor} fallback={ctr.accentColor || '#F5BD1E'} onChange={(v) => upd({ tickerBgColor: v })} />
              <ColorField label="Text Color" value={ctr.tickerTextColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ tickerTextColor: v })} />
            </div>
          </SectionCard>

          {/* 2.5 Campaigns Section */}
          <SectionCard title="Campaigns Section">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Campaign View Layout</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'one-row', label: '1 Row (3 Wide)' },
                  { id: 'two-rows', label: '2 Rows (2×2)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ campLayout: opt.id })}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-bold transition ${
                      (ctr.campLayout || 'two-rows') === opt.id
                        ? 'border-[#5F9C3F] bg-[#5F9C3F] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow</label>
                <input value={ctr.campEyebrow ?? ''} onChange={(e) => upd({ campEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Section Title</label>
                <input value={ctr.campTitle ?? ''} onChange={(e) => upd({ campTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Link Label</label>
                <input value={ctr.campSeeAllLabel ?? ''} onChange={(e) => upd({ campSeeAllLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Link URL</label>
                <input value={ctr.campSeeAllUrl ?? ''} onChange={(e) => upd({ campSeeAllUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <ColorField label="Title Color" value={ctr.campTitleColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ campTitleColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={ctr.campCardRadius ?? 28}
                  onChange={(e) => upd({ campCardRadius: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card CTA Label</label>
              <input value={ctr.campCtaLabel ?? ''} onChange={(e) => upd({ campCtaLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Countdown Timer</span>
              <input type="checkbox" checked={ctr.campShowCountdown !== false} onChange={(e) => upd({ campShowCountdown: e.target.checked })} />
            </label>
          </SectionCard>

          {/* 3. Category Showcase */}
          <SectionCard title="Category Showcase">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Card Design</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'card', label: 'Default Card' },
                  { id: 'compact', label: 'Small Image' },
                  { id: 'round', label: 'Round' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ catDesign: opt.id })}
                    className={`rounded-lg border px-2 py-2 text-[10.5px] font-bold transition ${
                      (ctr.catDesign || 'card') === opt.id
                        ? 'border-[#5F9C3F] bg-[#5F9C3F] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Layout View</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'grid', label: 'Default Grid' },
                  { id: 'one-row', label: '1 Row' },
                  { id: 'carousel', label: 'Carousel' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ catLayout: opt.id })}
                    className={`rounded-lg border px-2 py-2 text-[10.5px] font-bold transition ${
                      (ctr.catLayout || 'grid') === opt.id
                        ? 'border-[#5F9C3F] bg-[#5F9C3F] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {ctr.catLayout === 'carousel' && (
                <p className="mt-1 text-[10px] text-slate-500">
                  Carousel automatically displays all categories and hides the &ldquo;See All&rdquo; link.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow</label>
                <input value={ctr.catEyebrow ?? ''} onChange={(e) => upd({ catEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Section Title</label>
                <input value={ctr.catTitle ?? ''} onChange={(e) => upd({ catTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              {ctr.catLayout !== 'carousel' && (
                <>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Link Label</label>
                    <input value={ctr.catSeeAllLabel ?? ''} onChange={(e) => upd({ catSeeAllLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Link URL</label>
                    <input value={ctr.catSeeAllUrl ?? ''} onChange={(e) => upd({ catSeeAllUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Desktop Columns</label>
                    <StyledSelect
                      value={String(ctr.catColumns || 5)}
                      onChange={(v) => upd({ catColumns: Number(v) || 5 })}
                      options={[
                        { value: '3', label: '3 Columns' },
                        { value: '4', label: '4 Columns' },
                        { value: '5', label: '5 Columns' },
                        { value: '6', label: '6 Columns' },
                      ]}
                    />
                  </div>
                  {ctr.catLayout !== 'one-row' && (
                    <div>
                      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Max Items</label>
                      <input
                        type="number"
                        min={2}
                        max={20}
                        value={ctr.catLimit ?? 10}
                        onChange={(e) => upd({ catLimit: Number(e.target.value) || 10 })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  )}
                </>
              )}
              <ColorField label="Title Color" value={ctr.catTitleColor} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ catTitleColor: v })} />
              <ColorField label="Card Bg" value={ctr.catCardBgColor} fallback="#FFFFFF" onChange={(v) => upd({ catCardBgColor: v })} />
              <ColorField label="Card Border" value={ctr.catCardBorderColor} fallback={ctr.lineColor || '#D6E4C9'} onChange={(v) => upd({ catCardBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={ctr.catCardRadius ?? 24}
                  onChange={(e) => upd({ catCardRadius: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          </SectionCard>

          {/* 4. Product Showcase (Fresh Picks) */}
          <SectionCard title="Product Showcase (Fresh Picks)">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Product Card Design (Archive Styles)</label>
              <StyledSelect
                value={ctr.prodCardStyle || 'theme-default'}
                onChange={(v) => upd({ prodCardStyle: v })}
                options={[
                  { value: 'theme-default', label: 'Theme Default (Use Store Setting)' },
                  { value: 'default', label: 'Classic Minimal' },
                  { value: 'action-buttons', label: 'Add To Cart + Quick Order' },
                  { value: 'editorial-overlay', label: 'Boutique Editorial' },
                  { value: 'compact-dual', label: 'Spec + Dual Pill CTA' },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow</label>
                <input value={ctr.prodEyebrow ?? ''} onChange={(e) => upd({ prodEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Section Title</label>
                <input value={ctr.prodTitle ?? ''} onChange={(e) => upd({ prodTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>

            {/* Text Sizes */}
            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Text Sizes (px)</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Section Title</label>
                  <input type="number" min={16} max={56} value={ctr.prodTitleSize ?? 30} onChange={(e) => upd({ prodTitleSize: Number(e.target.value) || 30 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow</label>
                  <input type="number" min={8} max={20} value={ctr.prodEyebrowSize ?? 10} onChange={(e) => upd({ prodEyebrowSize: Number(e.target.value) || 10 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card Title</label>
                  <input type="number" min={11} max={22} value={ctr.prodCardTitleSize ?? 14} onChange={(e) => upd({ prodCardTitleSize: Number(e.target.value) || 14 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card Price</label>
                  <input type="number" min={11} max={24} value={ctr.prodCardPriceSize ?? 15} onChange={(e) => upd({ prodCardPriceSize: Number(e.target.value) || 15 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
              </div>
            </div>

            {/* Filter Tabs Customization */}
            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                <span>Show Filter Tabs</span>
                <input type="checkbox" checked={ctr.prodShowTabs !== false} onChange={(e) => upd({ prodShowTabs: e.target.checked })} />
              </label>

              {ctr.prodShowTabs !== false && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <ColorField label="Tab Bar Bg" value={ctr.prodTabBarBg} fallback="#FFFFFF" onChange={(v) => upd({ prodTabBarBg: v })} />
                    <ColorField label="Active Tab Bg" value={ctr.prodTabActiveBg} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ prodTabActiveBg: v })} />
                    <ColorField label="Active Tab Text" value={ctr.prodTabActiveText} fallback="#FFFFFF" onChange={(v) => upd({ prodTabActiveText: v })} />
                    <ColorField label="Inactive Text" value={ctr.prodTabText} fallback={ctr.mutedColor || '#4E6542'} onChange={(v) => upd({ prodTabText: v })} />
                  </div>

                  <div className="space-y-1.5">
                    {(Array.isArray(ctr.prodFilterTabs) && ctr.prodFilterTabs.length > 0
                      ? ctr.prodFilterTabs
                      : DEFAULTS.prodFilterTabs
                    ).map((ft, idx, list) => (
                      <div key={ft.id || idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={ft.enabled !== false}
                            onChange={(e) => {
                              const next = list.map((t, i) => (i === idx ? { ...t, enabled: e.target.checked } : t));
                              upd({ prodFilterTabs: next });
                            }}
                          />
                          <input
                            value={ft.label || ''}
                            placeholder="Tab label"
                            onChange={(e) => {
                              const next = list.map((t, i) => (i === idx ? { ...t, label: e.target.value } : t));
                              upd({ prodFilterTabs: next });
                            }}
                            className="w-full min-w-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px]"
                          />
                        </div>
                        <div className="grid grid-cols-[1fr_auto] items-center gap-1.5 pl-6">
                          <StyledSelect
                            value={ft.source || 'newest'}
                            onChange={(val) => {
                              const next = list.map((t, i) => (i === idx ? { ...t, source: val } : t));
                              upd({ prodFilterTabs: next });
                            }}
                            options={[
                              { value: 'newest', label: 'Date / Newest' },
                              { value: 'featured', label: 'Featured' },
                              { value: 'price_asc', label: 'Price' },
                              { value: 'rating', label: 'Popular / Rating' },
                            ]}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const curOrder = ft.order || (ft.source === 'price_asc' ? 'asc' : 'desc');
                              const nextOrder = curOrder === 'asc' ? 'desc' : 'asc';
                              const next = list.map((t, i) => (i === idx ? { ...t, order: nextOrder } : t));
                              upd({ prodFilterTabs: next });
                            }}
                            title="Toggle Ascending / Descending"
                            className={`rounded-md border px-2 py-1.5 text-[10.5px] font-bold transition ${
                              (ft.order || (ft.source === 'price_asc' ? 'asc' : 'desc')) === 'asc'
                                ? 'border-amber-300 bg-amber-50 text-amber-800'
                                : 'border-[#5F9C3F]/40 bg-[#EFF5E8] text-[#45782B]'
                            }`}
                          >
                            {(ft.order || (ft.source === 'price_asc' ? 'asc' : 'desc')) === 'asc' ? 'Asc ↑' : 'Desc ↓'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-2.5">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Desktop Columns</label>
                <StyledSelect
                  value={String(ctr.prodColumns || 4)}
                  onChange={(v) => upd({ prodColumns: Number(v) || 4 })}
                  options={[
                    { value: '2', label: '2 Columns' },
                    { value: '3', label: '3 Columns' },
                    { value: '4', label: '4 Columns' },
                    { value: '5', label: '5 Columns' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Product Limit</label>
                <input
                  type="number"
                  min={4}
                  max={24}
                  value={ctr.prodLimit ?? 8}
                  onChange={(e) => upd({ prodLimit: Number(e.target.value) || 8 })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <ColorField label="Title Color" value={ctr.prodTitleColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ prodTitleColor: v })} />
              <ColorField label="CTA Bg" value={ctr.prodCtaBgColor} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ prodCtaBgColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">CTA Label</label>
                <input value={ctr.prodCtaLabel ?? ''} onChange={(e) => upd({ prodCtaLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">CTA URL</label>
                <input value={ctr.prodCtaUrl ?? ''} onChange={(e) => upd({ prodCtaUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <ColorField label="CTA Text" value={ctr.prodCtaTextColor} fallback="#FFFFFF" onChange={(v) => upd({ prodCtaTextColor: v })} />
            </div>
          </SectionCard>

          {/* 5. Dual Promo Cards */}
          <SectionCard title="Dual Promo Cards">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Cards Radius (px)</label>
              <input
                type="number"
                min={0}
                max={48}
                value={ctr.promoRadius ?? 28}
                onChange={(e) => upd({ promoRadius: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Left Promo Card</p>
              <input placeholder="Eyebrow" value={ctr.promoLeftEyebrow ?? ''} onChange={(e) => upd({ promoLeftEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              <input placeholder="Title" value={ctr.promoLeftTitle ?? ''} onChange={(e) => upd({ promoLeftTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              <textarea rows={2} placeholder="Subtitle" value={ctr.promoLeftSub ?? ''} onChange={(e) => upd({ promoLeftSub: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="CTA Label" value={ctr.promoLeftCta ?? ''} onChange={(e) => upd({ promoLeftCta: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input placeholder="/campaigns" value={ctr.promoLeftUrl ?? ''} onChange={(e) => upd({ promoLeftUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <ColorField label="Bg Start" value={ctr.promoLeftBgStart} fallback={ctr.accentColor || '#F5BD1E'} onChange={(v) => upd({ promoLeftBgStart: v })} />
                <ColorField label="Bg End" value={ctr.promoLeftBgEnd} fallback={ctr.sunColor || '#FFE134'} onChange={(v) => upd({ promoLeftBgEnd: v })} />
                <ColorField label="Text Color" value={ctr.promoLeftTextColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ promoLeftTextColor: v })} />
              </div>
              <div className="space-y-1.5 pt-1">
                <label className="block text-[10.5px] font-semibold text-slate-600">Background Image (Optional)</label>
                <div className="flex gap-1.5">
                  <input placeholder="https://... or gallery" value={ctr.promoLeftBgImage ?? ''} onChange={(e) => upd({ promoLeftBgImage: e.target.value })} className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <button type="button" onClick={() => setMediaTarget('promoLeftBg')} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                    <Images className="h-3.5 w-3.5" />
                  </button>
                  {ctr.promoLeftBgImage && (
                    <button type="button" onClick={() => upd({ promoLeftBgImage: '' })} className="inline-flex shrink-0 items-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-rose-600 hover:bg-rose-100">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                {ctr.promoLeftBgImage && (
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
                      <span>Color Overlay Opacity</span>
                      <span>{ctr.promoLeftOverlayOpacity ?? 75}%</span>
                    </div>
                    <input type="range" min={0} max={100} value={ctr.promoLeftOverlayOpacity ?? 75} onChange={(e) => upd({ promoLeftOverlayOpacity: Number(e.target.value) })} className="w-full accent-[#5F9C3F]" />
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Right Promo Card</p>
              <input placeholder="Eyebrow" value={ctr.promoRightEyebrow ?? ''} onChange={(e) => upd({ promoRightEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              <input placeholder="Title" value={ctr.promoRightTitle ?? ''} onChange={(e) => upd({ promoRightTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              <textarea rows={2} placeholder="Subtitle" value={ctr.promoRightSub ?? ''} onChange={(e) => upd({ promoRightSub: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="CTA Label" value={ctr.promoRightCta ?? ''} onChange={(e) => upd({ promoRightCta: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input placeholder="/shop" value={ctr.promoRightUrl ?? ''} onChange={(e) => upd({ promoRightUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <ColorField label="Bg Start" value={ctr.promoRightBgStart} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ promoRightBgStart: v })} />
                <ColorField label="Bg End" value={ctr.promoRightBgEnd} fallback={ctr.secondaryColor || '#7BB662'} onChange={(v) => upd({ promoRightBgEnd: v })} />
                <ColorField label="Text Color" value={ctr.promoRightTextColor} fallback="#FFFFFF" onChange={(v) => upd({ promoRightTextColor: v })} />
              </div>
              <div className="space-y-1.5 pt-1">
                <label className="block text-[10.5px] font-semibold text-slate-600">Background Image (Optional)</label>
                <div className="flex gap-1.5">
                  <input placeholder="https://... or gallery" value={ctr.promoRightBgImage ?? ''} onChange={(e) => upd({ promoRightBgImage: e.target.value })} className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  <button type="button" onClick={() => setMediaTarget('promoRightBg')} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                    <Images className="h-3.5 w-3.5" />
                  </button>
                  {ctr.promoRightBgImage && (
                    <button type="button" onClick={() => upd({ promoRightBgImage: '' })} className="inline-flex shrink-0 items-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-rose-600 hover:bg-rose-100">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                {ctr.promoRightBgImage && (
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
                      <span>Color Overlay Opacity</span>
                      <span>{ctr.promoRightOverlayOpacity ?? 75}%</span>
                    </div>
                    <input type="range" min={0} max={100} value={ctr.promoRightOverlayOpacity ?? 75} onChange={(e) => upd({ promoRightOverlayOpacity: Number(e.target.value) })} className="w-full accent-[#5F9C3F]" />
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          {/* 5.5 Logo / Brand Showcase */}
          <SectionCard title="Logo / Brand Showcase">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Display Style</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'marquee', label: 'Auto Slide' },
                  { id: 'grid', label: 'Grid' },
                  { id: 'carousel', label: 'Carousel' },
                  { id: 'bordered', label: 'Bordered Tiles' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ logoShowcaseStyle: opt.id })}
                    className={`rounded-lg border px-2 py-2 text-[10.5px] font-bold transition ${
                      (ctr.logoShowcaseStyle || 'marquee') === opt.id
                        ? 'border-[#5F9C3F] bg-[#5F9C3F] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow</label>
                <input value={ctr.logoShowcaseEyebrow ?? ''} onChange={(e) => upd({ logoShowcaseEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Section Title</label>
                <input value={ctr.logoShowcaseTitle ?? ''} onChange={(e) => upd({ logoShowcaseTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <ColorField label="Title Color" value={ctr.logoShowcaseTitleColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ logoShowcaseTitleColor: v })} />
              <ColorField label="Section Bg" value={ctr.logoShowcaseBg} fallback="transparent" onChange={(v) => upd({ logoShowcaseBg: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Logo Height (px)</label>
                <input type="number" min={20} max={120} value={ctr.logoShowcaseHeight ?? 40} onChange={(e) => upd({ logoShowcaseHeight: Number(e.target.value) || 40 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              {ctr.logoShowcaseStyle === 'marquee' && (
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Slide Speed (sec)</label>
                  <input type="number" min={8} max={80} value={ctr.logoShowcaseSpeedSec ?? 26} onChange={(e) => upd({ logoShowcaseSpeedSec: Number(e.target.value) || 26 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Grayscale (Color on Hover)</span>
              <input type="checkbox" checked={ctr.logoShowcaseGrayscale !== false} onChange={(e) => upd({ logoShowcaseGrayscale: e.target.checked })} />
            </label>

            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Logo Item Border (All Styles)</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border Width (px)</label>
                  <input type="number" min={0} max={8} value={ctr.logoShowcaseBorderWidth ?? 0} onChange={(e) => upd({ logoShowcaseBorderWidth: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border Style</label>
                  <StyledSelect
                    value={ctr.logoShowcaseBorderStyle || 'solid'}
                    onChange={(v) => upd({ logoShowcaseBorderStyle: v })}
                    options={[
                      { value: 'solid', label: 'Solid' },
                      { value: 'dashed', label: 'Dashed' },
                      { value: 'dotted', label: 'Dotted' },
                    ]}
                  />
                </div>
                <ColorField label="Border Color" value={ctr.logoShowcaseBorderColor} fallback={ctr.lineColor || '#D6E4C9'} onChange={(v) => upd({ logoShowcaseBorderColor: v })} />
                <ColorField label="Item Bg Color" value={ctr.logoShowcaseItemBg} fallback="transparent" onChange={(v) => upd({ logoShowcaseItemBg: v })} />
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Radius (px)</label>
                  <input type="number" min={0} max={999} value={ctr.logoShowcaseBorderRadius ?? 12} onChange={(e) => upd({ logoShowcaseBorderRadius: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Padding (px)</label>
                  <input type="number" min={0} max={40} value={ctr.logoShowcaseItemPadding ?? 8} onChange={(e) => upd({ logoShowcaseItemPadding: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Logos / Images</span>
                <button
                  type="button"
                  onClick={() => setMediaTarget('logoShowcase')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  <Images className="h-3 w-3" /> Add from Gallery
                </button>
              </div>
              {(Array.isArray(ctr.logoShowcaseItems) ? ctr.logoShowcaseItems : DEFAULTS.logoShowcaseItems).map((item, idx, list) => (
                <div key={item.id || idx} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <img src={item.imageUrl} alt={item.name || 'Logo'} className="h-8 w-10 shrink-0 rounded bg-slate-100 object-contain" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <input
                      value={item.name || ''}
                      placeholder="Label"
                      onChange={(e) => upd({ logoShowcaseItems: list.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) })}
                      className="w-full rounded border border-slate-200 px-1.5 py-0.5 text-[10.5px]"
                    />
                    <input
                      value={item.link || ''}
                      placeholder="Link URL (optional)"
                      onChange={(e) => upd({ logoShowcaseItems: list.map((x, i) => (i === idx ? { ...x, link: e.target.value } : x)) })}
                      className="w-full rounded border border-slate-200 px-1.5 py-0.5 text-[10px]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => upd({ logoShowcaseItems: list.filter((_, i) => i !== idx) })}
                    className="rounded p-1 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* 6. 4-Pillar Guarantee Strip */}
          <SectionCard title="Guarantee Strip">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Card Bg" value={ctr.guaranteeCardBg} fallback="#FFFFFF" onChange={(v) => upd({ guaranteeCardBg: v })} />
              <ColorField label="Card Border" value={ctr.guaranteeCardBorderColor} fallback={ctr.lineColor || '#D6E4C9'} onChange={(v) => upd({ guaranteeCardBorderColor: v })} />
              <ColorField label="Icon Bg" value={ctr.guaranteeIconBg} fallback={ctr.tintColor || '#EFF5E8'} onChange={(v) => upd({ guaranteeIconBg: v })} />
              <ColorField label="Icon Color" value={ctr.guaranteeIconColor} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ guaranteeIconColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={ctr.guaranteeCardRadius ?? 16}
                  onChange={(e) => upd({ guaranteeCardRadius: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-2.5">
              {(Array.isArray(ctr.guaranteeItems) && ctr.guaranteeItems.length > 0
                ? ctr.guaranteeItems
                : DEFAULTS.guaranteeItems
              ).map((item, idx, list) => (
                <div key={item.id || idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-28 shrink-0">
                      <IconPickerButton
                        value={item.icon || 'shield'}
                        onChange={(val) => {
                          const next = list.map((g, i) => (i === idx ? { ...g, icon: val } : g));
                          upd({ guaranteeItems: next });
                        }}
                        title={`Icon for Pillar ${idx + 1}`}
                      />
                    </div>
                    <input
                      value={item.title || ''}
                      placeholder="Title"
                      onChange={(e) => {
                        const next = list.map((g, i) => (i === idx ? { ...g, title: e.target.value } : g));
                        upd({ guaranteeItems: next });
                      }}
                      className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    value={item.desc || ''}
                    placeholder="Short description"
                    onChange={(e) => {
                      const next = list.map((g, i) => (i === idx ? { ...g, desc: e.target.value } : g));
                      upd({ guaranteeItems: next });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* HEADER — FULL GRANULAR CONTROLS */}
      {tab === 'header' && (
        <div className="space-y-3.5">
          {/* 1. Announcement Bar */}
          <SectionCard title="Announcement Bar">
            <div className="flex flex-wrap gap-2">
              <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                <input type="checkbox" checked={ctr.showAnnouncementBar !== false} onChange={(e) => upd({ showAnnouncementBar: e.target.checked })} />
                <span>Show Bar</span>
              </label>
              <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                <input type="checkbox" checked={ctr.showHotline !== false} onChange={(e) => upd({ showHotline: e.target.checked })} />
                <span>Show Hotline</span>
              </label>
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Announcement Text</label>
              <input value={ctr.announcementText || ''} onChange={(e) => upd({ announcementText: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Hotline Number</label>
                <input value={ctr.hotlineText || ''} onChange={(e) => upd({ hotlineText: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Bar Icon</label>
                <IconPickerButton
                  value={ctr.announcementIcon ?? 'sun'}
                  onChange={(val) => upd({ announcementIcon: val })}
                  allowNone
                  title="Choose Announcement Bar Icon"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Bg Start Color" value={ctr.announcementBgColor} fallback="#5F9C3F" onChange={(v) => upd({ announcementBgColor: v })} />
              <ColorField label="Bg End Color" value={ctr.announcementBgEndColor} fallback="#7BB662" onChange={(v) => upd({ announcementBgEndColor: v })} />
              <ColorField label="Text Color" value={ctr.announcementTextColor} fallback="#FFFFFF" onChange={(v) => upd({ announcementTextColor: v })} />
              <ColorField label="Icon Color" value={ctr.announcementIconColor} fallback="#FFE134" onChange={(v) => upd({ announcementIconColor: v })} />
              <ColorField label="Hotline Text" value={ctr.hotlineTextColor} fallback="#FFFFFF" onChange={(v) => upd({ hotlineTextColor: v })} />
              <ColorField label="Hotline Icon" value={ctr.hotlineIconColor} fallback="#FFE134" onChange={(v) => upd({ hotlineIconColor: v })} />
            </div>
          </SectionCard>

          {/* 2. Main Header & Logo */}
          <SectionCard title="Main Header & Logo">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Header Behavior</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'regular', label: 'Regular' },
                  { id: 'sticky', label: 'Sticky' },
                  { id: 'semi-sticky', label: 'Semi-Sticky' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ headerBehavior: opt.id })}
                    className={`rounded-lg border py-1.5 text-[11px] font-bold transition ${
                      (ctr.headerBehavior || 'sticky') === opt.id
                        ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-slate-500">
                Regular scrolls away · Sticky stays fixed · Semi-Sticky hides on scroll down and reappears on scroll up.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Header Bg Color" value={ctr.headerBgColor} fallback="#FFFFFF" onChange={(v) => upd({ headerBgColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Logo Height ({Number(ctr.logoMaxHeight) || 36}px)
                </label>
                <input
                  type="range"
                  min={24}
                  max={64}
                  step={2}
                  value={Number(ctr.logoMaxHeight) || 36}
                  onChange={(e) => upd({ logoMaxHeight: Number(e.target.value) })}
                  className="mt-1.5 w-full accent-[#5F9C3F]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Brand Subtitle (when no logo uploaded)</label>
              <input value={ctr.brandSubtitle ?? ''} onChange={(e) => upd({ brandSubtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
          </SectionCard>

          {/* 3. Search Bar Colors */}
          <SectionCard title="Search Bar">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Placeholder Text</label>
              <input value={ctr.searchPlaceholder || ''} onChange={(e) => upd({ searchPlaceholder: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Input Bg" value={ctr.searchBgColor} fallback="#FAFBF2" onChange={(v) => upd({ searchBgColor: v })} />
              <ColorField label="Input Text" value={ctr.searchTextColor} fallback="#1F3314" onChange={(v) => upd({ searchTextColor: v })} />
              <ColorField label="Border Color" value={ctr.searchBorderColor} fallback="#7BB662" onChange={(v) => upd({ searchBorderColor: v })} />
              <ColorField label="Icon Color" value={ctr.searchIconColor} fallback="#5F9C3F" onChange={(v) => upd({ searchIconColor: v })} />
              <ColorField label="Button Bg" value={ctr.searchBtnBgColor} fallback="#F5BD1E" onChange={(v) => upd({ searchBtnBgColor: v })} />
              <ColorField label="Button Text" value={ctr.searchBtnTextColor} fallback="#1F3314" onChange={(v) => upd({ searchBtnTextColor: v })} />
            </div>
          </SectionCard>

          {/* 4. Action Buttons: Favorite / Account / Basket */}
          <SectionCard title="Favorite Button">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Background" value={ctr.favBgColor} fallback="#FFFFFF" onChange={(v) => upd({ favBgColor: v })} />
              <ColorField label="Icon Color" value={ctr.favIconColor} fallback="#1F3314" onChange={(v) => upd({ favIconColor: v })} />
              <ColorField label="Border Color" value={ctr.favBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ favBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border Width ({Number(ctr.favBorderWidth ?? 1)}px)</label>
                <input type="range" min={0} max={4} step={1} value={Number(ctr.favBorderWidth ?? 1)} onChange={(e) => upd({ favBorderWidth: Number(e.target.value) })} className="mt-1.5 w-full accent-[#5F9C3F]" />
              </div>
              <ColorField label="Badge Bg" value={ctr.favBadgeBgColor} fallback="#F5BD1E" onChange={(v) => upd({ favBadgeBgColor: v })} />
              <ColorField label="Badge Text" value={ctr.favBadgeTextColor} fallback="#1F3314" onChange={(v) => upd({ favBadgeTextColor: v })} />
            </div>
          </SectionCard>

          <SectionCard title="Account / Login Button">
            <p className="text-[10.5px] text-slate-500">
              Shows customer&apos;s uploaded photo when logged in, otherwise icon only.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Background" value={ctr.accountBgColor} fallback="#FFFFFF" onChange={(v) => upd({ accountBgColor: v })} />
              <ColorField label="Icon Color" value={ctr.accountIconColor} fallback="#1F3314" onChange={(v) => upd({ accountIconColor: v })} />
              <ColorField label="Border Color" value={ctr.accountBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ accountBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border Width ({Number(ctr.accountBorderWidth ?? 1)}px)</label>
                <input type="range" min={0} max={4} step={1} value={Number(ctr.accountBorderWidth ?? 1)} onChange={(e) => upd({ accountBorderWidth: Number(e.target.value) })} className="mt-1.5 w-full accent-[#5F9C3F]" />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Basket / Cart Button">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Cart Mode on Click</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'mini', label: 'Mini Cart' },
                  { id: 'default', label: 'Default Cart' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ cartBehavior: opt.id })}
                    className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                      (ctr.cartBehavior || 'mini') === opt.id
                        ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Background" value={ctr.cartBgColor} fallback="#5F9C3F" onChange={(v) => upd({ cartBgColor: v })} />
              <ColorField label="Icon Color" value={ctr.cartIconColor} fallback="#FFFFFF" onChange={(v) => upd({ cartIconColor: v })} />
              <ColorField label="Border Color" value={ctr.cartBorderColor} fallback="#5F9C3F" onChange={(v) => upd({ cartBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border Width ({Number(ctr.cartBorderWidth ?? 0)}px)</label>
                <input type="range" min={0} max={4} step={1} value={Number(ctr.cartBorderWidth ?? 0)} onChange={(e) => upd({ cartBorderWidth: Number(e.target.value) })} className="mt-1.5 w-full accent-[#5F9C3F]" />
              </div>
              <ColorField label="Qty Badge Bg" value={ctr.cartBadgeBgColor} fallback="#FFE134" onChange={(v) => upd({ cartBadgeBgColor: v })} />
              <ColorField label="Qty Badge Text" value={ctr.cartBadgeTextColor} fallback="#1F3314" onChange={(v) => upd({ cartBadgeTextColor: v })} />
            </div>
          </SectionCard>

          {/* 4b. Mini Cart Dropdown Styling */}
          {(ctr.cartBehavior || 'mini') === 'mini' && (
            <SectionCard title="Mini Cart Dropdown Design">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Header Title</label>
                  <input value={ctr.miniCartTitle ?? 'My Cart'} onChange={(e) => upd({ miniCartTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Empty Message</label>
                  <input value={ctr.miniCartEmptyText ?? 'Your cart is empty.'} onChange={(e) => upd({ miniCartEmptyText: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                  <input type="checkbox" checked={ctr.miniCartShowImages !== false} onChange={(e) => upd({ miniCartShowImages: e.target.checked })} />
                  <span>Item Images</span>
                </label>
                <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                  <input type="checkbox" checked={ctr.miniCartShowRemove !== false} onChange={(e) => upd({ miniCartShowRemove: e.target.checked })} />
                  <span>Remove Icon</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <ColorField label="Panel Bg" value={ctr.miniCartBgColor} fallback="#FFFFFF" onChange={(v) => upd({ miniCartBgColor: v })} />
                <ColorField label="Text Color" value={ctr.miniCartTextColor} fallback="#1F3314" onChange={(v) => upd({ miniCartTextColor: v })} />
                <ColorField label="Muted / Price" value={ctr.miniCartMutedColor} fallback="#4E6542" onChange={(v) => upd({ miniCartMutedColor: v })} />
                <ColorField label="Remove Icon" value={ctr.miniCartRemoveColor} fallback="#E11D48" onChange={(v) => upd({ miniCartRemoveColor: v })} />
                <ColorField label="Border Color" value={ctr.miniCartBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ miniCartBorderColor: v })} />
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border ({Number(ctr.miniCartBorderWidth ?? 1)}px)</label>
                  <input type="range" min={0} max={4} step={1} value={Number(ctr.miniCartBorderWidth ?? 1)} onChange={(e) => upd({ miniCartBorderWidth: Number(e.target.value) })} className="mt-1.5 w-full accent-[#5F9C3F]" />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Corner Radius ({Number(ctr.miniCartRadius ?? 14)}px)</label>
                  <input type="range" min={0} max={28} step={2} value={Number(ctr.miniCartRadius ?? 14)} onChange={(e) => upd({ miniCartRadius: Number(e.target.value) })} className="w-full accent-[#5F9C3F]" />
                </div>
              </div>

              <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Buttons</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">View Cart Label</label>
                  <input value={ctr.miniCartViewLabel ?? 'View Cart'} onChange={(e) => upd({ miniCartViewLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Checkout Label</label>
                  <input value={ctr.miniCartCheckoutLabel ?? 'Checkout'} onChange={(e) => upd({ miniCartCheckoutLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <ColorField label="View Cart Bg" value={ctr.miniCartViewBgColor} fallback="#FFFFFF" onChange={(v) => upd({ miniCartViewBgColor: v })} />
                <ColorField label="View Cart Text" value={ctr.miniCartViewTextColor} fallback="#1F3314" onChange={(v) => upd({ miniCartViewTextColor: v })} />
                <ColorField label="View Cart Border" value={ctr.miniCartViewBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ miniCartViewBorderColor: v })} />
                <ColorField label="Checkout Bg" value={ctr.miniCartCheckoutBgColor} fallback="#5F9C3F" onChange={(v) => upd({ miniCartCheckoutBgColor: v })} />
                <ColorField label="Checkout Text" value={ctr.miniCartCheckoutTextColor} fallback="#FFFFFF" onChange={(v) => upd({ miniCartCheckoutTextColor: v })} />
              </div>
            </SectionCard>
          )}

          {/* 5. Sub-Header & Menu Assignment */}
          <SectionCard title="Sub-Header & Menu">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Sub-Header Bar</span>
              <input type="checkbox" checked={ctr.showCategoryStrip !== false} onChange={(e) => upd({ showCategoryStrip: e.target.checked })} />
            </label>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[10.5px] font-semibold text-slate-600">Assigned Menu Source</label>
                <a
                  href="/admin/menus"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5F9C3F] hover:underline"
                >
                  <span>Edit Menus</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
              <StyledSelect
                value={ctr.subHeaderMenuSource || 'categories'}
                onChange={(val) => upd({ subHeaderMenuSource: val })}
                options={[
                  { value: 'categories', label: 'Auto: Product Categories (Sub-categories)' },
                  ...fallbackMenuGroupOptions,
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Bar Bg Color" value={ctr.subHeaderBgColor} fallback="#EFF5E8" onChange={(v) => upd({ subHeaderBgColor: v })} />
              <ColorField label="Text Color" value={ctr.subHeaderTextColor} fallback="#4E6542" onChange={(v) => upd({ subHeaderTextColor: v })} />
              <ColorField label="Hover / Active" value={ctr.subHeaderHoverColor} fallback="#5F9C3F" onChange={(v) => upd({ subHeaderHoverColor: v })} />
              <ColorField label="Border Color" value={ctr.subHeaderBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ subHeaderBorderColor: v })} />
            </div>
          </SectionCard>

          {/* 6. Sub-Menu Dropdown Styling */}
          <SectionCard title="Sub-Menu Dropdown Design">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Dropdown Bg" value={ctr.submenuBgColor} fallback="#FFFFFF" onChange={(v) => upd({ submenuBgColor: v })} />
              <ColorField label="Item Text" value={ctr.submenuTextColor} fallback="#1F3314" onChange={(v) => upd({ submenuTextColor: v })} />
              <ColorField label="Hover Bg" value={ctr.submenuHoverBgColor} fallback="#EFF5E8" onChange={(v) => upd({ submenuHoverBgColor: v })} />
              <ColorField label="Hover Text" value={ctr.submenuHoverTextColor} fallback="#5F9C3F" onChange={(v) => upd({ submenuHoverTextColor: v })} />
              <ColorField label="Border Color" value={ctr.submenuBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ submenuBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Radius ({Number(ctr.submenuRadius ?? 14)}px)</label>
                <input type="range" min={0} max={24} step={2} value={Number(ctr.submenuRadius ?? 14)} onChange={(e) => upd({ submenuRadius: Number(e.target.value) })} className="mt-1.5 w-full accent-[#5F9C3F]" />
              </div>
            </div>
          </SectionCard>

          {/* 7. Sub-Header CTA Button */}
          <SectionCard title="Sub-Header CTA Button">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show CTA Button</span>
              <input type="checkbox" checked={ctr.showHeaderCta !== false} onChange={(e) => upd({ showHeaderCta: e.target.checked })} />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Label</label>
                <input value={ctr.headerCtaLabel ?? ''} onChange={(e) => upd({ headerCtaLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Link URL</label>
                <input value={ctr.headerCtaUrl || ''} onChange={(e) => upd({ headerCtaUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Background" value={ctr.headerCtaBgColor} fallback="#F5BD1E" onChange={(v) => upd({ headerCtaBgColor: v })} />
              <ColorField label="Text Color" value={ctr.headerCtaTextColor} fallback="#1F3314" onChange={(v) => upd({ headerCtaTextColor: v })} />
              <ColorField label="Border Color" value={ctr.headerCtaBorderColor} fallback="#F5BD1E" onChange={(v) => upd({ headerCtaBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border Width ({Number(ctr.headerCtaBorderWidth ?? 0)}px)</label>
                <input type="range" min={0} max={4} step={1} value={Number(ctr.headerCtaBorderWidth ?? 0)} onChange={(e) => upd({ headerCtaBorderWidth: Number(e.target.value) })} className="mt-1.5 w-full accent-[#5F9C3F]" />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Border Radius ({Number(ctr.headerCtaRadius ?? 999) >= 99 ? 'Pill' : `${Number(ctr.headerCtaRadius)}px`})
                </label>
                <input type="range" min={0} max={100} step={2} value={Math.min(100, Number(ctr.headerCtaRadius ?? 999))} onChange={(e) => upd({ headerCtaRadius: Number(e.target.value) >= 99 ? 999 : Number(e.target.value) })} className="w-full accent-[#5F9C3F]" />
              </div>
            </div>
          </SectionCard>

          {/* 8. Hamburger & Mobile Menu */}
          <SectionCard title="Hamburger & Mobile Menu">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Drawer Style</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'slide', label: 'Slide Drawer' },
                  { id: 'dropdown', label: 'Dropdown' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ mobileMenuStyle: opt.id })}
                    className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                      (ctr.mobileMenuStyle || 'slide') === opt.id
                        ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Mobile Menu Source</label>
              <StyledSelect
                value={ctr.mobileMenuSource || 'same'}
                onChange={(val) => upd({ mobileMenuSource: val })}
                options={[
                  { value: 'same', label: 'Same as Sub-Header Menu' },
                  { value: 'categories', label: 'Auto: Product Categories' },
                  ...fallbackMenuGroupOptions,
                ]}
              />
            </div>

            <div className="grid gap-1.5">
              {[
                ['mobileMenuShowSearch', 'Show Search in Mobile Menu'],
                ['mobileMenuShowCta', 'Show CTA Button in Mobile Menu'],
                ['mobileMenuShowAccount', 'Show Account / Sign In Link'],
              ].map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                  <span>{label}</span>
                  <input type="checkbox" checked={ctr[key] !== false} onChange={(e) => upd({ [key]: e.target.checked })} />
                </label>
              ))}
            </div>

            <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Hamburger Button</p>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Button Bg" value={ctr.hamburgerBgColor} fallback="#FFFFFF" onChange={(v) => upd({ hamburgerBgColor: v })} />
              <ColorField label="Icon Color" value={ctr.hamburgerIconColor} fallback="#1F3314" onChange={(v) => upd({ hamburgerIconColor: v })} />
              <ColorField label="Border Color" value={ctr.hamburgerBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ hamburgerBorderColor: v })} />
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Border ({Number(ctr.hamburgerBorderWidth ?? 1)}px)</label>
                <input type="range" min={0} max={4} step={1} value={Number(ctr.hamburgerBorderWidth ?? 1)} onChange={(e) => upd({ hamburgerBorderWidth: Number(e.target.value) })} className="mt-1.5 w-full accent-[#5F9C3F]" />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Button Radius ({Number(ctr.hamburgerRadius ?? 12)}px)</label>
                <input type="range" min={0} max={24} step={2} value={Number(ctr.hamburgerRadius ?? 12)} onChange={(e) => upd({ hamburgerRadius: Number(e.target.value) })} className="w-full accent-[#5F9C3F]" />
              </div>
            </div>

            <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Drawer Colors</p>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Drawer Bg" value={ctr.mobileMenuBgColor} fallback="#FFFFFF" onChange={(v) => upd({ mobileMenuBgColor: v })} />
              <ColorField label="Menu Text" value={ctr.mobileMenuTextColor} fallback="#1F3314" onChange={(v) => upd({ mobileMenuTextColor: v })} />
              <ColorField label="Sub-Menu Text" value={ctr.mobileMenuSubTextColor} fallback="#4E6542" onChange={(v) => upd({ mobileMenuSubTextColor: v })} />
              <ColorField label="Accent / Link" value={ctr.mobileMenuHoverColor} fallback="#5F9C3F" onChange={(v) => upd({ mobileMenuHoverColor: v })} />
              <ColorField label="Border / Divider" value={ctr.mobileMenuBorderColor} fallback="#D6E4C9" onChange={(v) => upd({ mobileMenuBorderColor: v })} />
            </div>
          </SectionCard>
        </div>
      )}

      {/* FOOTER — FLEXIBLE COLUMN BUILDER */}
      {tab === 'footer' && (() => {
        const footerColumns =
          Array.isArray(ctr.footerColumns) && ctr.footerColumns.length > 0
            ? ctr.footerColumns
            : DEFAULTS.footerColumns;
        const socialLinks = ctr.footerSocialLinks || {};
        const paymentBadges = Array.isArray(ctr.footerPaymentBadges)
          ? ctr.footerPaymentBadges
          : ['COD', 'bKash', 'Nagad', 'Visa', 'Mastercard'];
        const customPaymentImages = Array.isArray(ctr.footerCustomPaymentImages)
          ? ctr.footerCustomPaymentImages
          : [];

        const handleFooterLogoUpload = async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          setUploadingLogo(true);
          try {
            const uploaded = await adminApi.uploadImages([files[0]]);
            if (uploaded?.[0]?.url) {
              upd({ footerLogoUrl: uploaded[0].url, showFooterLogo: true });
              toast.success('Footer logo uploaded');
            }
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Logo upload failed');
          } finally {
            setUploadingLogo(false);
            e.target.value = '';
          }
        };

        const handlePaymentImageUpload = async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          setUploadingPayment(true);
          try {
            const uploaded = await adminApi.uploadImages([files[0]]);
            if (uploaded?.[0]?.url) {
              upd({
                footerCustomPaymentImages: [
                  ...customPaymentImages,
                  { id: `pm-${Date.now()}`, name: files[0].name.replace(/\.[^.]+$/, ''), imageUrl: uploaded[0].url },
                ],
              });
              toast.success('Payment logo added');
            }
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Upload failed');
          } finally {
            setUploadingPayment(false);
            e.target.value = '';
          }
        };

        const updateCol = (idx, patch) => {
          const next = footerColumns.map((c, i) => (i === idx ? { ...c, ...patch } : c));
          upd({ footerColumns: next });
        };
        const moveCol = (idx, dir) => {
          const target = idx + dir;
          if (target < 0 || target >= footerColumns.length) return;
          const next = [...footerColumns];
          [next[idx], next[target]] = [next[target], next[idx]];
          upd({ footerColumns: next });
        };
        const removeCol = (idx) => {
          if (footerColumns.length <= 1) return;
          upd({ footerColumns: footerColumns.filter((_, i) => i !== idx) });
        };
        const addCol = () => {
          if (footerColumns.length >= 5) {
            toast.error('Maximum 5 footer columns allowed');
            return;
          }
          upd({
            footerColumns: [
              ...footerColumns,
              {
                id: `col-${Date.now()}`,
                type: 'text',
                title: 'Info',
                content: 'Add your business info, hours, or policy notes here.',
              },
            ],
          });
        };

        const togglePaymentBadge = (badge) => {
          const exists = paymentBadges.includes(badge);
          const next = exists
            ? paymentBadges.filter((b) => b !== badge)
            : [...paymentBadges, badge];
          upd({ footerPaymentBadges: next });
        };

        return (
          <div className="space-y-3.5">
            {/* Colors */}
            <SectionCard title="Footer Colors">
              <div className="grid grid-cols-2 gap-2">
                <ColorField label="Bg Start" value={ctr.footerBgStart} fallback="#5F9C3F" onChange={(v) => upd({ footerBgStart: v })} />
                <ColorField label="Bg End" value={ctr.footerBgEnd} fallback="#45782B" onChange={(v) => upd({ footerBgEnd: v })} />
                <ColorField label="Heading Color" value={ctr.footerHeadingColor} fallback="#FFE134" onChange={(v) => upd({ footerHeadingColor: v })} />
                <ColorField label="Link / Text" value={ctr.footerTextColor} fallback="#FFFFFF" onChange={(v) => upd({ footerTextColor: v })} />
                <ColorField label="Link Hover" value={ctr.footerLinkHoverColor} fallback="#FFE134" onChange={(v) => upd({ footerLinkHoverColor: v })} />
                <ColorField label="Muted Text" value={ctr.footerMutedColor} fallback="#E5F0DC" onChange={(v) => upd({ footerMutedColor: v })} />
                <ColorField label="Border / Line" value={ctr.footerBorderColor} fallback="#7EB363" onChange={(v) => upd({ footerBorderColor: v })} />
              </div>
            </SectionCard>

            {/* Flexible Columns Builder */}
            <SectionCard title={`Footer Columns (${footerColumns.length}/5)`}>
              <div className="space-y-2.5">
                {footerColumns.map((col, idx) => (
                  <div key={col.id || idx} className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                        Col {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveCol(idx, -1)}
                          disabled={idx === 0}
                          className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCol(idx, 1)}
                          disabled={idx === footerColumns.length - 1}
                          className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCol(idx)}
                          disabled={footerColumns.length <= 1}
                          className="rounded border border-rose-200 p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                          title="Remove column"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">Block Type</label>
                        <StyledSelect
                          value={col.type || 'menu'}
                          onChange={(nextType) => {
                            const patch = { type: nextType };
                            if (nextType === 'trust' && !Array.isArray(col.items)) {
                              patch.items = [{ id: `t-${Date.now()}`, icon: 'truck', text: 'Fast delivery nationwide' }];
                            }
                            if (nextType === 'menu' && !col.menuSource) {
                              patch.menuSource = 'FOOTER_QUICK';
                            }
                            if (nextType === 'map' && !col.mapHeight) {
                              patch.mapHeight = 160;
                              patch.mapRadius = 12;
                            }
                            updateCol(idx, patch);
                          }}
                          options={[
                            { value: 'brand', label: 'Brand' },
                            { value: 'menu', label: 'Menu' },
                            { value: 'trust', label: 'Icon List' },
                            { value: 'text', label: 'Text' },
                            { value: 'social', label: 'Social' },
                            { value: 'map', label: 'Map Embed' },
                          ]}
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">Column Heading</label>
                        <input
                          value={col.title || ''}
                          onChange={(e) => updateCol(idx, { title: e.target.value })}
                          placeholder="Optional"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                        />
                      </div>
                    </div>

                    {col.type === 'brand' && (
                      <div className="space-y-2 border-t border-slate-100 pt-2">
                        {/* Custom Footer Logo Upload */}
                        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-600">
                              Custom Footer Logo (optional)
                            </span>
                            {ctr.footerLogoUrl && (
                              <button
                                type="button"
                                onClick={() => upd({ footerLogoUrl: '' })}
                                className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-rose-600 hover:underline"
                              >
                                <X className="h-2.5 w-2.5" /> Clear
                              </button>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              value={ctr.footerLogoUrl || ''}
                              onChange={(e) => upd({ footerLogoUrl: e.target.value })}
                              placeholder="Uses main site logo if empty"
                              className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px]"
                            />
                            <button
                              type="button"
                              onClick={() => setMediaTarget('footerLogo')}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                              title="Pick from Media Gallery"
                            >
                              <Images className="h-3 w-3" />
                              <span>Gallery</span>
                            </button>
                            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold text-white hover:bg-slate-800">
                              {uploadingLogo ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Upload className="h-3 w-3" />
                              )}
                              <span>Upload</span>
                              <input type="file" accept="image/*" onChange={handleFooterLogoUpload} className="hidden" />
                            </label>
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                              Logo Max Height ({Number(ctr.footerLogoMaxHeight) || 40}px)
                            </label>
                            <input
                              type="range"
                              min={24}
                              max={80}
                              step={2}
                              value={Number(ctr.footerLogoMaxHeight) || 40}
                              onChange={(e) => upd({ footerLogoMaxHeight: Number(e.target.value) })}
                              className="w-full accent-[#5F9C3F]"
                            />
                          </div>
                          <p className="text-[9.5px] text-slate-500">
                            When a logo is present, only the logo shows (no site name beside it).
                          </p>
                        </div>

                        <textarea
                          rows={2}
                          value={ctr.footerDescription ?? ''}
                          onChange={(e) => upd({ footerDescription: e.target.value })}
                          placeholder="Short store description..."
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px]"
                        />

                        <div>
                          <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                            Hotline Number (leave empty to use Header hotline)
                          </label>
                          <input
                            value={ctr.footerHotlineText ?? ''}
                            onChange={(e) => upd({ footerHotlineText: e.target.value })}
                            placeholder={ctr.hotlineText || '+880 1700-000000'}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            value={ctr.footerEmail || ''}
                            onChange={(e) => upd({ footerEmail: e.target.value })}
                            placeholder="support@store.com"
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px]"
                          />
                          <input
                            value={ctr.footerAddress || ''}
                            onChange={(e) => upd({ footerAddress: e.target.value })}
                            placeholder="Dhaka, Bangladesh"
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px]"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            ['showLogo', 'Logo'],
                            ['showHotline', 'Hotline'],
                            ['showSocial', 'Social Icons'],
                          ].map(([k, lbl]) => (
                            <label key={k} className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold">
                              <input
                                type="checkbox"
                                checked={col[k] !== false}
                                onChange={(e) => {
                                  updateCol(idx, { [k]: e.target.checked });
                                  if (k === 'showLogo') upd({ showFooterLogo: e.target.checked });
                                }}
                              />
                              <span>{lbl}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {col.type === 'menu' && (
                      <div className="border-t border-slate-100 pt-2">
                        <div className="mb-1 flex items-center justify-between">
                          <label className="text-[10px] font-semibold text-slate-500">Menu Source</label>
                          <a
                            href="/admin/menus"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5F9C3F] hover:underline"
                          >
                            <span>Edit Menus</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                        <StyledSelect
                          value={col.menuSource || 'FOOTER_QUICK'}
                          onChange={(val) => updateCol(idx, { menuSource: val })}
                          options={[
                            ...fallbackMenuGroupOptions,
                            { value: 'categories', label: 'Auto: Product Categories' },
                            { value: 'account', label: 'Built-in: Account Links' },
                          ]}
                        />
                      </div>
                    )}

                    {col.type === 'trust' && (
                      <div className="space-y-1.5 border-t border-slate-100 pt-2">
                        <p className="text-[9.5px] text-slate-400">
                          Drag handle to reorder · Click link icon to add URL
                        </p>
                        {(Array.isArray(col.items) ? col.items : []).map((it, itIdx) => {
                          const rowKey = `${col.id || idx}-${it.id || itIdx}`;
                          const isDragging = dragState.colIdx === idx && dragState.itemIdx === itIdx;
                          const hasUrl = Boolean(String(it.url || '').trim());
                          const linkOpen = openLinkKey === rowKey;
                          return (
                            <div
                              key={it.id || itIdx}
                              draggable
                              onDragStart={(e) => {
                                setDragState({ colIdx: idx, itemIdx: itIdx });
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'move';
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                if (dragState.colIdx !== idx || dragState.itemIdx === null || dragState.itemIdx === itIdx) {
                                  setDragState({ colIdx: null, itemIdx: null });
                                  return;
                                }
                                const nextItems = [...(col.items || [])];
                                const [moved] = nextItems.splice(dragState.itemIdx, 1);
                                nextItems.splice(itIdx, 0, moved);
                                updateCol(idx, { items: nextItems });
                                setDragState({ colIdx: null, itemIdx: null });
                              }}
                              onDragEnd={() => setDragState({ colIdx: null, itemIdx: null })}
                              className={`space-y-1.5 rounded-lg border p-1.5 transition ${
                                isDragging
                                  ? 'border-[#5F9C3F] bg-[#EFF5E8]/60 opacity-70'
                                  : 'border-slate-200 bg-slate-50/70'
                              }`}
                            >
                              <div className="flex items-center gap-1">
                                <span
                                  className="cursor-grab text-slate-400 hover:text-slate-600 active:cursor-grabbing"
                                  title="Drag to reorder"
                                >
                                  <GripVertical className="h-3.5 w-3.5" />
                                </span>
                                <IconPickerButton
                                  compact
                                  value={it.icon || 'shield'}
                                  onChange={(val) => {
                                    const nextItems = col.items.map((x, j) =>
                                      j === itIdx ? { ...x, icon: val } : x
                                    );
                                    updateCol(idx, { items: nextItems });
                                  }}
                                  title="Choose Icon"
                                />
                                <input
                                  value={it.text || ''}
                                  onChange={(e) => {
                                    const nextItems = col.items.map((x, j) =>
                                      j === itIdx ? { ...x, text: e.target.value } : x
                                    );
                                    updateCol(idx, { items: nextItems });
                                  }}
                                  placeholder="Label text..."
                                  className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"
                                />
                                <button
                                  type="button"
                                  onClick={() => setOpenLinkKey(linkOpen ? null : rowKey)}
                                  title={hasUrl ? `Link: ${it.url}` : 'Add link URL'}
                                  className={`rounded p-1 transition ${
                                    hasUrl || linkOpen
                                      ? 'bg-[#EFF5E8] text-[#5F9C3F]'
                                      : 'text-slate-400 hover:bg-slate-200/70 hover:text-slate-700'
                                  }`}
                                >
                                  <Link2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateCol(idx, { items: col.items.filter((_, j) => j !== itIdx) })}
                                  className="rounded p-1 text-rose-500 hover:bg-rose-50"
                                  title="Remove item"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>

                              {linkOpen && (
                                <div className="flex items-center gap-1.5 pl-5">
                                  <input
                                    value={it.url || ''}
                                    onChange={(e) => {
                                      const nextItems = col.items.map((x, j) =>
                                        j === itIdx ? { ...x, url: e.target.value } : x
                                      );
                                      updateCol(idx, { items: nextItems });
                                    }}
                                    placeholder="/page or https://..."
                                    className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[10.5px]"
                                  />
                                  {hasUrl && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextItems = col.items.map((x, j) =>
                                          j === itIdx ? { ...x, url: '' } : x
                                        );
                                        updateCol(idx, { items: nextItems });
                                      }}
                                      className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-rose-600"
                                      title="Clear link"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() =>
                            updateCol(idx, {
                              items: [
                                ...(Array.isArray(col.items) ? col.items : []),
                                { id: `t-${Date.now()}`, icon: 'shield', text: '100% Authentic Guarantee', url: '' },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                        >
                          <Plus className="h-3 w-3" /> Add Item
                        </button>
                      </div>
                    )}

                    {(col.type === 'text' || col.type === 'social') && (
                      <div className="border-t border-slate-100 pt-2">
                        <textarea
                          rows={2}
                          value={col.content || ''}
                          onChange={(e) => updateCol(idx, { content: e.target.value })}
                          placeholder={col.type === 'social' ? 'Optional short note above social icons...' : 'Trade license, office hours, return policy...'}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px]"
                        />
                      </div>
                    )}

                    {col.type === 'map' && (
                      <div className="space-y-2 border-t border-slate-100 pt-2">
                        <div>
                          <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                            Google Maps Embed URL or &lt;iframe&gt; Code
                          </label>
                          <textarea
                            rows={2}
                            value={col.mapEmbed || ''}
                            onChange={(e) => updateCol(idx, { mapEmbed: e.target.value })}
                            placeholder="https://www.google.com/maps/embed?..."
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-[10.5px]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                              Height ({Number(col.mapHeight) || 160}px)
                            </label>
                            <input
                              type="range"
                              min={120}
                              max={340}
                              step={10}
                              value={Number(col.mapHeight) || 160}
                              onChange={(e) => updateCol(idx, { mapHeight: Number(e.target.value) })}
                              className="w-full accent-[#5F9C3F]"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                              Radius ({Number(col.mapRadius ?? 12)}px)
                            </label>
                            <input
                              type="range"
                              min={0}
                              max={24}
                              step={2}
                              value={Number(col.mapRadius ?? 12)}
                              onChange={(e) => updateCol(idx, { mapRadius: Number(e.target.value) })}
                              className="w-full accent-[#5F9C3F]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addCol}
                disabled={footerColumns.length >= 5}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#5F9C3F] bg-white py-2 text-xs font-bold text-[#5F9C3F] transition hover:bg-[#EFF5E8] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" /> Add Footer Column
              </button>
            </SectionCard>

            {/* Social Media Links */}
            <SectionCard title="Social Media Links">
              <div className="grid gap-1.5">
                {[
                  ['facebook', 'Facebook URL'],
                  ['instagram', 'Instagram URL'],
                  ['whatsapp', 'WhatsApp Number or URL'],
                  ['youtube', 'YouTube URL'],
                  ['tiktok', 'TikTok URL'],
                ].map(([key, label]) => (
                  <input
                    key={key}
                    value={socialLinks[key] || ''}
                    onChange={(e) =>
                      upd({ footerSocialLinks: { ...socialLinks, [key]: e.target.value } })
                    }
                    placeholder={label}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                  />
                ))}
              </div>
            </SectionCard>

            {/* Bottom Copyright Bar & Payment Badges */}
            <SectionCard title="Bottom Bar & Payment Badges">
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                <span>Show Bottom Copyright Bar</span>
                <input type="checkbox" checked={ctr.footerShowBottomBar !== false} onChange={(e) => upd({ footerShowBottomBar: e.target.checked })} />
              </label>

              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Copyright Text ({'{year}'}, {'{storeName}'})</label>
                <input
                  value={ctr.footerCopyrightText ?? '© {year} {storeName}. All rights reserved.'}
                  onChange={(e) => upd({ footerCopyrightText: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Tagline</label>
                <input
                  value={ctr.footerTagline ?? ''}
                  onChange={(e) => upd({ footerTagline: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Bottom Bar Alignment</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: 'between', label: 'Split' },
                    { id: 'left', label: 'Left' },
                    { id: 'center', label: 'Center' },
                    { id: 'right', label: 'Right' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => upd({ footerBottomAlign: opt.id })}
                      className={`rounded-lg border py-1.5 text-[10.5px] font-bold transition ${
                        (ctr.footerBottomAlign || 'between') === opt.id
                          ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <ColorField label="Bottom Bg" value={ctr.footerBottomBgColor === 'transparent' ? '#45782B' : ctr.footerBottomBgColor} fallback="#45782B" onChange={(v) => upd({ footerBottomBgColor: v })} />
                <ColorField label="Bottom Text" value={ctr.footerBottomTextColor} fallback="#E5F0DC" onChange={(v) => upd({ footerBottomTextColor: v })} />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                <span>Show Payment Logos</span>
                <input type="checkbox" checked={ctr.footerShowPaymentBadges !== false} onChange={(e) => upd({ footerShowPaymentBadges: e.target.checked })} />
              </label>

              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Payment Logo Height ({Number(ctr.footerPaymentLogoHeight) || 24}px · max 40px)
                </label>
                <input
                  type="range"
                  min={18}
                  max={40}
                  step={2}
                  value={Number(ctr.footerPaymentLogoHeight) || 24}
                  onChange={(e) => upd({ footerPaymentLogoHeight: Number(e.target.value) })}
                  className="w-full accent-[#5F9C3F]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['COD', 'bKash', 'Nagad', 'Rocket', 'Visa', 'Mastercard'].map((badge) => {
                  const active = paymentBadges.includes(badge);
                  return (
                    <button
                      key={badge}
                      type="button"
                      onClick={() => togglePaymentBadge(badge)}
                      className={`rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                        active
                          ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314]'
                          : 'border-slate-200 bg-white text-slate-400'
                      }`}
                    >
                      {badge}
                    </button>
                  );
                })}
              </div>

              {/* Custom Payment Method Images */}
              <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] font-bold text-slate-700">Custom Payment Logos</p>
                    <p className="text-[9.5px] text-slate-500">Recommended max height: 24–28px (PNG/WebP/SVG)</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMediaTarget('paymentLogo')}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                      title="Choose from Media Gallery"
                    >
                      <Images className="h-3 w-3" />
                      <span>Gallery</span>
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-slate-800">
                      {uploadingPayment ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                      <span>Add</span>
                      <input type="file" accept="image/*" onChange={handlePaymentImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                {customPaymentImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {customPaymentImages.map((pm, idx) => (
                      <div key={pm.id || idx} className="group relative flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1">
                        <img src={pm.imageUrl} alt={pm.name || 'Payment'} className="h-6 w-auto max-w-[60px] object-contain" />
                        <button
                          type="button"
                          onClick={() =>
                            upd({
                              footerCustomPaymentImages: customPaymentImages.filter((_, j) => j !== idx),
                            })
                          }
                          className="rounded p-0.5 text-rose-500 hover:bg-rose-100"
                          title="Remove"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
        );
      })()}

      {/* ARCHIVE — FULL VERSATILE CUSTOMIZATION */}
      {tab === 'archive' && (
        <div className="space-y-3.5">
          {/* 1. Archive Banner */}
          <SectionCard title="Archive Banner">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Banner Header</span>
              <input type="checkbox" checked={ctr.archiveShowBanner !== false} onChange={(e) => upd({ archiveShowBanner: e.target.checked })} />
            </label>

            {ctr.archiveShowBanner !== false && (
              <>
                <div>
                  <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Banner Style</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'gradient', label: 'Gradient' },
                      { id: 'image', label: 'Full Image' },
                      { id: 'minimal', label: 'Minimal' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => upd({ archiveBannerStyle: opt.id })}
                        className={`rounded-lg border px-2 py-2 text-[10.5px] font-bold transition ${
                          (ctr.archiveBannerStyle || 'gradient') === opt.id
                            ? 'border-[#5F9C3F] bg-[#5F9C3F] text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow Badge</label>
                    <input value={ctr.archiveEyebrow ?? ''} placeholder="Auto theme label" onChange={(e) => upd({ archiveEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Archive Heading</label>
                    <input value={ctr.archiveTitle ?? ''} onChange={(e) => upd({ archiveTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Archive Subtitle</label>
                  <input value={ctr.archiveSubtitle ?? ''} onChange={(e) => upd({ archiveSubtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                  <span>Show Item Count Before Subtitle</span>
                  <input type="checkbox" checked={ctr.archiveShowItemCount !== false} onChange={(e) => upd({ archiveShowItemCount: e.target.checked })} />
                </label>

                {ctr.archiveShowItemCount !== false && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Count Label (1)</label>
                      <input value={ctr.archiveItemSingular ?? ''} placeholder="item" onChange={(e) => upd({ archiveItemSingular: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Count Label (Many)</label>
                      <input value={ctr.archiveItemPlural ?? ''} placeholder="items" onChange={(e) => upd({ archiveItemPlural: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                    </div>
                  </div>
                )}

                {(ctr.archiveBannerStyle === 'image' || ctr.archiveBannerStyle === 'gradient' || !ctr.archiveBannerStyle) && (
                  <div className="space-y-1.5">
                    <label className="block text-[10.5px] font-semibold text-slate-600">Default Banner Image (Optional)</label>
                    <div className="flex gap-1.5">
                      <input value={ctr.archiveBannerImage ?? ''} placeholder="https://... or gallery" onChange={(e) => upd({ archiveBannerImage: e.target.value })} className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                      <button type="button" onClick={() => setMediaTarget('archiveBannerImg')} className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">
                        <Images className="h-3.5 w-3.5" />
                      </button>
                      {ctr.archiveBannerImage && (
                        <button type="button" onClick={() => upd({ archiveBannerImage: '' })} className="inline-flex shrink-0 items-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-rose-600 hover:bg-rose-100">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {ctr.archiveBannerStyle === 'image' && (
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
                      <span>Overlay Opacity</span>
                      <span>{ctr.archiveBannerOverlayOpacity ?? 72}%</span>
                    </div>
                    <input type="range" min={0} max={100} value={ctr.archiveBannerOverlayOpacity ?? 72} onChange={(e) => upd({ archiveBannerOverlayOpacity: Number(e.target.value) })} className="w-full accent-[#5F9C3F]" />
                  </div>
                )}

                {(ctr.archiveBannerStyle === 'gradient' || !ctr.archiveBannerStyle) && (
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                    <span>Show Category Thumbnail</span>
                    <input type="checkbox" checked={ctr.archiveShowThumb !== false} onChange={(e) => upd({ archiveShowThumb: e.target.checked })} />
                  </label>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <ColorField label="Eyebrow Bg" value={ctr.archiveEyebrowBgColor} fallback={ctr.sunColor || '#FFE134'} onChange={(v) => upd({ archiveEyebrowBgColor: v })} />
                  <ColorField label="Eyebrow Text" value={ctr.archiveEyebrowTextColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ archiveEyebrowTextColor: v })} />
                  {ctr.archiveBannerStyle !== 'minimal' && (
                    <>
                      <ColorField label="Bg Start" value={ctr.archiveBannerBgStart} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ archiveBannerBgStart: v })} />
                      <ColorField label="Bg End" value={ctr.archiveBannerBgEnd} fallback={ctr.secondaryColor || '#7BB662'} onChange={(v) => upd({ archiveBannerBgEnd: v })} />
                      <ColorField label="Text Color" value={ctr.archiveBannerTextColor} fallback="#FFFFFF" onChange={(v) => upd({ archiveBannerTextColor: v })} />
                      <div>
                        <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Corner Radius (px)</label>
                        <input type="number" min={0} max={48} value={ctr.archiveBannerRadius ?? 28} onChange={(e) => upd({ archiveBannerRadius: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </SectionCard>

          {/* 2. Category Chips Strip */}
          <SectionCard title="Category Chips Strip">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Category Chips</span>
              <input type="checkbox" checked={ctr.archiveShowCategoryChips !== false} onChange={(e) => upd({ archiveShowCategoryChips: e.target.checked })} />
            </label>
            {ctr.archiveShowCategoryChips !== false && (
              <>
                <div>
                  <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Chips Design (Single Row)</label>
                  <StyledSelect
                    value={ctr.archiveChipStyle || 'pill'}
                    onChange={(v) => upd({ archiveChipStyle: v })}
                    options={[
                      { value: 'pill', label: 'Classic Pill' },
                      { value: 'card', label: 'Thumbnail Card' },
                      { value: 'soft', label: 'Soft Filled' },
                      { value: 'underline', label: 'Editorial Underline' },
                      { value: 'avatar', label: 'Circle Avatar' },
                    ]}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">&ldquo;All&rdquo; Chip Label</label>
                    <input value={ctr.archiveAllChipLabel ?? ''} onChange={(e) => upd({ archiveAllChipLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Chip Radius (px)</label>
                    <input type="number" min={0} max={999} value={ctr.archiveChipRadius ?? 999} onChange={(e) => upd({ archiveChipRadius: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                  </div>
                </div>
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                  <span>Sticky on Scroll</span>
                  <input type="checkbox" checked={Boolean(ctr.archiveChipsSticky)} onChange={(e) => upd({ archiveChipsSticky: e.target.checked })} />
                </label>
                {ctr.archiveChipsSticky && (
                  <div className="grid grid-cols-2 gap-2">
                    <ColorField label="Sticky Bar Bg" value={ctr.archiveChipsStickyBg} fallback={ctr.bgColor || '#F7FBF3'} onChange={(v) => upd({ archiveChipsStickyBg: v })} />
                    <div>
                      <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Bottom Radius (px)</label>
                      <input
                        type="number"
                        min={0}
                        max={48}
                        value={ctr.archiveChipsStickyBottomRadius ?? 16}
                        onChange={(e) => upd({ archiveChipsStickyBottomRadius: Math.max(0, Math.min(48, Number(e.target.value) || 0)) })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                )}
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                  <span>Auto Show Subcategories on Select</span>
                  <input type="checkbox" checked={ctr.archiveChipAutoSubcategories !== false} onChange={(e) => upd({ archiveChipAutoSubcategories: e.target.checked })} />
                </label>
                {ctr.archiveChipAutoSubcategories !== false && (
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                    <span>Show Back Button in Sub-Levels</span>
                    <input type="checkbox" checked={ctr.archiveChipShowBackButton !== false} onChange={(e) => upd({ archiveChipShowBackButton: e.target.checked })} />
                  </label>
                )}
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                  <span>Show Slide Arrows (Desktop)</span>
                  <input type="checkbox" checked={ctr.archiveChipShowArrows !== false} onChange={(e) => upd({ archiveChipShowArrows: e.target.checked })} />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
                  <span>Show Mini Category Images</span>
                  <input type="checkbox" checked={ctr.archiveChipShowImages !== false} onChange={(e) => upd({ archiveChipShowImages: e.target.checked })} />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <ColorField label="Chip Bg" value={ctr.archiveChipBg} fallback="#FFFFFF" onChange={(v) => upd({ archiveChipBg: v })} />
                  <ColorField label="Chip Text" value={ctr.archiveChipText} fallback={ctr.mutedColor || '#4E6542'} onChange={(v) => upd({ archiveChipText: v })} />
                  <ColorField label="Chip Border" value={ctr.archiveChipBorder} fallback={ctr.lineColor || '#D6E4C9'} onChange={(v) => upd({ archiveChipBorder: v })} />
                  <ColorField label="Active Chip Bg" value={ctr.archiveChipActiveBg} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ archiveChipActiveBg: v })} />
                  <ColorField label="Active Text" value={ctr.archiveChipActiveText} fallback="#FFFFFF" onChange={(v) => upd({ archiveChipActiveText: v })} />
                </div>
              </>
            )}
          </SectionCard>

          {/* 3. Layout, Sidebar & Grid */}
          <SectionCard title="Layout, Sidebar & Grid">
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Filter Sidebar Position</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'left', label: 'Left' },
                  { id: 'right', label: 'Right' },
                  { id: 'hidden', label: 'Hidden (Full)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ archiveSidebarPosition: opt.id })}
                    className={`rounded-lg border px-2 py-2 text-[10.5px] font-bold transition ${
                      (ctr.archiveSidebarPosition || 'left') === opt.id
                        ? 'border-[#5F9C3F] bg-[#5F9C3F] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Product Card Design</label>
              <StyledSelect
                value={ctr.archiveCardStyle || 'theme-default'}
                onChange={(v) => upd({ archiveCardStyle: v })}
                options={[
                  { value: 'theme-default', label: 'Theme Default (Use Store Setting)' },
                  { value: 'default', label: 'Classic Minimal' },
                  { value: 'action-buttons', label: 'Add To Cart + Quick Order' },
                  { value: 'editorial-overlay', label: 'Boutique Editorial' },
                  { value: 'compact-dual', label: 'Spec + Dual Pill CTA' },
                ]}
              />
            </div>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Desktop Grid Columns</label>
              <div className="flex gap-1.5">
                {[2, 3, 4, 5].map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => upd({ archiveColumns: cols })}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-bold transition ${
                      (Number(ctr.archiveColumns) || 4) === cols
                        ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cols}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Grid Gap (px)</label>
                <input type="number" min={6} max={40} value={ctr.archiveGridGap ?? 20} onChange={(e) => upd({ archiveGridGap: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Items Per Load</label>
                <input type="number" min={4} max={48} value={ctr.archiveProductsPerPage ?? 12} onChange={(e) => upd({ archiveProductsPerPage: Number(e.target.value) || 12 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Sort Dropdown</span>
              <input type="checkbox" checked={ctr.archiveShowSort !== false} onChange={(e) => upd({ archiveShowSort: e.target.checked })} />
            </label>

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Default Sorting &amp; Direction</label>
              <div className="grid grid-cols-[1fr_auto] items-center gap-1.5">
                <StyledSelect
                  value={ctr.archiveDefaultSort || 'newest'}
                  onChange={(v) => {
                    if (v === 'price_asc') upd({ archiveDefaultSort: v, archiveDefaultOrder: 'asc' });
                    else if (v === 'price_desc') upd({ archiveDefaultSort: v, archiveDefaultOrder: 'desc' });
                    else upd({ archiveDefaultSort: v });
                  }}
                  options={[
                    { value: 'newest', label: 'Date / Newest' },
                    { value: 'popular', label: 'Most Popular' },
                    { value: 'price_asc', label: 'Price: Low to High' },
                    { value: 'price_desc', label: 'Price: High to Low' },
                    { value: 'rating', label: 'Top Rated' },
                  ]}
                />
                <button
                  type="button"
                  onClick={() => upd({ archiveDefaultOrder: (ctr.archiveDefaultOrder || 'desc') === 'asc' ? 'desc' : 'asc' })}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                    (ctr.archiveDefaultOrder || 'desc') === 'asc'
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-[#5F9C3F]/40 bg-[#EFF5E8] text-[#45782B]'
                  }`}
                >
                  {(ctr.archiveDefaultOrder || 'desc') === 'asc' ? 'Asc ↑' : 'Desc ↓'}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>In-Stock Products Only by Default</span>
              <input type="checkbox" checked={Boolean(ctr.archiveDefaultInStockOnly)} onChange={(e) => upd({ archiveDefaultInStockOnly: e.target.checked })} />
            </label>
          </SectionCard>

          {/* 4. Card Typography & Empty State */}
          <SectionCard title="Card Text & Empty State">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card Title Size (px)</label>
                <input type="number" min={11} max={22} value={ctr.archiveCardTitleSize ?? 14} onChange={(e) => upd({ archiveCardTitleSize: Number(e.target.value) || 14 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Card Price Size (px)</label>
                <input type="number" min={11} max={24} value={ctr.archiveCardPriceSize ?? 15} onChange={(e) => upd({ archiveCardPriceSize: Number(e.target.value) || 15 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Empty State Title</label>
              <input value={ctr.archiveEmptyTitle ?? ''} onChange={(e) => upd({ archiveEmptyTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Empty State Subtitle</label>
              <input value={ctr.archiveEmptySubtitle ?? ''} onChange={(e) => upd({ archiveEmptySubtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
          </SectionCard>
        </div>
      )}

      {/* PRODUCT */}
      {tab === 'product' && (
        <div className="space-y-3">
          {/* 1. Promo Note & Trust Strip */}
          <SectionCard title="Promo Note & Trust Strip">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Optional Top Promo Note</label>
              <input value={ctr.productBannerNote || ''} onChange={(e) => upd({ productBannerNote: e.target.value })} placeholder="e.g., Free delivery over ৳1,500!" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Promo Bg" value={ctr.productBannerBg} fallback={ctr.tintColor || '#EFF5E8'} onChange={(v) => upd({ productBannerBg: v })} />
              <ColorField label="Promo Text" value={ctr.productBannerTextColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ productBannerTextColor: v })} />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Bottom Trust Strip</span>
              <input type="checkbox" checked={ctr.productShowTrustStrip !== false} onChange={(e) => upd({ productShowTrustStrip: e.target.checked })} />
            </label>
            {ctr.productShowTrustStrip !== false && (
              <>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Delivery Trust Badge</label>
                  <input value={ctr.productDeliveryBadge || ''} onChange={(e) => upd({ productDeliveryBadge: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Purity / Quality Badge</label>
                  <input value={ctr.productPurityBadge || ''} onChange={(e) => upd({ productPurityBadge: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Payment / COD Badge</label>
                  <input value={ctr.productCodBadge || ''} onChange={(e) => upd({ productCodBadge: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                </div>
              </>
            )}
          </SectionCard>

          {/* 2. Layout & Gallery */}
          <SectionCard title="Layout & Gallery">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Page Layout Preset</label>
              <StyledSelect
                value={ctr.productPagePreset || 'standard'}
                onChange={(v) => upd({ productPagePreset: v })}
                options={[
                  { value: 'standard', label: 'Standard Split (6 / 6)' },
                  { value: 'wide-gallery', label: 'Wide Gallery (7 / 5)' },
                  { value: 'sticky-gallery', label: 'Sticky Gallery on Scroll' },
                ]}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[10.5px] font-semibold text-slate-600">Gallery Position (Desktop)</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'left', label: 'Left Side' },
                  { id: 'right', label: 'Right Side' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => upd({ productGalleryPosition: opt.id })}
                    className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                      (ctr.productGalleryPosition || 'left') === opt.id
                        ? 'border-[#5F9C3F] bg-[#5F9C3F] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Image Box Height</label>
                <StyledSelect
                  value={ctr.productGalleryAspect || 'auto'}
                  onChange={(v) => upd({ productGalleryAspect: v })}
                  options={[
                    { value: 'auto', label: 'Auto (Match Image)' },
                    { value: 'fixed', label: 'Fixed (4:5 Box)' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Gallery Radius (px)</label>
                <input type="number" min={0} max={48} value={ctr.productGalleryRadius ?? 28} onChange={(e) => upd({ productGalleryRadius: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Info Panel Style</label>
              <StyledSelect
                value={ctr.productInfoBoxStyle || 'card'}
                onChange={(v) => upd({ productInfoBoxStyle: v })}
                options={[
                  { value: 'card', label: 'Bordered Card' },
                  { value: 'flat', label: 'Clean Flat' },
                ]}
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Breadcrumb</span>
              <input type="checkbox" checked={ctr.productShowBreadcrumb !== false} onChange={(e) => upd({ productShowBreadcrumb: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Image Thumbnails</span>
              <input type="checkbox" checked={ctr.productShowThumbnails !== false} onChange={(e) => upd({ productShowThumbnails: e.target.checked })} />
            </label>
            {ctr.productShowThumbnails !== false && (
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Thumbnail Size</label>
                <StyledSelect
                  value={ctr.productThumbSize || 'md'}
                  onChange={(v) => upd({ productThumbSize: v })}
                  options={[
                    { value: 'sm', label: 'Small' },
                    { value: 'md', label: 'Medium' },
                    { value: 'lg', label: 'Large' },
                  ]}
                />
              </div>
            )}
          </SectionCard>

          {/* 3. Title, Meta & Price Box */}
          <SectionCard title="Title, Meta & Price Box">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Brand / Category Eyebrow</span>
              <input type="checkbox" checked={ctr.productShowEyebrow !== false} onChange={(e) => upd({ productShowEyebrow: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Star Rating &amp; Reviews</span>
              <input type="checkbox" checked={ctr.productShowRating !== false} onChange={(e) => upd({ productShowRating: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Stock Status Badge</span>
              <input type="checkbox" checked={ctr.productShowStockBadge !== false} onChange={(e) => upd({ productShowStockBadge: e.target.checked })} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Title Size (px)</label>
                <input type="number" min={18} max={52} value={ctr.productTitleSize ?? 32} onChange={(e) => upd({ productTitleSize: Number(e.target.value) || 32 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Price Size (px)</label>
                <input type="number" min={18} max={48} value={ctr.productPriceSize ?? 30} onChange={(e) => upd({ productPriceSize: Number(e.target.value) || 30 })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Price Box Radius (px)</label>
                <input type="number" min={0} max={40} value={ctr.productPriceBoxRadius ?? 24} onChange={(e) => upd({ productPriceBoxRadius: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Discount Label Prefix</label>
                <input value={ctr.productSaveBadgePrefix ?? 'Save'} onChange={(e) => upd({ productSaveBadgePrefix: e.target.value })} placeholder="Save" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <ColorField label="Price Box Bg" value={ctr.productPriceBoxBg} fallback="#FFFCE0" onChange={(v) => upd({ productPriceBoxBg: v })} />
              <ColorField label="Price Box Border" value={ctr.productPriceBoxBorder} fallback={ctr.lineColor || '#D6E4C9'} onChange={(v) => upd({ productPriceBoxBorder: v })} />
              <ColorField label="Price Text Color" value={ctr.productPriceColor} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ productPriceColor: v })} />
            </div>
          </SectionCard>

          {/* 4. Inline Perks & CTA Buttons */}
          <SectionCard title="Inline Perks & CTA Buttons">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show 3 Mini Perks Strip</span>
              <input type="checkbox" checked={ctr.productShowInlinePerks !== false} onChange={(e) => upd({ productShowInlinePerks: e.target.checked })} />
            </label>
            {ctr.productShowInlinePerks !== false && (
              <div className="space-y-1.5">
                <input value={ctr.productPerk1 ?? ''} onChange={(e) => upd({ productPerk1: e.target.value })} placeholder="Perk 1 (e.g., Farm-Direct Freshness)" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input value={ctr.productPerk2 ?? ''} onChange={(e) => upd({ productPerk2: e.target.value })} placeholder="Perk 2 (e.g., Zero Chemicals)" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input value={ctr.productPerk3 ?? ''} onChange={(e) => upd({ productPerk3: e.target.value })} placeholder="Perk 3 (e.g., Express Delivery)" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Add to Cart Label</label>
                <input value={ctr.productAddToCartLabel ?? ''} onChange={(e) => upd({ productAddToCartLabel: e.target.value })} placeholder="Add to Basket" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Buy Now Label</label>
                <input value={ctr.productBuyNowLabel ?? ''} onChange={(e) => upd({ productBuyNowLabel: e.target.value })} placeholder="Buy Now" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Button Radius (px)</label>
                <input type="number" min={0} max={999} value={ctr.productButtonRadius ?? 999} onChange={(e) => upd({ productButtonRadius: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Add Btn Bg" value={ctr.productAddBtnBg} fallback={ctr.primaryColor || '#5F9C3F'} onChange={(v) => upd({ productAddBtnBg: v })} />
              <ColorField label="Add Btn Text" value={ctr.productAddBtnText} fallback="#FFFFFF" onChange={(v) => upd({ productAddBtnText: v })} />
              <ColorField label="Buy Btn Bg" value={ctr.productBuyBtnBg} fallback={ctr.accentColor || '#FFE134'} onChange={(v) => upd({ productBuyBtnBg: v })} />
              <ColorField label="Buy Btn Text" value={ctr.productBuyBtnText} fallback={ctr.inkColor || '#1F3314'} onChange={(v) => upd({ productBuyBtnText: v })} />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Buy Now Button</span>
              <input type="checkbox" checked={ctr.productShowBuyNow !== false} onChange={(e) => upd({ productShowBuyNow: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Wishlist Heart Button</span>
              <input type="checkbox" checked={ctr.productShowWishlistBtn !== false} onChange={(e) => upd({ productShowWishlistBtn: e.target.checked })} />
            </label>
          </SectionCard>

          {/* 5. Content Sections */}
          <SectionCard title="Content Sections & Visibility">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Product Description</span>
              <input type="checkbox" checked={ctr.productShowDescription !== false} onChange={(e) => upd({ productShowDescription: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Delivery &amp; Payment Summary</span>
              <input type="checkbox" checked={ctr.productShowDeliverySummary !== false} onChange={(e) => upd({ productShowDeliverySummary: e.target.checked })} />
            </label>
            {ctr.productShowDeliverySummary !== false && (
              <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <p className="text-[10px] leading-snug text-slate-500">
                  Defaults auto-load from <strong>Store Settings → Shipping &amp; Payment</strong>. Type below to override any line.
                </p>
                <input
                  value={ctr.productDeliveryLine || ''}
                  onChange={(e) => upd({ productDeliveryLine: e.target.value })}
                  placeholder="Delivery line (leave blank for auto)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  value={ctr.productReturnLine || ''}
                  onChange={(e) => upd({ productReturnLine: e.target.value })}
                  placeholder="Return policy line (leave blank for auto)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  value={ctr.productPaymentLine || ''}
                  onChange={(e) => upd({ productPaymentLine: e.target.value })}
                  placeholder="Payment line (leave blank for auto)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            )}
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Social Share Bar</span>
              <input type="checkbox" checked={ctr.productShowShareBar !== false} onChange={(e) => upd({ productShowShareBar: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Customer Reviews</span>
              <input type="checkbox" checked={ctr.productShowReviews !== false} onChange={(e) => upd({ productShowReviews: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Mobile Sticky Add Bar</span>
              <input type="checkbox" checked={ctr.productShowStickyMobileBar !== false} onChange={(e) => upd({ productShowStickyMobileBar: e.target.checked })} />
            </label>
          </SectionCard>

          {/* 6. Related & Recently Viewed */}
          <SectionCard title="Related & Recently Viewed">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Related Products</span>
              <input type="checkbox" checked={ctr.productShowRelated !== false} onChange={(e) => upd({ productShowRelated: e.target.checked })} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Recently Viewed</span>
              <input type="checkbox" checked={ctr.productShowRecentlyViewed !== false} onChange={(e) => upd({ productShowRecentlyViewed: e.target.checked })} />
            </label>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Related / Recent Card Design</label>
              <StyledSelect
                value={ctr.productRelatedCardStyle || 'theme-default'}
                onChange={(v) => upd({ productRelatedCardStyle: v })}
                options={[
                  { value: 'theme-default', label: 'Theme Default (Use Store Setting)' },
                  { value: 'default', label: 'Classic Minimal' },
                  { value: 'action-buttons', label: 'Add To Cart + Quick Order' },
                  { value: 'editorial-overlay', label: 'Boutique Editorial' },
                  { value: 'compact-dual', label: 'Spec + Dual Pill CTA' },
                ]}
              />
            </div>
          </SectionCard>

          {/* 7. Customer Review Showcase (Trust & Showcase Layout) */}
          <ReviewShowcaseCustomizerSection cfg={ctr} onUpdate={upd} />
        </div>
      )}

      {/* CART */}
      {tab === 'cart' && (
        <div className="space-y-3">
          <SectionCard title="Cart Page Header & Text">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Eyebrow Label (optional)</label>
              <input value={ctr.cartEyebrow || ''} onChange={(e) => upd({ cartEyebrow: e.target.value })} placeholder="Auto: Store Name · Review Items" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Cart Title</label>
              <input value={ctr.cartTitle ?? 'Shopping Cart'} onChange={(e) => upd({ cartTitle: e.target.value })} placeholder="Shopping Cart" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Subtitle (optional)</label>
              <input value={ctr.cartSubtitle || ''} onChange={(e) => upd({ cartSubtitle: e.target.value })} placeholder="Auto: Free delivery over ৳X · Fast COD" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Clear Button Label</label>
                <input value={ctr.cartClearLabel ?? 'Clear Cart'} onChange={(e) => upd({ cartClearLabel: e.target.value })} placeholder="Clear Cart" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Empty Cart Title</label>
                <input value={ctr.cartEmptyTitle ?? 'Your cart is empty'} onChange={(e) => upd({ cartEmptyTitle: e.target.value })} placeholder="Your cart is empty" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Empty Cart Subtitle</label>
                <input value={ctr.cartEmptySubtitle || ''} onChange={(e) => upd({ cartEmptySubtitle: e.target.value })} placeholder="Leave blank for store tagline" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Empty Cart Button</label>
                <input value={ctr.cartEmptyBtnLabel ?? 'Browse Products'} onChange={(e) => upd({ cartEmptyBtnLabel: e.target.value })} placeholder="Browse Products" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Free Delivery Progress Bar">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700">
              <span>Show Free Delivery Progress Bar</span>
              <input type="checkbox" checked={ctr.cartShowFreeShipBar !== false} onChange={(e) => upd({ cartShowFreeShipBar: e.target.checked })} />
            </label>
            {ctr.cartShowFreeShipBar !== false && (
              <>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Free Delivery Threshold (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={ctr.cartFreeShipThreshold ?? ''}
                    onChange={(e) => upd({ cartFreeShipThreshold: e.target.value })}
                    placeholder="Blank = auto from Store Settings → Shipping"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <p className="mt-1 text-[10px] text-slate-500">
                    Leave blank to auto-sync with <strong>Store Settings → Shipping</strong>.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Unlocked Message</label>
                  <input
                    value={ctr.cartFreeShipUnlockedText ?? ''}
                    onChange={(e) => upd({ cartFreeShipUnlockedText: e.target.value })}
                    placeholder="Awesome! You unlocked free delivery on this order."
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </>
            )}
          </SectionCard>
        </div>
      )}

      {/* AUTH (LOGIN & REGISTER) */}
      {tab === 'auth' && (
        <div className="space-y-3">
          <SectionCard title="Login Page">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Store Tagline (Login &amp; Empty Cart)</label>
              <input value={ctr.authTagline || ''} onChange={(e) => upd({ authTagline: e.target.value })} placeholder="Leave blank for default tagline" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Sign-in Subtitle</label>
              <input value={ctr.authLoginSubtitle ?? 'Access your saved bag and order history.'} onChange={(e) => upd({ authLoginSubtitle: e.target.value })} placeholder="Access your saved bag and order history." className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Login Side Image</label>
              <div className="flex gap-1.5">
                <input value={ctr.authLoginImage || ''} onChange={(e) => upd({ authLoginImage: e.target.value })} placeholder="Paste image URL or pick from gallery" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <button type="button" onClick={() => setMediaTarget('authLoginImg')} className="shrink-0 rounded-lg border border-[#5F9C3F]/40 bg-[#EFF5E8] px-2.5 py-1.5 text-[11px] font-bold text-[#45782B] hover:bg-[#5F9C3F] hover:text-white transition">
                  Gallery
                </button>
              </div>
              {ctr.authLoginImage && (
                <div className="mt-2 flex items-center gap-2">
                  <img src={ctr.authLoginImage} alt="" className="h-12 w-12 rounded-lg border border-slate-200 object-cover" />
                  <button type="button" onClick={() => upd({ authLoginImage: '' })} className="text-[10.5px] font-semibold text-rose-600 hover:underline">
                    Reset Default
                  </button>
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Register / Create Account Page">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Badge Label</label>
              <input value={ctr.authRegisterBadge ?? 'Member Benefits'} onChange={(e) => upd({ authRegisterBadge: e.target.value })} placeholder="Member Benefits" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Benefits / Tagline Text</label>
              <input value={ctr.authRegisterTagline || ''} onChange={(e) => upd({ authRegisterTagline: e.target.value })} placeholder="Leave blank for default benefits text" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">Register Side Image</label>
              <div className="flex gap-1.5">
                <input value={ctr.authRegisterImage || ''} onChange={(e) => upd({ authRegisterImage: e.target.value })} placeholder="Paste image URL or pick from gallery" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <button type="button" onClick={() => setMediaTarget('authRegisterImg')} className="shrink-0 rounded-lg border border-[#5F9C3F]/40 bg-[#EFF5E8] px-2.5 py-1.5 text-[11px] font-bold text-[#45782B] hover:bg-[#5F9C3F] hover:text-white transition">
                  Gallery
                </button>
              </div>
              {ctr.authRegisterImage && (
                <div className="mt-2 flex items-center gap-2">
                  <img src={ctr.authRegisterImage} alt="" className="h-12 w-12 rounded-lg border border-slate-200 object-cover" />
                  <button type="button" onClick={() => upd({ authRegisterImage: '' })} className="text-[10.5px] font-semibold text-rose-600 hover:underline">
                    Reset Default
                  </button>
                </div>
              )}
            </div>
          </SectionCard>
        </div>
      )}

      {/* Shared Media Library Gallery Picker */}
      <MediaPickerModal
        open={Boolean(mediaTarget)}
        onClose={() => setMediaTarget(null)}
        multiple={mediaTarget === 'paymentLogo' || mediaTarget === 'logoShowcase'}
        title={
          mediaTarget === 'heroImage'
            ? 'Choose Hero Image from Gallery'
            : mediaTarget === 'promoLeftBg'
            ? 'Choose Left Promo Background Image'
            : mediaTarget === 'promoRightBg'
            ? 'Choose Right Promo Background Image'
            : mediaTarget === 'logoShowcase'
            ? 'Add Brand / Partner Logos from Gallery'
            : mediaTarget === 'archiveBannerImg'
            ? 'Choose Archive Banner Image'
            : mediaTarget === 'authLoginImg'
            ? 'Choose Login Side Image'
            : mediaTarget === 'authRegisterImg'
            ? 'Choose Register Side Image'
            : mediaTarget === 'footerLogo'
            ? 'Choose Footer Logo from Gallery'
            : 'Choose Payment Logos from Gallery'
        }
        onSelect={(url) => {
          if (!url) return;
          if (mediaTarget === 'heroImage') {
            upd({ heroImageUrl: url });
            toast.success('Hero image selected from gallery');
          } else if (mediaTarget === 'promoLeftBg') {
            upd({ promoLeftBgImage: url });
            toast.success('Left promo background selected');
          } else if (mediaTarget === 'promoRightBg') {
            upd({ promoRightBgImage: url });
            toast.success('Right promo background selected');
          } else if (mediaTarget === 'logoShowcase') {
            const cur = Array.isArray(ctr.logoShowcaseItems) ? ctr.logoShowcaseItems : DEFAULTS.logoShowcaseItems;
            upd({ logoShowcaseItems: [...cur, { id: `lg-${Date.now()}`, name: '', imageUrl: url, link: '' }] });
            toast.success('Logo added from gallery');
          } else if (mediaTarget === 'archiveBannerImg') {
            upd({ archiveBannerImage: url });
            toast.success('Archive banner image selected');
          } else if (mediaTarget === 'authLoginImg') {
            upd({ authLoginImage: url });
            toast.success('Login image selected from gallery');
          } else if (mediaTarget === 'authRegisterImg') {
            upd({ authRegisterImage: url });
            toast.success('Register image selected from gallery');
          } else if (mediaTarget === 'footerLogo') {
            upd({ footerLogoUrl: url, showFooterLogo: true });
            toast.success('Footer logo selected from gallery');
          } else if (mediaTarget === 'paymentLogo') {
            const current = Array.isArray(ctr.footerCustomPaymentImages)
              ? ctr.footerCustomPaymentImages
              : [];
            upd({
              footerCustomPaymentImages: [
                ...current,
                { id: `pm-${Date.now()}`, name: 'Payment Logo', imageUrl: url },
              ],
            });
            toast.success('Payment logo added from gallery');
          }
          setMediaTarget(null);
        }}
        onSelectMultiple={(urls) => {
          if (!Array.isArray(urls) || !urls.length) return;
          if (mediaTarget === 'logoShowcase') {
            const cur = Array.isArray(ctr.logoShowcaseItems) ? ctr.logoShowcaseItems : DEFAULTS.logoShowcaseItems;
            const additions = urls.map((u, i) => ({ id: `lg-${Date.now()}-${i}`, name: '', imageUrl: u, link: '' }));
            upd({ logoShowcaseItems: [...cur, ...additions] });
            toast.success(`${urls.length} logo(s) added from gallery`);
          } else if (mediaTarget === 'paymentLogo') {
            const current = Array.isArray(ctr.footerCustomPaymentImages)
              ? ctr.footerCustomPaymentImages
              : [];
            const additions = urls.map((u, i) => ({
              id: `pm-${Date.now()}-${i}`,
              name: 'Payment Logo',
              imageUrl: u,
            }));
            upd({ footerCustomPaymentImages: [...current, ...additions] });
            toast.success(`${urls.length} payment logo(s) added from gallery`);
          }
          setMediaTarget(null);
        }}
      />
    </div>
  );
}
