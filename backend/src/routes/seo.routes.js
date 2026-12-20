import { Router } from 'express';
import { env } from '../config/env.js';
import { Category } from '../models/category.model.js';
import { CmsPage } from '../models/cmsPage.model.js';
import { Product } from '../models/product.model.js';

const router = Router();

const escapeXml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const escapeCsv = (val = '') => {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const absoluteImageUrl = (url = '') => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${env.serverUrl.replace(/\/+$/, '')}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
};

const getProductPrice = (p) => {
  const base = Number(p.discountPrice > 0 ? p.discountPrice : p.price) || 0;
  return base.toFixed(2);
};

router.get('/sitemap.xml', async (_req, res) => {
  const base = env.clientUrl.replace(/\/+$/, '');
  const [products, categories, pages] = await Promise.all([
    Product.find({ isActive: true }).select('slug updatedAt').lean(),
    Category.find({ isActive: { $ne: false } }).select('slug updatedAt').lean(),
    CmsPage.find({ status: 'PUBLISHED' }).select('slug updatedAt').lean().catch(() => []),
  ]);

  const urls = [
    { loc: `${base}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${base}/shop`, changefreq: 'daily', priority: '0.9' },
    { loc: `${base}/campaigns`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${base}/track-order`, changefreq: 'monthly', priority: '0.5' },
    ...categories.map((c) => ({
      loc: `${base}/category/${encodeURIComponent(c.slug)}`,
      lastmod: c.updatedAt?.toISOString?.(),
      changefreq: 'weekly',
      priority: '0.8',
    })),
    ...products.map((p) => ({
      loc: `${base}/product/${encodeURIComponent(p.slug)}`,
      lastmod: p.updatedAt?.toISOString?.(),
      changefreq: 'weekly',
      priority: '0.8',
    })),
    ...pages.map((p) => ({
      loc: `${base}/page/${encodeURIComponent(p.slug)}`,
      lastmod: p.updatedAt?.toISOString?.(),
      changefreq: 'monthly',
      priority: '0.5',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) =>
        `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
    )
    .join('\n')}\n</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(xml);
});

router.get('/feed/google.xml', async (_req, res) => {
  const base = env.clientUrl.replace(/\/+$/, '');
  const products = await Product.find({ isActive: true })
    .populate('category', 'name')
    .select('name slug description price discountPrice stock images brand sku category')
    .limit(5000)
    .lean();

  const items = products
    .map((p) => {
      const img = absoluteImageUrl(p.images?.[0]?.url || '');
      const hasSale = Number(p.discountPrice) > 0 && Number(p.discountPrice) < Number(p.price);
      const desc = String(p.description || p.name).replace(/<[^>]+>/g, '').slice(0, 1000);
      return `    <item>
      <g:id>${escapeXml(p.sku || p._id)}</g:id>
      <g:title>${escapeXml(p.name)}</g:title>
      <g:description>${escapeXml(desc)}</g:description>
      <g:link>${escapeXml(`${base}/product/${encodeURIComponent(p.slug)}`)}</g:link>
      ${img ? `<g:image_link>${escapeXml(img)}</g:image_link>` : ''}
      <g:availability>${Number(p.stock) > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>
      <g:price>${Number(p.price || 0).toFixed(2)} BDT</g:price>
      ${hasSale ? `<g:sale_price>${Number(p.discountPrice).toFixed(2)} BDT</g:sale_price>` : ''}
      <g:brand>${escapeXml(p.brand || env.appName)}</g:brand>
      <g:condition>new</g:condition>
      ${p.category?.name ? `<g:product_type>${escapeXml(p.category.name)}</g:product_type>` : ''}
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">\n  <channel>\n    <title>${escapeXml(env.appName)}</title>\n    <link>${escapeXml(base)}</link>\n    <description>${escapeXml(env.appName)} product catalog feed</description>\n${items}\n  </channel>\n</rss>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.status(200).send(xml);
});

router.get('/feed/facebook.csv', async (_req, res) => {
  const base = env.clientUrl.replace(/\/+$/, '');
  const products = await Product.find({ isActive: true })
    .populate('category', 'name')
    .select('name slug description price discountPrice stock images brand sku category')
    .limit(5000)
    .lean();

  const header = ['id', 'title', 'description', 'availability', 'condition', 'price', 'sale_price', 'link', 'image_link', 'brand', 'google_product_category'];
  const rows = products.map((p) => {
    const hasSale = Number(p.discountPrice) > 0 && Number(p.discountPrice) < Number(p.price);
    const desc = String(p.description || p.name).replace(/<[^>]+>/g, '').slice(0, 1000);
    return [
      p.sku || p._id,
      p.name,
      desc,
      Number(p.stock) > 0 ? 'in stock' : 'out of stock',
      'new',
      `${Number(p.price || 0).toFixed(2)} BDT`,
      hasSale ? `${getProductPrice(p)} BDT` : '',
      `${base}/product/${encodeURIComponent(p.slug)}`,
      absoluteImageUrl(p.images?.[0]?.url || ''),
      p.brand || env.appName,
      p.category?.name || '',
    ]
      .map(escapeCsv)
      .join(',');
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.status(200).send([header.join(','), ...rows].join('\n'));
});

export default router;
