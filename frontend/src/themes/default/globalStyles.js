// Dynamic Google Font loader & scoped CSS injector for Rose Editorial Boutique Global Customization

export const ROSE_FONT_OPTIONS = [
  { value: '', label: 'Inherit Global Font' },
  { value: 'Lora', label: 'Lora (Classic Serif)' },
  { value: 'Playfair Display', label: 'Playfair Display (Luxury Serif)' },
  { value: 'Cormorant Garamond', label: 'Cormorant Garamond (Editorial Serif)' },
  { value: 'Merriweather', label: 'Merriweather (Readable Serif)' },
  { value: 'DM Sans', label: 'DM Sans (Modern Clean)' },
  { value: 'Inter', label: 'Inter (Crisp UI)' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Geometric)' },
  { value: 'Poppins', label: 'Poppins (Rounded Friendly)' },
  { value: 'Hind Siliguri', label: 'Hind Siliguri (Bangla + Latin)' },
  { value: 'Noto Sans Bengali', label: 'Noto Sans Bengali (Bangla Clean)' },
  { value: 'Tiro Bangla', label: 'Tiro Bangla (Bangla Editorial)' },
  { value: 'system-ui', label: 'System Default' },
];

export const ROSE_BASE_FONT_OPTIONS = ROSE_FONT_OPTIONS.filter((f) => f.value !== '');

export const ROSE_WEIGHT_OPTIONS = [
  { value: '300', label: 'Light (300)' },
  { value: '400', label: 'Regular (400)' },
  { value: '500', label: 'Medium (500)' },
  { value: '600', label: 'SemiBold (600)' },
  { value: '700', label: 'Bold (700)' },
  { value: '800', label: 'ExtraBold (800)' },
];

export const ROSE_SHADOW_OPTIONS = [
  { value: 'none', label: 'None (Flat)' },
  { value: 'soft', label: 'Soft (Default)' },
  { value: 'medium', label: 'Medium (Elevated)' },
  { value: 'strong', label: 'Strong (Floating)' },
];

const BUILTIN_FONTS = new Set(['DM Sans', 'Hind Siliguri', 'Lora', 'system-ui', '']);

const SHADOW_MAP = {
  none: 'none',
  soft: '0 10px 28px -20px rgba(39, 32, 35, 0.16)',
  medium: '0 14px 36px -18px rgba(39, 32, 35, 0.22)',
  strong: '0 22px 48px -18px rgba(39, 32, 35, 0.30)',
};

function formatFontStack(font, fallback = '"DM Sans", "Hind Siliguri", system-ui, sans-serif') {
  if (!font) return fallback;
  if (font === 'system-ui') return 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  return `"${font}", "Hind Siliguri", system-ui, -apple-system, sans-serif`;
}

export function loadRoseGoogleFonts(fonts = []) {
  if (typeof document === 'undefined') return;
  const needed = Array.from(new Set(fonts.filter((f) => f && !BUILTIN_FONTS.has(f))));
  if (!needed.length) return;

  const id = 'rose-dynamic-google-fonts';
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

export function buildRoseGlobalCss(def = {}) {
  const typo = def.globalTypography || {};
  const bodyFont = formatFontStack(def.globalBodyFont || 'DM Sans');
  const headingDefault = def.headingFont === 'sans' ? 'DM Sans' : 'Lora';
  const headingFont = formatFontStack(def.globalHeadingFont || headingDefault);
  const cardShadow = SHADOW_MAP[def.globalCardShadow] ?? SHADOW_MAP.soft;

  loadRoseGoogleFonts([
    def.globalBodyFont,
    def.globalHeadingFont,
    typo.h1?.fontFamily,
    typo.h2?.fontFamily,
    typo.h3?.fontFamily,
    typo.h4?.fontFamily,
    typo.p?.fontFamily,
  ]);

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
    return `html[data-site-theme="default"] main ${selector} { ${parts.join(' ')} }`;
  };

  const containerW = Number(def.globalContainerMaxWidth) || 1280;

  return `
html[data-site-theme="default"] {
  --rose-container-max: ${containerW}px;
  --rose-body-font: ${bodyFont};
  --rose-heading-font: ${headingFont};
}

html[data-site-theme="default"] body {
  font-family: var(--rose-body-font);
  font-size: ${Number(def.globalBodySize) || 15}px;
  font-weight: ${def.globalBodyWeight || '400'};
  line-height: ${def.globalBodyLineHeight || 1.6};
  ${def.globalBodyColor ? `color: ${def.globalBodyColor};` : ''}
}

html[data-site-theme="default"] main h1,
html[data-site-theme="default"] main h2,
html[data-site-theme="default"] .font-serif {
  font-family: var(--rose-heading-font);
}

${tagRule('h1', typo.h1, headingFont)}
${tagRule('h2', typo.h2, headingFont)}
${tagRule('h3', typo.h3, headingFont)}
${tagRule('h4', typo.h4, headingFont)}
${tagRule('p', typo.p, bodyFont)}

${
  def.globalLinkColor
    ? `html[data-site-theme="default"] main a:not([class*="bg-"]):not([class*="btn"]) { color: ${def.globalLinkColor}; }`
    : ''
}
${
  def.globalLinkHoverColor
    ? `html[data-site-theme="default"] main a:not([class*="bg-"]):not([class*="btn"]):hover { color: ${def.globalLinkHoverColor}; }`
    : ''
}

/* Global Container Max-Width */
html[data-site-theme="default"] .max-w-7xl {
  max-width: ${containerW}px;
}

/* Global Primary Buttons */
${
  def.globalBtnPrimaryBg || def.globalBtnPrimaryText || def.globalBtnPrimaryRadius !== undefined || def.globalBtnPrimaryFontSize || def.globalBtnPrimaryFontWeight
    ? `html[data-site-theme="default"] main button.bg-rose-brand:not(.pc-btn-add),
html[data-site-theme="default"] main a.bg-rose-brand:not(.pc-btn-add) {
  ${def.globalBtnPrimaryBg ? `background-color: ${def.globalBtnPrimaryBg} !important;` : ''}
  ${def.globalBtnPrimaryText ? `color: ${def.globalBtnPrimaryText} !important;` : ''}
  ${def.globalBtnPrimaryRadius !== undefined && def.globalBtnPrimaryRadius !== '' ? `border-radius: ${Number(def.globalBtnPrimaryRadius)}px;` : ''}
  ${def.globalBtnPrimaryFontSize ? `font-size: ${Number(def.globalBtnPrimaryFontSize)}px;` : ''}
  ${def.globalBtnPrimaryFontWeight ? `font-weight: ${def.globalBtnPrimaryFontWeight};` : ''}
}`
    : ''
}
${
  def.globalBtnPrimaryHoverBg
    ? `html[data-site-theme="default"] main button.bg-rose-brand:hover,
html[data-site-theme="default"] main a.bg-rose-brand:hover {
  background-color: ${def.globalBtnPrimaryHoverBg} !important;
}`
    : ''
}

/* Global Secondary / Outline Buttons (explicit pill/inline-flex buttons only, never product cards) */
${
  def.globalBtnSecondaryBg || def.globalBtnSecondaryText || def.globalBtnSecondaryBorder || def.globalBtnSecondaryRadius !== undefined
    ? `html[data-site-theme="default"] main button.border-line.bg-white.inline-flex,
html[data-site-theme="default"] main a.border-line.bg-white.inline-flex,
html[data-site-theme="default"] main button.border-line.bg-white.rounded-full,
html[data-site-theme="default"] main a.border-line.bg-white.rounded-full {
  ${def.globalBtnSecondaryBg ? `background-color: ${def.globalBtnSecondaryBg};` : ''}
  ${def.globalBtnSecondaryText ? `color: ${def.globalBtnSecondaryText};` : ''}
  ${def.globalBtnSecondaryBorder ? `border-color: ${def.globalBtnSecondaryBorder};` : ''}
  ${def.globalBtnSecondaryRadius !== undefined && def.globalBtnSecondaryRadius !== '' ? `border-radius: ${Number(def.globalBtnSecondaryRadius)}px;` : ''}
}`
    : ''
}

/* Global Cards (skip icon pills, buttons & nested badges) */
${
  def.globalCardBg || def.globalCardBorderColor || def.globalCardBorderWidth !== undefined || def.globalCardRadius !== undefined || def.globalCardShadow
    ? `html[data-site-theme="default"] main div.bg-white.border:not([class*="rounded-full"]),
html[data-site-theme="default"] main article.bg-white.border:not([class*="rounded-full"]),
html[data-site-theme="default"] main section.bg-white.border:not([class*="rounded-full"]) {
  ${def.globalCardBg ? `background-color: ${def.globalCardBg};` : ''}
  ${def.globalCardBorderColor ? `border-color: ${def.globalCardBorderColor};` : ''}
  ${def.globalCardBorderWidth !== undefined && def.globalCardBorderWidth !== '' ? `border-width: ${Number(def.globalCardBorderWidth)}px;` : ''}
  ${def.globalCardRadius !== undefined && def.globalCardRadius !== '' ? `border-radius: ${Number(def.globalCardRadius)}px;` : ''}
  box-shadow: ${cardShadow};
}`
    : ''
}

/* Global Form Inputs */
${
  def.globalInputBg || def.globalInputText || def.globalInputBorderColor || def.globalInputRadius !== undefined || def.globalInputFontSize
    ? `html[data-site-theme="default"] main input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]),
html[data-site-theme="default"] main textarea,
html[data-site-theme="default"] main select {
  ${def.globalInputBg ? `background-color: ${def.globalInputBg};` : ''}
  ${def.globalInputText ? `color: ${def.globalInputText};` : ''}
  ${def.globalInputBorderColor ? `border-color: ${def.globalInputBorderColor};` : ''}
  ${def.globalInputRadius !== undefined && def.globalInputRadius !== '' ? `border-radius: ${Number(def.globalInputRadius)}px;` : ''}
  ${def.globalInputFontSize ? `font-size: ${Number(def.globalInputFontSize)}px;` : ''}
}`
    : ''
}
${
  def.globalInputFocusBorderColor
    ? `html[data-site-theme="default"] main input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):focus,
html[data-site-theme="default"] main textarea:focus,
html[data-site-theme="default"] main select:focus {
  border-color: ${def.globalInputFocusBorderColor} !important;
}`
    : ''
}

/* Global Promo Badges (only explicit pill badges, not soft section/button tints) */
${
  def.globalBadgeBg || def.globalBadgeText
    ? `html[data-site-theme="default"] main span.bg-rose-tint {
  ${def.globalBadgeBg ? `background-color: ${def.globalBadgeBg};` : ''}
  ${def.globalBadgeText ? `color: ${def.globalBadgeText};` : ''}
  ${def.globalBadgeRadius !== undefined && def.globalBadgeRadius !== '' ? `border-radius: ${Number(def.globalBadgeRadius)}px;` : ''}
  ${def.globalBadgeFontSize ? `font-size: ${Number(def.globalBadgeFontSize)}px;` : ''}
}`
    : ''
}
`.trim();
}

export function applyRoseGlobalStyles(def) {
  if (typeof document === 'undefined') return;
  const id = 'rose-global-customizer-styles';
  let styleEl = document.getElementById(id);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = id;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = buildRoseGlobalCss(def);
}

export function removeRoseGlobalStyles() {
  if (typeof document === 'undefined') return;
  const styleEl = document.getElementById('rose-global-customizer-styles');
  if (styleEl) styleEl.remove();
}
