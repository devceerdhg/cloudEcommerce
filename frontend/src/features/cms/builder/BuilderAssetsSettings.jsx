import { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Field, inspectorInputCls } from './InspectorControls';

const QUICK_GOOGLE_FONTS = [
  'Domine',
  'Montserrat',
  'Hind Siliguri',
  'Noto Sans Bengali',
  'Playfair Display',
  'Poppins',
  'Inter',
  'Plus Jakarta Sans',
];

export function BuilderAssetsSettings({ pageSettings = {}, onPatchPageSettings }) {
  const [gFontInput, setGFontInput] = useState('');
  const [cFontName, setCFontName] = useState('');
  const [cFontUrl, setCFontUrl] = useState('');
  const [cFontWeight, setCFontWeight] = useState('400');
  const [iconName, setIconName] = useState('');
  const [iconUrl, setIconUrl] = useState('');

  const googleFonts = Array.isArray(pageSettings.googleFonts) ? pageSettings.googleFonts : [];
  const customFonts = Array.isArray(pageSettings.customFonts) ? pageSettings.customFonts : [];
  const customIcons = Array.isArray(pageSettings.customIcons) ? pageSettings.customIcons : [];

  const toggleGoogleFont = (fontName) => {
    const clean = String(fontName || '').trim();
    if (!clean) return;
    if (googleFonts.includes(clean)) {
      onPatchPageSettings({ googleFonts: googleFonts.filter((f) => f !== clean) });
    } else {
      onPatchPageSettings({ googleFonts: [...googleFonts, clean] });
    }
  };

  const addGoogleFont = () => {
    const clean = gFontInput.trim();
    if (!clean) return;
    if (!googleFonts.includes(clean)) {
      onPatchPageSettings({ googleFonts: [...googleFonts, clean] });
    }
    setGFontInput('');
  };

  const addCustomFont = () => {
    const name = cFontName.trim();
    const url = cFontUrl.trim();
    if (!name || !url) {
      toast.error('Enter both font name and .woff2/.ttf/.otf URL');
      return;
    }
    if (!/^(?:https?:\/\/|\/uploads\/)/i.test(url)) {
      toast.error('Font URL must start with https://, http://, or /uploads/');
      return;
    }
    onPatchPageSettings({
      customFonts: [
        ...customFonts,
        { id: `cf_${Date.now()}`, name, url, weight: cFontWeight || '400' },
      ],
    });
    setCFontName('');
    setCFontUrl('');
    setCFontWeight('400');
    toast.success(`Custom font "${name}" added`);
  };

  const addCustomIcon = () => {
    const name = iconName.trim();
    const url = iconUrl.trim();
    if (!name || !url) {
      toast.error('Enter both icon name and SVG/PNG URL');
      return;
    }
    onPatchPageSettings({
      customIcons: [
        ...customIcons,
        { id: `ci_${Date.now()}`, name, url },
      ],
    });
    setIconName('');
    setIconUrl('');
    toast.success(`Custom icon "${name}" added`);
  };

  return (
    <div className="space-y-4 border-t border-slate-200 pt-3">
      {/* Dynamic Google Fonts */}
      <Field label="Google Fonts (auto-loaded on page)">
        <div className="mb-1.5 flex flex-wrap gap-1">
          {QUICK_GOOGLE_FONTS.map((f) => {
            const active = googleFonts.includes(f);
            return (
              <button
                key={f}
                type="button"
                onClick={() => toggleGoogleFont(f)}
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                  active
                    ? 'border-[#C25972] bg-[#C25972] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-[#C25972]'
                }`}
              >
                {active ? `✓ ${f}` : `+ ${f}`}
              </button>
            );
          })}
        </div>
        <div className="flex gap-1.5">
          <input
            value={gFontInput}
            onChange={(e) => setGFontInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addGoogleFont())}
            placeholder="Custom Google Font name..."
            className={inspectorInputCls}
          />
          <button
            type="button"
            onClick={addGoogleFont}
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#1F171A] px-2.5 text-[10px] font-bold text-white hover:bg-[#C25972]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        {googleFonts.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {googleFonts.map((f) => (
              <span
                key={f}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
              >
                {f}
                <button
                  type="button"
                  onClick={() => toggleGoogleFont(f)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </Field>

      {/* Custom Uploaded / External Fonts (@font-face) */}
      <Field label="Custom Fonts (@font-face URL)">
        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
          <input
            value={cFontName}
            onChange={(e) => setCFontName(e.target.value)}
            placeholder="Font family name (e.g. SolaimanLipi)"
            className={inspectorInputCls}
          />
          <input
            value={cFontUrl}
            onChange={(e) => setCFontUrl(e.target.value)}
            placeholder="https://... or /uploads/font.woff2"
            className={`${inspectorInputCls} font-mono text-[10px]`}
          />
          <div className="flex gap-1.5">
            <input
              value={cFontWeight}
              onChange={(e) => setCFontWeight(e.target.value)}
              placeholder="Weight (400)"
              className={`${inspectorInputCls} w-24`}
            />
            <button
              type="button"
              onClick={addCustomFont}
              className="flex-1 rounded-lg bg-[#1F171A] py-1.5 text-[10px] font-bold text-white hover:bg-[#C25972]"
            >
              + Add Custom Font
            </button>
          </div>
        </div>
        {customFonts.length > 0 && (
          <div className="mt-1.5 space-y-1">
            {customFonts.map((cf, idx) => (
              <div
                key={cf.id || idx}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-800">{cf.name} ({cf.weight || '400'})</p>
                  <p className="truncate font-mono text-[9px] text-slate-500">{cf.url}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onPatchPageSettings({
                      customFonts: customFonts.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-rose-600 hover:bg-rose-50 rounded p-1"
                  title="Remove font"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Field>

      {/* Custom Icons Library */}
      <Field label="Custom Icons (SVG / PNG Library)">
        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
          <input
            value={iconName}
            onChange={(e) => setIconName(e.target.value)}
            placeholder="Icon label (e.g. Organic Leaf)"
            className={inspectorInputCls}
          />
          <div className="flex gap-1.5">
            <input
              value={iconUrl}
              onChange={(e) => setIconUrl(e.target.value)}
              placeholder="https://... or /uploads/icon.svg"
              className={`${inspectorInputCls} font-mono text-[10px]`}
            />
            <button
              type="button"
              onClick={addCustomIcon}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#1F171A] px-2.5 text-[10px] font-bold text-white hover:bg-[#C25972]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {customIcons.length > 0 && (
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {customIcons.map((ci, idx) => (
              <div
                key={ci.id || idx}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1.5"
              >
                <img src={ci.url} alt={ci.name} className="h-6 w-6 shrink-0 rounded object-contain bg-slate-50" />
                <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-slate-700">
                  {ci.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(ci.url);
                    toast.success('Icon URL copied!');
                  }}
                  className="rounded p-0.5 text-slate-400 hover:text-[#C25972]"
                  title="Copy Icon URL"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPatchPageSettings({
                      customIcons: customIcons.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded p-0.5 text-slate-400 hover:text-rose-600"
                  title="Remove Icon"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Field>
    </div>
  );
}
