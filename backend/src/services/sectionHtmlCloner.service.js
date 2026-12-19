const SYSTEM_FONT_SKIP = /^(?:-apple-system|blinkmacsystemfont|segoe ui|roboto|helvetica|arial|sans-serif|serif|monospace|georgia|times new roman|lucida|inherit|initial|system-ui|oxygen-sans|ubuntu|cantarell|noto sans)$/i;

function escapeHtmlAttr(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildGoogleFontsLink(digest = {}) {
  const candidates = new Set();
  const addFontList = (raw) => {
    if (!raw) return;
    for (const part of String(raw).split(',')) {
      const cleaned = part.replace(/["']/g, '').trim();
      if (!cleaned || cleaned.length > 48 || SYSTEM_FONT_SKIP.test(cleaned)) continue;
      if (!/^[A-Za-z0-9\s-]+$/.test(cleaned)) continue;
      candidates.add(cleaned);
    }
  };

  addFontList(digest.headingFont);
  addFontList(digest.bodyFont);
  for (const f of digest.detectedFonts || []) addFontList(f);
  for (const sec of digest.sectionSnapshots || []) {
    for (const h of sec.headings || []) addFontList(h.fontFamily);
    for (const b of sec.buttons || []) addFontList(b.fontFamily);
  }

  const familyList = [...candidates].slice(0, 4);
  if (familyList.length === 0) return '';
  const query = familyList
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400`)
    .join('&');
  return `<link href="https://fonts.googleapis.com/css2?${query}&display=swap" rel="stylesheet" />`;
}

export function buildHeadAndGlobalStyles({ title = 'Landing Page', digest = {} } = {}) {
  const existingLinks = Array.isArray(digest.fontLinks)
    ? digest.fontLinks
        .filter((h) => /^https?:\/\//i.test(String(h || '').trim()))
        .slice(0, 8)
        .map((h) => `<link rel="stylesheet" href="${escapeHtmlAttr(h)}" />`)
    : [];

  const hasGoogleFonts = existingLinks.some((l) => /fonts\.googleapis\.com/i.test(l));
  const synthesizedGoogle = !hasGoogleFonts ? buildGoogleFontsLink(digest) : '';

  const primaryBtn = digest?.buttonColors?.[0] || digest?.topColors?.[0] || '#ff887b';
  const headingFont = digest?.headingFont || "'Domine', Georgia, serif";
  const bodyFont = digest?.bodyFont || "'Montserrat', -apple-system, BlinkMacSystemFont, sans-serif";

  const globalCss = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  :root {
    --brand-primary: ${primaryBtn};
    --heading-font: ${headingFont};
    --body-font: ${bodyFont};
  }
  body {
    font-family: var(--body-font);
    font-size: 15px;
    line-height: 1.65;
    color: #555555;
    background: #ffffff;
    -webkit-font-smoothing: antialiased;
    overflow-x: hidden;
  }
  img { max-width: 100%; height: auto; display: block; }
  a { text-decoration: none; color: inherit; }
  .container {
    width: 100%;
    max-width: 1140px;
    margin: 0 auto;
    padding: 0 24px;
  }
  .checkout-slot-section {
    background: #fbfbfb;
    padding: 68px 0 84px 0;
  }
  .checkout-slot-wrap {
    max-width: 820px;
    margin: 0 auto;
  }`;

  const headLinks = [
    '<link rel="preconnect" href="https://fonts.googleapis.com" />',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    ...existingLinks,
    synthesizedGoogle,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    title: escapeHtmlText(String(title || 'Landing Page').slice(0, 120)),
    headLinks,
    globalCss,
  };
}

export const SECTION_SYSTEM_PROMPT = `You are a pixel-perfect HTML5 + CSS frontend engineer cloning ONE single horizontal section of a web page.

STRICT RULES:
1. Clone ONLY the single section provided (do NOT create a full <html>, <head>, or <body> document, and do NOT invent other sections).
2. Return ONLY:
   - One <style>...</style> block with ALL custom CSS classes prefixed with the exact section prefix given (e.g. .s1-*, .s2-*) so styles never clash with other sections.
   - One semantic root <section class="sec-N ...">...</section> (or <header> for the first section if it contains top nav/hero).
3. NO markdown code fences (\`\`\`), NO explanations, NO JavaScript <script> tags, NO <form> tags.
4. PIXEL FIDELITY:
   - Use the EXACT computed backgroundColor, background-image url(...), text color, font-family, font-size, font-weight, line-height, padding, border-radius, and box-shadow provided in the JSON blueprint and visible in the section screenshot.
   - Preserve decorative watermark numbers (01., 02., etc.), oversized faint words behind headings, overlapping product images (using EXACT negative margin-top / margin-bottom values from \`overlapsAndPositions\` and \`images\`), cards, circular avatars, thin divider lines, and horizontal alignment.
   - CRITICAL POSITIONING & OVERLAP RULE: When \`overlapsAndPositions\` or \`images\` contains negative margins (e.g. \`margin-top: -120px\`), \`position: absolute\`, \`top/left/right/bottom\`, \`z-index\`, \`transform\`, or \`opacity\`, you MUST implement those exact CSS properties! Do NOT flatten overlapping bottles/leaves/watermarks into normal stacked flow. Keep \`overflow: visible\` on parent containers where an element pops outside the section edge.
   - CRITICAL BACKGROUND RULE: Implement BOTH the outer section \`computedStyle.backgroundImages\`/\`backgroundGradient\` AND EVERY nested background listed in \`innerBackgrounds\` (preserving \`background-size\`, \`background-position\`, \`background-repeat\`, \`opacity\`, and \`z-index\`). If an inner background is a watermark logo/shape behind a heading, position it cleanly behind the heading with \`position: relative; z-index: 1\` on the text.
   - Use the exact image URLs provided in the section blueprint — do NOT invent placeholder URLs or drop images.
   - Copy ALL visible text VERBATIM (headings, subheadings, paragraphs, list items, testimonials, FAQs, button labels, prices).
   - Point any "Order Now" / "Buy Now" / purchase CTA links to \`href="#funnel-checkout"\`.
   - Include clean @media (max-width: 960px) and @media (max-width: 600px) rules so the section looks great on mobile.
   - Use inline SVG or Font Awesome classes only for icons actually visible in this section.`;

export const SECTION_REFINE_SYSTEM_PROMPT = `You are a senior pixel-perfection QA frontend engineer reviewing and polishing ONE cloned HTML+CSS section.

Compare the drafted <style> + <section> STRICTLY against the attached cropped screenshot AND the exact computed CSS data (\`computedStyle\`, \`innerBackgrounds\`, \`overlapsAndPositions\`, \`images\`, \`headings\`, \`buttons\`).

Fix EVERY discrepancy you spot:
1. MISSING BACKGROUNDS: Check \`computedStyle.backgroundImages\`, \`computedStyle.backgroundGradient\`, AND every entry in \`innerBackgrounds\`. Make sure every photo, subtle texture, watermark image, gradient, background-size, background-position, background-repeat, and overlay tint is present and positioned accurately.
2. NEGATIVE MARGINS & POSITIONING: Check every entry in \`overlapsAndPositions\` and \`images\`. Apply exact negative margins (\`margin-top\`, \`margin-bottom\`, etc.), \`position: relative / absolute\`, \`top/left/right/bottom\`, \`z-index\`, \`transform\`, and \`opacity\` so overlapping bottles, leaves, watermarks (01., 02., Crème), and badges match the screenshot 1:1. Ensure parent wrappers use \`overflow: visible\` whenever a child pops out.
3. TYPOGRAPHY & COLORS: Match exact hex colors, \`font-size\`, \`font-weight\`, \`line-height\`, \`letter-spacing\`, \`text-transform: uppercase\`, and italic styling.
4. Keep the exact same section class prefix and root wrapper class.
5. Output ONLY the corrected <style>...</style> + <section ...>...</section> markup. NO markdown fences, NO explanations, NO <script> or <form>.`;

export function buildSectionRefinePrompt({ sec, index, total, draftCss, draftHtml, hasSectionImage = false }) {
  const num = index + 1;
  const spec = {
    sectionNumber: `${num} of ${total}`,
    classPrefix: `s${num}-`,
    computedStyle: sec.computedStyle,
    innerBackgrounds: sec.innerBackgrounds || [],
    overlapsAndPositions: sec.overlapsAndPositions || [],
    headings: sec.headings || [],
    buttons: sec.buttons || [],
    images: sec.images || [],
  };

  return [
    hasSectionImage
      ? `Audit the drafted HTML+CSS below against the ATTACHED SCREENSHOT CROP of SECTION ${num} OF ${total} and the exact computed CSS spec.`
      : `Audit the drafted HTML+CSS below against the exact computed CSS spec for SECTION ${num} OF ${total}.`,
    'Specifically verify & fix: (a) ALL outer + inner background images/watermarks/overlays, (b) ALL negative margins, position: absolute/relative, top/left/z-index overlaps & opacity, (c) exact spacing, colors, uppercase/italic typography, and image sizing.',
    '',
    'EXACT COMPUTED CSS SPEC:',
    JSON.stringify(spec, null, 2),
    '',
    'DRAFT CSS TO AUDIT & FIX:',
    draftCss || '(none)',
    '',
    'DRAFT HTML TO AUDIT & FIX:',
    draftHtml || '(none)',
  ].join('\n');
}

export function buildSectionUserPrompt({
  sec,
  index,
  total,
  digest = {},
  hasSectionImage = false,
  storeProductTitle = '',
  notes = '',
}) {
  const num = index + 1;
  const prefix = `s${num}-`;
  const compactSpec = {
    sectionNumber: `${num} of ${total}`,
    classPrefix: prefix,
    rootClass: `sec-${num}`,
    dimensions: sec.rect,
    computedStyle: sec.computedStyle,
    innerBackgrounds: sec.innerBackgrounds || [],
    overlapsAndPositions: sec.overlapsAndPositions || [],
    headings: sec.headings || [],
    buttons: sec.buttons || [],
    images: sec.images || [],
    cards: sec.cards || [],
  };

  const lines = [
    hasSectionImage
      ? `Study the attached screenshot crop of SECTION ${num} OF ${total} carefully alongside the exact computed CSS blueprint below.`
      : `Recreate SECTION ${num} OF ${total} pixel-closely using the exact computed CSS blueprint below.`,
    `Prefix EVERY custom CSS class with "${prefix}" and wrap the markup in a root element with class="sec-${num}".`,
    digest.headingFont ? `Global heading font-family: ${digest.headingFont}` : '',
    digest.bodyFont ? `Global body font-family: ${digest.bodyFont}` : '',
    storeProductTitle ? `Target product context: "${storeProductTitle}" (keep original layout & copy structure)` : '',
    notes?.trim() ? `Extra admin instructions: ${notes.trim()}` : '',
    '',
    'EXACT SECTION COMPUTED CSS & ASSET BLUEPRINT (JSON):',
    JSON.stringify(compactSpec, null, 2),
    '',
    'EXACT VERBATIM TEXT IN THIS SECTION:',
    sec.textSample || '(none)',
    '',
    'REFERENCE DOM SNIPPET (use to verify layout structure, order, and nested elements):',
    sec.htmlSnippet || '(none)',
  ];

  return lines.filter((l) => l !== '').join('\n');
}

export function extractStyleAndMarkup(rawFragment = '', sectionNum = 1) {
  let cleaned = String(rawFragment || '')
    .replace(/^```(?:html)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Strip accidental full-document wrappers
  cleaned = cleaned
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/<\/?(?:html|head|body)[^>]*>/gi, '')
    .trim();

  const styles = [];
  const markup = cleaned
    .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_m, css) => {
      if (css && css.trim()) styles.push(css.trim());
      return '';
    })
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .trim();

  const safeMarkup = markup
    ? markup
    : `<section class="sec-${sectionNum}"><div class="container"></div></section>`;

  return {
    css: styles.join('\n'),
    html: safeMarkup,
  };
}

export function buildSectionFallbackFragment(sec, sectionNum = 1) {
  const prefix = `s${sectionNum}-`;
  const bg = sec?.computedStyle?.backgroundColor || '#ffffff';
  const bgImg = sec?.computedStyle?.backgroundImages?.[0] || '';
  const pad = sec?.computedStyle?.padding || '64px 0';
  const color = sec?.computedStyle?.color || '#363636';

  const css = `
  .sec-${sectionNum} {
    background-color: ${bg};
    ${bgImg ? `background-image: url("${bgImg}"); background-size: cover; background-position: center;` : ''}
    color: ${color};
    padding: ${pad};
  }
  .${prefix}inner { max-width: 1080px; margin: 0 auto; padding: 0 24px; text-align: center; }
  .${prefix}h { font-size: 36px; font-weight: 700; margin-bottom: 16px; color: ${sec?.headings?.[0]?.color || '#222'}; }
  .${prefix}p { font-size: 15px; line-height: 1.7; max-width: 680px; margin: 0 auto 20px; }
  .${prefix}imgs { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; margin: 24px 0; }
  .${prefix}imgs img { max-height: 360px; width: auto; }
  .${prefix}btn { display: inline-block; padding: 13px 34px; border-radius: 30px; font-weight: 600; margin: 8px 6px 0; }`;

  const headingsHtml = (sec?.headings || [])
    .slice(0, 4)
    .map((h) => `<${h.tag === 'h1' ? 'h1' : 'h2'} class="${prefix}h">${escapeHtmlText(h.text)}</${h.tag === 'h1' ? 'h1' : 'h2'}>`)
    .join('\n');
  const imgsHtml = (sec?.images || [])
    .slice(0, 6)
    .map((img) => `<img src="${escapeHtmlAttr(img.src)}" alt="${escapeHtmlAttr(img.alt || '')}" />`)
    .join('\n');
  const btnsHtml = (sec?.buttons || [])
    .slice(0, 2)
    .map(
      (b) =>
        `<a href="#funnel-checkout" class="${prefix}btn" style="background:${escapeHtmlAttr(b.backgroundColor || '#ff887b')};color:${escapeHtmlAttr(b.color || '#ffffff')}">${escapeHtmlText(b.text || 'Order Now')}</a>`
    )
    .join('\n');

  const bodyText = !headingsHtml && sec?.textSample
    ? `<p class="${prefix}p">${escapeHtmlText(sec.textSample.slice(0, 500))}</p>`
    : '';

  return {
    css: css.trim(),
    html: `<section class="sec-${sectionNum}"><div class="${prefix}inner">${headingsHtml}${bodyText}${imgsHtml ? `<div class="${prefix}imgs">${imgsHtml}</div>` : ''}${btnsHtml}</div></section>`,
  };
}

export function normalizeOrderLinks(html = '') {
  return String(html || '').replace(
    /<a\b([^>]*?)href=["']([^"']*)["']([^>]*)>([\s\S]*?)<\/a>/gi,
    (full, pre, href, post, inner) => {
      const text = inner.replace(/<[^>]+>/g, '').trim();
      const isOrderCta =
        /^(?:order now|buy now|shop now|get it now|অর্ডার করুন|এখনই কিনুন|কনফার্ম করুন)/i.test(text) ||
        /^#(?:order|checkout|buy)$/i.test(href.trim());
      if (isOrderCta && href.trim() !== '#funnel-checkout') {
        return `<a${pre}href="#funnel-checkout"${post}>${inner}</a>`;
      }
      return full;
    }
  );
}

export function assembleSectionedDocument({
  title = 'Landing Page',
  digest = {},
  sectionChunks = [],
  isFunnelTarget = true,
}) {
  const { title: safeTitle, headLinks, globalCss } = buildHeadAndGlobalStyles({ title, digest });
  const combinedSectionCss = sectionChunks
    .map((c, idx) => (c.css ? `/* ── Section ${idx + 1} ── */\n${c.css}` : ''))
    .filter(Boolean)
    .join('\n\n');

  const combinedMarkup = sectionChunks
    .map((c, idx) => `<!-- Section ${idx + 1} -->\n${normalizeOrderLinks(c.html)}`)
    .join('\n\n');

  const checkoutSlot = isFunnelTarget
    ? `\n\n<!-- Embedded Funnel Checkout Slot -->\n<section class="checkout-slot-section" id="funnel-checkout">\n  <div class="container checkout-slot-wrap">\n    <!-- FUNNEL_CHECKOUT -->\n  </div>\n</section>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle}</title>
${headLinks}
<style>
${globalCss}

${combinedSectionCss}
</style>
</head>
<body>
${combinedMarkup}${checkoutSlot}
</body>
</html>`;
}
