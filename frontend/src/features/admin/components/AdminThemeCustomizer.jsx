import { Check, Contrast, Layers, Moon, Palette, RotateCcw, Sun } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../../store/adminMockStore';
import {
  ADMIN_FONT_OPTIONS,
  ADMIN_GLASS_OPTIONS,
  ADMIN_PREMADE_THEMES,
  ADMIN_RADIUS_OPTIONS,
  ADMIN_THEME_MODES,
  ADMIN_WIDTH_OPTIONS,
  mergeAdminThemeConfig,
  normalizeAdminGlassMode,
} from '../../../utils/adminThemeDefaults';

const ACCENT_SWATCHES = [
  { name: 'Cobalt', hex: '#3B5BDB' },
  { name: 'Dusty Rose', hex: '#8E4C52' },
  { name: 'Forest', hex: '#1E563F' },
  { name: 'Ocean Blue', hex: '#2563EB' },
  { name: 'Amber Gold', hex: '#B46927' },
  { name: 'Teal', hex: '#0F766E' },
  { name: 'Plum', hex: '#6D28D9' },
  { name: 'Slate', hex: '#475569' },
];

export function AdminThemeCustomizer() {
  const adminThemeRaw = useAdminMockStore((s) => s.adminThemeConfig);
  const updateAdminThemeConfig = useAdminMockStore((s) => s.updateAdminThemeConfig);
  const resetAdminThemeConfig = useAdminMockStore((s) => s.resetAdminThemeConfig);

  const theme = mergeAdminThemeConfig(adminThemeRaw);
  const colors = theme.colors;
  const glassMode = normalizeAdminGlassMode(theme.glassmorphism);

  const applyPreset = (preset) => {
    updateAdminThemeConfig({
      presetId: preset.id,
      mode: preset.mode,
      colors: { ...preset.colors },
      fontId: preset.fontId,
      radiusId: preset.radiusId,
      contentWidth: preset.contentWidth,
    });
    toast.success(`Applied "${preset.name}"`);
  };

  const handleModeSwitch = (modeId) => {
    const match = ADMIN_PREMADE_THEMES.find((t) => t.mode === modeId) || ADMIN_PREMADE_THEMES[0];
    updateAdminThemeConfig({
      presetId: match.id,
      mode: modeId,
      colors: { ...match.colors },
    });
    toast.success(`Switched Admin mode to ${modeId}`);
  };

  const updateColor = (key, val) => {
    updateAdminThemeConfig({
      presetId: 'custom',
      colors: { [key]: val },
    });
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher: Light / Semi-Dark / Dark */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Palette className="h-4 w-4" style={{ color: colors.primaryColor }} />
              Admin Theme Mode &amp; Presets
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Switch between Light, Semi-Dark (dark sidebar + bright workspace), and Soft Dark mode.
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="inline-flex flex-1 flex-wrap rounded-xl border border-slate-200 bg-slate-50 p-1 sm:flex-initial">
              {ADMIN_THEME_MODES.map((m) => {
                const active = theme.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeSwitch(m.id)}
                    className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:min-h-[36px] sm:flex-initial ${
                      active ? 'text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                    style={active ? { backgroundColor: colors.primaryColor } : undefined}
                  >
                    {m.id === 'light' && <Sun className="h-3.5 w-3.5" />}
                    {m.id === 'semi-dark' && <Contrast className="h-3.5 w-3.5" />}
                    {m.id === 'dark' && <Moon className="h-3.5 w-3.5" />}
                    {m.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                resetAdminThemeConfig();
                toast.success('Admin theme reset to default');
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:min-h-[36px]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* 7 Pre-made Themes Grid */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {ADMIN_PREMADE_THEMES.map((preset) => {
            const active = theme.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="flex flex-col justify-between rounded-xl border p-3.5 text-left transition"
                style={{
                  borderColor: active ? colors.primaryColor : undefined,
                  boxShadow: active ? `0 0 0 1px ${colors.primaryColor}` : undefined,
                }}
              >
                <div>
                  {/* Mini Admin Shell Thumbnail */}
                  <div
                    className="flex h-14 overflow-hidden rounded-lg border border-black/10"
                    style={{ backgroundColor: preset.colors.bgColor }}
                  >
                    <div
                      className="flex w-1/4 flex-col gap-1 border-r border-black/10 p-1.5"
                      style={{ backgroundColor: preset.colors.sidebarColor }}
                    >
                      <span
                        className="h-2 w-full rounded-xs"
                        style={{ backgroundColor: preset.colors.primaryColor }}
                      />
                      <span
                        className="h-1.5 w-4/5 rounded-xs opacity-35"
                        style={{ backgroundColor: preset.colors.sidebarTextColor }}
                      />
                      <span
                        className="h-1.5 w-3/5 rounded-xs opacity-35"
                        style={{ backgroundColor: preset.colors.sidebarTextColor }}
                      />
                    </div>
                    <div className="flex-1 space-y-1.5 p-2">
                      <div className="grid grid-cols-3 gap-1">
                        <div
                          className="h-4 rounded-xs border border-black/5"
                          style={{ backgroundColor: preset.colors.surfaceColor }}
                        />
                        <div
                          className="h-4 rounded-xs border border-black/5"
                          style={{ backgroundColor: preset.colors.surfaceColor }}
                        />
                        <div
                          className="h-4 rounded-xs border border-black/5"
                          style={{ backgroundColor: preset.colors.surfaceColor }}
                        />
                      </div>
                      <div
                        className="h-4 w-full rounded-xs border border-black/5"
                        style={{ backgroundColor: preset.colors.surfaceColor }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{preset.name}</p>
                    {active && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: colors.primaryColor }} />}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Glassmorphism Visual Effect Control */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Layers className="h-4 w-4" style={{ color: colors.primaryColor }} />
              Glassmorphism Surface Effect
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Control frosted-glass surfaces across desktop and mobile devices. Desktop Only keeps phones maximally crisp and responsive.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {ADMIN_GLASS_OPTIONS.map((opt) => {
            const active = glassMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  updateAdminThemeConfig({ glassmorphism: opt.id });
                  toast.success(`Glassmorphism set to ${opt.label}`);
                }}
                className="flex min-h-[56px] flex-col justify-between rounded-xl border p-3.5 text-left transition"
                style={{
                  borderColor: active ? colors.primaryColor : undefined,
                  boxShadow: active ? `0 0 0 1px ${colors.primaryColor}` : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-900">
                    {opt.label}
                    {opt.badge && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                        {opt.badge}
                      </span>
                    )}
                  </span>
                  {active && <Check className="h-4 w-4 shrink-0" style={{ color: colors.primaryColor }} />}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{opt.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Colors + Typography + Layout Controls */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Custom Palette Builder */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Custom Color Combination</h3>
            <p className="text-xs text-slate-500">
              Pick an accent color or fine-tune canvas, sidebar, card, and text colors.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-600">Quick Accent Swatches</label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => updateColor('primaryColor', sw.hex)}
                  title={sw.name}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-black/15 transition hover:scale-110"
                  style={{ backgroundColor: sw.hex }}
                >
                  {colors.primaryColor.toLowerCase() === sw.hex.toLowerCase() && (
                    <Check className="h-4 w-4 text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ['primaryColor', 'Accent Color'],
              ['bgColor', 'Canvas Background'],
              ['surfaceColor', 'Card Surface'],
              ['sidebarColor', 'Sidebar Background'],
              ['sidebarTextColor', 'Sidebar Text'],
              ['textColor', 'Primary Text'],
            ].map(([key, label]) => (
              <div key={key}>
                <span className="mb-1 block text-[11px] font-medium text-slate-600">{label}</span>
                <label className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 transition hover:border-slate-300">
                  <input
                    type="color"
                    value={colors[key]}
                    onChange={(e) => updateColor(key, e.target.value)}
                    className="h-6 w-7 shrink-0 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="truncate font-mono text-[11px] text-slate-600">{colors[key]}</span>
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Typography, Radius & 1080p+ Width */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Typography, Shape &amp; Display Width</h3>
            <p className="text-xs text-slate-500">
              Customize font style, corner roundness, and how wide pages expand on 1080p+ monitors.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Font Family</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ADMIN_FONT_OPTIONS.map((f) => {
                const active = theme.fontId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateAdminThemeConfig({ fontId: f.id })}
                    className="min-h-[42px] rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition"
                    style={{
                      fontFamily: f.stack,
                      borderColor: active ? colors.primaryColor : undefined,
                      boxShadow: active ? `0 0 0 1px ${colors.primaryColor}` : undefined,
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Corner Style</label>
              <div className="grid grid-cols-3 gap-1.5">
                {ADMIN_RADIUS_OPTIONS.map((r) => {
                  const active = theme.radiusId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => updateAdminThemeConfig({ radiusId: r.id })}
                      className="rounded-lg border px-2 py-2 text-[11px] font-medium transition"
                      style={{
                        borderColor: active ? colors.primaryColor : undefined,
                        boxShadow: active ? `0 0 0 1px ${colors.primaryColor}` : undefined,
                      }}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                1080p+ Display Width
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {ADMIN_WIDTH_OPTIONS.map((w) => {
                  const active = theme.contentWidth === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => updateAdminThemeConfig({ contentWidth: w.id })}
                      className="rounded-lg border px-2 py-2 text-[11px] font-medium transition"
                      style={{
                        borderColor: active ? colors.primaryColor : undefined,
                        boxShadow: active ? `0 0 0 1px ${colors.primaryColor}` : undefined,
                      }}
                    >
                      {w.id === 'standard' ? '1440px' : w.id === 'wide' ? '1920px' : 'Full 100%'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
