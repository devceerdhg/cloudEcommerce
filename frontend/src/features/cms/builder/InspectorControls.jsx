import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronDown,
  Images,
  Loader2,
  Monitor,
  RotateCcw,
  Sliders,
  Smartphone,
  Tablet,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { MediaPickerModal } from '../../admin/components/MediaPickerModal';
import { CustomSelect } from '../../../components/common/FormControls';
import {
  BRAND_SWATCHES,
  BUILDER_ICON_NAMES,
  ENTRANCE_ANIMATIONS,
  FLOATING_LAYER_PRESETS,
  FONT_FAMILIES,
  GRADIENT_TYPES,
  HOVER_EFFECTS,
  LOOP_ANIMATIONS,
  SECTION_DESIGN_PRESETS,
  SHADOW_PRESETS,
  SHAPE_DIVIDERS,
  UNIVERSAL_WIDGET_STYLES,
  WIDGET_DESIGN_PRESETS,
  getBuilderIconComponent,
} from './builderPresets';
import { COLUMN_PRESETS } from './builderSchema';

export const inspectorInputCls =
  'min-h-[34px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-[#C25972]';
export const inspectorAreaCls =
  'w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-900 outline-none focus:border-[#C25972]';

export function InspectorGroup({ title, defaultOpen = true, badge, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between bg-[#FAF7F5]/70 px-3 py-2 text-left"
      >
        <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#1F171A]">
          {title}
          {badge && (
            <span className="rounded-full bg-[#F9EEF1] px-1.5 py-0.5 text-[9px] font-bold text-[#C25972]">
              {badge}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="space-y-2.5 border-t border-slate-100 p-3">{children}</div>}
    </div>
  );
}

export function Field({ label, previewMode, onPreviewModeChange, children }) {
  const NextIcon =
    previewMode === 'mobile' ? Smartphone : previewMode === 'tablet' ? Tablet : Monitor;
  const cycleMode = () => {
    if (!onPreviewModeChange) return;
    const order = ['desktop', 'tablet', 'mobile'];
    const next = order[(order.indexOf(previewMode || 'desktop') + 1) % order.length];
    onPreviewModeChange(next);
  };
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-1">
        <label className="text-[11px] font-semibold text-slate-600">{label}</label>
        {previewMode && onPreviewModeChange && (
          <button
            type="button"
            onClick={cycleMode}
            title={`Editing ${previewMode} breakpoint (click to switch)`}
            className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600 hover:bg-[#F9EEF1] hover:text-[#C25972]"
          >
            <NextIcon className="h-2.5 w-2.5" />
            {previewMode}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

export function ColorSwatchField({ label, value = '', onChange, placeholder = 'Default' }) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#1F171A';
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="text-[11px] font-semibold text-slate-600">{label}</label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-rose-600"
            title="Reset color"
          >
            <X className="h-2.5 w-2.5" /> Reset
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-9 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
        />
        <input
          value={value || ''}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${inspectorInputCls} font-mono`}
        />
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {BRAND_SWATCHES.map((sw) => (
          <button
            key={sw.hex}
            type="button"
            title={`${sw.label} (${sw.hex})`}
            onClick={() => onChange(sw.hex)}
            style={{ backgroundColor: sw.hex }}
            className={`h-4 w-4 rounded-full border transition hover:scale-110 ${
              value?.toLowerCase() === sw.hex.toLowerCase()
                ? 'ring-2 ring-[#C25972] ring-offset-1 border-white'
                : 'border-slate-300'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function MediaUploadField({ label, value = '', onChange, onUploadFile, uploading = false }) {
  const [libraryOpen, setLibraryOpen] = useState(false);

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-[11px] font-semibold text-slate-600">{label}</label>}
      <div className="flex gap-1.5">
        <input
          value={value || ''}
          placeholder="https://... or pick/upload"
          onChange={(e) => onChange(e.target.value)}
          className={inspectorInputCls}
        />
        <button
          type="button"
          title="Choose from Media Library"
          aria-label="Choose from Media Library"
          onClick={() => setLibraryOpen(true)}
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-[#1F171A] transition hover:border-[#C25972] hover:bg-[#FAF7F5]"
        >
          <Images className="h-3.5 w-3.5 text-[#C25972]" />
        </button>
        {onUploadFile && (
          <label
            title="Upload from device"
            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-[#FAF7F5] px-2 text-[11px] font-semibold text-[#1F171A] transition hover:border-[#C25972]"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C25972]" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={(e) => onUploadFile(e, onChange)}
            />
          </label>
        )}
      </div>

      {value && (
        <div className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-1.5">
          <img
            src={value}
            alt=""
            className="h-9 w-9 shrink-0 rounded-md border border-slate-200 bg-white object-contain"
          />
          <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-slate-500">
            {value}
          </span>
          <button
            type="button"
            title="Remove image"
            aria-label="Remove image"
            onClick={() => onChange('')}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      <MediaPickerModal
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={(url) => {
          if (url) onChange(url);
        }}
      />
    </div>
  );
}

export function MultiMediaGalleryField({ label = 'Gallery Images', images = [], onChange }) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [uploadingMulti, setUploadingMulti] = useState(false);
  const [showUrls, setShowUrls] = useState(false);

  const safeImages = Array.isArray(images) ? images.filter(Boolean) : [];

  const handleMultiUpload = async (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    setUploadingMulti(true);
    try {
      const res = await adminApi.uploadImages(picked, {
        preset: 'original',
        fit: 'inside',
        quality: 82,
      });
      const uploadedFiles = Array.isArray(res) ? res : res?.files || res?.images || [];
      const urls = uploadedFiles.map((f) => f?.url).filter(Boolean);
      if (urls.length > 0) {
        onChange([...safeImages, ...urls]);
        toast.success(`Added ${urls.length} image${urls.length === 1 ? '' : 's'}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingMulti(false);
      e.target.value = '';
    }
  };

  const handleRemoveAt = (idx) => {
    onChange(safeImages.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-semibold text-slate-600">
          {label} ({safeImages.length})
        </label>
        <button
          type="button"
          onClick={() => setShowUrls((s) => !s)}
          className="text-[10px] font-semibold text-slate-500 hover:text-[#C25972]"
        >
          {showUrls ? 'Hide URLs' : 'Edit URLs'}
        </button>
      </div>

      {/* Action Buttons: Multi-Upload + Pick from Media Library */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setLibraryOpen(true)}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-[#1F171A] transition hover:border-[#C25972] hover:bg-[#FAF7F5]"
        >
          <Images className="h-3.5 w-3.5 text-[#C25972]" />
          <span>From Library</span>
        </button>

        <label className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-[#FAF7F5] px-2 text-[11px] font-semibold text-[#1F171A] transition hover:border-[#C25972]">
          {uploadingMulti ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C25972]" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          <span>{uploadingMulti ? 'Uploading...' : 'Upload Multi'}</span>
          <input
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            disabled={uploadingMulti}
            onChange={handleMultiUpload}
          />
        </label>
      </div>

      {/* Thumbnail Grid with Per-Image Remove */}
      {safeImages.length > 0 ? (
        <div className="grid grid-cols-3 gap-1.5">
          {safeImages.map((url, idx) => (
            <div
              key={`${idx}-${url}`}
              className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white"
            >
              <img
                src={url}
                alt={`Gallery ${idx + 1}`}
                loading="lazy"
                className="h-full w-full object-contain p-0.5"
              />
              <button
                type="button"
                title={`Remove image ${idx + 1}`}
                aria-label={`Remove image ${idx + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleRemoveAt(idx);
                }}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/80 text-white shadow transition hover:bg-rose-600"
              >
                <X className="h-3 w-3" />
              </button>
              <span className="absolute bottom-0.5 left-1 rounded bg-white/85 px-1 text-[9px] font-bold text-slate-600">
                {idx + 1}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 py-3 text-center text-[11px] text-slate-400">
          No images selected yet.
        </p>
      )}

      {showUrls && (
        <textarea
          rows={3}
          value={safeImages.join('\n')}
          onChange={(e) =>
            onChange(
              e.target.value
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean)
            )
          }
          placeholder="https://... (one URL per line)"
          className={`${inspectorAreaCls} font-mono text-[10px]`}
        />
      )}

      <MediaPickerModal
        open={libraryOpen}
        multiple
        title="Select Gallery Images"
        onClose={() => setLibraryOpen(false)}
        onSelectMultiple={(urls) => {
          if (Array.isArray(urls) && urls.length > 0) {
            onChange([...safeImages, ...urls]);
            toast.success(`Added ${urls.length} image${urls.length === 1 ? '' : 's'}`);
          }
        }}
      />
    </div>
  );
}

export function IconPickerField({ label = 'Icon', value = 'Sparkles', onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ActiveIcon = getBuilderIconComponent(value);
  const list = q.trim()
    ? BUILDER_ICON_NAMES.filter((n) => n.toLowerCase().includes(q.trim().toLowerCase()))
    : BUILDER_ICON_NAMES;

  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold text-slate-600">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[36px] w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 hover:border-[#C25972]"
      >
        <span className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F9EEF1] text-[#C25972]">
            <ActiveIcon className="h-3.5 w-3.5" />
          </span>
          {value || 'Sparkles'}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>
      {open && (
        <div className="mt-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter icons..."
            className="mb-2 min-h-[30px] w-full rounded-md border border-slate-200 px-2 text-[11px] outline-none focus:border-[#C25972]"
          />
          <div className="grid max-h-40 grid-cols-6 gap-1 overflow-y-auto">
            {list.map((name) => {
              const Icon = getBuilderIconComponent(name);
              const active = name === value;
              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  onClick={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  className={`flex h-8 items-center justify-center rounded-lg border transition ${
                    active
                      ? 'border-[#C25972] bg-[#F9EEF1] text-[#C25972]'
                      : 'border-transparent text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function getResp(obj, mode, fallback = '') {
  if (!obj) return fallback;
  if (typeof obj === 'string') return obj;
  return obj[mode] ?? obj.desktop ?? fallback;
}

function setResp(obj, mode, val, defaultDesktop = '') {
  const base =
    obj && typeof obj === 'object' && !Array.isArray(obj)
      ? { ...obj }
      : { desktop: typeof obj === 'string' ? obj : defaultDesktop };
  base[mode] = val;
  return base;
}

// ============================================================================
// 1. SECTION INSPECTOR
// ============================================================================
export function SectionInspectorPanel({
  section,
  tab,
  previewMode,
  onPreviewModeChange,
  onUpdate,
  onChangeColumnsPreset,
  onUploadImage,
  uploading,
}) {
  const st = section.settings || {};
  const bg = st.background || { type: 'color', color: '#FFFFFF' };
  const vis = st.visibility || { desktop: true, tablet: true, mobile: true, auth: 'ALL' };
  const anim = st.animation || { entrance: 'none', durationMs: 450, delayMs: 0 };

  if (tab === 'CONTENT') {
    return (
      <div className="space-y-3">
        <InspectorGroup title="Ready Section Designs" badge="1-Click">
          <div className="grid grid-cols-2 gap-1.5">
            {SECTION_DESIGN_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdate((sec) => {
                    sec.settings = {
                      ...sec.settings,
                      ...JSON.parse(JSON.stringify(preset.settings)),
                      columnsLayout: sec.settings?.columnsLayout || '100',
                    };
                  })
                }
                className="rounded-lg border border-slate-200 bg-[#FAF7F5]/60 px-2.5 py-2 text-left text-[11px] font-semibold text-slate-800 transition hover:border-[#C25972] hover:bg-white"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </InspectorGroup>

        <InspectorGroup title="Container Layout (Flexbox)">
          <Field label="Layout Engine">
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'flexbox', label: 'Flexbox Pro' },
                { id: 'columns', label: 'Classic Grid' },
              ].map((opt) => {
                const isActive = (st.layoutEngine || 'columns') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdate((sec) => {
                        sec.settings.layoutEngine = opt.id;
                        if (opt.id === 'flexbox') {
                          if (!sec.settings.flexDirection) sec.settings.flexDirection = { desktop: 'row', mobile: 'column' };
                          if (!sec.settings.justifyContent) sec.settings.justifyContent = 'space-between';
                          if (!sec.settings.alignItems) sec.settings.alignItems = 'center';
                          if (!sec.settings.flexWrap) sec.settings.flexWrap = 'nowrap';
                        }
                      })
                    }
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                      isActive
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </Field>

          {st.layoutEngine === 'flexbox' ? (
            <>
              <Field
                label="Direction"
                previewMode={previewMode}
                onPreviewModeChange={onPreviewModeChange}
              >
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'row', label: 'Row →' },
                    { id: 'column', label: 'Col ↓' },
                    { id: 'row-reverse', label: 'Row ←' },
                    { id: 'column-reverse', label: 'Col ↑' },
                  ].map((d) => {
                    const cur =
                      typeof st.flexDirection === 'object'
                        ? st.flexDirection?.[previewMode] || st.flexDirection?.desktop || 'row'
                        : st.flexDirection || 'row';
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          onUpdate((sec) => {
                            const prev =
                              typeof sec.settings.flexDirection === 'object'
                                ? sec.settings.flexDirection
                                : { desktop: sec.settings.flexDirection || 'row' };
                            sec.settings.flexDirection = { ...prev, [previewMode]: d.id };
                          })
                        }
                        className={`rounded-lg border px-1 py-1.5 text-[10px] font-bold transition ${
                          cur === d.id
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Justify Content">
                  <CustomSelect
                    value={st.justifyContent || 'flex-start'}
                    onChange={(v) =>
                      onUpdate((sec) => {
                        sec.settings.justifyContent = v;
                      })
                    }
                    options={[
                      { value: 'flex-start', label: 'Start' },
                      { value: 'center', label: 'Center' },
                      { value: 'flex-end', label: 'End' },
                      { value: 'space-between', label: 'Between' },
                      { value: 'space-around', label: 'Around' },
                      { value: 'space-evenly', label: 'Evenly' },
                    ]}
                  />
                </Field>
                <Field label="Align Items">
                  <CustomSelect
                    value={st.alignItems || 'stretch'}
                    onChange={(v) =>
                      onUpdate((sec) => {
                        sec.settings.alignItems = v;
                      })
                    }
                    options={[
                      { value: 'flex-start', label: 'Start' },
                      { value: 'center', label: 'Center' },
                      { value: 'flex-end', label: 'End' },
                      { value: 'stretch', label: 'Stretch' },
                    ]}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Wrap">
                  <CustomSelect
                    value={st.flexWrap || 'nowrap'}
                    onChange={(v) =>
                      onUpdate((sec) => {
                        sec.settings.flexWrap = v;
                      })
                    }
                    options={[
                      { value: 'nowrap', label: 'No Wrap' },
                      { value: 'wrap', label: 'Wrap' },
                    ]}
                  />
                </Field>
                <Field label="Min Height">
                  <input
                    value={st.minHeight || ''}
                    placeholder="auto"
                    onChange={(e) =>
                      onUpdate((sec) => {
                        sec.settings.minHeight = e.target.value;
                      })
                    }
                    className={`${inspectorInputCls} font-mono`}
                  />
                </Field>
              </div>
            </>
          ) : (
            <Field label="Column Structure">
              <CustomSelect
                value={st.columnsLayout || '100'}
                onChange={onChangeColumnsPreset}
                options={COLUMN_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
              />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Field label="Content Width">
              <CustomSelect
                value={st.boxed === false ? 'FULL' : 'BOXED'}
                onChange={(v) =>
                  onUpdate((sec) => {
                    sec.settings.boxed = v === 'BOXED';
                  })
                }
                options={[
                  { value: 'BOXED', label: 'Boxed' },
                  { value: 'FULL', label: 'Full Width' },
                ]}
              />
            </Field>
            <Field label="Max Width">
              <input
                value={st.maxWidth || '1280px'}
                disabled={st.boxed === false}
                onChange={(e) =>
                  onUpdate((sec) => {
                    sec.settings.maxWidth = e.target.value;
                  })
                }
                className={`${inspectorInputCls} font-mono disabled:opacity-40`}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Column Gap">
              <input
                value={st.gap || '24px'}
                onChange={(e) =>
                  onUpdate((sec) => {
                    sec.settings.gap = e.target.value;
                  })
                }
                className={`${inspectorInputCls} font-mono`}
              />
            </Field>
            <Field label="Min Height">
              <input
                value={st.minHeight || ''}
                placeholder="auto (e.g. 420px)"
                onChange={(e) =>
                  onUpdate((sec) => {
                    sec.settings.minHeight = e.target.value;
                  })
                }
                className={`${inspectorInputCls} font-mono`}
              />
            </Field>
          </div>
          <Field label="Vertical Alignment">
            <CustomSelect
              value={st.verticalAlign || 'stretch'}
              onChange={(v) =>
                onUpdate((sec) => {
                  sec.settings.verticalAlign = v;
                })
              }
              options={[
                { value: 'stretch', label: 'Stretch (Default)' },
                { value: 'flex-start', label: 'Top' },
                { value: 'center', label: 'Middle / Center' },
                { value: 'flex-end', label: 'Bottom' },
              ]}
            />
          </Field>
          <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2">
            <span className="text-[11px] font-medium text-slate-700">Reverse Columns on Mobile</span>
            <input
              type="checkbox"
              checked={Boolean(st.reverseMobile)}
              onChange={(e) =>
                onUpdate((sec) => {
                  sec.settings.reverseMobile = e.target.checked;
                })
              }
            />
          </label>
        </InspectorGroup>
      </div>
    );
  }

  if (tab === 'STYLE') {
    return (
      <div className="space-y-3">
        <InspectorGroup title="Background">
          <Field label="Background Type">
            <CustomSelect
              value={bg.type || 'color'}
              onChange={(v) =>
                onUpdate((sec) => {
                  sec.settings.background = { ...(sec.settings.background || {}), type: v };
                })
              }
              options={[
                { value: 'none', label: 'Transparent' },
                { value: 'color', label: 'Solid Color' },
                { value: 'gradient', label: 'Linear Gradient' },
                { value: 'image', label: 'Background Image' },
              ]}
            />
          </Field>
          {(bg.type === 'color' || !bg.type) && (
            <ColorSwatchField
              label="Color"
              value={bg.color || '#FFFFFF'}
              onChange={(val) =>
                onUpdate((sec) => {
                  sec.settings.background = { ...(sec.settings.background || {}), type: 'color', color: val };
                })
              }
            />
          )}
          {bg.type === 'gradient' && (
            <>
              <ColorSwatchField
                label="From Color"
                value={bg.gradientFrom || '#1F171A'}
                onChange={(val) =>
                  onUpdate((sec) => {
                    sec.settings.background = { ...(sec.settings.background || {}), gradientFrom: val };
                  })
                }
              />
              <ColorSwatchField
                label="To Color"
                value={bg.gradientTo || '#C25972'}
                onChange={(val) =>
                  onUpdate((sec) => {
                    sec.settings.background = { ...(sec.settings.background || {}), gradientTo: val };
                  })
                }
              />
              <Field label="Gradient Type">
                <CustomSelect
                  value={bg.gradientType || 'linear'}
                  onChange={(v) =>
                    onUpdate((sec) => {
                      sec.settings.background = { ...(sec.settings.background || {}), gradientType: v };
                    })
                  }
                  options={GRADIENT_TYPES}
                />
              </Field>
              {bg.gradientType === 'radial' ? (
                <Field label="Radial Center (e.g. 80% 20%)">
                  <input
                    value={bg.radialPosition || '80% 20%'}
                    placeholder="80% 20%"
                    onChange={(e) =>
                      onUpdate((sec) => {
                        sec.settings.background = {
                          ...(sec.settings.background || {}),
                          radialPosition: e.target.value,
                        };
                      })
                    }
                    className={`${inspectorInputCls} font-mono`}
                  />
                </Field>
              ) : (
                <Field label={`Angle (${bg.gradientAngle ?? 135}°)`}>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={bg.gradientAngle ?? 135}
                    onChange={(e) =>
                      onUpdate((sec) => {
                        sec.settings.background = {
                          ...(sec.settings.background || {}),
                          gradientAngle: Number(e.target.value),
                        };
                      })
                    }
                    className="w-full accent-[#C25972]"
                  />
                </Field>
              )}
            </>
          )}
          {bg.type === 'gradient' && (
            <>
              <Field label="Custom CSS Gradient (optional, overrides angle)">
                <input
                  value={bg.customGradient || ''}
                  placeholder="linear-gradient(135deg, #dafa02 45%, #f9f9f9 45%)"
                  onChange={(e) =>
                    onUpdate((sec) => {
                      sec.settings.background = { ...(sec.settings.background || {}), customGradient: e.target.value };
                    })
                  }
                  className={`${inspectorInputCls} font-mono text-[10px]`}
                />
              </Field>
              <MediaUploadField
                label="Layered Texture Image (optional)"
                value={bg.image || ''}
                uploading={uploading}
                onUploadFile={onUploadImage}
                onChange={(val) =>
                  onUpdate((sec) => {
                    sec.settings.background = { ...(sec.settings.background || {}), image: val };
                  })
                }
              />
              {bg.image && (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Blend Mode">
                    <CustomSelect
                      value={bg.blendMode || 'normal'}
                      onChange={(v) =>
                        onUpdate((sec) => {
                          sec.settings.background = { ...(sec.settings.background || {}), blendMode: v };
                        })
                      }
                      options={[
                        { value: 'normal', label: 'Normal' },
                        { value: 'multiply', label: 'Multiply' },
                        { value: 'overlay', label: 'Overlay' },
                        { value: 'soft-light', label: 'Soft Light' },
                        { value: 'screen', label: 'Screen' },
                      ]}
                    />
                  </Field>
                  <Field label="Image Position">
                    <input
                      value={bg.position || 'center'}
                      placeholder="100% 50%"
                      onChange={(e) =>
                        onUpdate((sec) => {
                          sec.settings.background = { ...(sec.settings.background || {}), position: e.target.value };
                        })
                      }
                      className={`${inspectorInputCls} font-mono`}
                    />
                  </Field>
                </div>
              )}
            </>
          )}
          {bg.type === 'image' && (
            <>
              <MediaUploadField
                label="Background Image"
                value={bg.image || ''}
                uploading={uploading}
                onUploadFile={onUploadImage}
                onChange={(val) =>
                  onUpdate((sec) => {
                    sec.settings.background = { ...(sec.settings.background || {}), image: val };
                  })
                }
              />
              <Field label="Dark / Color Overlay (CSS rgba or gradient)">
                <input
                  value={bg.overlay || ''}
                  placeholder="rgba(31, 23, 26, 0.45)"
                  onChange={(e) =>
                    onUpdate((sec) => {
                      sec.settings.background = { ...(sec.settings.background || {}), overlay: e.target.value };
                    })
                  }
                  className={`${inspectorInputCls} font-mono`}
                />
              </Field>
              <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2">
                <span className="text-[11px] font-semibold text-slate-700">Sticky Parallax (Fixed BG)</span>
                <input
                  type="checkbox"
                  checked={bg.attachment === 'fixed'}
                  onChange={(e) =>
                    onUpdate((sec) => {
                      sec.settings.background = {
                        ...(sec.settings.background || {}),
                        attachment: e.target.checked ? 'fixed' : 'scroll',
                      };
                    })
                  }
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <Field label="BG Size">
                  <CustomSelect
                    value={bg.size || 'cover'}
                    onChange={(v) =>
                      onUpdate((sec) => {
                        sec.settings.background = { ...(sec.settings.background || {}), size: v };
                      })
                    }
                    options={[
                      { value: 'cover', label: 'Cover' },
                      { value: 'contain', label: 'Contain' },
                      { value: 'auto', label: 'Auto' },
                    ]}
                  />
                </Field>
                <Field label="Blend Mode">
                  <CustomSelect
                    value={bg.blendMode || 'normal'}
                    onChange={(v) =>
                      onUpdate((sec) => {
                        sec.settings.background = { ...(sec.settings.background || {}), blendMode: v };
                      })
                    }
                    options={[
                      { value: 'normal', label: 'Normal' },
                      { value: 'multiply', label: 'Multiply' },
                      { value: 'overlay', label: 'Overlay' },
                      { value: 'soft-light', label: 'Soft Light' },
                      { value: 'screen', label: 'Screen' },
                    ]}
                  />
                </Field>
              </div>
              <Field label="BG Position">
                <input
                  value={bg.position || 'center'}
                  placeholder="50% 0% or center"
                  onChange={(e) =>
                    onUpdate((sec) => {
                      sec.settings.background = { ...(sec.settings.background || {}), position: e.target.value };
                    })
                  }
                  className={`${inspectorInputCls} font-mono`}
                />
              </Field>
            </>
          )}
        </InspectorGroup>

        <InspectorGroup title="Border, Radius & Shadow">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Border Style">
              <CustomSelect
                value={st.borderStyle || 'none'}
                onChange={(v) =>
                  onUpdate((sec) => {
                    sec.settings.borderStyle = v;
                  })
                }
                options={[
                  { value: 'none', label: 'None' },
                  { value: 'solid', label: 'Solid' },
                  { value: 'dashed', label: 'Dashed' },
                  { value: 'double', label: 'Double' },
                ]}
              />
            </Field>
            <Field label="Border Width">
              <input
                value={st.borderWidth || '1px'}
                onChange={(e) =>
                  onUpdate((sec) => {
                    sec.settings.borderWidth = e.target.value;
                  })
                }
                className={`${inspectorInputCls} font-mono`}
              />
            </Field>
          </div>
          {st.borderStyle && st.borderStyle !== 'none' && (
            <ColorSwatchField
              label="Border Color"
              value={st.borderColor || '#E6DCDF'}
              onChange={(val) =>
                onUpdate((sec) => {
                  sec.settings.borderColor = val;
                })
              }
            />
          )}
          <div className="grid grid-cols-2 gap-2">
            <Field label="Border Radius">
              <input
                value={st.borderRadius || '20px'}
                onChange={(e) =>
                  onUpdate((sec) => {
                    sec.settings.borderRadius = e.target.value;
                  })
                }
                className={`${inspectorInputCls} font-mono`}
              />
            </Field>
            <Field label="Box Shadow">
              <CustomSelect
                value={st.boxShadow || 'none'}
                onChange={(v) =>
                  onUpdate((sec) => {
                    sec.settings.boxShadow = v;
                  })
                }
                options={SHADOW_PRESETS.map((s) => ({ value: s.value, label: s.label }))}
              />
            </Field>
          </div>
        </InspectorGroup>

        <InspectorGroup title="Shape Dividers" defaultOpen={false}>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Top Shape">
              <CustomSelect
                value={st.topDivider || 'none'}
                onChange={(v) =>
                  onUpdate((sec) => {
                    sec.settings.topDivider = v;
                  })
                }
                options={SHAPE_DIVIDERS}
              />
            </Field>
            <Field label="Bottom Shape">
              <CustomSelect
                value={st.bottomDivider || 'none'}
                onChange={(v) =>
                  onUpdate((sec) => {
                    sec.settings.bottomDivider = v;
                  })
                }
                options={SHAPE_DIVIDERS}
              />
            </Field>
          </div>
          {(st.topDivider && st.topDivider !== 'none') ||
          (st.bottomDivider && st.bottomDivider !== 'none') ? (
            <ColorSwatchField
              label="Divider Fill Color"
              value={st.dividerColor || '#FAF7F5'}
              onChange={(val) =>
                onUpdate((sec) => {
                  sec.settings.dividerColor = val;
                })
              }
            />
          ) : null}
        </InspectorGroup>

        <InspectorGroup title="Floating & Particle Layers" defaultOpen={Array.isArray(st.floatingLayers) && st.floatingLayers.length > 0}>
          <div className="flex flex-wrap gap-1.5">
            {FLOATING_LAYER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdate((sec) => {
                    const list = Array.isArray(sec.settings.floatingLayers)
                      ? [...sec.settings.floatingLayers]
                      : [];
                    list.push({
                      ...preset.layer,
                      id: `fl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
                    });
                    sec.settings.floatingLayers = list;
                  })
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:border-[#C25972] hover:bg-[#F9EEF1]"
              >
                {preset.label}
              </button>
            ))}
          </div>
          {(Array.isArray(st.floatingLayers) ? st.floatingLayers : []).map((layer, lIdx) => {
            const setLayer = (patch) =>
              onUpdate((sec) => {
                const list = Array.isArray(sec.settings.floatingLayers)
                  ? [...sec.settings.floatingLayers]
                  : [];
                if (list[lIdx]) list[lIdx] = { ...list[lIdx], ...patch };
                sec.settings.floatingLayers = list;
              });
            return (
              <div key={layer.id || lIdx} className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[10px] font-bold uppercase text-slate-600">
                    Layer {lIdx + 1}: {layer.type || 'pill'} {layer.text ? `· ${layer.text}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate((sec) => {
                        sec.settings.floatingLayers = (sec.settings.floatingLayers || []).filter(
                          (_, i) => i !== lIdx
                        );
                      })
                    }
                    className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Type">
                    <CustomSelect
                      value={layer.type || 'pill'}
                      onChange={(v) => setLayer({ type: v })}
                      options={[
                        { value: 'pill', label: 'Pill Badge' },
                        { value: 'text', label: 'Text' },
                        { value: 'orb', label: 'Glow Orb' },
                        { value: 'ring', label: 'Ring' },
                        { value: 'image', label: 'Image' },
                      ]}
                    />
                  </Field>
                  <Field label="Loop Motion">
                    <CustomSelect
                      value={layer.loopAnimation || 'none'}
                      onChange={(v) => setLayer({ loopAnimation: v })}
                      options={LOOP_ANIMATIONS}
                    />
                  </Field>
                </div>
                {(layer.type === 'pill' || layer.type === 'text' || !layer.type) && (
                  <Field label="Text">
                    <input
                      value={layer.text || ''}
                      onChange={(e) => setLayer({ text: e.target.value })}
                      className={inspectorInputCls}
                    />
                  </Field>
                )}
                <div className="grid grid-cols-4 gap-1">
                  {['top', 'right', 'bottom', 'left'].map((posKey) => (
                    <Field key={posKey} label={posKey}>
                      <input
                        value={layer[posKey] || ''}
                        placeholder="auto"
                        onChange={(e) => setLayer({ [posKey]: e.target.value })}
                        className={`${inspectorInputCls} px-1.5 font-mono text-[10px]`}
                      />
                    </Field>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Text / Border">
                    <input
                      value={layer.color || layer.borderColor || ''}
                      placeholder="#bae6fd"
                      onChange={(e) => setLayer({ color: e.target.value, borderColor: e.target.value })}
                      className={`${inspectorInputCls} font-mono text-[10px]`}
                    />
                  </Field>
                  <Field label="BG Color">
                    <input
                      value={layer.bgColor || ''}
                      placeholder="rgba(255,255,255,0.08)"
                      onChange={(e) => setLayer({ bgColor: e.target.value })}
                      className={`${inspectorInputCls} font-mono text-[10px]`}
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Field label="Size">
                    <input
                      value={layer.size || layer.fontSize || ''}
                      placeholder={layer.type === 'orb' ? '240px' : '12px'}
                      onChange={(e) =>
                        setLayer(
                          layer.type === 'orb' || layer.type === 'ring' || layer.type === 'image'
                            ? { size: e.target.value }
                            : { fontSize: e.target.value }
                        )
                      }
                      className={`${inspectorInputCls} font-mono text-[10px]`}
                    />
                  </Field>
                  <Field label="Speed (ms)">
                    <input
                      type="number"
                      step={500}
                      value={layer.loopDurationMs ?? 6000}
                      onChange={(e) => setLayer({ loopDurationMs: Number(e.target.value) })}
                      className={inspectorInputCls}
                    />
                  </Field>
                  <Field label="Opacity">
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      max="1"
                      value={layer.opacity ?? 0.9}
                      onChange={(e) => setLayer({ opacity: Number(e.target.value) })}
                      className={inspectorInputCls}
                    />
                  </Field>
                </div>
                <label className="flex items-center justify-between pt-0.5 text-[10px] text-slate-600">
                  <span>Hide on Mobile</span>
                  <input
                    type="checkbox"
                    checked={Boolean(layer.hideOnMobile)}
                    onChange={(e) => setLayer({ hideOnMobile: e.target.checked })}
                  />
                </label>
              </div>
            );
          })}
        </InspectorGroup>

        <InspectorGroup title="Watermark Layer (Text / Image)">
          <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2">
            <span className="text-[11px] font-semibold text-slate-700">Enable Watermark</span>
            <input
              type="checkbox"
              checked={Boolean(st.watermark?.enabled)}
              onChange={(e) =>
                onUpdate((sec) => {
                  sec.settings.watermark = {
                    ...(sec.settings.watermark || {}),
                    enabled: e.target.checked,
                    type: sec.settings.watermark?.type || 'text',
                    opacity: sec.settings.watermark?.opacity ?? 0.16,
                  };
                })
              }
            />
          </label>
          {st.watermark?.enabled && (
            <div className="space-y-2">
              <Field label="Watermark Type">
                <CustomSelect
                  value={st.watermark?.type || 'text'}
                  onChange={(v) =>
                    onUpdate((sec) => {
                      sec.settings.watermark = { ...(sec.settings.watermark || {}), type: v };
                    })
                  }
                  options={[
                    { value: 'text', label: 'Text Watermark (e.g. 01., Crème)' },
                    { value: 'image', label: 'Image / Logo Watermark' },
                  ]}
                />
              </Field>
              {st.watermark?.type === 'image' ? (
                <>
                  <MediaUploadField
                    label="Watermark Image"
                    value={st.watermark?.image || ''}
                    uploading={uploading}
                    onUploadFile={onUploadImage}
                    onChange={(v) =>
                      onUpdate((sec) => {
                        sec.settings.watermark = { ...(sec.settings.watermark || {}), image: v };
                      })
                    }
                  />
                  <Field label="Width">
                    <input
                      value={st.watermark?.width || '190px'}
                      onChange={(e) =>
                        onUpdate((sec) => {
                          sec.settings.watermark = { ...(sec.settings.watermark || {}), width: e.target.value };
                        })
                      }
                      className={`${inspectorInputCls} font-mono`}
                    />
                  </Field>
                </>
              ) : (
                <>
                  <Field label="Watermark Text">
                    <input
                      value={st.watermark?.text || ''}
                      placeholder="Crème / 01."
                      onChange={(e) =>
                        onUpdate((sec) => {
                          sec.settings.watermark = { ...(sec.settings.watermark || {}), text: e.target.value };
                        })
                      }
                      className={inspectorInputCls}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Font Size">
                      <input
                        value={st.watermark?.fontSize || '120px'}
                        onChange={(e) =>
                          onUpdate((sec) => {
                            sec.settings.watermark = { ...(sec.settings.watermark || {}), fontSize: e.target.value };
                          })
                        }
                        className={`${inspectorInputCls} font-mono`}
                      />
                    </Field>
                    <Field label="Opacity (0–1)">
                      <input
                        type="number"
                        step="0.02"
                        min="0"
                        max="1"
                        value={st.watermark?.opacity ?? 0.16}
                        onChange={(e) =>
                          onUpdate((sec) => {
                            sec.settings.watermark = {
                              ...(sec.settings.watermark || {}),
                              opacity: Number(e.target.value),
                            };
                          })
                        }
                        className={inspectorInputCls}
                      />
                    </Field>
                  </div>
                  <ColorSwatchField
                    label="Text Color"
                    value={st.watermark?.color || '#FF9B93'}
                    onChange={(val) =>
                      onUpdate((sec) => {
                        sec.settings.watermark = { ...(sec.settings.watermark || {}), color: val };
                      })
                    }
                  />
                </>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Field label="Top">
                  <input
                    value={st.watermark?.top || '0px'}
                    placeholder="-32px"
                    onChange={(e) =>
                      onUpdate((sec) => {
                        sec.settings.watermark = { ...(sec.settings.watermark || {}), top: e.target.value };
                      })
                    }
                    className={`${inspectorInputCls} font-mono`}
                  />
                </Field>
                <Field label="Left">
                  <input
                    value={st.watermark?.left || '50%'}
                    placeholder="50%"
                    onChange={(e) =>
                      onUpdate((sec) => {
                        sec.settings.watermark = { ...(sec.settings.watermark || {}), left: e.target.value };
                      })
                    }
                    className={`${inspectorInputCls} font-mono`}
                  />
                </Field>
              </div>
              <Field label="Transform">
                <input
                  value={st.watermark?.transform || 'translateX(-50%)'}
                  placeholder="translateX(-50%)"
                  onChange={(e) =>
                    onUpdate((sec) => {
                      sec.settings.watermark = { ...(sec.settings.watermark || {}), transform: e.target.value };
                    })
                  }
                  className={`${inspectorInputCls} font-mono`}
                />
              </Field>
            </div>
          )}
        </InspectorGroup>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <InspectorGroup title="Responsive Spacing">
        <Field
          label="Padding"
          previewMode={previewMode}
          onPreviewModeChange={onPreviewModeChange}
        >
          <input
            value={getResp(st.padding, previewMode, '48px 24px')}
            onChange={(e) =>
              onUpdate((sec) => {
                sec.settings.padding = setResp(sec.settings.padding, previewMode, e.target.value, '48px 24px');
              })
            }
            placeholder="48px 24px"
            className={`${inspectorInputCls} font-mono`}
          />
          <div className="mt-1 flex flex-wrap gap-1">
            {['0px', '24px 16px', '48px 24px', '72px 32px', '96px 40px'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() =>
                  onUpdate((sec) => {
                    sec.settings.padding = setResp(sec.settings.padding, previewMode, p, '48px 24px');
                  })
                }
                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 hover:border-[#C25972]"
              >
                {p}
              </button>
            ))}
          </div>
        </Field>
        <Field
          label="Margin"
          previewMode={previewMode}
          onPreviewModeChange={onPreviewModeChange}
        >
          <input
            value={getResp(st.margin, previewMode, '')}
            placeholder="0 auto 24px auto"
            onChange={(e) =>
              onUpdate((sec) => {
                sec.settings.margin = setResp(sec.settings.margin, previewMode, e.target.value, '');
              })
            }
            className={`${inspectorInputCls} font-mono`}
          />
        </Field>
      </InspectorGroup>

      <InspectorGroup title="Motion & Entrance">
        <Field label="Entrance Animation">
          <CustomSelect
            value={anim.entrance || 'none'}
            onChange={(v) =>
              onUpdate((sec) => {
                sec.settings.animation = { ...(sec.settings.animation || {}), entrance: v };
              })
            }
            options={ENTRANCE_ANIMATIONS}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Duration (ms)">
            <input
              type="number"
              step={50}
              value={anim.durationMs ?? 450}
              onChange={(e) =>
                onUpdate((sec) => {
                  sec.settings.animation = {
                    ...(sec.settings.animation || {}),
                    durationMs: Number(e.target.value),
                  };
                })
              }
              className={inspectorInputCls}
            />
          </Field>
          <Field label="Delay (ms)">
            <input
              type="number"
              step={50}
              value={anim.delayMs ?? 0}
              onChange={(e) =>
                onUpdate((sec) => {
                  sec.settings.animation = {
                    ...(sec.settings.animation || {}),
                    delayMs: Number(e.target.value),
                  };
                })
              }
              className={inspectorInputCls}
            />
          </Field>
        </div>
        <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5">
          <span className="text-[11px] font-medium text-slate-700">Reveal on Scroll</span>
          <input
            type="checkbox"
            checked={Boolean(anim.scrollReveal)}
            onChange={(e) =>
              onUpdate((sec) => {
                sec.settings.animation = {
                  ...(sec.settings.animation || {}),
                  scrollReveal: e.target.checked,
                };
              })
            }
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Loop Motion">
            <CustomSelect
              value={anim.loop || 'none'}
              onChange={(v) =>
                onUpdate((sec) => {
                  sec.settings.animation = {
                    ...(sec.settings.animation || {}),
                    loop: v,
                  };
                })
              }
              options={LOOP_ANIMATIONS}
            />
          </Field>
          <Field label="Loop Speed (ms)">
            <input
              type="number"
              step={250}
              value={anim.loopDurationMs ?? 5500}
              onChange={(e) =>
                onUpdate((sec) => {
                  sec.settings.animation = {
                    ...(sec.settings.animation || {}),
                    loopDurationMs: Number(e.target.value),
                  };
                })
              }
              className={inspectorInputCls}
            />
          </Field>
        </div>
      </InspectorGroup>

      <InspectorGroup title="Visibility & Attributes" defaultOpen={false}>
        <div className="space-y-1.5">
          {[
            ['desktop', 'Show on Desktop'],
            ['tablet', 'Show on Tablet'],
            ['mobile', 'Show on Mobile'],
          ].map(([k, lbl]) => (
            <label key={k} className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5">
              <span className="text-[11px] text-slate-700">{lbl}</span>
              <input
                type="checkbox"
                checked={vis[k] !== false}
                onChange={(e) =>
                  onUpdate((sec) => {
                    sec.settings.visibility = { ...vis, [k]: e.target.checked };
                  })
                }
              />
            </label>
          ))}
        </div>
        <Field label="User Visibility">
          <CustomSelect
            value={vis.auth || 'ALL'}
            onChange={(v) =>
              onUpdate((sec) => {
                sec.settings.visibility = { ...vis, auth: v };
              })
            }
            options={[
              { value: 'ALL', label: 'Everyone' },
              { value: 'LOGGED_IN', label: 'Logged-in Customers Only' },
              { value: 'GUEST', label: 'Logged-out Guests Only' },
            ]}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="HTML Anchor ID">
            <input
              value={st.anchorId || ''}
              placeholder="e.g. faq"
              onChange={(e) =>
                onUpdate((sec) => {
                  sec.settings.anchorId = e.target.value.replace(/^#/, '');
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <Field label="CSS Class">
            <input
              value={st.cssClass || ''}
              onChange={(e) =>
                onUpdate((sec) => {
                  sec.settings.cssClass = e.target.value;
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
        </div>
        <Field label="Scoped Custom CSS (use `selector`)">
          <textarea
            rows={3}
            value={st.customCss || ''}
            placeholder="selector { backdrop-filter: blur(8px); }"
            onChange={(e) =>
              onUpdate((sec) => {
                sec.settings.customCss = e.target.value;
              })
            }
            className={`${inspectorAreaCls} font-mono text-[11px]`}
          />
        </Field>
      </InspectorGroup>
    </div>
  );
}

// ============================================================================
// 2. COLUMN INSPECTOR
// ============================================================================
export function ColumnInspectorPanel({
  column,
  tab,
  previewMode,
  onPreviewModeChange,
  onUpdate,
  onUploadImage,
  uploading,
}) {
  const st = column.settings || {};
  const bg = st.background || { type: 'none', color: '' };

  if (tab === 'CONTENT') {
    return (
      <div className="space-y-3">
        <InspectorGroup title="Flex Item / Container">
          <Field label="Width Mode">
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'auto', label: 'Auto' },
                { id: 'grow', label: 'Grow' },
                { id: 'percent', label: '%' },
                { id: 'fixed', label: 'Fixed' },
              ].map((m) => {
                const isAct = (st.widthMode || 'percent') === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onUpdate((col) => {
                        col.settings = { ...(col.settings || {}), widthMode: m.id };
                      })
                    }
                    className={`rounded-lg border px-1.5 py-1.5 text-[10.5px] font-bold transition ${
                      isAct
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </Field>

          {(st.widthMode || 'percent') === 'percent' && (
            <Field label={`Column Width (${Math.round(column.widthPct || 100)}%)`}>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(column.widthPct || 100)}
                  onChange={(e) =>
                    onUpdate((col) => {
                      col.widthPct = Number(e.target.value);
                    })
                  }
                  className="flex-1 accent-indigo-600"
                />
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={Math.round(column.widthPct || 100)}
                  onChange={(e) =>
                    onUpdate((col) => {
                      col.widthPct = Number(e.target.value);
                    })
                  }
                  className="h-8 w-16 rounded-lg border border-slate-200 px-2 font-mono text-xs"
                />
              </div>
            </Field>
          )}

          {st.widthMode === 'fixed' && (
            <Field label="Fixed Width">
              <input
                value={st.fixedWidth || '280px'}
                placeholder="280px"
                onChange={(e) =>
                  onUpdate((col) => {
                    col.settings = { ...(col.settings || {}), fixedWidth: e.target.value };
                  })
                }
                className={`${inspectorInputCls} font-mono`}
              />
            </Field>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Field label="Max Width">
              <input
                value={st.maxWidth || ''}
                placeholder="none"
                onChange={(e) =>
                  onUpdate((col) => {
                    col.settings = { ...(col.settings || {}), maxWidth: e.target.value };
                  })
                }
                className={`${inspectorInputCls} font-mono`}
              />
            </Field>
            <Field label="Inner Direction">
              <CustomSelect
                value={
                  typeof st.flexDirection === 'object'
                    ? st.flexDirection?.desktop || 'column'
                    : st.flexDirection || 'column'
                }
                onChange={(v) =>
                  onUpdate((col) => {
                    col.settings = { ...(col.settings || {}), flexDirection: v };
                  })
                }
                options={[
                  { value: 'column', label: 'Column ↓' },
                  { value: 'row', label: 'Row →' },
                ]}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Field label="Justify">
              <CustomSelect
                value={st.justifyContent || st.verticalAlign || 'flex-start'}
                onChange={(v) =>
                  onUpdate((col) => {
                    col.settings = { ...(col.settings || {}), justifyContent: v, verticalAlign: v };
                  })
                }
                options={[
                  { value: 'flex-start', label: 'Start' },
                  { value: 'center', label: 'Center' },
                  { value: 'flex-end', label: 'End' },
                  { value: 'space-between', label: 'Between' },
                ]}
              />
            </Field>
            <Field label="Align Items">
              <CustomSelect
                value={st.alignItems || 'stretch'}
                onChange={(v) =>
                  onUpdate((col) => {
                    col.settings = { ...(col.settings || {}), alignItems: v };
                  })
                }
                options={[
                  { value: 'flex-start', label: 'Start' },
                  { value: 'center', label: 'Center' },
                  { value: 'flex-end', label: 'End' },
                  { value: 'stretch', label: 'Stretch' },
                ]}
              />
            </Field>
          </div>

          <Field label="Responsive Visibility">
            <div className="flex gap-1.5">
              {[
                ['desktop', 'Desktop'],
                ['tablet', 'Tablet'],
                ['mobile', 'Mobile'],
              ].map(([dev, label]) => {
                const visible = st.visibility?.[dev] !== false;
                return (
                  <button
                    key={dev}
                    type="button"
                    onClick={() =>
                      onUpdate((col) => {
                        const prev = col.settings?.visibility || { desktop: true, tablet: true, mobile: true };
                        col.settings = {
                          ...(col.settings || {}),
                          visibility: { ...prev, [dev]: !visible },
                        };
                      })
                    }
                    className={`flex-1 rounded-lg border py-1.5 text-[10px] font-bold transition ${
                      visible
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-rose-200 bg-rose-50 text-rose-600 line-through'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </Field>
          <Field label="Widget Gap">
            <input
              value={st.widgetGap || ''}
              placeholder="12px"
              onChange={(e) =>
                onUpdate((col) => {
                  col.settings = { ...(col.settings || {}), widgetGap: e.target.value };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2">
            <span className="text-[11px] font-medium text-slate-700">Sticky Column on Scroll</span>
            <input
              type="checkbox"
              checked={Boolean(st.sticky)}
              onChange={(e) =>
                onUpdate((col) => {
                  col.settings = { ...(col.settings || {}), sticky: e.target.checked };
                })
              }
            />
          </label>
        </InspectorGroup>
      </div>
    );
  }

  if (tab === 'STYLE') {
    return (
      <div className="space-y-3">
        <InspectorGroup title="Column Background">
          <Field label="Type">
            <CustomSelect
              value={bg.type || 'none'}
              onChange={(v) =>
                onUpdate((col) => {
                  col.settings = {
                    ...(col.settings || {}),
                    background: { ...(col.settings?.background || {}), type: v },
                  };
                })
              }
              options={[
                { value: 'none', label: 'Transparent' },
                { value: 'color', label: 'Solid Color' },
                { value: 'gradient', label: 'Linear Gradient' },
                { value: 'image', label: 'Image' },
              ]}
            />
          </Field>
          {bg.type === 'color' && (
            <ColorSwatchField
              label="Background Color"
              value={bg.color || '#FFFFFF'}
              onChange={(val) =>
                onUpdate((col) => {
                  col.settings = {
                    ...(col.settings || {}),
                    background: { ...(col.settings?.background || {}), type: 'color', color: val },
                  };
                })
              }
            />
          )}
          {bg.type === 'gradient' && (
            <>
              <ColorSwatchField
                label="From"
                value={bg.gradientFrom || '#FAF7F5'}
                onChange={(val) =>
                  onUpdate((col) => {
                    col.settings = {
                      ...(col.settings || {}),
                      background: { ...(col.settings?.background || {}), gradientFrom: val },
                    };
                  })
                }
              />
              <ColorSwatchField
                label="To"
                value={bg.gradientTo || '#F9EEF1'}
                onChange={(val) =>
                  onUpdate((col) => {
                    col.settings = {
                      ...(col.settings || {}),
                      background: { ...(col.settings?.background || {}), gradientTo: val },
                    };
                  })
                }
              />
            </>
          )}
          {bg.type === 'image' && (
            <MediaUploadField
              label="Column Image"
              value={bg.image || ''}
              uploading={uploading}
              onUploadFile={onUploadImage}
              onChange={(val) =>
                onUpdate((col) => {
                  col.settings = {
                    ...(col.settings || {}),
                    background: { ...(col.settings?.background || {}), image: val },
                  };
                })
              }
            />
          )}
        </InspectorGroup>

        <InspectorGroup title="Border & Shadow">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Border">
              <CustomSelect
                value={st.borderStyle || 'none'}
                onChange={(v) =>
                  onUpdate((col) => {
                    col.settings = { ...(col.settings || {}), borderStyle: v };
                  })
                }
                options={[
                  { value: 'none', label: 'None' },
                  { value: 'solid', label: 'Solid' },
                  { value: 'dashed', label: 'Dashed' },
                ]}
              />
            </Field>
            <Field label="Radius">
              <input
                value={st.borderRadius || '16px'}
                onChange={(e) =>
                  onUpdate((col) => {
                    col.settings = { ...(col.settings || {}), borderRadius: e.target.value };
                  })
                }
                className={`${inspectorInputCls} font-mono`}
              />
            </Field>
          </div>
          {st.borderStyle && st.borderStyle !== 'none' && (
            <ColorSwatchField
              label="Border Color"
              value={st.borderColor || '#E6DCDF'}
              onChange={(val) =>
                onUpdate((col) => {
                  col.settings = { ...(col.settings || {}), borderColor: val };
                })
              }
            />
          )}
          <Field label="Box Shadow">
            <CustomSelect
              value={st.boxShadow || 'none'}
              onChange={(v) =>
                onUpdate((col) => {
                  col.settings = { ...(col.settings || {}), boxShadow: v };
                })
              }
              options={SHADOW_PRESETS.map((s) => ({ value: s.value, label: s.label }))}
            />
          </Field>
        </InspectorGroup>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <InspectorGroup title="Column Spacing">
        <Field label="Padding" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
          <input
            value={getResp(st.padding, previewMode, '')}
            placeholder="20px"
            onChange={(e) =>
              onUpdate((col) => {
                col.settings = {
                  ...(col.settings || {}),
                  padding: setResp(col.settings?.padding, previewMode, e.target.value, ''),
                };
              })
            }
            className={`${inspectorInputCls} font-mono`}
          />
        </Field>
        <Field label="Scoped Custom CSS">
          <textarea
            rows={3}
            value={st.customCss || ''}
            placeholder="selector { ... }"
            onChange={(e) =>
              onUpdate((col) => {
                col.settings = { ...(col.settings || {}), customCss: e.target.value };
              })
            }
            className={`${inspectorAreaCls} font-mono text-[11px]`}
          />
        </Field>
      </InspectorGroup>
    </div>
  );
}

// ============================================================================
// 3. WIDGET STYLE INSPECTOR (Presets + Skins + Typography + Colors + Frame + Hover)
// ============================================================================
export function WidgetStylePanel({
  widget,
  previewMode,
  onPreviewModeChange,
  onUpdate,
  onUploadImage,
  uploading,
}) {
  const s = widget.style || {};
  const specificPresets = WIDGET_DESIGN_PRESETS[widget.widgetType] || [];
  const currentAlign = getResp(s.align, previewMode, 'left');

  const applyUniversalFrame = (preset) => {
    onUpdate((w) => {
      const ps = preset.style;
      w.style = {
        ...(w.style || {}),
        backgroundType: ps.backgroundType,
        wrapperBg: ps.backgroundColor || '',
        gradientAngle: ps.gradientAngle,
        gradientFrom: ps.gradientFrom,
        gradientTo: ps.gradientTo,
        padding: ps.padding ? JSON.parse(JSON.stringify(ps.padding)) : w.style?.padding,
        borderStyle: ps.borderStyle,
        borderWidth: ps.borderWidth,
        borderColor: ps.borderColor,
        wrapperRadius: ps.borderRadius,
        boxShadow: ps.boxShadow,
        ...(ps.color ? { color: ps.color } : {}),
        ...(ps.hoverEffect ? { hoverEffect: ps.hoverEffect } : {}),
      };
    });
  };

  return (
    <div className="space-y-3">
      {specificPresets.length > 0 && (
        <InspectorGroup title="Built-in Widget Designs" badge={`${specificPresets.length} Skins`}>
          <div className="grid grid-cols-2 gap-1.5">
            {specificPresets.map((preset) => {
              const isActive =
                preset.content?.skin && widget.content?.skin === preset.content.skin;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onUpdate((w) => {
                      if (preset.content) {
                        w.content = { ...(w.content || {}), ...JSON.parse(JSON.stringify(preset.content)) };
                      }
                      if (preset.style) {
                        w.style = { ...(w.style || {}), ...JSON.parse(JSON.stringify(preset.style)) };
                      }
                    })
                  }
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                    isActive
                      ? 'border-[#C25972] bg-[#F9EEF1] text-[#1F171A]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-[#C25972]'
                  }`}
                >
                  <Sliders className="h-3 w-3 shrink-0 text-[#C25972]" />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </InspectorGroup>
      )}

      <InspectorGroup title="Card & Surface Presets" badge="1-Click" defaultOpen={specificPresets.length === 0}>
        <div className="grid grid-cols-2 gap-1.5">
          {UNIVERSAL_WIDGET_STYLES.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyUniversalFrame(preset)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-left text-[11px] font-semibold text-slate-700 transition hover:border-[#C25972]"
            >
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-slate-300"
                style={{ background: preset.previewBg }}
              />
              <span className="truncate">{preset.label}</span>
            </button>
          ))}
        </div>
      </InspectorGroup>

      <InspectorGroup title="Alignment & Colors">
        <Field label="Alignment" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {[
              { val: 'left', icon: AlignLeft, label: 'Left' },
              { val: 'center', icon: AlignCenter, label: 'Center' },
              { val: 'right', icon: AlignRight, label: 'Right' },
            ].map(({ val, icon: Icon, label }) => (
              <button
                key={val}
                type="button"
                onClick={() =>
                  onUpdate((w) => {
                    w.style.align = setResp(w.style?.align, previewMode, val, 'left');
                  })
                }
                className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-semibold transition ${
                  currentAlign === val
                    ? 'bg-white text-[#1F171A] shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </Field>

        <ColorSwatchField
          label="Primary / Text Color"
          value={s.color || ''}
          onChange={(val) =>
            onUpdate((w) => {
              w.style.color = val;
            })
          }
        />

        <ColorSwatchField
          label="Element / Accent Color"
          value={s.backgroundColor || ''}
          placeholder="Widget fill / accent"
          onChange={(val) =>
            onUpdate((w) => {
              w.style.backgroundColor = val;
            })
          }
        />
      </InspectorGroup>

      <InspectorGroup title="Typography" defaultOpen={widget.widgetType === 'HEADING' || widget.widgetType === 'RICH_TEXT'}>
        <Field label="Font Family">
          <CustomSelect
            value={s.fontFamily || ''}
            onChange={(v) =>
              onUpdate((w) => {
                w.style.fontFamily = v;
              })
            }
            options={FONT_FAMILIES}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Font Size" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
            <input
              value={getResp(s.fontSize, previewMode, '')}
              placeholder="e.g. 28px"
              onChange={(e) =>
                onUpdate((w) => {
                  w.style.fontSize = setResp(w.style?.fontSize, previewMode, e.target.value, '');
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <Field label="Font Weight">
            <CustomSelect
              value={s.fontWeight || '700'}
              onChange={(v) =>
                onUpdate((w) => {
                  w.style.fontWeight = v;
                })
              }
              options={[
                { value: '400', label: '400 Regular' },
                { value: '500', label: '500 Medium' },
                { value: '600', label: '600 SemiBold' },
                { value: '700', label: '700 Bold' },
                { value: '800', label: '800 ExtraBold' },
              ]}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Line Height">
            <input
              value={s.lineHeight || ''}
              placeholder="1.4"
              onChange={(e) =>
                onUpdate((w) => {
                  w.style.lineHeight = e.target.value;
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <Field label="Letter Spacing">
            <input
              value={s.letterSpacing || ''}
              placeholder="0.02em"
              onChange={(e) =>
                onUpdate((w) => {
                  w.style.letterSpacing = e.target.value;
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Transform">
            <CustomSelect
              value={s.textTransform || ''}
              onChange={(v) =>
                onUpdate((w) => {
                  w.style.textTransform = v;
                })
              }
              options={[
                { value: '', label: 'Normal' },
                { value: 'uppercase', label: 'UPPERCASE' },
                { value: 'capitalize', label: 'Capitalize' },
                { value: 'lowercase', label: 'lowercase' },
              ]}
            />
          </Field>
          <Field label="Font Style">
            <CustomSelect
              value={s.fontStyle || 'normal'}
              onChange={(v) =>
                onUpdate((w) => {
                  w.style.fontStyle = v;
                })
              }
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'italic', label: 'Italic' },
              ]}
            />
          </Field>
        </div>
      </InspectorGroup>

      <InspectorGroup title="Container Frame & Border" defaultOpen={false}>
        <Field label="Container Background">
          <CustomSelect
            value={s.backgroundType || 'none'}
            onChange={(v) =>
              onUpdate((w) => {
                w.style.backgroundType = v;
              })
            }
            options={[
              { value: 'none', label: 'None' },
              { value: 'color', label: 'Solid Color' },
              { value: 'gradient', label: 'Gradient' },
              { value: 'image', label: 'Background Image' },
            ]}
          />
        </Field>
        {s.backgroundType === 'color' && (
          <ColorSwatchField
            label="Container Fill"
            value={s.wrapperBg || '#FFFFFF'}
            onChange={(val) =>
              onUpdate((w) => {
                w.style.wrapperBg = val;
              })
            }
          />
        )}
        {s.backgroundType === 'gradient' && (
          <>
            <ColorSwatchField
              label="Gradient Start"
              value={s.gradientFrom || '#1F171A'}
              onChange={(val) =>
                onUpdate((w) => {
                  w.style.gradientFrom = val;
                })
              }
            />
            <ColorSwatchField
              label="Gradient End"
              value={s.gradientTo || '#C25972'}
              onChange={(val) =>
                onUpdate((w) => {
                  w.style.gradientTo = val;
                })
              }
            />
          </>
        )}
        {s.backgroundType === 'image' && (
          <MediaUploadField
            label="Background Image"
            value={s.backgroundImage || ''}
            uploading={uploading}
            onUploadFile={onUploadImage}
            onChange={(val) =>
              onUpdate((w) => {
                w.style.backgroundImage = val;
              })
            }
          />
        )}

        <Field label="Inner Padding" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
          <input
            value={getResp(s.padding, previewMode, '')}
            placeholder="e.g. 24px"
            onChange={(e) =>
              onUpdate((w) => {
                w.style.padding = setResp(w.style?.padding, previewMode, e.target.value, '');
              })
            }
            className={`${inspectorInputCls} font-mono`}
          />
        </Field>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Border Style">
            <CustomSelect
              value={s.borderStyle || 'none'}
              onChange={(v) =>
                onUpdate((w) => {
                  w.style.borderStyle = v;
                })
              }
              options={[
                { value: 'none', label: 'None' },
                { value: 'solid', label: 'Solid' },
                { value: 'dashed', label: 'Dashed' },
                { value: 'dotted', label: 'Dotted' },
              ]}
            />
          </Field>
          <Field label="Border Width">
            <input
              value={s.borderWidth || '1px'}
              onChange={(e) =>
                onUpdate((w) => {
                  w.style.borderWidth = e.target.value;
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
        </div>
        {s.borderStyle && s.borderStyle !== 'none' && (
          <ColorSwatchField
            label="Border Color"
            value={s.borderColor || '#E6DCDF'}
            onChange={(val) =>
              onUpdate((w) => {
                w.style.borderColor = val;
              })
            }
          />
        )}
        <div className="grid grid-cols-2 gap-2">
          <Field label="Corner Radius">
            <input
              value={s.wrapperRadius || s.borderRadius || ''}
              placeholder="16px"
              onChange={(e) =>
                onUpdate((w) => {
                  w.style.wrapperRadius = e.target.value;
                  w.style.borderRadius = e.target.value;
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <Field label="Box Shadow">
            <CustomSelect
              value={s.boxShadow || 'none'}
              onChange={(v) =>
                onUpdate((w) => {
                  w.style.boxShadow = v;
                })
              }
              options={SHADOW_PRESETS.map((sh) => ({ value: sh.value, label: sh.label }))}
            />
          </Field>
        </div>
        <Field label={`Opacity (${s.opacity ?? 100}%)`}>
          <input
            type="range"
            min={10}
            max={100}
            value={s.opacity ?? 100}
            onChange={(e) =>
              onUpdate((w) => {
                w.style.opacity = Number(e.target.value);
              })
            }
            className="w-full accent-[#C25972]"
          />
        </Field>
      </InspectorGroup>

      <InspectorGroup title="Hover State & Interaction" defaultOpen={false}>
        <Field label="Hover Motion">
          <CustomSelect
            value={s.hoverEffect || 'none'}
            onChange={(v) =>
              onUpdate((w) => {
                w.style.hoverEffect = v;
              })
            }
            options={HOVER_EFFECTS}
          />
        </Field>
        <ColorSwatchField
          label="Hover Text Color"
          value={s.hoverColor || ''}
          onChange={(val) =>
            onUpdate((w) => {
              w.style.hoverColor = val;
            })
          }
        />
        <ColorSwatchField
          label="Hover Background"
          value={s.hoverBg || ''}
          onChange={(val) =>
            onUpdate((w) => {
              w.style.hoverBg = val;
            })
          }
        />
      </InspectorGroup>

      <button
        type="button"
        onClick={() =>
          onUpdate((w) => {
            w.style = { align: { desktop: 'left', mobile: 'left' }, color: '#1F171A' };
          })
        }
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
      >
        <RotateCcw className="h-3 w-3" /> Reset Widget Style
      </button>
    </div>
  );
}

// ============================================================================
// 4. WIDGET ADVANCED INSPECTOR
// ============================================================================
export function WidgetAdvancedPanel({
  widget,
  previewMode,
  onPreviewModeChange,
  onUpdate,
}) {
  const adv = widget.advanced || {};
  const vis = adv.visibility || { desktop: true, tablet: true, mobile: true, auth: 'ALL' };
  const anim = adv.animation || { entrance: 'none', durationMs: 450, delayMs: 0 };

  return (
    <div className="space-y-3">
      <InspectorGroup title="Spacing & Dimensions">
        <Field label="Outer Margin" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
          <input
            value={getResp(adv.margin, previewMode, '0 0 12px 0')}
            placeholder="0 0 16px 0"
            onChange={(e) =>
              onUpdate((w) => {
                w.advanced = {
                  ...(w.advanced || {}),
                  margin: setResp(w.advanced?.margin, previewMode, e.target.value, '0 0 12px 0'),
                };
              })
            }
            className={`${inspectorInputCls} font-mono`}
          />
          <div className="mt-1 flex flex-wrap gap-1">
            {['0', '0 0 12px 0', '0 0 24px 0', '16px 0', '0 auto 20px auto'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  onUpdate((w) => {
                    w.advanced = {
                      ...(w.advanced || {}),
                      margin: setResp(w.advanced?.margin, previewMode, m, '0 0 12px 0'),
                    };
                  })
                }
                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 hover:border-[#C25972]"
              >
                {m}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Width">
            <input
              value={adv.width || ''}
              placeholder="auto / 100%"
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = { ...(w.advanced || {}), width: e.target.value };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <Field label="Max Width">
            <input
              value={adv.maxWidth || ''}
              placeholder="e.g. 680px"
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = { ...(w.advanced || {}), maxWidth: e.target.value };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
        </div>
        <Field label="Z-Index">
          <input
            type="number"
            value={adv.zIndex ?? ''}
            placeholder="auto"
            onChange={(e) =>
              onUpdate((w) => {
                w.advanced = {
                  ...(w.advanced || {}),
                  zIndex: e.target.value === '' ? '' : Number(e.target.value),
                };
              })
            }
            className={inspectorInputCls}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Position" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
            <CustomSelect
              value={getResp(adv.position, previewMode, '')}
              onChange={(v) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    position: setResp(w.advanced?.position, previewMode, v, ''),
                  };
                })
              }
              options={[
                { value: '', label: 'Default (static)' },
                { value: 'relative', label: 'Relative' },
                { value: 'absolute', label: 'Absolute' },
              ]}
            />
          </Field>
          <Field label="Overflow">
            <CustomSelect
              value={adv.overflow || ''}
              onChange={(v) =>
                onUpdate((w) => {
                  w.advanced = { ...(w.advanced || {}), overflow: v };
                })
              }
              options={[
                { value: '', label: 'Default' },
                { value: 'visible', label: 'Visible (allow overlap)' },
                { value: 'hidden', label: 'Hidden (clip)' },
              ]}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Top" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
            <input
              value={getResp(adv.top, previewMode, '')}
              placeholder="-24px"
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    top: setResp(w.advanced?.top, previewMode, e.target.value, ''),
                  };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <Field label="Left" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
            <input
              value={getResp(adv.left, previewMode, '')}
              placeholder="0px"
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    left: setResp(w.advanced?.left, previewMode, e.target.value, ''),
                  };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Right" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
            <input
              value={getResp(adv.right, previewMode, '')}
              placeholder="auto"
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    right: setResp(w.advanced?.right, previewMode, e.target.value, ''),
                  };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <Field label="Bottom" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
            <input
              value={getResp(adv.bottom, previewMode, '')}
              placeholder="auto"
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    bottom: setResp(w.advanced?.bottom, previewMode, e.target.value, ''),
                  };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
        </div>
        <Field label="Transform (e.g. translateY(-10px))" previewMode={previewMode} onPreviewModeChange={onPreviewModeChange}>
          <input
            value={getResp(adv.transform, previewMode, '')}
            placeholder="translateY(-10px) scale(1.02)"
            onChange={(e) =>
              onUpdate((w) => {
                w.advanced = {
                  ...(w.advanced || {}),
                  transform: setResp(w.advanced?.transform, previewMode, e.target.value, ''),
                };
              })
            }
            className={`${inspectorInputCls} font-mono`}
          />
        </Field>
      </InspectorGroup>

      <InspectorGroup title="Entrance Animation">
        <Field label="Effect">
          <CustomSelect
            value={anim.entrance || 'none'}
            onChange={(v) =>
              onUpdate((w) => {
                w.advanced = {
                  ...(w.advanced || {}),
                  animation: { ...(w.advanced?.animation || {}), entrance: v },
                };
              })
            }
            options={ENTRANCE_ANIMATIONS}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Duration (ms)">
            <input
              type="number"
              step={50}
              value={anim.durationMs ?? 450}
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    animation: {
                      ...(w.advanced?.animation || {}),
                      durationMs: Number(e.target.value),
                    },
                  };
                })
              }
              className={inspectorInputCls}
            />
          </Field>
          <Field label="Delay (ms)">
            <input
              type="number"
              step={50}
              value={anim.delayMs ?? 0}
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    animation: {
                      ...(w.advanced?.animation || {}),
                      delayMs: Number(e.target.value),
                    },
                  };
                })
              }
              className={inspectorInputCls}
            />
          </Field>
        </div>
        <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5">
          <span className="text-[11px] font-medium text-slate-700">Reveal on Scroll</span>
          <input
            type="checkbox"
            checked={Boolean(anim.scrollReveal)}
            onChange={(e) =>
              onUpdate((w) => {
                w.advanced = {
                  ...(w.advanced || {}),
                  animation: {
                    ...(w.advanced?.animation || {}),
                    scrollReveal: e.target.checked,
                  },
                };
              })
            }
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Loop Motion">
            <CustomSelect
              value={anim.loop || 'none'}
              onChange={(v) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    animation: {
                      ...(w.advanced?.animation || {}),
                      loop: v,
                    },
                  };
                })
              }
              options={LOOP_ANIMATIONS}
            />
          </Field>
          <Field label="Loop Speed (ms)">
            <input
              type="number"
              step={250}
              value={anim.loopDurationMs ?? 5500}
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    animation: {
                      ...(w.advanced?.animation || {}),
                      loopDurationMs: Number(e.target.value),
                    },
                  };
                })
              }
              className={inspectorInputCls}
            />
          </Field>
        </div>
      </InspectorGroup>

      <InspectorGroup title="Responsive & Auth Visibility">
        <div className="space-y-1.5">
          {[
            ['desktop', 'Visible on Desktop'],
            ['tablet', 'Visible on Tablet'],
            ['mobile', 'Visible on Mobile'],
          ].map(([k, lbl]) => (
            <label key={k} className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5">
              <span className="text-[11px] text-slate-700">{lbl}</span>
              <input
                type="checkbox"
                checked={vis[k] !== false}
                onChange={(e) =>
                  onUpdate((w) => {
                    w.advanced = {
                      ...(w.advanced || {}),
                      visibility: { ...vis, [k]: e.target.checked },
                    };
                  })
                }
              />
            </label>
          ))}
        </div>
        <Field label="Audience Rule">
          <CustomSelect
            value={vis.auth || 'ALL'}
            onChange={(v) =>
              onUpdate((w) => {
                w.advanced = {
                  ...(w.advanced || {}),
                  visibility: { ...vis, auth: v },
                };
              })
            }
            options={[
              { value: 'ALL', label: 'Everyone' },
              { value: 'LOGGED_IN', label: 'Logged-in Customers Only' },
              { value: 'GUEST', label: 'Guests Only' },
            ]}
          />
        </Field>
      </InspectorGroup>

      <InspectorGroup title="HTML Anchor & Custom CSS" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="HTML ID (#anchor)">
            <input
              value={adv.anchorId || ''}
              placeholder="pricing"
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = {
                    ...(w.advanced || {}),
                    anchorId: e.target.value.replace(/^#/, ''),
                  };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
          <Field label="CSS Classes">
            <input
              value={adv.cssClass || ''}
              placeholder="my-card"
              onChange={(e) =>
                onUpdate((w) => {
                  w.advanced = { ...(w.advanced || {}), cssClass: e.target.value };
                })
              }
              className={`${inspectorInputCls} font-mono`}
            />
          </Field>
        </div>
        <Field label="Scoped Custom CSS (`selector { ... }`)">
          <textarea
            rows={4}
            value={adv.customCss || ''}
            placeholder={'selector {\n  letter-spacing: -0.01em;\n}'}
            onChange={(e) =>
              onUpdate((w) => {
                w.advanced = { ...(w.advanced || {}), customCss: e.target.value };
              })
            }
            className={`${inspectorAreaCls} font-mono text-[11px]`}
          />
        </Field>
      </InspectorGroup>
    </div>
  );
}
