import slugify from 'slugify';
import { CmsMenu } from '../models/cmsMenu.model.js';
import { CmsPage } from '../models/cmsPage.model.js';
import { CmsPost } from '../models/cmsPost.model.js';
import { ApiError } from '../utils/ApiError.js';

function makeSlug(raw = '', fallback = 'item') {
  const clean = slugify(String(raw || '').trim(), { lower: true, strict: true });
  return clean || `${fallback}-${Date.now()}`;
}

export async function ensureDefaultCmsData() {
  const [pageCount, menuCount] = await Promise.all([
    CmsPage.countDocuments(),
    CmsMenu.countDocuments(),
  ]);

  if (pageCount === 0) {
    const now = new Date();
    await CmsPage.insertMany([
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
    ]);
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

export async function getPublicCmsBootstrap() {
  await ensureDefaultCmsData();
  const [menus, pages, posts] = await Promise.all([
    CmsMenu.find().lean(),
    CmsPage.find({ status: 'PUBLISHED' }).select('title slug template').sort({ title: 1 }).lean(),
    CmsPost.find({ status: 'PUBLISHED' })
      .select('title slug category coverImage excerpt publishedAt isFeatured')
      .sort({ isFeatured: -1, publishedAt: -1, createdAt: -1 })
      .limit(12)
      .lean(),
  ]);

  const menuMap = {};
  menus.forEach((m) => {
    menuMap[m.location] = m;
  });

  return { menus: menuMap, pages, posts };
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
  return CmsPage.find(filter).sort({ updatedAt: -1 }).lean();
}

export async function createAdminPage(payload = {}, actor = null) {
  const title = String(payload.title || '').trim();
  if (!title) throw new ApiError(400, 'Page title is required');
  let slug = makeSlug(payload.slug || title, 'page');
  const exists = await CmsPage.findOne({ slug }).lean();
  if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;

  const status = payload.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
  const page = await CmsPage.create({
    title,
    slug,
    excerpt: String(payload.excerpt || '').trim(),
    content: String(payload.content || ''),
    featuredImage: String(payload.featuredImage || '').trim(),
    template: payload.template || 'DEFAULT',
    status,
    seoTitle: String(payload.seoTitle || '').trim(),
    seoDescription: String(payload.seoDescription || '').trim(),
    authorName: actor?.name || 'Admin',
    publishedAt: status === 'PUBLISHED' ? new Date() : null,
  });
  return page.toObject();
}

export async function updateAdminPage(id, payload = {}) {
  const page = await CmsPage.findById(id);
  if (!page) throw new ApiError(404, 'Page not found');

  if (payload.title !== undefined) page.title = String(payload.title).trim();
  if (payload.slug !== undefined && String(payload.slug).trim()) {
    page.slug = makeSlug(payload.slug, 'page');
  }
  ['excerpt', 'content', 'featuredImage', 'template', 'seoTitle', 'seoDescription'].forEach((f) => {
    if (payload[f] !== undefined) page[f] = payload[f];
  });
  if (payload.status && ['DRAFT', 'PUBLISHED'].includes(payload.status)) {
    page.status = payload.status;
    if (payload.status === 'PUBLISHED' && !page.publishedAt) {
      page.publishedAt = new Date();
    }
  }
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
  const page = await CmsPage.findOne({ slug: String(slug || '').toLowerCase().trim(), status: 'PUBLISHED' }).lean();
  if (!page) throw new ApiError(404, 'Page not found');
  return page;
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
