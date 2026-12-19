import sanitizeHtml from 'sanitize-html';

const CHECKOUT_TOKEN = '__FUNNEL_CHECKOUT_MARKER__';

const SVG_TAGS = [
  'svg',
  'g',
  'path',
  'circle',
  'rect',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'use',
  'symbol',
  'title',
];

const SVG_ATTRS = [
  'viewbox',
  'viewBox',
  'preserveAspectRatio',
  'gradientUnits',
  'gradientTransform',
  'xmlns',
  'd',
  'fill',
  'fill-rule',
  'clip-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'fill-opacity',
  'text-anchor',
  'font-size',
  'font-family',
  'opacity',
  'transform',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'width',
  'height',
  'points',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientunits',
  'gradienttransform',
  'preserveaspectratio',
  'clip-path',
  'mask',
];

const ALLOWED_TAGS = [
  'html',
  'head',
  'body',
  'title',
  'meta',
  'link',
  'style',
  'header',
  'footer',
  'main',
  'nav',
  'section',
  'article',
  'aside',
  'div',
  'span',
  'p',
  'a',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'small',
  'mark',
  'sub',
  'sup',
  'blockquote',
  'q',
  'cite',
  'code',
  'pre',
  'figure',
  'figcaption',
  'img',
  'picture',
  'source',
  'video',
  'button',
  'label',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'details',
  'summary',
  ...SVG_TAGS,
];

const GLOBAL_ATTRS = ['class', 'id', 'style', 'title', 'lang', 'dir', 'role', 'aria-*', 'data-*'];

const BASE_OPTIONS = {
  allowedTags: ALLOWED_TAGS,
  allowVulnerableTags: true, // required to keep <style>
  allowedAttributes: {
    '*': GLOBAL_ATTRS,
    html: ['lang', 'dir'],
    a: ['href', 'target', 'rel', 'name'],
    img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading', 'decoding'],
    source: ['src', 'srcset', 'sizes', 'media', 'type'],
    video: ['src', 'poster', 'controls', 'muted', 'loop', 'playsinline', 'width', 'height'],
    meta: ['charset', 'name', 'content', 'property'],
    link: ['rel', 'href', 'crossorigin', 'as'],
    button: ['type', 'disabled'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan', 'scope'],
    ol: ['start', 'type'],
    details: ['open'],
    ...Object.fromEntries(SVG_TAGS.map((t) => [t, SVG_ATTRS])),
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https', 'data'], source: ['http', 'https'] },
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  parser: { lowerCaseTags: false, lowerCaseAttributeNames: false },
  transformTags: {
    a: (tagName, attribs) => {
      const next = { ...attribs };
      const href = String(next.href || '');
      if (next.target === '_blank') {
        next.rel = 'noopener noreferrer';
      }
      if (/^https?:/i.test(href) && !next.target) {
        next.target = '_blank';
        next.rel = 'noopener noreferrer';
      }
      return { tagName, attribs: next };
    },
    button: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, type: 'button' }, // never submit anything externally
    }),
  },
  exclusiveFilter: (frame) => {
    if (frame.tag === 'meta') {
      const a = frame.attribs || {};
      return !(a.charset || a.name || a.property);
    }
    if (frame.tag === 'link') {
      const rel = String(frame.attribs?.rel || '').toLowerCase();
      const href = String(frame.attribs?.href || '');
      const isFontOrIconCss =
        rel === 'stylesheet' &&
        /^https:\/\/(?:fonts\.googleapis\.com|fonts\.bunny\.net|cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome|use\.fontawesome\.com|cdn\.jsdelivr\.net\/npm\/bootstrap-icons)\//i.test(
          href
        );
      const isPreconnect =
        (rel === 'preconnect' || rel === 'dns-prefetch') &&
        /^https:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)/i.test(
          href
        );
      return !(isFontOrIconCss || isPreconnect);
    }
    return false;
  },
};

function scrubDangerousCss(out) {
  return String(out)
    .replace(/expression\s*\(/gi, '(')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/-moz-binding\s*:[^;}"']*/gi, '')
    .replace(
      /@import\s+(?:url\()?\s*["']?(?!https:\/\/fonts\.googleapis\.com)[^;"')]*["']?\)?\s*;?/gi,
      ''
    );
}

function injectMissingIconFonts(html) {
  let out = String(html || '');
  const usesFontAwesome = /\b(?:fas|far|fab|fal|fad|fa-solid|fa-regular|fa-brands|fa-classic)\s+fa-/i.test(
    out
  );
  const hasFontAwesomeLink = /font-?awesome|fontawesome/i.test(out);
  if (usesFontAwesome && !hasFontAwesomeLink) {
    const faLink =
      '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css" crossorigin="anonymous" />';
    out = /<\/head>/i.test(out)
      ? out.replace(/<\/head>/i, `  ${faLink}\n</head>`)
      : `${faLink}\n${out}`;
  }

  const usesBootstrapIcons = /\bbi\s+bi-[a-z0-9-]+/i.test(out);
  const hasBootstrapIconsLink = /bootstrap-icons/i.test(out);
  if (usesBootstrapIcons && !hasBootstrapIconsLink) {
    const biLink =
      '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" crossorigin="anonymous" />';
    out = /<\/head>/i.test(out)
      ? out.replace(/<\/head>/i, `  ${biLink}\n</head>`)
      : `${biLink}\n${out}`;
  }

  return out;
}

/** Sanitize a complete standalone HTML document. Keeps <style>, Google Fonts, Font Awesome, SVG; drops scripts, forms, iframes, event handlers. */
export function sanitizeRawHtmlDocument(input = '') {
  let source = String(input || '');
  source = source.replace(/<!--\s*FUNNEL_CHECKOUT\s*-->/gi, CHECKOUT_TOKEN);
  source = source.replace(/\{\{\s*FUNNEL_CHECKOUT\s*\}\}/gi, CHECKOUT_TOKEN);

  let clean = sanitizeHtml(source, BASE_OPTIONS);
  clean = scrubDangerousCss(clean);
  clean = clean.split(CHECKOUT_TOKEN).join('<!-- FUNNEL_CHECKOUT -->');

  if (!/<html[\s>]/i.test(clean)) {
    clean = `<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body>${clean}</body></html>`;
  }
  clean = injectMissingIconFonts(clean);
  return `<!DOCTYPE html>\n${clean.trim()}`;
}

/** Sanitize a single element / section fragment (no document wrapper). */
export function sanitizeRawHtmlFragment(input = '') {
  const source = String(input || '').replace(/<!--\s*FUNNEL_CHECKOUT\s*-->/gi, CHECKOUT_TOKEN);
  let clean = sanitizeHtml(source, {
    ...BASE_OPTIONS,
    allowedTags: ALLOWED_TAGS.filter((t) => !['html', 'head', 'body', 'meta', 'link'].includes(t)),
  });
  clean = scrubDangerousCss(clean);
  return clean.split(CHECKOUT_TOKEN).join('<!-- FUNNEL_CHECKOUT -->').trim();
}
