import { Router } from 'express';
import { Product } from '../models/product.model.js';
import { Category } from '../models/category.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { softModuleGate } from '../middlewares/moduleGate.middleware.js';

const router = Router();
router.use(softModuleGate('meta_ads_tracking', (_req, _res, next) => next(new ApiError(404, 'Catalog feed is not enabled'))));

function escapeXml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripHtml(html = '') {
  return String(html || '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveBaseOrigin(req) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const host = forwardedHost || req.get('host');
  if (host && !host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return `${forwardedProto || req.protocol || 'https'}://${host}`.replace(/\/+$/, '');
  }
  return String(env.clientUrl || `http://${host || 'localhost:5000'}`).replace(/\/+$/, '');
}

function toAbsoluteUrl(rawUrl, baseOrigin) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('//')) return `https:${s}`;
  return `${baseOrigin}${s.startsWith('/') ? '' : '/'}${s}`;
}

function formatMoney(amount, currency = 'BDT') {
  const num = Number(amount || 0);
  return `${(Number.isFinite(num) && num >= 0 ? num : 0).toFixed(2)} ${currency}`;
}

function buildCatalogItems(products, { baseOrigin, currency = 'BDT', inStockOnly = false, includeVariants = true, defaultBrand = 'Store' }) {
  const items = [];

  for (const p of products) {
    const imgs = Array.isArray(p.images) ? p.images : [];
    const primaryImg = imgs.find((i) => i?.isPrimary)?.url || imgs[0]?.url || '';
    const additionalImgs = imgs
      .map((i) => toAbsoluteUrl(i?.url, baseOrigin))
      .filter((u) => u && u !== toAbsoluteUrl(primaryImg, baseOrigin))
      .slice(0, 10);

    const productLink = `${baseOrigin}/product/${encodeURIComponent(p.slug || p._id)}`;
    const cleanDesc = (stripHtml(p.shortDescription || p.description || p.title) || p.title).slice(0, 5000);
    const brand = (p.brand && p.brand !== 'Generic' ? p.brand : defaultBrand) || 'Store';
    const productType = p.category?.name || '';
    const hasSale =
      p.discountPrice !== null &&
      p.discountPrice !== undefined &&
      Number(p.discountPrice) > 0 &&
      Number(p.discountPrice) < Number(p.basePrice);

    const variants = Array.isArray(p.variants) ? p.variants : [];
    if (includeVariants && variants.length > 0) {
      for (const v of variants) {
        const vStock = Number(v.stock ?? 0);
        const isAvailable = vStock > 0 || Boolean(p.allowBackorder);
        if (inStockOnly && !isAvailable) continue;

        const availability = p.isPreOrder
          ? 'preorder'
          : isAvailable
          ? 'in stock'
          : 'out of stock';

        const vBasePrice =
          v.priceOverride !== null && v.priceOverride !== undefined
            ? Number(v.priceOverride)
            : Number(p.basePrice || 0);
        const vSalePrice =
          v.priceOverride === null || v.priceOverride === undefined
            ? hasSale
              ? Number(p.discountPrice)
              : null
            : null;

        const vLabel = [v.size, v.color, v.material].filter(Boolean).join(' / ');
        const vImg = toAbsoluteUrl(v.imageUrl || primaryImg, baseOrigin);

        items.push({
          id: String(v._id || v.sku || `${p._id}`),
          item_group_id: String(p._id),
          title: vLabel ? `${p.title} - ${vLabel}` : p.title,
          description: cleanDesc,
          availability,
          condition: 'new',
          price: formatMoney(vBasePrice, currency),
          sale_price: vSalePrice !== null && vSalePrice < vBasePrice ? formatMoney(vSalePrice, currency) : '',
          link: productLink,
          image_link: vImg,
          additional_image_link: additionalImgs.filter((u) => u !== vImg).slice(0, 10),
          brand,
          product_type: productType,
          size: v.size || '',
          color: v.color || '',
          material: v.material || '',
          sku: v.sku || p.sku || '',
          shipping_weight: p.shipping?.weightGrams ? `${p.shipping.weightGrams} g` : '',
        });
      }
    } else {
      const totalStock = Number(p.totalStock ?? 0);
      const isAvailable = totalStock > 0 || Boolean(p.allowBackorder);
      if (inStockOnly && !isAvailable) continue;

      const availability = p.isPreOrder
        ? 'preorder'
        : isAvailable
        ? 'in stock'
        : 'out of stock';

      items.push({
        id: String(p._id),
        item_group_id: '',
        title: p.title,
        description: cleanDesc,
        availability,
        condition: 'new',
        price: formatMoney(p.basePrice, currency),
        sale_price: hasSale ? formatMoney(p.discountPrice, currency) : '',
        link: productLink,
        image_link: toAbsoluteUrl(primaryImg, baseOrigin),
        additional_image_link: additionalImgs,
        brand,
        product_type: productType,
        size: '',
        color: '',
        material: '',
        sku: p.sku || '',
        shipping_weight: p.shipping?.weightGrams ? `${p.shipping.weightGrams} g` : '',
      });
    }
  }

  return items;
}

async function fetchCatalogData(req) {
  const currency = String(req.query.currency || 'BDT').trim().toUpperCase().slice(0, 3) || 'BDT';
  const inStockOnly = String(req.query.inStockOnly || '').toLowerCase() === 'true';
  const includeVariants = String(req.query.includeVariants || 'true').toLowerCase() !== 'false';
  const categoryQuery = String(req.query.category || '').trim();

  const filter = { isActive: true };
  if (categoryQuery) {
    if (/^[0-9a-fA-F]{24}$/.test(categoryQuery)) {
      filter.$or = [{ category: categoryQuery }, { categories: categoryQuery }];
    } else {
      const cat = await Category.findOne({ slug: categoryQuery }).select('_id').lean();
      if (cat) filter.$or = [{ category: cat._id }, { categories: cat._id }];
    }
  }

  const [products, storeDoc] = await Promise.all([
    Product.find(filter)
      .populate({ path: 'category', select: 'name slug' })
      .sort({ createdAt: -1 })
      .lean(),
    StoreConfig.findOne({ key: 'default' }).select('generalSettings.storeName').lean(),
  ]);

  const storeName = storeDoc?.generalSettings?.storeName || 'Maison Rose';
  const baseOrigin = resolveBaseOrigin(req);

  const items = buildCatalogItems(products, {
    baseOrigin,
    currency,
    inStockOnly,
    includeVariants,
    defaultBrand: storeName,
  });

  return { storeName, baseOrigin, currency, productCount: products.length, items };
}

// GET /api/v1/catalog/meta.xml
router.get(
  '/meta.xml',
  asyncHandler(async (req, res) => {
    const { storeName, baseOrigin, items } = await fetchCatalogData(req);

    const xmlItems = items
      .map((item) => {
        const lines = [
          '    <item>',
          `      <g:id>${escapeXml(item.id)}</g:id>`,
          item.item_group_id ? `      <g:item_group_id>${escapeXml(item.item_group_id)}</g:item_group_id>` : '',
          `      <g:title>${escapeXml(item.title)}</g:title>`,
          `      <g:description>${escapeXml(item.description)}</g:description>`,
          `      <g:availability>${escapeXml(item.availability)}</g:availability>`,
          `      <g:condition>${escapeXml(item.condition)}</g:condition>`,
          `      <g:price>${escapeXml(item.price)}</g:price>`,
          item.sale_price ? `      <g:sale_price>${escapeXml(item.sale_price)}</g:sale_price>` : '',
          `      <g:link>${escapeXml(item.link)}</g:link>`,
          item.image_link ? `      <g:image_link>${escapeXml(item.image_link)}</g:image_link>` : '',
          ...(item.additional_image_link || []).map(
            (u) => `      <g:additional_image_link>${escapeXml(u)}</g:additional_image_link>`
          ),
          `      <g:brand>${escapeXml(item.brand)}</g:brand>`,
          item.product_type ? `      <g:product_type>${escapeXml(item.product_type)}</g:product_type>` : '',
          item.size ? `      <g:size>${escapeXml(item.size)}</g:size>` : '',
          item.color ? `      <g:color>${escapeXml(item.color)}</g:color>` : '',
          item.material ? `      <g:material>${escapeXml(item.material)}</g:material>` : '',
          item.shipping_weight
            ? `      <g:shipping_weight>${escapeXml(item.shipping_weight)}</g:shipping_weight>`
            : '',
          '    </item>',
        ].filter(Boolean);
        return lines.join('\n');
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(storeName)} Product Catalog</title>
    <link>${escapeXml(baseOrigin)}</link>
    <description>Automated Meta/Facebook Commerce Manager product feed for ${escapeXml(storeName)}</description>
${xmlItems}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=900');
    return res.status(200).send(xml);
  })
);

// GET /api/v1/catalog/meta.json
router.get(
  '/meta.json',
  asyncHandler(async (req, res) => {
    const { storeName, baseOrigin, currency, productCount, items } = await fetchCatalogData(req);
    res.setHeader('Cache-Control', 'public, max-age=900');
    return res.status(200).json({
      storeName,
      baseOrigin,
      currency,
      productCount,
      itemCount: items.length,
      generatedAt: new Date().toISOString(),
      items,
    });
  })
);

// GET /api/v1/catalog/summary
router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const { storeName, baseOrigin, currency, productCount, items } = await fetchCatalogData(req);
    const inStockCount = items.filter((i) => i.availability === 'in stock').length;
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          storeName,
          currency,
          productCount,
          totalItems: items.length,
          inStockCount,
          outOfStockCount: items.length - inStockCount,
          xmlUrl: `${baseOrigin}/api/v1/catalog/meta.xml`,
          inStockXmlUrl: `${baseOrigin}/api/v1/catalog/meta.xml?inStockOnly=true`,
          jsonUrl: `${baseOrigin}/api/v1/catalog/meta.json`,
        },
        'Meta catalog feed summary loaded'
      )
    );
  })
);

export default router;
