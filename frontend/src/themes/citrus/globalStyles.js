// Dynamic Google Font loader & scoped CSS injector for Citrus Meadow Global Customization

export const CITRUS_FONT_OPTIONS = [
  { value: '', label: 'Inherit Global Font' },
  { value: 'DM Sans', label: 'DM Sans (Modern Clean)' },
  { value: 'Hind Siliguri', label: 'Hind Siliguri (Bangla + Latin)' },
  { value: 'Noto Sans Bengali', label: 'Noto Sans Bengali (Bangla Clean)' },
  { value: 'Tiro Bangla', label: 'Tiro Bangla (Bangla Editorial)' },
  { value: 'Inter', label: 'Inter (Crisp UI)' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Geometric)' },
  { value: 'Poppins', label: 'Poppins (Rounded Friendly)' },
  { value: 'Outfit', label: 'Outfit (Bold Modern)' },
  { value: 'Lora', label: 'Lora (Classic Serif)' },
  { value: 'Playfair Display', label: 'Playfair Display (Luxury Serif)' },
  { value: 'Merriweather', label: 'Merriweather (Readable Serif)' },
  { value: 'system-ui', label: 'System Default' },
];

export const CITRUS_BASE_FONT_OPTIONS = CITRUS_FONT_OPTIONS.filter((f) => f.value !== '');

export const CITRUS_WEIGHT_OPTIONS = [
  { value: '300', label: 'Light (300)' },
  { value: '400', label: 'Regular (400)' },
  { value: '420', label: 'Normal Smooth (420)' },
  { value: '500', label: 'Medium (500)' },
  { value: '600', label: 'SemiBold (600)' },
  { value: '650', label: 'Bold Smooth (650)' },
  { value: '700', label: 'Bold (700)' },
  { value: '800', label: 'ExtraBold (800)' },
];

export const CITRUS_SHADOW_OPTIONS = [
  { value: 'none', label: 'None (Flat)' },
  { value: 'soft', label: 'Soft (Default)' },
  { value: 'medium', label: 'Medium (Elevated)' },
  { value: 'strong', label: 'Strong (Floating)' },
];

const BUILTIN_FONTS = new Set(['DM Sans', 'Hind Siliguri', 'Lora', 'system-ui', '']);

const SHADOW_MAP = {
  none: 'none',
  soft: '0 8px 24px -18px rgba(31, 51, 20, 0.22)',
  medium: '0 12px 32px -14px rgba(31, 51, 20, 0.26)',
  strong: '0 20px 44px -16px rgba(31, 51, 20, 0.34)',
};

function formatFontStack(font, fallback = '"DM Sans", "Hind Siliguri", system-ui, sans-serif') {
  if (!font) return fallback;
  if (font === 'system-ui') return 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  return `"${font}", "Hind Siliguri", system-ui, -apple-system, sans-serif`;
}

export function loadGoogleFonts(fonts = []) {
  if (typeof document === 'undefined') return;
  const needed = Array.from(new Set(fonts.filter((f) => f && !BUILTIN_FONTS.has(f))));
  if (!needed.length) return;

  const id = 'citrus-dynamic-google-fonts';
  const families = needed
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@300;400;500;600;700;800`)
    .join('&');
  const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;

  let link = document.getElementById(id);
  if (!link) {
    link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  if (link.href !== href) {
    link.href = href;
  }
}

export function buildCitrusGlobalCss(ctr = {}) {
  const typo = ctr.globalTypography || {};
  const bodyFont = formatFontStack(ctr.globalBodyFont || 'DM Sans');
  const headingFont = formatFontStack(ctr.globalHeadingFont || ctr.globalBodyFont || 'DM Sans');
  const cardShadow = SHADOW_MAP[ctr.globalCardShadow] ?? SHADOW_MAP.soft;

  const fontsToLoad = [
    ctr.globalBodyFont,
    ctr.globalHeadingFont,
    typo.h1?.fontFamily,
    typo.h2?.fontFamily,
    typo.h3?.fontFamily,
    typo.h4?.fontFamily,
    typo.p?.fontFamily,
  ];
  loadGoogleFonts(fontsToLoad);

  const tagRule = (selector, cfg = {}, defaultFont = headingFont) => {
    const parts = [];
    if (cfg.fontFamily) parts.push(`font-family: ${formatFontStack(cfg.fontFamily, defaultFont)};`);
    if (cfg.fontSize) parts.push(`font-size: ${Number(cfg.fontSize)}px;`);
    if (cfg.fontWeight) parts.push(`font-weight: ${cfg.fontWeight};`);
    if (cfg.lineHeight) parts.push(`line-height: ${cfg.lineHeight};`);
    if (cfg.letterSpacing !== undefined && cfg.letterSpacing !== '' && cfg.letterSpacing !== null) {
      parts.push(`letter-spacing: ${Number(cfg.letterSpacing)}em;`);
    }
    if (cfg.color) parts.push(`color: ${cfg.color};`);
    if (!parts.length) return '';
    return `html[data-site-theme="citrus"] main ${selector} { ${parts.join(' ')} }`;
  };

  const containerW = Number(ctr.globalContainerMaxWidth) || 1280;

  return `
html[data-site-theme="citrus"] {
  --citrus-secondary: ${ctr.secondaryColor || '#7BB662'};
  --citrus-accent: ${ctr.accentColor || '#F5BD1E'};
  --citrus-sun: ${ctr.sunColor || '#FFE134'};
  --citrus-glow: ${ctr.glowColor || '#FFF347'};
  --citrus-surface: ${ctr.surfaceColor || '#FFFFFF'};
  --citrus-container-max: ${containerW}px;
  --citrus-body-font: ${bodyFont};
  --citrus-heading-font: ${headingFont};
}

html[data-site-theme="citrus"] body {
  font-family: var(--citrus-body-font);
  font-size: ${Number(ctr.globalBodySize) || 15}px;
  font-weight: ${ctr.globalBodyWeight || '420'};
  line-height: ${ctr.globalBodyLineHeight || 1.6};
  ${ctr.globalBodyColor ? `color: ${ctr.globalBodyColor};` : ''}
}

html[data-site-theme="citrus"] main h1,
html[data-site-theme="citrus"] main h2,
html[data-site-theme="citrus"] main h3,
html[data-site-theme="citrus"] main h4 {
  font-family: var(--citrus-heading-font);
}

${tagRule('h1', typo.h1, headingFont)}
${tagRule('h2', typo.h2, headingFont)}
${tagRule('h3', typo.h3, headingFont)}
${tagRule('h4', typo.h4, headingFont)}
${tagRule('p', typo.p, bodyFont)}

${
  ctr.globalLinkColor
    ? `html[data-site-theme="citrus"] main a:not([class*="bg-"]):not([class*="btn"]) { color: ${ctr.globalLinkColor}; }`
    : ''
}
${
  ctr.globalLinkHoverColor
    ? `html[data-site-theme="citrus"] main a:not([class*="bg-"]):not([class*="btn"]):hover { color: ${ctr.globalLinkHoverColor}; }`
    : ''
}

/* Global Container Max-Width */
html[data-site-theme="citrus"] .max-w-7xl,
html[data-site-theme="citrus"] .max-w-\\[1280px\\] {
  max-width: ${containerW}px;
}

/* Global Primary Buttons */
html[data-site-theme="citrus"] main button.bg-rose-brand,
html[data-site-theme="citrus"] main a.bg-rose-brand {
  background-color: ${ctr.globalBtnPrimaryBg || ctr.primaryColor || '#5F9C3F'} !important;
  color: ${ctr.globalBtnPrimaryText || '#FFFFFF'} !important;
  border-radius: ${Number(ctr.globalBtnPrimaryRadius ?? 12)}px !important;
  font-size: ${Number(ctr.globalBtnPrimaryFontSize) || 14}px;
  font-weight: ${ctr.globalBtnPrimaryFontWeight || '600'};
}
html[data-site-theme="citrus"] main button.bg-rose-brand:hover,
html[data-site-theme="citrus"] main a.bg-rose-brand:hover {
  background-color: ${ctr.globalBtnPrimaryHoverBg || ctr.primaryDarkColor || '#45782B'} !important;
}

/* Global Secondary / Outline Buttons */
html[data-site-theme="citrus"] main button.border-line.bg-white,
html[data-site-theme="citrus"] main a.border-line.bg-white {
  background-color: ${ctr.globalBtnSecondaryBg || '#FFFFFF'};
  color: ${ctr.globalBtnSecondaryText || ctr.inkColor || '#1F3314'};
  border-color: ${ctr.globalBtnSecondaryBorder || ctr.lineColor || '#D6E4C9'};
  border-radius: ${Number(ctr.globalBtnSecondaryRadius ?? 12)}px;
}

/* Global Cards & Surfaces */
html[data-site-theme="citrus"] main aside > div,
html[data-site-theme="citrus"] main .bg-white.border {
  background-color: ${ctr.globalCardBg || ctr.surfaceColor || '#FFFFFF'};
  border-color: ${ctr.globalCardBorderColor || ctr.lineColor || '#D6E4C9'} !important;
  border-width: ${Number(ctr.globalCardBorderWidth ?? 1)}px;
  border-radius: ${Number(ctr.globalCardRadius ?? 16)}px;
  box-shadow: ${cardShadow};
}

/* Global Form Inputs */
html[data-site-theme="citrus"] main input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]),
html[data-site-theme="citrus"] main textarea,
html[data-site-theme="citrus"] main select {
  background-color: ${ctr.globalInputBg || '#FFFFFF'};
  color: ${ctr.globalInputText || ctr.inkColor || '#1F3314'};
  border-color: ${ctr.globalInputBorderColor || ctr.lineColor || '#D6E4C9'};
  border-radius: ${Number(ctr.globalInputRadius ?? 12)}px;
  font-size: ${Number(ctr.globalInputFontSize) || 14}px;
}
html[data-site-theme="citrus"] main input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):focus,
html[data-site-theme="citrus"] main textarea:focus,
html[data-site-theme="citrus"] main select:focus {
  border-color: ${ctr.globalInputFocusBorderColor || ctr.primaryColor || '#5F9C3F'} !important;
}

/* Global Discount / Promo Badges */
html[data-site-theme="citrus"] main .bg-gradient-to-r.from-rose-brand.to-rose-deep {
  background-image: linear-gradient(90deg, ${ctr.globalBadgeBg || ctr.accentColor || '#F5BD1E'} 0%, ${ctr.sunColor || '#FFE134'} 100%) !important;
  color: ${ctr.globalBadgeText || ctr.inkColor || '#1F3314'} !important;
  border-radius: ${Number(ctr.globalBadgeRadius ?? 999)}px !important;
  font-size: ${Number(ctr.globalBadgeFontSize) || 11}px;
}
`.trim();
}

export function applyCitrusGlobalStyles(ctr) {
  if (typeof document === 'undefined') return;
  const id = 'citrus-global-customizer-styles';
  let styleEl = document.getElementById(id);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = id;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = buildCitrusGlobalCss(ctr);
}

export function removeCitrusGlobalStyles() {
  if (typeof document === 'undefined') return;
  const styleEl = document.getElementById('citrus-global-customizer-styles');
  if (styleEl) styleEl.remove();
}
