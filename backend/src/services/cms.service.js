import slugify from 'slugify';
import { CmsFormSubmission } from '../models/cmsFormSubmission.model.js';
import { CmsMenu } from '../models/cmsMenu.model.js';
import { CmsPage } from '../models/cmsPage.model.js';
import { CmsPost } from '../models/cmsPost.model.js';
import { CmsThemeTemplate } from '../models/cmsThemeTemplate.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiError } from '../utils/ApiError.js';
import { sanitizeRawHtmlDocument } from '../utils/htmlSanitizer.js';
import {
  DEFAULT_GLOBAL_KIT,
  STARTER_BUILDER_TEMPLATES,
  createEmptyBuilderData,
  createLegacyPageBuilderData,
} from '../utils/cmsBuilderTemplates.js';
import { THEME_BUILDER_40_PRESETS } from '../utils/themeBuilderPresets.js';

const VALID_LAYOUT_MODES = ['DEFAULT', 'CANVAS', 'HEADER_ONLY', 'FOOTER_ONLY'];
const VALID_TEMPLATE_TYPES = [
  'PAGE_TEMPLATE',
  'SECTION_BLOCK',
  'HEADER',
  'FOOTER',
  'SINGLE_PRODUCT',
  'PRODUCT_ARCHIVE',
  'CART_PAGE',
  'CHECKOUT_PAGE',
  'NOT_FOUND_404',
  'POPUP',
];
// Exclusive single-active slot types (only 1 template per type can be ACTIVE at once).
// POPUP allows multiple ACTIVE simultaneously.
const EXCLUSIVE_SLOT_TYPES = [
  'HEADER',
  'FOOTER',
  'SINGLE_PRODUCT',
  'PRODUCT_ARCHIVE',
  'CART_PAGE',
  'CHECKOUT_PAGE',
  'NOT_FOUND_404',
];
const MAX_REVISIONS = 10;

function makeSlug(raw = '', fallback = 'item') {
  const clean = slugify(String(raw || '').trim(), { lower: true, strict: true });
  return clean || `${fallback}-${Date.now()}`;
}

function cloneJson(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function regenerateSectionIds(sections = []) {
  const stamp = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return (Array.isArray(sections) ? sections : []).map((sec, sIdx) => ({
    ...cloneJson(sec),
    id: `sec_${stamp}_${sIdx}`,
    columns: (Array.isArray(sec?.columns) ? sec.columns : []).map((col, cIdx) => ({
      ...cloneJson(col),
      id: `col_${stamp}_${sIdx}_${cIdx}`,
      widgets: (Array.isArray(col?.widgets) ? col.widgets : []).map((w, wIdx) => ({
        ...cloneJson(w),
        id: `w_${stamp}_${sIdx}_${cIdx}_${wIdx}`,
      })),
    })),
  }));
}

function mergeGlobalKit(existing = {}) {
  return {
    ...DEFAULT_GLOBAL_KIT,
    ...(existing || {}),
    colors: { ...DEFAULT_GLOBAL_KIT.colors, ...(existing?.colors || {}) },
    typography: { ...DEFAULT_GLOBAL_KIT.typography, ...(existing?.typography || {}) },
    layout: { ...DEFAULT_GLOBAL_KIT.layout, ...(existing?.layout || {}) },
    customCss:
      existing?.customCss !== undefined ? String(existing.customCss) : DEFAULT_GLOBAL_KIT.customCss,
  };
}

function ensurePageBuilderData(page) {
  if (page?.builderData && Array.isArray(page.builderData.sections)) {
    return page.builderData;
  }
  return createLegacyPageBuilderData(page?.title || 'Page', page?.content || '', page?.template || 'DEFAULT');
}

export async function ensureDefaultBuilderTemplates() {
  const allPresets = [...STARTER_BUILDER_TEMPLATES, ...THEME_BUILDER_40_PRESETS];
  const existingSlugs = new Set(
    (await CmsThemeTemplate.find({}, { slug: 1 }).lean()).map((d) => d.slug)
  );
  const missing = allPresets
    .filter((tpl) => tpl?.slug && !existingSlugs.has(tpl.slug))
    .map((tpl) => ({
      ...cloneJson(tpl),
      isSystemPreset: tpl.isSystemPreset !== undefined ? Boolean(tpl.isSystemPreset) : true,
      status: tpl.status || 'ACTIVE',
      createdBy: tpl.createdBy || 'System',
    }));
  if (missing.length > 0) {
    await CmsThemeTemplate.insertMany(missing, { ordered: false }).catch(() => {});
  }
}

export async function ensureDefaultCmsData() {
  const [pageCount, menuCount] = await Promise.all([
    CmsPage.countDocuments(),
    CmsMenu.countDocuments(),
  ]);

  if (pageCount === 0) {
    const now = new Date();
    const seedPages = [
      {
        title: 'About Us',
        slug: 'about',
        template: 'DEFAULT',
        status: 'PUBLISHED',
        publishedAt: now,
        excerpt: 'Learn more about our story, quality promise, and nationwide delivery.',
        content:
          'Welcome to our store! We curate high-quality everyday essentials, fashion, electronics, and lifestyle products with fast nationwide delivery and dedicated customer support.',
      },
      {
        title: 'Shipping & Delivery Policy',
        slug: 'shipping-policy',
        template: 'POLICY',
        status: 'PUBLISHED',
        publishedAt: now,
        excerpt: 'Inside Dhaka 24-48 hours, Outside Dhaka 2-4 working days.',
        content:
          'We deliver all across Bangladesh via trusted courier partners.\n\n- Inside Dhaka: 24–48 hours.\n- Outside Dhaka: 2–4 working days.\n- Cash on Delivery (COD) and online payment via SSLCommerz are available.',
      },
      {
        title: '7-Day Return & Refund Policy',
        slug: 'returns',
        template: 'POLICY',
        status: 'PUBLISHED',
        publishedAt: now,
        excerpt: 'Hassle-free 7-day return & exchange policy for unused products.',
        content:
          'If you receive a damaged, defective, or wrong product, please contact our support team within 7 days of delivery with your order number and unboxing photo/video for a quick replacement or refund.',
      },
      {
        title: 'Privacy Policy',
        slug: 'privacy',
        template: 'POLICY',
        status: 'PUBLISHED',
        publishedAt: now,
        excerpt: 'How we protect your personal and order information.',
        content:
          'We respect your privacy. Your name, phone number, and delivery address are used strictly to process and deliver your orders and provide customer support.',
      },
    ];
    await CmsPage.insertMany(
      seedPages.map((p) => ({
        ...p,
        layoutMode: 'DEFAULT',
        builderVersion: 2,
        builderData: createLegacyPageBuilderData(p.title, p.content, p.template),
      }))
    );
  }

  if (menuCount === 0) {
    await CmsMenu.insertMany([
      {
        location: 'HEADER',
        name: 'Main Header Navigation',
        items: [
          { id: 'm-home', label: 'Home', url: '/', type: 'CUSTOM', children: [] },
          { id: 'm-shop', label: 'Shop All', url: '/shop', type: 'SHOP', children: [] },
          { id: 'm-camp', label: 'Campaigns', url: '/campaigns', type: 'CUSTOM', badge: 'Hot', children: [] },
          { id: 'm-blog', label: 'Updates & Blog', url: '/updates', type: 'POST', children: [] },
          { id: 'm-about', label: 'About Us', url: '/page/about', type: 'PAGE', children: [] },
        ],
      },
      {
        location: 'FOOTER_QUICK',
        name: 'Footer Quick Links',
        items: [
          { id: 'fq-shop', label: 'All Products', url: '/shop', type: 'SHOP', children: [] },
          { id: 'fq-camp', label: 'Active Campaigns', url: '/campaigns', type: 'CUSTOM', children: [] },
          { id: 'fq-blog', label: 'Updates & Blog', url: '/updates', type: 'POST', children: [] },
          { id: 'fq-acc', label: 'My Orders', url: '/account', type: 'CUSTOM', children: [] },
        ],
      },
      {
        location: 'FOOTER_POLICY',
        name: 'Footer Policies & Info',
        items: [
          { id: 'fp-about', label: 'About Us', url: '/page/about', type: 'PAGE', children: [] },
          { id: 'fp-ship', label: 'Shipping & Delivery', url: '/page/shipping-policy', type: 'PAGE', children: [] },
          { id: 'fp-ret', label: '7-Day Return Policy', url: '/page/returns', type: 'PAGE', children: [] },
          { id: 'fp-priv', label: 'Privacy Policy', url: '/page/privacy', type: 'PAGE', children: [] },
        ],
      },
    ]);
  }
}

export async function getGlobalKit() {
  const cfg = await StoreConfig.findOne({ key: 'global' }).select('cmsGlobalKit').lean();
  return mergeGlobalKit(cfg?.cmsGlobalKit);
}

export async function saveGlobalKit(patch = {}) {
  const current = await getGlobalKit();
  const next = mergeGlobalKit({
    ...current,
    ...(patch || {}),
    colors: { ...current.colors, ...(patch?.colors || {}) },
    typography: { ...current.typography, ...(patch?.typography || {}) },
    layout: { ...current.layout, ...(patch?.layout || {}) },
    customCss: patch?.customCss !== undefined ? String(patch.customCss) : current.customCss,
  });

  await StoreConfig.findOneAndUpdate(
    { key: 'global' },
    { $set: { cmsGlobalKit: next } },
    { upsert: true, returnDocument: 'after' }
  );
  return next;
}

export async function getPublicCmsBootstrap() {
  await Promise.all([ensureDefaultCmsData(), ensureDefaultBuilderTemplates()]);
  const [menus, pages, posts, globalKit, homepage] = await Promise.all([
    CmsMenu.find().lean(),
    CmsPage.find({ status: 'PUBLISHED' })
      .select('title slug template layoutMode isHomepage')
      .sort({ title: 1 })
      .lean(),
    CmsPost.find({ status: 'PUBLISHED' })
      .select('title slug category coverImage excerpt publishedAt isFeatured')
      .sort({ isFeatured: -1, publishedAt: -1, createdAt: -1 })
      .limit(12)
      .lean(),
    getGlobalKit(),
    CmsPage.findOne({ status: 'PUBLISHED', isHomepage: true }).select('slug').lean(),
  ]);

  const menuMap = {};
  menus.forEach((m) => {
    menuMap[m.location] = m;
  });

  return {
    menus: menuMap,
    pages,
    posts,
    globalKit,
    homepageSlug: homepage?.slug || null,
  };
}

// --- PAGES ---
export async function listAdminPages({ q, status } = {}) {
  await ensureDefaultCmsData();
  const filter = {};
  if (status && ['DRAFT', 'PUBLISHED'].includes(status)) filter.status = status;
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { slug: rx }];
  }
  const pages = await CmsPage.find(filter).sort({ updatedAt: -1 }).lean();
  return pages.map((p) => ({
    ...p,
    builderData: ensurePageBuilderData(p),
  }));
}

export async function createAdminPage(payload = {}, actor = null) {
  const title = String(payload.title || '').trim();
  if (!title) throw new ApiError(400, 'Page title is required');
  let slug = makeSlug(payload.slug || title, 'page');
  const exists = await CmsPage.findOne({ slug }).lean();
  if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

  const status = payload.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
  const layoutMode = VALID_LAYOUT_MODES.includes(payload.layoutMode) ? payload.layoutMode : 'DEFAULT';
  const isHomepage = Boolean(payload.isHomepage);
  if (isHomepage) {
    await CmsPage.updateMany({ isHomepage: true }, { $set: { isHomepage: false } });
  }

  let builderData;
  if (payload.builderData && Array.isArray(payload.builderData.sections)) {
    builderData = cloneJson(payload.builderData);
    builderData.pageSettings = {
      ...(builderData.pageSettings || {}),
      layoutMode: builderData.pageSettings?.layoutMode || layoutMode,
    };
  } else if (payload.content && String(payload.content).trim()) {
    builderData = createLegacyPageBuilderData(title, payload.content, payload.template || 'DEFAULT');
    builderData.pageSettings.layoutMode = layoutMode;
  } else {
    builderData = createEmptyBuilderData(layoutMode);
  }

  const renderMode = payload.renderMode === 'raw_html' ? 'raw_html' : 'builder';
  const rawHtml =
    typeof payload.rawHtml === 'string' && payload.rawHtml.trim()
      ? sanitizeRawHtmlDocument(payload.rawHtml)
      : '';

  const page = await CmsPage.create({
    title,
    slug,
    excerpt: String(payload.excerpt || '').trim(),
    content: String(payload.content || ''),
    featuredImage: String(payload.featuredImage || '').trim(),
    template: payload.template || 'DEFAULT',
    layoutMode,
    hideAnnouncementBar: Boolean(payload.hideAnnouncementBar),
    transparentHeader: Boolean(payload.transparentHeader),
    isHomepage,
    builderVersion: 2,
    renderMode,
    rawHtml,
    builderData,
    revisions: [],
    status,
    seoTitle: String(payload.seoTitle || '').trim(),
    seoDescription: String(payload.seoDescription || '').trim(),
    authorName: actor?.name || 'Admin',
    publishedAt: status === 'PUBLISHED' ? new Date() : null,
  });
  return page.toObject();
}

export async function updateAdminPage(id, payload = {}, actor = null) {
  const page = await CmsPage.findById(id);
  if (!page) throw new ApiError(404, 'Page not found');

  if (payload.title !== undefined) page.title = String(payload.title).trim();
  if (payload.slug !== undefined && String(payload.slug).trim()) {
    page.slug = makeSlug(payload.slug, 'page');
  }
  ['excerpt', 'content', 'featuredImage', 'template', 'seoTitle', 'seoDescription'].forEach((f) => {
    if (payload[f] !== undefined) page[f] = payload[f];
  });
  if (payload.layoutMode && VALID_LAYOUT_MODES.includes(payload.layoutMode)) {
    page.layoutMode = payload.layoutMode;
  }
  if (payload.hideAnnouncementBar !== undefined) {
    page.hideAnnouncementBar = Boolean(payload.hideAnnouncementBar);
  }
  if (payload.transparentHeader !== undefined) {
    page.transparentHeader = Boolean(payload.transparentHeader);
  }
  if (payload.isHomepage !== undefined) {
    const nextHome = Boolean(payload.isHomepage);
    if (nextHome) {
      await CmsPage.updateMany({ _id: { $ne: page._id }, isHomepage: true }, { $set: { isHomepage: false } });
    }
    page.isHomepage = nextHome;
  }

  if (payload.renderMode === 'builder' || payload.renderMode === 'raw_html') {
    page.renderMode = payload.renderMode;
  }
  if (typeof payload.rawHtml === 'string') {
    const nextRaw = payload.rawHtml.trim() ? sanitizeRawHtmlDocument(payload.rawHtml) : '';
    if (page.rawHtml && nextRaw && page.rawHtml !== nextRaw) {
      const revs = Array.isArray(page.revisions) ? page.revisions : [];
      revs.push({
        label: String(payload.revisionLabel || 'Auto snapshot').trim(),
        savedBy: actor?.name || 'Admin',
        savedAt: new Date(),
        rawHtml: page.rawHtml,
      });
      page.revisions = revs.slice(-MAX_REVISIONS);
      page.markModified('revisions');
    }
    page.rawHtml = nextRaw;
  }
  if (payload.builderData && typeof payload.builderData === 'object') {
    const prevSnapshot = ensurePageBuilderData(page);
    const nextData = cloneJson(payload.builderData);
    const prevSerialized = JSON.stringify(prevSnapshot);
    const nextSerialized = JSON.stringify(nextData);
    if (prevSerialized !== nextSerialized) {
      const currentRevs = Array.isArray(page.revisions) ? page.revisions : [];
      currentRevs.push({
        label: String(payload.revisionLabel || 'Auto snapshot').trim(),
        savedBy: actor?.name || 'Admin',
        savedAt: new Date(),
        builderData: prevSnapshot,
      });
      page.revisions = currentRevs.slice(-MAX_REVISIONS);
      page.builderData = nextData;
      page.builderVersion = 2;
      page.markModified('builderData');
      page.markModified('revisions');
    }
  }

  if (payload.status && ['DRAFT', 'PUBLISHED'].includes(payload.status)) {
    page.status = payload.status;
    if (payload.status === 'PUBLISHED' && !page.publishedAt) {
      page.publishedAt = new Date();
    }
  }
  await page.save();
  return page.toObject();
}

export async function restorePageRevision(id, revIdOrIndex, actor = null) {
  const page = await CmsPage.findById(id);
  if (!page) throw new ApiError(404, 'Page not found');
  const revs = Array.isArray(page.revisions) ? page.revisions : [];
  if (!revs.length) throw new ApiError(404, 'No revisions found for this page');

  let target = revs.find((r) => String(r._id) === String(revIdOrIndex));
  if (!target && /^\d+$/.test(String(revIdOrIndex))) {
    target = revs[Number(revIdOrIndex)];
  }
  if (!target) throw new ApiError(404, 'Revision not found');

  const currentSnapshot = ensurePageBuilderData(page);
  const restoredData = cloneJson(target.builderData);

  revs.push({
    label: `Before restore (${target.label || 'snapshot'})`,
    savedBy: actor?.name || 'Admin',
    savedAt: new Date(),
    builderData: currentSnapshot,
  });
  page.revisions = revs.slice(-MAX_REVISIONS);
  page.builderData = restoredData;
  page.builderVersion = 2;
  page.markModified('builderData');
  page.markModified('revisions');
  await page.save();
  return page.toObject();
}

export async function deleteAdminPage(id) {
  const res = await CmsPage.deleteOne({ _id: id });
  if (!res.deletedCount) throw new ApiError(404, 'Page not found');
  return { deletedId: id };
}

export async function getPublicPageBySlug(slug) {
  await ensureDefaultCmsData();
  const page = await CmsPage.findOne({
    slug: String(slug || '').toLowerCase().trim(),
    status: 'PUBLISHED',
  }).lean();
  if (!page) throw new ApiError(404, 'Page not found');
  return {
    ...page,
    revisions: undefined,
    builderData: ensurePageBuilderData(page),
  };
}

export async function getPublicHomepage() {
  await ensureDefaultCmsData();
  const page = await CmsPage.findOne({ status: 'PUBLISHED', isHomepage: true }).lean();
  if (!page) return null;
  return {
    ...page,
    builderData: ensurePageBuilderData(page),
  };
}

export async function getPublicActiveThemeParts() {
  await ensureDefaultBuilderTemplates();
  const activeDocs = await CmsThemeTemplate.find({
    status: 'ACTIVE',
    type: { $in: [...EXCLUSIVE_SLOT_TYPES, 'POPUP'] },
  })
    .sort({ updatedAt: -1 })
    .lean();

  const slots = {};
  const popups = [];
  for (const doc of activeDocs) {
    if (doc.type === 'POPUP') {
      popups.push(doc);
    } else if (!slots[doc.type]) {
      slots[doc.type] = doc;
    }
  }
  return { slots, popups };
}

// --- THEME & TEMPLATE LIBRARY ---
export async function listAdminTemplates({ q, type, category, status } = {}) {
  await ensureDefaultBuilderTemplates();
  const filter = {};
  if (type && VALID_TEMPLATE_TYPES.includes(type)) filter.type = type;
  if (category && String(category).trim()) filter.category = String(category).trim();
  if (status && ['ACTIVE', 'DRAFT'].includes(status)) filter.status = status;
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { category: rx }, { slug: rx }];
  }
  return CmsThemeTemplate.find(filter).sort({ isSystemPreset: -1, updatedAt: -1 }).lean();
}

export async function createAdminTemplate(payload = {}, actor = null) {
  const name = String(payload.name || '').trim();
  if (!name) throw new ApiError(400, 'Template name is required');
  let slug = makeSlug(payload.slug || name, 'tpl');
  const exists = await CmsThemeTemplate.findOne({ slug }).lean();
  if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

  const type = VALID_TEMPLATE_TYPES.includes(payload.type) ? payload.type : 'PAGE_TEMPLATE';
  const layoutMode = VALID_LAYOUT_MODES.includes(payload.layoutMode) ? payload.layoutMode : 'DEFAULT';
  const builderData =
    payload.builderData && typeof payload.builderData === 'object'
      ? cloneJson(payload.builderData)
      : createEmptyBuilderData(layoutMode);

  const nextStatus = payload.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE';
  if (nextStatus === 'ACTIVE' && EXCLUSIVE_SLOT_TYPES.includes(type)) {
    await CmsThemeTemplate.updateMany(
      { type, status: 'ACTIVE' },
      { $set: { status: 'DRAFT' } }
    );
  }

  const doc = await CmsThemeTemplate.create({
    name,
    slug,
    description: String(payload.description || '').trim(),
    category: String(payload.category || 'General').trim(),
    type,
    layoutMode,
    displayConditions: payload.displayConditions || { include: [], exclude: [] },
    popupConfig: payload.popupConfig || undefined,
    thumbnailUrl: String(payload.thumbnailUrl || '').trim(),
    isSystemPreset: false,
    status: nextStatus,
    builderData,
    createdBy: actor?.name || 'Admin',
  });
  return doc.toObject();
}

export async function updateAdminTemplate(id, payload = {}) {
  const tpl = await CmsThemeTemplate.findById(id);
  if (!tpl) throw new ApiError(404, 'Template not found');

  if (payload.name !== undefined) tpl.name = String(payload.name).trim();
  if (payload.slug !== undefined && String(payload.slug).trim()) {
    tpl.slug = makeSlug(payload.slug, 'tpl');
  }
  ['description', 'category', 'thumbnailUrl'].forEach((f) => {
    if (payload[f] !== undefined) tpl[f] = String(payload[f] || '').trim();
  });
  if (payload.type && VALID_TEMPLATE_TYPES.includes(payload.type)) tpl.type = payload.type;
  if (payload.layoutMode && VALID_LAYOUT_MODES.includes(payload.layoutMode)) tpl.layoutMode = payload.layoutMode;
  if (payload.status && ['ACTIVE', 'DRAFT'].includes(payload.status)) tpl.status = payload.status;
  if (payload.displayConditions !== undefined) {
    tpl.displayConditions = payload.displayConditions;
    tpl.markModified('displayConditions');
  }
  if (payload.popupConfig !== undefined) {
    tpl.popupConfig = payload.popupConfig;
    tpl.markModified('popupConfig');
  }
  if (payload.builderData && typeof payload.builderData === 'object') {
    tpl.builderData = cloneJson(payload.builderData);
    tpl.markModified('builderData');
  }
  if (tpl.status === 'ACTIVE' && EXCLUSIVE_SLOT_TYPES.includes(tpl.type)) {
    await CmsThemeTemplate.updateMany(
      { type: tpl.type, _id: { $ne: tpl._id }, status: 'ACTIVE' },
      { $set: { status: 'DRAFT' } }
    );
  }
  await tpl.save();
  return tpl.toObject();
}

export async function deleteAdminTemplate(id) {
  const tpl = await CmsThemeTemplate.findById(id).lean();
  if (!tpl) throw new ApiError(404, 'Template not found');
  if (tpl.isSystemPreset) throw new ApiError(400, 'System preset templates cannot be deleted');
  await CmsThemeTemplate.deleteOne({ _id: id });
  return { deletedId: id };
}

export async function applyTemplateToPage(pageId, { templateId, mode = 'REPLACE' } = {}, actor = null) {
  await ensureDefaultBuilderTemplates();
  const [page, tpl] = await Promise.all([
    CmsPage.findById(pageId),
    CmsThemeTemplate.findById(templateId).lean(),
  ]);
  if (!page) throw new ApiError(404, 'Page not found');
  if (!tpl) throw new ApiError(404, 'Template not found');

  const currentData = ensurePageBuilderData(page);
  const incomingSections = regenerateSectionIds(tpl.builderData?.sections || []);
  const cleanMode = String(mode || 'REPLACE').toUpperCase();

  const revs = Array.isArray(page.revisions) ? page.revisions : [];
  revs.push({
    label: `Before applying ${tpl.name}`,
    savedBy: actor?.name || 'Admin',
    savedAt: new Date(),
    builderData: cloneJson(currentData),
  });
  page.revisions = revs.slice(-MAX_REVISIONS);

  if (cleanMode === 'APPEND') {
    page.builderData = {
      ...currentData,
      version: 2,
      sections: [...(currentData.sections || []), ...incomingSections],
    };
  } else {
    const nextLayout = VALID_LAYOUT_MODES.includes(tpl.layoutMode) ? tpl.layoutMode : page.layoutMode;
    page.layoutMode = nextLayout;
    page.builderData = {
      ...(cloneJson(tpl.builderData) || createEmptyBuilderData(nextLayout)),
      version: 2,
      pageSettings: {
        ...(tpl.builderData?.pageSettings || {}),
        layoutMode: nextLayout,
      },
      sections: incomingSections,
    };
  }

  page.builderVersion = 2;
  page.markModified('builderData');
  page.markModified('revisions');
  await page.save();
  return page.toObject();
}

// --- FORM SUBMISSIONS ---
export async function submitPublicForm(payload = {}) {
  const fields = payload.fields && typeof payload.fields === 'object' ? payload.fields : {};
  const customerName = String(payload.customerName || fields.name || fields.fullName || '').trim();
  const customerPhone = String(payload.customerPhone || fields.phone || fields.mobile || '').trim();
  const customerEmail = String(payload.customerEmail || fields.email || '').trim();

  if (!customerName && !customerPhone && !customerEmail && Object.keys(fields).length === 0) {
    throw new ApiError(400, 'Please fill in at least one form field');
  }

  const doc = await CmsFormSubmission.create({
    pageId: payload.pageId || null,
    pageSlug: String(payload.pageSlug || '').trim(),
    formId: String(payload.formId || 'default-form').trim(),
    formName: String(payload.formName || 'Contact Form').trim(),
    fields,
    customerName,
    customerPhone,
    customerEmail,
    status: 'NEW',
    notes: '',
  });
  return doc.toObject();
}

export async function listAdminFormSubmissions({ status, formId, q } = {}) {
  const filter = {};
  if (status && ['NEW', 'CONTACTED', 'ARCHIVED'].includes(status)) filter.status = status;
  if (formId && String(formId).trim()) filter.formId = String(formId).trim();
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ customerName: rx }, { customerPhone: rx }, { customerEmail: rx }, { formName: rx }];
  }
  return CmsFormSubmission.find(filter).sort({ createdAt: -1 }).limit(200).lean();
}

export async function updateAdminFormSubmission(id, payload = {}) {
  const doc = await CmsFormSubmission.findById(id);
  if (!doc) throw new ApiError(404, 'Form submission not found');
  if (payload.status && ['NEW', 'CONTACTED', 'ARCHIVED'].includes(payload.status)) {
    doc.status = payload.status;
  }
  if (payload.notes !== undefined) doc.notes = String(payload.notes || '').trim();
  await doc.save();
  return doc.toObject();
}

export async function deleteAdminFormSubmission(id) {
  const res = await CmsFormSubmission.deleteOne({ _id: id });
  if (!res.deletedCount) throw new ApiError(404, 'Form submission not found');
  return { deletedId: id };
}

// --- POSTS / UPDATES ---
export async function listAdminPosts({ q, status, category } = {}) {
  const filter = {};
  if (status && ['DRAFT', 'PUBLISHED'].includes(status)) filter.status = status;
  if (category) filter.category = category;
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { slug: rx }, { category: rx }];
  }
  return CmsPost.find(filter).sort({ createdAt: -1 }).lean();
}

export async function createAdminPost(payload = {}, actor = null) {
  const title = String(payload.title || '').trim();
  if (!title) throw new ApiError(400, 'Post title is required');
  let slug = makeSlug(payload.slug || title, 'post');
  const exists = await CmsPost.findOne({ slug }).lean();
  if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

  const status = payload.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
  const post = await CmsPost.create({
    title,
    slug,
    category: String(payload.category || 'Updates').trim(),
    tags: Array.isArray(payload.tags)
      ? payload.tags
      : String(payload.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
    excerpt: String(payload.excerpt || '').trim(),
    content: String(payload.content || ''),
    coverImage: String(payload.coverImage || '').trim(),
    status,
    isFeatured: Boolean(payload.isFeatured),
    seoTitle: String(payload.seoTitle || '').trim(),
    seoDescription: String(payload.seoDescription || '').trim(),
    authorName: payload.authorName || actor?.name || 'Editorial Team',
    publishedAt: status === 'PUBLISHED' ? new Date() : null,
  });
  return post.toObject();
}

export async function updateAdminPost(id, payload = {}) {
  const post = await CmsPost.findById(id);
  if (!post) throw new ApiError(404, 'Post not found');

  if (payload.title !== undefined) post.title = String(payload.title).trim();
  if (payload.slug !== undefined && String(payload.slug).trim()) {
    post.slug = makeSlug(payload.slug, 'post');
  }
  if (payload.tags !== undefined) {
    post.tags = Array.isArray(payload.tags)
      ? payload.tags
      : String(payload.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
  }
  ['category', 'excerpt', 'content', 'coverImage', 'isFeatured', 'seoTitle', 'seoDescription', 'authorName'].forEach((f) => {
    if (payload[f] !== undefined) post[f] = payload[f];
  });
  if (payload.status && ['DRAFT', 'PUBLISHED'].includes(payload.status)) {
    post.status = payload.status;
    if (payload.status === 'PUBLISHED' && !post.publishedAt) {
      post.publishedAt = new Date();
    }
  }
  await post.save();
  return post.toObject();
}

export async function deleteAdminPost(id) {
  const res = await CmsPost.deleteOne({ _id: id });
  if (!res.deletedCount) throw new ApiError(404, 'Post not found');
  return { deletedId: id };
}

export async function listPublicPosts({ category, q } = {}) {
  const filter = { status: 'PUBLISHED' };
  if (category) filter.category = category;
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { excerpt: rx }, { tags: rx }];
  }
  return CmsPost.find(filter).sort({ isFeatured: -1, publishedAt: -1, createdAt: -1 }).limit(60).lean();
}

export async function getPublicPostBySlug(slug) {
  const post = await CmsPost.findOneAndUpdate(
    { slug: String(slug || '').toLowerCase().trim(), status: 'PUBLISHED' },
    { $inc: { views: 1 } },
    { returnDocument: 'after' }
  ).lean();
  if (!post) throw new ApiError(404, 'Post not found');
  return post;
}

// --- NAVIGATION MENUS ---
export async function listAdminMenus() {
  await ensureDefaultCmsData();
  return CmsMenu.find().sort({ location: 1 }).lean();
}

export async function saveAdminMenu(location, payload = {}) {
  const cleanLoc = String(location || '').toUpperCase().trim();
  if (!['HEADER', 'FOOTER_QUICK', 'FOOTER_POLICY', 'MOBILE'].includes(cleanLoc)) {
    throw new ApiError(400, 'Invalid menu location');
  }
  const items = Array.isArray(payload.items) ? payload.items : [];
  const doc = await CmsMenu.findOneAndUpdate(
    { location: cleanLoc },
    {
      $set: {
        name: String(payload.name || `${cleanLoc} Menu`).trim(),
        items,
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();
  return doc;
}
