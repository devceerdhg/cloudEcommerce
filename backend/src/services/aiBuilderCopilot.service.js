import { ApiError } from '../utils/ApiError.js';
import { ALLOWED_WIDGET_TYPES, invokeBuilderAi } from './aiFunnelCloner.service.js';

function genId(prefix = 'el') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function ensureWidget(raw = {}) {
  const widgetType = String(raw?.widgetType || 'RICH_TEXT').toUpperCase().trim();
  const safeType = ALLOWED_WIDGET_TYPES.has(widgetType) ? widgetType : 'RICH_TEXT';
  const content = isPlainObject(raw?.content) ? { ...raw.content } : {};

  if (safeType === 'INNER_ROW' && Array.isArray(content.columns)) {
    content.columns = content.columns.map((c) => ensureColumn(c));
  }

  return {
    id: raw?.id && typeof raw.id === 'string' ? raw.id : genId('w'),
    widgetType: safeType,
    content,
    style: isPlainObject(raw?.style) ? { ...raw.style } : {},
    advanced: isPlainObject(raw?.advanced) ? { ...raw.advanced } : {},
  };
}

function ensureColumn(raw = {}, fallbackWidth = 100) {
  const widgets = Array.isArray(raw?.widgets) ? raw.widgets.map((w) => ensureWidget(w)) : [];
  const widthPct = Number(raw?.widthPct);
  return {
    id: raw?.id && typeof raw.id === 'string' ? raw.id : genId('col'),
    widthPct: Number.isFinite(widthPct) && widthPct > 0 && widthPct <= 100 ? widthPct : fallbackWidth,
    settings: isPlainObject(raw?.settings) ? { ...raw.settings } : {},
    style: isPlainObject(raw?.style) ? { ...raw.style } : {},
    advanced: isPlainObject(raw?.advanced) ? { ...raw.advanced } : {},
    widgets,
  };
}

function ensureSection(raw = {}) {
  const rawCols = Array.isArray(raw?.columns) && raw.columns.length > 0 ? raw.columns : [{ widthPct: 100, widgets: [] }];
  const evenWidth = Math.round(100 / rawCols.length);
  const columns = rawCols.map((c) => ensureColumn(c, evenWidth));
  const settings = isPlainObject(raw?.settings) ? { ...raw.settings } : {};
  const bg = isPlainObject(settings.background) ? { ...settings.background } : { type: 'color', color: '#FFFFFF' };

  return {
    id: raw?.id && typeof raw.id === 'string' ? raw.id : genId('sec'),
    label: typeof raw?.label === 'string' && raw.label.trim() ? raw.label.trim() : 'AI Section',
    settings: {
      boxed: settings.boxed ?? false,
      maxWidth: settings.maxWidth || '1180px',
      gap: settings.gap || '28px',
      columnsLayout: settings.columnsLayout || (columns.length === 2 ? '50-50' : columns.length === 3 ? '33-33-33' : columns.length === 4 ? '25-25-25-25' : '100'),
      background: bg,
      padding: isPlainObject(settings.padding)
        ? settings.padding
        : { desktop: '64px 24px', tablet: '48px 20px', mobile: '36px 16px' },
      borderRadius: settings.borderRadius || '0px',
      overflow: settings.overflow || 'visible',
      ...settings,
    },
    advanced: isPlainObject(raw?.advanced) ? { ...raw.advanced } : {},
    columns,
  };
}

const PAGE_GENERATOR_SYSTEM_PROMPT = `You are an expert eCommerce UI/UX Designer and Visual Page Builder Architect.
Generate a complete, high-converting, mobile-responsive page JSON matching our exact Visual Builder schema.

STRICT RULES:
1. Return ONLY a single valid JSON object (no markdown fences, no commentary outside JSON).
2. Supported widgetType values (ONLY use these):
   HEADING, ANIMATED_HEADLINE, RICH_TEXT, IMAGE, IMAGE_GALLERY, BUTTON, ICON, ICON_BOX, ICON_LIST, VIDEO, HTML, SPACER, DIVIDER, INNER_ROW, HERO_SLIDER, CTA, COUNTDOWN, COUNTER, PROGRESS_BAR, FAQ, TABS, TESTIMONIAL, TESTIMONIAL_CAROUSEL, REVIEWS_DISPLAY, PRICING, COMPARISON_TABLE, MARQUEE, COUPON_BOX, ALERT_NOTICE, SOCIAL_ICONS, WHATSAPP_CHAT, PRODUCT_GRID, PRODUCT_CAROUSEL, CATEGORY_GRID, PRODUCT_SPOTLIGHT, ADD_TO_CART, QUICK_ORDER, ORDER_TRACKING, FORM, TRUST_STRIP, FUNNEL_CHECKOUT.
3. For images, if no specific URL is requested, use high-quality Unsplash URLs or leave src empty with clear alt text so the admin can swap from Media Library. Never invent broken local paths.
4. Keep visual hierarchy refined, generous whitespace, responsive font sizes ({ desktop, tablet, mobile }), and crisp color contrast.
   Default harmonious palette unless user asks otherwise: primary accent "#C25972", dark ink "#1F171A", soft ivory "#FAF7F5", blush tint "#F9EEF1", pure white "#FFFFFF".
5. Include a rich multi-section layout (typically 4–7 well-crafted sections) tailored to the prompt — e.g. Hero, Features/Benefits, Showcase/Products or Story, Social Proof/Testimonials, FAQ, Strong CTA (and FUNNEL_CHECKOUT if mode is FUNNEL).
6. For responsive widgets, use:
   - HEADING: content { text, tag: "h1"|"h2"|"h3", eyebrow?: "" }, style { fontSize: { desktop: "44px", mobile: "30px" }, fontWeight: "700", color: "#1F171A", align: { desktop: "center" } }
   - RICH_TEXT: content { html: "<p>...</p>" }, style { fontSize: { desktop: "15px" }, color: "#4B3F44", align: { desktop: "center" } }
   - BUTTON: content { label, url, variant: "SOLID"|"OUTLINE" }, style { backgroundColor: "#C25972", color: "#FFFFFF", borderRadius: "999px" }
   - ICON_BOX: content { title, description, icon: "ShieldCheck"|"Truck"|"Sparkles"|"Star"|"Award"|"Heart"|"Clock"|"CheckCircle2" }
   - FAQ: content { items: [{ q, a }] }
   - TESTIMONIAL: content { quote, author, role, rating: 5 }
   - TRUST_STRIP: content { items: [{ icon, title, subtitle }] }
   - CTA: content { heading, subheading, buttonLabel, buttonUrl }
   - PRICING: content { title, price, period, badge, features: ["..."], buttonLabel, buttonUrl }

EXACT OUTPUT JSON SHAPE:
{
  "summary": "1-sentence description of the generated page",
  "pageSettings": {
    "background": "#FAF7F5",
    "customCss": ""
  },
  "sections": [
    {
      "label": "Hero Section",
      "settings": {
        "boxed": false,
        "maxWidth": "1180px",
        "gap": "32px",
        "columnsLayout": "50-50",
        "background": { "type": "color", "color": "#FAF7F5" },
        "padding": { "desktop": "80px 24px", "tablet": "56px 20px", "mobile": "40px 16px" },
        "borderRadius": "0px"
      },
      "columns": [
        { "widthPct": 50, "widgets": [ ... ] },
        { "widthPct": 50, "widgets": [ ... ] }
      ]
    }
  ]
}`;

const ELEMENT_EDITOR_SYSTEM_PROMPT = `You are a precision Visual Page Builder AI Copilot.
The user selected ONE element (a SECTION, COLUMN, or WIDGET) and gave a natural-language command (in Bangla or English).
Apply the requested changes cleanly while preserving the element's valid JSON schema.

STRICT RULES:
1. Return ONLY a single valid JSON object (no markdown fences, no commentary outside JSON):
   {
     "summary": "Short 1-sentence summary of what you changed (same language as user prompt if possible)",
     "element": { ...updated element object... }
   }
2. Keep the exact same "id" on the root element.
3. For WIDGET: keep the same "widgetType" unless the user explicitly asks to convert it to another widget type. Only modify relevant fields in content, style, and advanced. Keep untouched properties intact!
4. For SECTION: preserve valid columns array and widget types inside each column. You may adjust label, settings (background, padding, gap, maxWidth, columnsLayout, borderRadius, boxed), advanced, or update/add/reorder columns & widgets as requested.
5. For COLUMN: preserve valid widgets array. You may adjust widthPct, settings, style, advanced, or update/add/reorder widgets as requested.
6. Only use allowed widget types:
   HEADING, ANIMATED_HEADLINE, RICH_TEXT, IMAGE, IMAGE_GALLERY, BUTTON, ICON, ICON_BOX, ICON_LIST, VIDEO, HTML, SPACER, DIVIDER, INNER_ROW, HERO_SLIDER, CTA, COUNTDOWN, COUNTER, PROGRESS_BAR, FAQ, TABS, TESTIMONIAL, TESTIMONIAL_CAROUSEL, REVIEWS_DISPLAY, PRICING, COMPARISON_TABLE, MARQUEE, COUPON_BOX, ALERT_NOTICE, SOCIAL_ICONS, WHATSAPP_CHAT, PRODUCT_GRID, PRODUCT_CAROUSEL, CATEGORY_GRID, PRODUCT_SPOTLIGHT, ADD_TO_CART, QUICK_ORDER, ORDER_TRACKING, FORM, TRUST_STRIP, FUNNEL_CHECKOUT.
7. Respect the user's language (if they ask in Bangla, write visible copy in natural, clean Bengali).`;

export async function generateBuilderPageWithAi({
  prompt,
  mode = 'PAGE',
  language = 'BANGLA',
  styleTone = 'EDITORIAL',
  existingTitle = '',
  existingSectionsCount = 0,
}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) {
    throw new ApiError(400, 'Please enter a prompt describing the page you want to generate.');
  }

  const langRule =
    language === 'ENGLISH'
      ? 'Write all visible copy in crisp, natural English.'
      : language === 'BILINGUAL'
      ? 'Use natural Bangla for headings/body with crisp English labels/badges where appropriate.'
      : 'Write all visible copy in natural, persuasive, well-formatted Bengali (বাংলা).';

  const toneRule =
    styleTone === 'BOLD_CONVERSION'
      ? 'Bold high-conversion direct-response style with strong CTAs, urgency, social proof, and trust badges.'
      : styleTone === 'MINIMAL'
      ? 'Ultra-clean minimalist design with generous whitespace, subtle borders, and refined typography.'
      : styleTone === 'MODERN'
      ? 'Modern crisp eCommerce aesthetic with balanced card grids, clear hierarchy, and vibrant accents.'
      : 'Refined editorial luxury style with warm ivory (#FAF7F5), dusty rose (#C25972), and espresso charcoal (#1F171A).';

  const userPrompt = [
    `USER REQUEST:\n${cleanPrompt}`,
    `CONTEXT: Mode = ${mode === 'FUNNEL' ? 'FUNNEL (sales landing page — include order CTA pointing to #funnel-checkout and a FUNNEL_CHECKOUT section)' : 'PAGE (website CMS page)'}`,
    existingTitle ? `Page Title: ${existingTitle}` : '',
    existingSectionsCount > 0 ? `Existing sections on canvas: ${existingSectionsCount}` : '',
    `LANGUAGE: ${langRule}`,
    `DESIGN STYLE: ${toneRule}`,
    'Return the complete JSON now.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const result = await invokeBuilderAi({
    systemPrompt: PAGE_GENERATOR_SYSTEM_PROMPT,
    userPrompt,
    expectJson: true,
  });

  const parsed = result?.data;
  const rawSections = Array.isArray(parsed?.sections) ? parsed.sections : [];
  if (!rawSections.length) {
    throw new ApiError(502, 'AI did not return any valid sections. Please try refining your prompt.');
  }

  const sections = rawSections.map((sec) => ensureSection(sec));
  const pageSettings = {
    background:
      typeof parsed?.pageSettings?.background === 'string' && parsed.pageSettings.background.trim()
        ? parsed.pageSettings.background.trim()
        : '#FAF7F5',
    customCss:
      typeof parsed?.pageSettings?.customCss === 'string' ? parsed.pageSettings.customCss : '',
  };

  return {
    summary: String(parsed?.summary || `Generated ${sections.length} sections`).trim(),
    pageSettings,
    sections,
    provider: result?.provider || 'ai',
    model: result?.model || '',
  };
}

export async function editBuilderElementWithAi({ kind, element, prompt, language = 'AUTO' }) {
  const safeKind = String(kind || '').toUpperCase();
  if (!['SECTION', 'COLUMN', 'WIDGET'].includes(safeKind)) {
    throw new ApiError(400, 'Element kind must be SECTION, COLUMN, or WIDGET.');
  }
  if (!isPlainObject(element)) {
    throw new ApiError(400, 'Valid element JSON is required.');
  }
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) {
    throw new ApiError(400, 'Please enter an AI command for this element.');
  }

  const langHint =
    language === 'BANGLA'
      ? 'Output visible copy in natural Bengali (বাংলা).'
      : language === 'ENGLISH'
      ? 'Output visible copy in crisp English.'
      : 'Match the language of the command or the existing element content.';

  const userPrompt = [
    `ELEMENT KIND: ${safeKind}`,
    `COMMAND: ${cleanPrompt}`,
    `LANGUAGE: ${langHint}`,
    `CURRENT ${safeKind} JSON:\n${JSON.stringify(element, null, 2)}`,
    'Return { "summary": "...", "element": { ... } } now.',
  ].join('\n\n');

  const result = await invokeBuilderAi({
    systemPrompt: ELEMENT_EDITOR_SYSTEM_PROMPT,
    userPrompt,
    expectJson: true,
  });

  const parsed = result?.data;
  const candidate = isPlainObject(parsed?.element)
    ? parsed.element
    : isPlainObject(parsed) && (parsed.widgetType || parsed.columns || parsed.widgets)
    ? parsed
    : null;

  if (!candidate) {
    throw new ApiError(502, 'AI returned an invalid element structure. Please try a clearer command.');
  }

  let updated;
  if (safeKind === 'WIDGET') {
    updated = ensureWidget({
      ...element,
      ...candidate,
      id: element.id,
      content: { ...(element.content || {}), ...(isPlainObject(candidate.content) ? candidate.content : {}) },
      style: { ...(element.style || {}), ...(isPlainObject(candidate.style) ? candidate.style : {}) },
      advanced: { ...(element.advanced || {}), ...(isPlainObject(candidate.advanced) ? candidate.advanced : {}) },
    });
  } else if (safeKind === 'COLUMN') {
    updated = ensureColumn({
      ...element,
      ...candidate,
      id: element.id,
    });
  } else {
    updated = ensureSection({
      ...element,
      ...candidate,
      id: element.id,
    });
  }

  return {
    summary: String(parsed?.summary || `${safeKind} updated with AI`).trim(),
    element: updated,
    provider: result?.provider || 'ai',
    model: result?.model || '',
  };
}
