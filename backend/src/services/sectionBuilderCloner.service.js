const SYSTEM_FONT_SKIP = /^(?:-apple-system|blinkmacsystemfont|segoe ui|roboto|helvetica|arial|sans-serif|serif|monospace|georgia|times new roman|lucida|inherit|initial|system-ui|oxygen-sans|ubuntu|cantarell)$/i;

export function extractGoogleFontNames(digest = {}) {
  const found = new Set();
  const addFrom = (raw) => {
    if (!raw) return;
    for (const part of String(raw).split(',')) {
      const cleaned = part.replace(/["']/g, '').trim();
      if (!cleaned || cleaned.length > 48 || SYSTEM_FONT_SKIP.test(cleaned)) continue;
      if (!/^[A-Za-z0-9\s-]+$/.test(cleaned)) continue;
      found.add(cleaned);
    }
  };
  addFrom(digest.headingFont);
  addFrom(digest.bodyFont);
  for (const f of digest.detectedFonts || []) addFrom(f);
  for (const sec of digest.sectionSnapshots || []) {
    for (const h of sec.headings || []) addFrom(h.fontFamily);
    for (const b of sec.buttons || []) addFrom(b.fontFamily);
  }
  return [...found].slice(0, 6);
}

export function collectSnapshotImageUrls(sectionSnapshots = []) {
  const urls = [];
  const seen = new Set();
  const push = (u) => {
    const clean = String(u || '').trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      urls.push(clean);
    }
  };
  for (const sec of Array.isArray(sectionSnapshots) ? sectionSnapshots : []) {
    for (const bg of sec?.computedStyle?.backgroundImages || []) push(bg);
    for (const ib of sec?.innerBackgrounds || []) {
      for (const u of ib?.backgroundImages || []) push(u);
    }
    for (const img of sec?.images || []) push(img?.src);
  }
  return urls;
}

export function remapSectionSnapshotUrls(sec = {}, urlMap = new Map()) {
  const mapUrl = (u) => (urlMap && urlMap.has(u) ? urlMap.get(u) : u);
  return {
    ...sec,
    computedStyle: {
      ...(sec.computedStyle || {}),
      backgroundImages: (sec.computedStyle?.backgroundImages || []).map(mapUrl),
    },
    innerBackgrounds: (sec.innerBackgrounds || []).map((ib) => ({
      ...ib,
      backgroundImages: (ib.backgroundImages || []).map(mapUrl),
    })),
    images: (sec.images || []).map((img) => ({
      ...img,
      src: mapUrl(img.src),
    })),
  };
}

export const BUILDER_SECTION_SYSTEM_PROMPT = `You are a Pixel-Faithful Visual Page Builder Architect converting ONE single horizontal section into our native Builder JSON format.

STRICT RULES:
1. Return ONLY a single valid JSON object representing ONE section (NO markdown fences, NO explanations, NO full page wrapper).
2. COPY ALL VISIBLE TEXT VERBATIM (do NOT rewrite, translate, or replace copy — keep exact headings, subheadings, paragraphs, bullet points, prices, testimonial quotes/names/roles, FAQs, and button labels).
3. USE EXACT MIRRORED IMAGE URLs PROVIDED (paths starting with "/uploads/cloned-..."). Do NOT drop images or invent Unsplash/placeholder URLs!
4. Full-bleed edge-to-edge section: set settings.boxed = false, settings.borderRadius = "0px", and exact computed settings.padding and settings.background.
5. USE OUR PHASE 1 & 2 PIXEL-FLEXIBLE FEATURES:
   - MULTI-ROW / NESTED HEADER+HERO: If the section has stacked horizontal rows sharing one background (e.g. top logo+button bar above a 2-col hero), use a 1-column section containing "INNER_ROW" widgets!
     INNER_ROW shape: { "widgetType": "INNER_ROW", "content": { "columnsLayout": "50-50", "gap": "24px", "verticalAlign": "center", "maxWidth": "1240px", "columns": [{ "widthPct": 50, "widgets": [...] }] } }
   - WATERMARK LAYER: If an image/logo/oversized word sits faintly behind the section heading, put it in section settings.watermark:
     { "enabled": true, "type": "image"|"text", "image": "/uploads/...", "text": "Crème", "width": "195px", "fontSize": "120px", "color": "#FF9B93", "opacity": 0.2, "top": "-30px", "left": "50%", "transform": "translateX(-50%)", "zIndex": 0 }
   - NEGATIVE MARGINS & OVERLAPS: Preserve exact negative margins, position, top/left/right/bottom, zIndex, transform inside widget.advanced (e.g. "advanced": { "margin": "-115px 0 0 0", "position": "relative", "zIndex": 3 }).
   - IMAGE: { "src": "/uploads/...", "alt": "...", "width": "297px", "maxWidth": "510px", "aspectRatio": "auto", "objectFit": "contain" }, style: { "borderRadius": "0px", "align": { "desktop": "center" } }
   - HEADING: { "text": "...", "tag": "h1"-"h4", "eyebrow"?: "...", "eyebrowColor"?: "#363636", "eyebrowSize"?: "16px", "eyebrowFont"?: "Montserrat", "eyebrowWeight"?: "500" }, style: { "fontFamily": "Domine", "fontSize": { "desktop": "68px", "mobile": "38px" }, "fontWeight": "700", "color": "#000000", "align": { "desktop": "left" } }
   - RICH_TEXT: { "html": "<p>...</p>" }, style: { "fontFamily": "Montserrat", "color": "#666666", "fontSize": { "desktop": "15px" } }
   - BUTTON: { "label": "...", "url": "#funnel-checkout", "variant": "SOLID", "customPadding": "13px 38px", "fontSize": "15px", "fontWeight": "500", "fontFamily": "Montserrat" }, style: { "backgroundColor": "#FF887B", "color": "#FFFFFF", "borderRadius": "30px" }
   - ICON_BOX (Feature cards or numbered 01.-06. watermarks):
     For numbered features: { "skin": "watermark-num", "watermarkNumber": "01.", "watermarkColor": "rgba(255,155,147,0.14)", "watermarkSize": "132px", "title": "...", "description": "..." }
     For borderless custom icon: { "skin": "minimal", "customIconUrl": "/uploads/...", "title": "...", "description": "..." }
   - TESTIMONIAL: { "skin": "flat", "avatar": "/uploads/...", "quote": "...", "author": "...", "role": "...", "rating": 5, "starColor": "#FF887B", "cardBg": "#FFFFFF" }
   - FAQ (2-col open grid with underline): { "skin": "grid-2col", "accentColor": "#FFD3CE", "questionColor": "#363636", "answerColor": "#5A5A5A", "questionFont": "Domine", "items": [{ "q": "...", "a": "..." }] }
6. Route purchase/order CTA buttons to "#funnel-checkout".

JSON OUTPUT SHAPE (EXACT):
{
  "label": "Short section name",
  "settings": {
    "boxed": false,
    "maxWidth": "1140px",
    "gap": "32px",
    "columnsLayout": "100|50-50|33-33-33|25-25-25-25",
    "background": { "type": "color|image|gradient", "color": "#FFFFFF", "image": "", "overlay": "", "size": "cover", "position": "center" },
    "watermark": { "enabled": false },
    "padding": { "desktop": "80px 24px", "mobile": "48px 16px" },
    "borderRadius": "0px",
    "overflow": "visible"
  },
  "columns": [
    { "widthPct": 100, "widgets": [ ... ] }
  ]
}`;

export function buildBuilderSectionUserPrompt({
  sec,
  index,
  total,
  digest = {},
  hasSectionImage = false,
  notes = '',
}) {
  const num = index + 1;
  const spec = {
    sectionNumber: `${num} of ${total}`,
    dimensions: sec.rect,
    computedStyle: sec.computedStyle,
    innerBackgrounds: sec.innerBackgrounds || [],
    overlapsAndPositions: sec.overlapsAndPositions || [],
    headings: sec.headings || [],
    buttons: sec.buttons || [],
    images: sec.images || [],
    cards: sec.cards || [],
  };

  return [
    hasSectionImage
      ? `Study the attached screenshot crop of SECTION ${num} OF ${total} carefully alongside the exact computed CSS & mirrored asset blueprint below.`
      : `Convert SECTION ${num} OF ${total} into our native Visual Builder JSON using the exact computed CSS & mirrored asset blueprint below.`,
    digest.headingFont ? `Heading font-family: ${digest.headingFont}` : '',
    digest.bodyFont ? `Body font-family: ${digest.bodyFont}` : '',
    notes?.trim() ? `Extra admin instructions: ${notes.trim()}` : '',
    '',
    'EXACT SECTION COMPUTED CSS & MIRRORED ASSETS (JSON):',
    JSON.stringify(spec, null, 2),
    '',
    'EXACT VERBATIM TEXT:',
    sec.textSample || '(none)',
    '',
    'REFERENCE DOM SNIPPET:',
    sec.htmlSnippet || '(none)',
  ]
    .filter((l) => l !== '')
    .join('\n');
}

export const BUILDER_SECTION_REFINE_SYSTEM_PROMPT = `You are a QA Visual Builder Architect auditing ONE drafted Builder section JSON against its cropped screenshot and exact computed CSS spec.

Fix EVERY mismatch:
1. Ensure ALL real mirrored images ("/uploads/cloned-...") from images/backgroundImages/innerBackgrounds are placed in the right IMAGE, background, watermark, or TESTIMONIAL.avatar fields.
2. Check overlapsAndPositions for negative margins, position: relative/absolute, zIndex, opacity, and watermark layers (text or image).
3. Ensure nested multi-row layouts sharing one background use INNER_ROW so the background stays continuous.
4. Ensure exact hex colors, fontFamily, fontSize, fontWeight, button customPadding, TESTIMONIAL skin:"flat"+starColor, ICON_BOX skin:"watermark-num" (for 01., 02., etc.), and FAQ skin:"grid-2col" when matching the screenshot.
5. Keep ALL visible text verbatim. Return ONLY the corrected section JSON object.`;

export function buildBuilderSectionRefinePrompt({ sec, index, total, draftSection, hasSectionImage = false }) {
  const num = index + 1;
  return [
    hasSectionImage
      ? `Audit the drafted Builder section JSON below against the ATTACHED SCREENSHOT CROP of SECTION ${num} OF ${total} and exact computed CSS spec.`
      : `Audit the drafted Builder section JSON below against the exact computed CSS spec for SECTION ${num} OF ${total}.`,
    '',
    'EXACT SPEC:',
    JSON.stringify(
      {
        computedStyle: sec.computedStyle,
        innerBackgrounds: sec.innerBackgrounds || [],
        overlapsAndPositions: sec.overlapsAndPositions || [],
        headings: sec.headings || [],
        buttons: sec.buttons || [],
        images: sec.images || [],
      },
      null,
      2
    ),
    '',
    'DRAFT SECTION JSON:',
    JSON.stringify(draftSection, null, 2),
  ].join('\n');
}

export function buildDeterministicBuilderSectionFallback(sec = {}, index = 0) {
  const cs = sec.computedStyle || {};
  const bgImg = cs.backgroundImages?.[0] || '';
  const widgets = [];

  for (const h of (sec.headings || []).slice(0, 3)) {
    widgets.push({
      widgetType: 'HEADING',
      content: { text: h.text, tag: h.tag || 'h2' },
      style: {
        color: h.color || '#363636',
        fontFamily: h.fontFamily || undefined,
        fontSize: { desktop: h.fontSize || '36px', mobile: '26px' },
        fontWeight: h.fontWeight || '700',
        align: { desktop: h.textAlign || 'center', mobile: 'center' },
      },
    });
  }

  for (const img of (sec.images || []).slice(0, 4)) {
    widgets.push({
      widgetType: 'IMAGE',
      content: {
        src: img.src,
        alt: img.alt || '',
        width: img.renderedW ? `${img.renderedW}px` : '100%',
        aspectRatio: 'auto',
        objectFit: 'contain',
      },
      style: { borderRadius: img.borderRadius || '0px', align: { desktop: 'center' } },
      advanced: img.marginTop ? { margin: `${img.marginTop} auto 12px auto` } : { margin: '0 auto 12px auto' },
    });
  }

  for (const b of (sec.buttons || []).slice(0, 2)) {
    widgets.push({
      widgetType: 'BUTTON',
      content: {
        label: b.text || 'Order Now',
        url: '#funnel-checkout',
        variant: 'SOLID',
        customPadding: b.padding || '13px 38px',
        fontSize: b.fontSize || '15px',
        fontWeight: b.fontWeight || '500',
      },
      style: {
        backgroundColor: b.backgroundColor || '#FF887B',
        color: b.color || '#FFFFFF',
        borderRadius: b.borderRadius || '30px',
        align: { desktop: 'center' },
      },
    });
  }

  if (widgets.length === 0 && sec.textSample) {
    widgets.push({
      widgetType: 'RICH_TEXT',
      content: { html: `<p>${sec.textSample.slice(0, 500)}</p>` },
      style: { color: cs.color || '#555555', align: { desktop: 'center' } },
    });
  }

  return {
    label: sec.label || `Section ${index + 1}`,
    settings: {
      boxed: false,
      maxWidth: '1140px',
      gap: '24px',
      columnsLayout: '100',
      background: bgImg
        ? { type: 'image', image: bgImg, color: cs.backgroundColor || '#FFFFFF', overlay: 'rgba(255,255,255,0.2)', size: 'cover', position: 'center' }
        : { type: 'color', color: cs.backgroundColor || '#FFFFFF', image: '', overlay: '' },
      padding: { desktop: cs.padding || '64px 24px', mobile: '40px 16px' },
      borderRadius: '0px',
      overflow: 'visible',
    },
    columns: [{ widthPct: 100, widgets }],
  };
}

/**
 * Scores a captured section snapshot to determine whether it is better cloned
 * as a scoped Hybrid HTML widget (preserving intricate overlaps, SVGs, or layered bgs)
 * rather than being flattened into standard Builder widgets.
 */
export function assessSectionComplexity(sec = {}) {
  let score = 0;
  const reasons = [];

  const innerBgCount = Array.isArray(sec.innerBackgrounds) ? sec.innerBackgrounds.length : 0;
  if (innerBgCount >= 2) {
    score += 2;
    reasons.push(`${innerBgCount} nested background layers`);
  }

  const overlapCount = Array.isArray(sec.overlapsAndPositions) ? sec.overlapsAndPositions.length : 0;
  if (overlapCount >= 4) {
    score += 2;
    reasons.push(`${overlapCount} positioned/overlapping elements`);
  } else if (overlapCount >= 2) {
    score += 1;
    reasons.push(`${overlapCount} positioned/overlapping elements`);
  }

  const snippet = String(sec.htmlSnippet || '');
  const svgMatches = snippet.match(/<svg\b/gi) || [];
  if (svgMatches.length >= 2) {
    score += 2;
    reasons.push(`${svgMatches.length} inline SVG graphics`);
  }

  const imgCount = Array.isArray(sec.images) ? sec.images.length : 0;
  if (imgCount >= 6 && overlapCount >= 1) {
    score += 2;
    reasons.push(`${imgCount} layered images`);
  }

  const hasNegativeMargin = (sec.overlapsAndPositions || []).some(
    (o) => typeof o?.margin === 'string' && /-\d+px/.test(o.margin)
  );
  const headingCount = Array.isArray(sec.headings) ? sec.headings.length : 0;
  if (headingCount >= 7 && hasNegativeMargin) {
    score += 1;
    reasons.push(`multi-heading grid with negative margins`);
  }

  return {
    isComplex: score >= 4,
    score,
    reasons,
  };
}

/**
 * Wraps a scoped HTML+CSS section fragment inside a full-bleed Visual Builder
 * SECTION containing a single HTML widget (Hybrid HTML-to-Builder Fallback).
 */
export function buildHybridHtmlBuilderSection({
  sec = {},
  index = 0,
  css = '',
  html = '',
}) {
  const num = index + 1;
  const combined = `${css ? `<style>\n${css.trim()}\n</style>\n` : ''}${html.trim()}`;
  return {
    label: `${String(sec.label || `Section ${num}`).slice(0, 40)} (HTML Block)`,
    settings: {
      boxed: false,
      maxWidth: '100%',
      fullWidthContent: true,
      gap: '0px',
      columnsLayout: '100',
      background: { type: 'color', color: 'transparent', image: '', overlay: '' },
      padding: { desktop: '0px', tablet: '0px', mobile: '0px' },
      borderRadius: '0px',
      overflow: 'visible',
    },
    columns: [
      {
        widthPct: 100,
        widgets: [
          {
            widgetType: 'HTML',
            content: {
              html: combined,
              isHybridFallback: true,
            },
            style: {},
            advanced: { margin: '0', cssClass: `hybrid-sec-${num}`, customCss: '' },
          },
        ],
      },
    ],
  };
}
