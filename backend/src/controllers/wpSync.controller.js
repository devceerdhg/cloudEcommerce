import mongoose from 'mongoose';
import slugify from 'slugify';
import { Category } from '../models/category.model.js';
import { Product } from '../models/product.model.js';
import { Order } from '../models/order.model.js';
import { downloadAndOptimizeToWebp } from '../utils/imageOptimizer.js';
import { invalidate } from '../utils/memoryCache.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function normalizeSiteUrl(rawUrl) {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\/.+/i.test(cleaned)) {
    throw new ApiError(400, 'Please enter a valid WordPress Site URL (https://...)');
  }
  return cleaned;
}

function buildAuthContext(credentials) {
  const { authType = 'wc_keys', consumerKey, consumerSecret, username, appPassword } = credentials;
  if (authType === 'wp_app_password') {
    if (!username || !appPassword) {
      throw new ApiError(400, 'WordPress Username and Application Password are required');
    }
    const token = Buffer.from(`${username.trim()}:${appPassword.trim()}`).toString('base64');
    return { header: `Basic ${token}`, queryParams: null, authType };
  }

  if (!consumerKey || !consumerSecret) {
    throw new ApiError(400, 'WooCommerce Consumer Key and Consumer Secret are required');
  }
  const key = consumerKey.trim();
  const secret = consumerSecret.trim();
  const token = Buffer.from(`${key}:${secret}`).toString('base64');
  return {
    header: `Basic ${token}`,
    queryParams: { consumer_key: key, consumer_secret: secret },
    authType,
  };
}

async function wpFetch(siteUrl, endpoint, authCtx) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const url = new URL(`${siteUrl}${endpoint}`);
    if (authCtx.queryParams && url.protocol === 'https:') {
      url.searchParams.set('consumer_key', authCtx.queryParams.consumer_key);
      url.searchParams.set('consumer_secret', authCtx.queryParams.consumer_secret);
    }

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        Authorization: authCtx.header,
        Accept: 'application/json',
        'User-Agent': 'ShopBD-WordPressSync/2.0',
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let msg = `WordPress API returned HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(text);
        if (parsed?.message) msg = parsed.message;
      } catch {
        // ignore JSON parse errors
      }
      if (/cannot list resources/i.test(msg)) {
        msg = `${msg} — Tip: Use WooCommerce REST API Keys (Read/Write, belonging to an Admin/Shop Manager) over HTTPS, or ensure your host does not strip the Authorization header.`;
      }
      throw new ApiError(400, msg);
    }

    const total = Number(res.headers.get('x-wp-total') || 0);
    const totalPages = Number(res.headers.get('x-wp-totalpages') || 1);
    const data = await res.json();
    return { data, total, totalPages };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, `Failed to connect to WordPress site: ${err.message}`);
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchAllWpCategories(siteUrl, authCtx) {
  const all = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages && page <= 20) {
    const res = await wpFetch(
      siteUrl,
      `/wp-json/wc/v3/products/categories?per_page=100&page=${page}`,
      authCtx
    );
    const list = Array.isArray(res.data) ? res.data : [];
    if (list.length === 0) break;
    all.push(...list);
    totalPages = res.totalPages || 1;
    page += 1;
  }
  return all;
}

async function fetchAllWpVariations(siteUrl, productId, authCtx) {
  const all = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages && page <= 20) {
    const res = await wpFetch(
      siteUrl,
      `/wp-json/wc/v3/products/${Number(productId)}/variations?per_page=100&page=${page}`,
      authCtx
    );
    const list = Array.isArray(res.data) ? res.data : [];
    if (list.length === 0) break;
    all.push(...list);
    totalPages = res.totalPages || 1;
    page += 1;
  }
  return all;
}

function stripHtml(html = '') {
  return String(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBrand(wpProd) {
  if (Array.isArray(wpProd?.brands) && wpProd.brands[0]?.name) {
    return String(wpProd.brands[0].name).trim().slice(0, 80);
  }
  if (Array.isArray(wpProd?.attributes)) {
    const brandAttr = wpProd.attributes.find((a) =>
      /^(brand|pa_brand|brands)$/i.test(String(a?.name || '').trim())
    );
    const opt = Array.isArray(brandAttr?.options) ? brandAttr.options[0] : '';
    if (opt) return String(opt).trim().slice(0, 80);
  }
  if (Array.isArray(wpProd?.meta_data)) {
    const meta = wpProd.meta_data.find((m) =>
      /^_?(brand|product_brand|pwb_brand)$/i.test(String(m?.key || '').trim())
    );
    if (meta && typeof meta.value === 'string' && meta.value.trim()) {
      return meta.value.trim().slice(0, 80);
    }
  }
  return 'Generic';
}

function extractTags(wpProd) {
  if (!Array.isArray(wpProd?.tags)) return [];
  const seen = new Set();
  const out = [];
  for (const t of wpProd.tags) {
    const name = String(t?.name || '').trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push(name);
    if (out.length >= 40) break;
  }
  return out;
}

function buildCategoryHierarchyOrder(cats = []) {
  const byId = new Map(cats.map((c) => [Number(c.id), c]));
  const depthMemo = new Map();
  const getDepth = (c, trail = new Set()) => {
    const id = Number(c?.id || 0);
    if (depthMemo.has(id)) return depthMemo.get(id);
    const parentId = Number(c?.parent || 0);
    if (!parentId || !byId.has(parentId) || trail.has(parentId)) {
      depthMemo.set(id, 0);
      return 0;
    }
    trail.add(id);
    const d = getDepth(byId.get(parentId), trail) + 1;
    depthMemo.set(id, d);
    return d;
  };
  return cats
    .map((c) => ({ ...c, depth: getDepth(c) }))
    .sort((a, b) => a.depth - b.depth || String(a.name || '').localeCompare(String(b.name || '')));
}

function parseWpDateGmt(rawGmt, rawLocal) {
  const gmt = String(rawGmt || '').trim();
  if (gmt && !gmt.startsWith('0000-00-00')) {
    const iso = gmt.endsWith('Z') ? gmt : `${gmt}Z`;
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const local = String(rawLocal || '').trim();
  if (local && !local.startsWith('0000-00-00')) {
    const d = new Date(local);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

function mapWpOrderStatus(wpStatus = '') {
  const s = String(wpStatus || '').toLowerCase().trim();
  if (s === 'completed') return 'DELIVERED';
  if (s === 'processing') return 'PROCESSING';
  if (s === 'shipped' || s === 'in-transit' || s === 'out-for-delivery') return 'SHIPPED';
  if (s === 'cancelled' || s === 'failed' || s === 'refunded' || s === 'trash') return 'CANCELLED';
  return 'PENDING'; // pending, on-hold, etc.
}

function mapWpPaymentMethod(rawMethod = '', rawTitle = '') {
  const hay = `${rawMethod} ${rawTitle}`.toLowerCase();
  if (!hay.trim() || /\bcod\b|cash on delivery/.test(hay)) return 'COD';
  if (/bkash/.test(hay)) return 'BKASH';
  if (/nagad/.test(hay)) return 'NAGAD';
  return 'SSLCOMMERZ';
}

function mapWpPaymentStatus(wpOrder) {
  const s = String(wpOrder?.status || '').toLowerCase();
  if (s === 'refunded') return 'REFUNDED';
  if (s === 'failed') return 'FAILED';
  if (s === 'cancelled' || s === 'trash') return 'CANCELLED';
  if (wpOrder?.date_paid_gmt || wpOrder?.date_paid || s === 'completed') return 'PAID';
  return 'PENDING';
}

/**
 * Preview ALL categories (with parent-child hierarchy) and paginated products
 * from a live WordPress/WooCommerce site.
 */
export const previewWpSync = asyncHandler(async (req, res) => {
  const {
    siteUrl: rawUrl,
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
    page = 1,
    perPage = 20,
    search = '',
    categoryId = '',
  } = req.body;

  const siteUrl = normalizeSiteUrl(rawUrl);
  const authCtx = buildAuthContext({
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
  });

  const prodParams = new URLSearchParams({
    page: String(Math.max(1, Number(page) || 1)),
    per_page: String(Math.min(50, Math.max(1, Number(perPage) || 20))),
  });
  if (search.trim()) prodParams.set('search', search.trim());
  if (categoryId) prodParams.set('category', String(categoryId));

  const [wpCatRaw, prodRes, existingCategories, existingProducts] = await Promise.all([
    fetchAllWpCategories(siteUrl, authCtx),
    wpFetch(siteUrl, `/wp-json/wc/v3/products?${prodParams.toString()}`, authCtx),
    Category.find({}, 'slug name parentId').lean(),
    Product.find({}, 'slug sku').lean(),
  ]);

  const existingCatSlugs = new Set(existingCategories.map((c) => c.slug));
  const existingProdSlugs = new Set(existingProducts.map((p) => p.slug));
  const existingProdSkus = new Set(existingProducts.map((p) => p.sku));

  const wpCatById = new Map(wpCatRaw.map((c) => [Number(c.id), c]));
  const orderedCats = buildCategoryHierarchyOrder(wpCatRaw);

  const categories = orderedCats.map((c) => {
    const normSlug = c.slug || slugify(c.name || 'category', { lower: true, strict: true });
    const parentWp = c.parent ? wpCatById.get(Number(c.parent)) : null;
    return {
      wpId: c.id,
      parentWpId: c.parent || 0,
      parentName: parentWp?.name || '',
      depth: c.depth || 0,
      name: c.name,
      slug: normSlug,
      count: c.count || 0,
      image: c.image?.src || '',
      alreadyExists: existingCatSlugs.has(normSlug),
    };
  });

  const products = (Array.isArray(prodRes.data) ? prodRes.data : []).map((p) => {
    const normSlug = p.slug || slugify(p.name || `wp-${p.id}`, { lower: true, strict: true });
    const sku = (p.sku || `WP-${p.id}`).trim();
    const regularPrice = Number(p.regular_price || p.price || 0);
    const salePrice = p.sale_price ? Number(p.sale_price) : null;

    return {
      wpId: p.id,
      title: p.name,
      slug: normSlug,
      sku,
      brand: extractBrand(p),
      tags: extractTags(p),
      type: p.type || 'simple',
      status: p.status || 'publish',
      basePrice: regularPrice,
      discountPrice: salePrice && salePrice < regularPrice ? salePrice : null,
      stock: p.stock_quantity ?? (p.stock_status === 'instock' ? 10 : 0),
      thumbnail: p.images?.[0]?.src || '',
      imageCount: p.images?.length || 0,
      variationCount: Array.isArray(p.variations) ? p.variations.length : 0,
      categories: (p.categories || []).map((c) => ({ wpId: c.id, name: c.name, slug: c.slug })),
      alreadyExists: existingProdSlugs.has(normSlug) || existingProdSkus.has(sku),
    };
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        categories,
        products,
        pagination: {
          page: Math.max(1, Number(page) || 1),
          total: prodRes.total || products.length,
          totalPages: prodRes.totalPages || 1,
        },
      },
      'WordPress catalog fetched for selective import'
    )
  );
});

/**
 * Import selected categories (preserving full parentId hierarchy) and products
 * (with brand, tags, ALL images, ALL paginated variations, and deduplicated WebP
 * download for both product AND variation images).
 */
export const importWpSelected = asyncHandler(async (req, res) => {
  const {
    siteUrl: rawUrl,
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
    selectedCategoryIds = [],
    selectedProductIds = [],
    options = {},
  } = req.body;

  if (selectedCategoryIds.length === 0 && selectedProductIds.length === 0) {
    throw new ApiError(400, 'Select at least one category or product to import');
  }

  const {
    overwriteExisting = false,
    importImages = true,
    optimizeImagesToWebp = true,
    imagePreset = 'original',
    imageQuality = 78,
  } = options;

  const siteUrl = normalizeSiteUrl(rawUrl);
  const authCtx = buildAuthContext({
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
  });

  const summary = {
    categoriesCreated: 0,
    categoriesUpdated: 0,
    categoriesSkipped: 0,
    categoryHierarchyLinked: 0,
    productsCreated: 0,
    productsUpdated: 0,
    productsSkipped: 0,
    imagesOptimized: 0,
    variationImagesOptimized: 0,
    variationsImported: 0,
    errors: [],
  };

  // 1. Fetch ALL WP categories so full parent-child chains resolve cleanly
  const wpCatList = await fetchAllWpCategories(siteUrl, authCtx);
  const wpCatMap = new Map(wpCatList.map((c) => [Number(c.id), c]));

  const localCatBySlug = new Map();
  const localCatByWpId = new Map();
  const existingCats = await Category.find({});
  existingCats.forEach((c) => localCatBySlug.set(c.slug, c));

  // Pre-cache already-downloaded images per import run so shared images download once
  const catImgCache = new Map();

  const ensureCategory = async (wpCat, visited = new Set(), { countSkip = false } = {}) => {
    if (!wpCat) return null;
    const wpId = Number(wpCat.id || 0);
    if (wpId && localCatByWpId.has(wpId)) return localCatByWpId.get(wpId);
    if (wpId && visited.has(wpId)) return null;
    if (wpId) visited.add(wpId);

    // Ensure parent chain FIRST so parentId is immediately available
    let parentLocalId = null;
    const parentWpId = Number(wpCat.parent || 0);
    if (parentWpId && wpCatMap.has(parentWpId)) {
      const parentLocal = await ensureCategory(wpCatMap.get(parentWpId), visited, { countSkip: false });
      if (parentLocal?._id) parentLocalId = parentLocal._id;
    }

    const normSlug = wpCat.slug || slugify(wpCat.name || 'category', { lower: true, strict: true });
    let local = localCatBySlug.get(normSlug);

    let imageUrl = wpCat.image?.src || '';
    if (imageUrl && importImages && optimizeImagesToWebp && (!local || overwriteExisting)) {
      if (catImgCache.has(imageUrl)) {
        imageUrl = catImgCache.get(imageUrl);
      } else {
        try {
          const opt = await downloadAndOptimizeToWebp(imageUrl, {
            preset: 'square',
            fit: 'inside',
            quality: imageQuality,
            prefix: 'wp-cat',
          });
          catImgCache.set(imageUrl, opt.url);
          imageUrl = opt.url;
          summary.imagesOptimized += 1;
        } catch {
          // Keep external URL on download failure
        }
      }
    }

    if (local) {
      let changed = false;
      if (overwriteExisting) {
        local.name = wpCat.name;
        if (wpCat.description) local.description = stripHtml(wpCat.description).slice(0, 500);
        if (imageUrl) local.image = imageUrl;
        if (parentLocalId && String(local.parentId || '') !== String(parentLocalId)) {
          local.parentId = parentLocalId;
          summary.categoryHierarchyLinked += 1;
        }
        changed = true;
        await local.save();
        summary.categoriesUpdated += 1;
      } else if (parentLocalId && !local.parentId) {
        // Always backfill missing parentId even when skipping overwrites
        local.parentId = parentLocalId;
        await local.save();
        summary.categoryHierarchyLinked += 1;
        if (countSkip) summary.categoriesSkipped += 1;
        changed = true;
      }
      if (!changed && countSkip) summary.categoriesSkipped += 1;
      if (wpId) localCatByWpId.set(wpId, local);
      return local;
    }

    local = await Category.create({
      name: wpCat.name,
      slug: normSlug,
      description: stripHtml(wpCat.description || '').slice(0, 500),
      image: imageUrl,
      parentId: parentLocalId,
      isActive: true,
    });
    if (parentLocalId) summary.categoryHierarchyLinked += 1;
    localCatBySlug.set(normSlug, local);
    if (wpId) localCatByWpId.set(wpId, local);
    summary.categoriesCreated += 1;
    return local;
  };

  // Import explicitly selected categories (parents first)
  const selectedOrdered = buildCategoryHierarchyOrder(
    selectedCategoryIds.map((id) => wpCatMap.get(Number(id))).filter(Boolean)
  );
  for (const wpCat of selectedOrdered) {
    try {
      await ensureCategory(wpCat, new Set(), { countSkip: true });
    } catch (err) {
      summary.errors.push(`Category "${wpCat.name}": ${err.message}`);
    }
  }

  // Fallback category if a selected product has no category
  const getFallbackCategory = async () => {
    if (localCatBySlug.has('imported-wordpress')) {
      return localCatBySlug.get('imported-wordpress');
    }
    const created = await Category.create({
      name: 'Imported WordPress',
      slug: 'imported-wordpress',
      description: 'Products imported from WordPress',
      isActive: true,
    });
    localCatBySlug.set('imported-wordpress', created);
    return created;
  };

  // 2. Import selected products
  for (const wpProdId of selectedProductIds) {
    try {
      const { data: wpProd } = await wpFetch(
        siteUrl,
        `/wp-json/wc/v3/products/${Number(wpProdId)}`,
        authCtx
      );

      const normSlug =
        wpProd.slug || slugify(wpProd.name || `wp-${wpProd.id}`, { lower: true, strict: true });
      const sku = (wpProd.sku || `WP-${wpProd.id}`).trim();

      const existing = await Product.findOne({ $or: [{ slug: normSlug }, { sku }] });
      if (existing && !overwriteExisting) {
        summary.productsSkipped += 1;
        continue;
      }

      // Resolve all categories + full parentId chain
      const resolvedCategories = [];
      if (Array.isArray(wpProd.categories) && wpProd.categories.length > 0) {
        for (const wpCatRef of wpProd.categories) {
          const fullWpCat = wpCatMap.get(Number(wpCatRef.id)) || wpCatRef;
          const resolved = await ensureCategory(fullWpCat);
          if (resolved && !resolvedCategories.some((c) => String(c._id) === String(resolved._id))) {
            resolvedCategories.push(resolved);
          }
        }
      }
      if (resolvedCategories.length === 0) {
        resolvedCategories.push(await getFallbackCategory());
      }
      const targetCategory = resolvedCategories[0];

      // Shared per-product image cache (avoids downloading duplicates between gallery & variations)
      const imageCache = new Map();
      const optimizeProductImage = async (srcUrl, prefix = 'wp-prod') => {
        if (!srcUrl) return { url: '', publicId: '' };
        if (imageCache.has(srcUrl)) return imageCache.get(srcUrl);

        let finalUrl = srcUrl;
        let publicId = '';
        if (importImages && optimizeImagesToWebp) {
          try {
            const opt = await downloadAndOptimizeToWebp(srcUrl, {
              preset: imagePreset,
              fit: 'inside',
              quality: imageQuality,
              prefix,
            });
            finalUrl = opt.url;
            publicId = opt.publicId;
            if (prefix === 'wp-var') summary.variationImagesOptimized += 1;
            else summary.imagesOptimized += 1;
          } catch {
            // Keep remote URL on download failure
          }
        }
        const entry = { url: finalUrl, publicId };
        imageCache.set(srcUrl, entry);
        return entry;
      };

      // Import ALL product images (up to 50 safety limit)
      const processedImages = [];
      if (importImages && Array.isArray(wpProd.images)) {
        const maxImgs = Math.min(50, wpProd.images.length);
        for (let idx = 0; idx < maxImgs; idx++) {
          const srcUrl = wpProd.images[idx]?.src;
          if (!srcUrl) continue;
          const opt = await optimizeProductImage(srcUrl, 'wp-prod');
          processedImages.push({
            url: opt.url,
            publicId: opt.publicId,
            isPrimary: idx === 0,
          });
        }
      }

      // Import ALL paginated variations + optimize each variation's image to local WebP
      const variants = [];
      if (wpProd.type === 'variable') {
        try {
          const wpVars = await fetchAllWpVariations(siteUrl, wpProd.id, authCtx);
          const usedVarSkus = new Set();
          for (let idx = 0; idx < wpVars.length; idx++) {
            const v = wpVars[idx];
            const attrs = Array.isArray(v.attributes) ? v.attributes : [];
            const colorAttr = attrs.find((a) => /color|colour/i.test(a.name || ''));
            const sizeAttr = attrs.find((a) => /size/i.test(a.name || ''));

            let varImageUrl = '';
            if (v.image?.src) {
              if (importImages) {
                const opt = await optimizeProductImage(v.image.src, 'wp-var');
                varImageUrl = opt.url;
              } else {
                varImageUrl = v.image.src;
              }
            }

            let varSku = String(v.sku || '').trim() || `${sku}-V${idx + 1}`;
            if (usedVarSkus.has(varSku)) {
              varSku = `${varSku}-${idx + 1}`;
            }
            usedVarSkus.add(varSku);

            variants.push({
              color: colorAttr?.option || '',
              size: sizeAttr?.option || '',
              imageUrl: varImageUrl,
              attributes: attrs
                .filter((a) => a.name && a.option)
                .map((a) => ({ name: a.name, value: a.option })),
              sku: varSku,
              priceOverride: v.price !== '' && v.price !== undefined && v.price !== null ? Number(v.price) : null,
              stock: Math.max(0, Number(v.stock_quantity ?? (v.stock_status === 'instock' ? 5 : 0))),
            });
          }
          summary.variationsImported += variants.length;
        } catch (err) {
          summary.errors.push(`Variations for "${wpProd.name}": ${err.message}`);
        }
      }

      const regularPrice = Math.max(0, Number(wpProd.regular_price || wpProd.price || 0));
      const salePrice = wpProd.sale_price ? Number(wpProd.sale_price) : null;
      const discountPrice =
        salePrice !== null && salePrice >= 0 && salePrice < regularPrice ? salePrice : null;

      const totalStock =
        variants.length > 0
          ? variants.reduce((sum, v) => sum + (v.stock || 0), 0)
          : Math.max(0, Number(wpProd.stock_quantity ?? (wpProd.stock_status === 'instock' ? 10 : 0)));

      const description =
        stripHtml(wpProd.description || wpProd.short_description || '') ||
        `${wpProd.name} imported from WordPress.`;

      const productPayload = {
        title: String(wpProd.name || 'Imported Product').slice(0, 180),
        slug: normSlug,
        description,
        shortDescription: stripHtml(wpProd.short_description || '').slice(0, 300),
        brand: extractBrand(wpProd),
        tags: extractTags(wpProd),
        productType: wpProd.type === 'variable' ? 'VARIABLE' : 'SIMPLE',
        category: targetCategory._id,
        categories: resolvedCategories.map((c) => c._id),
        basePrice: regularPrice,
        discountPrice,
        sku,
        totalStock,
        images: processedImages,
        variants,
        isActive: wpProd.status === 'publish',
      };

      if (existing) {
        Object.assign(existing, productPayload);
        await existing.save();
        summary.productsUpdated += 1;
      } else {
        await Product.create(productPayload);
        summary.productsCreated += 1;
      }
    } catch (err) {
      summary.errors.push(`Product #${wpProdId}: ${err.message}`);
    }
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { summary }, 'Selective WordPress import completed'));
});

/**
 * Fetch all matching WordPress product IDs across all pages (lightweight _fields=id)
 * so the admin can select every product at once.
 */
export const getAllWpProductIds = asyncHandler(async (req, res) => {
  const {
    siteUrl: rawUrl,
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
    search = '',
    categoryId = '',
  } = req.body;

  const siteUrl = normalizeSiteUrl(rawUrl);
  const authCtx = buildAuthContext({
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
  });

  const allIds = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= 50) {
    const params = new URLSearchParams({
      page: String(page),
      per_page: '100',
      _fields: 'id',
    });
    if (search.trim()) params.set('search', search.trim());
    if (categoryId) params.set('category', String(categoryId));

    const result = await wpFetch(siteUrl, `/wp-json/wc/v3/products?${params.toString()}`, authCtx);
    const items = Array.isArray(result.data) ? result.data : [];
    items.forEach((item) => {
      if (item?.id) allIds.push(item.id);
    });
    totalPages = result.totalPages || 1;
    page += 1;
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { productIds: allIds, total: allIds.length }, 'All product IDs fetched'));
});

// ─── Orders & Sales Analytics Import (Guest-friendly, preserves createdAt) ───

function buildOrderQueryParams({ page = 1, perPage = 25, status = '', after = '', before = '', search = '' }) {
  const params = new URLSearchParams({
    page: String(Math.max(1, Number(page) || 1)),
    per_page: String(Math.min(100, Math.max(1, Number(perPage) || 25))),
    orderby: 'date',
    order: 'desc',
  });
  if (status && status !== 'any') params.set('status', status);
  if (after) params.set('after', new Date(`${after}T00:00:00Z`).toISOString());
  if (before) params.set('before', new Date(`${before}T23:59:59Z`).toISOString());
  if (search.trim()) params.set('search', search.trim());
  return params;
}

export const previewWpOrders = asyncHandler(async (req, res) => {
  const {
    siteUrl: rawUrl,
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
    page = 1,
    perPage = 25,
    status = '',
    after = '',
    before = '',
    search = '',
  } = req.body;

  const siteUrl = normalizeSiteUrl(rawUrl);
  const authCtx = buildAuthContext({
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
  });

  const params = buildOrderQueryParams({ page, perPage, status, after, before, search });
  const [orderRes, existingOrders] = await Promise.all([
    wpFetch(siteUrl, `/wp-json/wc/v3/orders?${params.toString()}`, authCtx),
    Order.find({ orderNumber: /^WP-/ }, 'orderNumber').lean(),
  ]);

  const existingNums = new Set(existingOrders.map((o) => o.orderNumber));
  const rawOrders = Array.isArray(orderRes.data) ? orderRes.data : [];

  const orders = rawOrders.map((o) => {
    const orderNumber = `WP-${o.number || o.id}`;
    const fullName =
      `${o.shipping?.first_name || o.billing?.first_name || ''} ${o.shipping?.last_name || o.billing?.last_name || ''}`.trim() ||
      'Guest Customer';
    return {
      wpId: o.id,
      orderNumber,
      wpStatus: o.status,
      mappedStatus: mapWpOrderStatus(o.status),
      paymentMethod: mapWpPaymentMethod(o.payment_method, o.payment_method_title),
      paymentStatus: mapWpPaymentStatus(o),
      customerName: fullName,
      phone: o.billing?.phone || o.shipping?.phone || '',
      city: o.shipping?.city || o.billing?.city || '',
      totalAmount: Number(o.total || 0),
      shippingFee: Number(o.shipping_total || 0),
      discountAmount: Number(o.discount_total || 0),
      itemCount: Array.isArray(o.line_items)
        ? o.line_items.reduce((s, it) => s + Number(it.quantity || 1), 0)
        : 0,
      createdAt: parseWpDateGmt(o.date_created_gmt, o.date_created).toISOString(),
      alreadyExists: existingNums.has(orderNumber),
    };
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        orders,
        pagination: {
          page: Math.max(1, Number(page) || 1),
          total: orderRes.total || orders.length,
          totalPages: orderRes.totalPages || 1,
        },
      },
      'WordPress orders fetched for import'
    )
  );
});

export const getAllWpOrderIds = asyncHandler(async (req, res) => {
  const {
    siteUrl: rawUrl,
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
    status = '',
    after = '',
    before = '',
    search = '',
  } = req.body;

  const siteUrl = normalizeSiteUrl(rawUrl);
  const authCtx = buildAuthContext({
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
  });

  const allIds = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= 100) {
    const params = buildOrderQueryParams({
      page,
      perPage: 100,
      status,
      after,
      before,
      search,
    });
    params.set('_fields', 'id');
    const result = await wpFetch(siteUrl, `/wp-json/wc/v3/orders?${params.toString()}`, authCtx);
    const items = Array.isArray(result.data) ? result.data : [];
    items.forEach((it) => {
      if (it?.id) allIds.push(it.id);
    });
    totalPages = result.totalPages || 1;
    page += 1;
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { orderIds: allIds, total: allIds.length }, 'All order IDs fetched'));
});

export const importWpOrdersPage = asyncHandler(async (req, res) => {
  const {
    siteUrl: rawUrl,
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
    page = 1,
    perPage = 50,
    status = '',
    after = '',
    before = '',
    search = '',
    options = {},
  } = req.body;

  const { overwriteExisting = false } = options;
  const siteUrl = normalizeSiteUrl(rawUrl);
  const authCtx = buildAuthContext({
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
  });

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(perPage) || 50));
  const params = buildOrderQueryParams({
    page: currentPage,
    perPage: pageSize,
    status,
    after,
    before,
    search,
  });

  const result = await wpFetch(siteUrl, `/wp-json/wc/v3/orders?${params.toString()}`, authCtx);
  const wpOrders = Array.isArray(result.data) ? result.data : [];

  const summary = {
    ordersCreated: 0,
    ordersUpdated: 0,
    ordersSkipped: 0,
    totalRevenueImported: 0,
    earliestDate: null,
    latestDate: null,
    errors: [],
  };

  if (wpOrders.length > 0) {
    const localProducts = await Product.find({}, '_id title slug sku images basePrice').lean();
    const prodBySku = new Map();
    const prodByTitle = new Map();
    for (const p of localProducts) {
      if (p.sku) prodBySku.set(String(p.sku).trim().toLowerCase(), p);
      if (p.title) prodByTitle.set(String(p.title).trim().toLowerCase(), p);
    }

    let archivedProductCache = null;
    const getArchivedPlaceholderProduct = async () => {
      if (archivedProductCache) return archivedProductCache;
      let found = await Product.findOne({ slug: 'wp-archived-product' }).lean();
      if (!found) {
        let fallbackCat = await Category.findOne({ slug: 'imported-wordpress' }).lean();
        if (!fallbackCat) {
          fallbackCat = await Category.create({
            name: 'Imported WordPress',
            slug: 'imported-wordpress',
            description: 'Archive category for historical WordPress imports',
            isActive: false,
          });
        }
        const created = await Product.create({
          title: 'Archived WordPress Product',
          slug: 'wp-archived-product',
          description: 'Placeholder record for deleted WooCommerce products in imported historical orders.',
          brand: 'Generic',
          category: fallbackCat._id,
          categories: [fallbackCat._id],
          basePrice: 0,
          sku: 'WP-ARCHIVED',
          totalStock: 0,
          isActive: false,
        });
        found = created.toObject();
      }
      archivedProductCache = found;
      return found;
    };

    for (const wpOrder of wpOrders) {
      try {
        const orderNumber = `WP-${wpOrder.number || wpOrder.id}`;
        const existingDoc = await Order.collection.findOne({ orderNumber });
        if (existingDoc && !overwriteExisting) {
          summary.ordersSkipped += 1;
          continue;
        }

        const createdAt = parseWpDateGmt(wpOrder.date_created_gmt, wpOrder.date_created);
        const updatedAt = parseWpDateGmt(wpOrder.date_modified_gmt, wpOrder.date_modified);

        const rawItems = Array.isArray(wpOrder.line_items) ? wpOrder.line_items : [];
        const items = [];
        for (const it of rawItems) {
          const itemSku = String(it.sku || '').trim().toLowerCase();
          const itemName = String(it.name || 'Imported Item').trim();
          const matchedProd =
            (itemSku && prodBySku.get(itemSku)) ||
            prodByTitle.get(itemName.toLowerCase()) ||
            (await getArchivedPlaceholderProduct());

          const qty = Math.max(1, Number(it.quantity || 1));
          const lineTotal = Math.max(0, Number(it.total ?? it.subtotal ?? 0));
          const unitPrice =
            it.price !== undefined && it.price !== null
              ? Math.max(0, Number(it.price))
              : Math.round((lineTotal / qty) * 100) / 100;

          items.push({
            product: new mongoose.Types.ObjectId(matchedProd._id),
            variantId: null,
            titleSnapshot: itemName,
            skuSnapshot: String(it.sku || matchedProd.sku || ''),
            imageSnapshot: it.image?.src || matchedProd.images?.[0]?.url || '',
            variantLabel: '',
            unitPrice,
            quantity: qty,
            lineTotal,
            isUpsell: false,
            upsellId: null,
          });
        }

        if (items.length === 0) {
          const placeholder = await getArchivedPlaceholderProduct();
          const totalFallback = Math.max(0, Number(wpOrder.total || 0));
          items.push({
            product: new mongoose.Types.ObjectId(placeholder._id),
            variantId: null,
            titleSnapshot: `WooCommerce Order #${wpOrder.number || wpOrder.id}`,
            skuSnapshot: 'WP-ARCHIVED',
            imageSnapshot: '',
            variantLabel: '',
            unitPrice: totalFallback,
            quantity: 1,
            lineTotal: totalFallback,
            isUpsell: false,
            upsellId: null,
          });
        }

        const shippingFee = Math.max(0, Number(wpOrder.shipping_total || 0));
        const discountAmount = Math.max(0, Number(wpOrder.discount_total || 0));
        const totalAmount = Math.max(0, Number(wpOrder.total || 0));
        const subtotal =
          items.reduce((s, it) => s + Number(it.lineTotal || 0), 0) ||
          Math.max(0, totalAmount - shippingFee + discountAmount);

        const bill = wpOrder.billing || {};
        const ship = wpOrder.shipping || {};
        const fullName =
          `${ship.first_name || bill.first_name || ''} ${ship.last_name || bill.last_name || ''}`.trim() ||
          'Guest Customer';
        const streetParts = [ship.address_1 || bill.address_1, ship.address_2 || bill.address_2]
          .map((s) => String(s || '').trim())
          .filter(Boolean);

        const mappedStatus = mapWpOrderStatus(wpOrder.status);
        const mappedPaymentMethod = mapWpPaymentMethod(wpOrder.payment_method, wpOrder.payment_method_title);
        const mappedPaymentStatus = mapWpPaymentStatus(wpOrder);

        const doc = {
          orderNumber,
          user: null,
          items,
          shippingAddress: {
            fullName,
            phone: String(bill.phone || ship.phone || 'N/A').trim(),
            additionalPhone: '',
            email: String(bill.email || '').trim(),
            street: streetParts.join(', ') || 'Imported from WordPress',
            city: String(ship.city || bill.city || 'Dhaka').trim() || 'Dhaka',
            postalCode: String(ship.postcode || bill.postcode || '').trim(),
            country: String(ship.country || bill.country || 'Bangladesh').trim() || 'Bangladesh',
            customFields: {},
          },
          deliveryMethod: 'STANDARD',
          subtotal,
          shippingFee,
          discountAmount,
          campaignDiscountAmount: 0,
          appliedCampaigns: [],
          totalAmount,
          couponCode: wpOrder.coupon_lines?.[0]?.code || null,
          paymentMethod: mappedPaymentMethod,
          paymentStatus: mappedPaymentStatus,
          orderStatus: mappedStatus,
          statusHistory: [
            {
              status: mappedStatus,
              note: `Imported from WordPress (original status: ${wpOrder.status})`,
              by: { id: null, name: 'WordPress Sync', role: 'SYSTEM' },
              updatedAt: createdAt,
            },
          ],
          notes: String(wpOrder.customer_note || '').slice(0, 500),
          adminNotes: `Imported from WooCommerce order #${wpOrder.number || wpOrder.id}`,
          tracking: {
            courierId: '',
            courierName: '',
            trackingNumber: '',
            trackingUrl: '',
            consignmentId: '',
            courierStatus: '',
            bookingMode: '',
            codAmount: mappedPaymentMethod === 'COD' ? totalAmount : 0,
            deliveryCharge: 0,
            codFee: 0,
            netPayable: totalAmount,
            weightKg: 0.5,
            bookedAt: null,
            lastSyncedAt: null,
            settlementStatus: 'NA',
            settledAmount: 0,
            settledAt: null,
            settlementRef: '',
          },
          fraudCheck: {
            score: 0,
            level: 'LOW',
            status: 'CLEARED',
            reasons: [],
            otpRequired: false,
            otpVerified: false,
          },
          readAt: createdAt,
          readBy: { id: null, name: 'WordPress Sync' },
          createdAt,
          updatedAt,
        };

        if (existingDoc) {
          await Order.collection.replaceOne({ _id: existingDoc._id }, { ...doc, _id: existingDoc._id });
          summary.ordersUpdated += 1;
        } else {
          await Order.collection.insertOne(doc);
          summary.ordersCreated += 1;
        }

        if (mappedStatus !== 'CANCELLED') {
          summary.totalRevenueImported += totalAmount;
        }
        const isoDate = createdAt.toISOString();
        if (!summary.earliestDate || isoDate < summary.earliestDate) summary.earliestDate = isoDate;
        if (!summary.latestDate || isoDate > summary.latestDate) summary.latestDate = isoDate;
      } catch (err) {
        summary.errors.push(`Order #${wpOrder?.id}: ${err.message}`);
      }
    }
    await invalidate('analytics:');
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        page: currentPage,
        totalPages: result.totalPages || 1,
        totalOrders: result.total || wpOrders.length,
        fetchedCount: wpOrders.length,
        summary,
      },
      'WordPress order page imported'
    )
  );
});

export const importWpOrders = asyncHandler(async (req, res) => {
  const {
    siteUrl: rawUrl,
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
    selectedOrderIds = [],
    options = {},
  } = req.body;

  if (!Array.isArray(selectedOrderIds) || selectedOrderIds.length === 0) {
    throw new ApiError(400, 'Select at least one order to import');
  }

  const { overwriteExisting = false } = options;
  const siteUrl = normalizeSiteUrl(rawUrl);
  const authCtx = buildAuthContext({
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
  });

  const summary = {
    ordersCreated: 0,
    ordersUpdated: 0,
    ordersSkipped: 0,
    totalRevenueImported: 0,
    earliestDate: null,
    latestDate: null,
    errors: [],
  };

  // Preload local products once for fast SKU/title matching
  const localProducts = await Product.find({}, '_id title slug sku images basePrice').lean();
  const prodBySku = new Map();
  const prodByTitle = new Map();
  for (const p of localProducts) {
    if (p.sku) prodBySku.set(String(p.sku).trim().toLowerCase(), p);
    if (p.title) prodByTitle.set(String(p.title).trim().toLowerCase(), p);
  }

  let archivedProductCache = null;
  const getArchivedPlaceholderProduct = async () => {
    if (archivedProductCache) return archivedProductCache;
    let found = await Product.findOne({ slug: 'wp-archived-product' }).lean();
    if (!found) {
      let fallbackCat = await Category.findOne({ slug: 'imported-wordpress' }).lean();
      if (!fallbackCat) {
        fallbackCat = await Category.create({
          name: 'Imported WordPress',
          slug: 'imported-wordpress',
          description: 'Archive category for historical WordPress imports',
          isActive: false,
        });
      }
      const created = await Product.create({
        title: 'Archived WordPress Product',
        slug: 'wp-archived-product',
        description: 'Placeholder record for deleted WooCommerce products in imported historical orders.',
        brand: 'Generic',
        category: fallbackCat._id,
        categories: [fallbackCat._id],
        basePrice: 0,
        sku: 'WP-ARCHIVED',
        totalStock: 0,
        isActive: false,
      });
      found = created.toObject();
    }
    archivedProductCache = found;
    return found;
  };

  // Fetch orders in batches using `include=` (much faster than 1 HTTP request per order!)
  const uniqueIds = Array.from(new Set(selectedOrderIds.map((id) => Number(id)).filter((n) => n > 0)));
  const BATCH_SIZE = 50;

  for (let i = 0; i < uniqueIds.length; i += BATCH_SIZE) {
    const batch = uniqueIds.slice(i, i + BATCH_SIZE);
    let wpOrders = [];
    try {
      const { data } = await wpFetch(
        siteUrl,
        `/wp-json/wc/v3/orders?include=${batch.join(',')}&per_page=${BATCH_SIZE}`,
        authCtx
      );
      wpOrders = Array.isArray(data) ? data : [];
    } catch (err) {
      summary.errors.push(`Order batch ${i + 1}-${i + batch.length}: ${err.message}`);
      continue;
    }

    for (const wpOrder of wpOrders) {
      try {
        const orderNumber = `WP-${wpOrder.number || wpOrder.id}`;
        const existingDoc = await Order.collection.findOne({ orderNumber });
        if (existingDoc && !overwriteExisting) {
          summary.ordersSkipped += 1;
          continue;
        }

        const createdAt = parseWpDateGmt(wpOrder.date_created_gmt, wpOrder.date_created);
        const updatedAt = parseWpDateGmt(wpOrder.date_modified_gmt, wpOrder.date_modified);

        const rawItems = Array.isArray(wpOrder.line_items) ? wpOrder.line_items : [];
        const items = [];
        for (const it of rawItems) {
          const itemSku = String(it.sku || '').trim().toLowerCase();
          const itemName = String(it.name || 'Imported Item').trim();
          const matchedProd =
            (itemSku && prodBySku.get(itemSku)) ||
            prodByTitle.get(itemName.toLowerCase()) ||
            (await getArchivedPlaceholderProduct());

          const qty = Math.max(1, Number(it.quantity || 1));
          const lineTotal = Math.max(0, Number(it.total ?? it.subtotal ?? 0));
          const unitPrice =
            it.price !== undefined && it.price !== null
              ? Math.max(0, Number(it.price))
              : Math.round((lineTotal / qty) * 100) / 100;

          items.push({
            product: new mongoose.Types.ObjectId(matchedProd._id),
            variantId: null,
            titleSnapshot: itemName,
            skuSnapshot: String(it.sku || matchedProd.sku || ''),
            imageSnapshot: it.image?.src || matchedProd.images?.[0]?.url || '',
            variantLabel: '',
            unitPrice,
            quantity: qty,
            lineTotal,
            isUpsell: false,
            upsellId: null,
          });
        }

        if (items.length === 0) {
          const placeholder = await getArchivedPlaceholderProduct();
          const totalFallback = Math.max(0, Number(wpOrder.total || 0));
          items.push({
            product: new mongoose.Types.ObjectId(placeholder._id),
            variantId: null,
            titleSnapshot: `WooCommerce Order #${wpOrder.number || wpOrder.id}`,
            skuSnapshot: 'WP-ARCHIVED',
            imageSnapshot: '',
            variantLabel: '',
            unitPrice: totalFallback,
            quantity: 1,
            lineTotal: totalFallback,
            isUpsell: false,
            upsellId: null,
          });
        }

        const shippingFee = Math.max(0, Number(wpOrder.shipping_total || 0));
        const discountAmount = Math.max(0, Number(wpOrder.discount_total || 0));
        const totalAmount = Math.max(0, Number(wpOrder.total || 0));
        const subtotal =
          items.reduce((s, it) => s + Number(it.lineTotal || 0), 0) ||
          Math.max(0, totalAmount - shippingFee + discountAmount);

        const bill = wpOrder.billing || {};
        const ship = wpOrder.shipping || {};
        const fullName =
          `${ship.first_name || bill.first_name || ''} ${ship.last_name || bill.last_name || ''}`.trim() ||
          'Guest Customer';
        const streetParts = [ship.address_1 || bill.address_1, ship.address_2 || bill.address_2]
          .map((s) => String(s || '').trim())
          .filter(Boolean);

        const mappedStatus = mapWpOrderStatus(wpOrder.status);
        const mappedPaymentMethod = mapWpPaymentMethod(wpOrder.payment_method, wpOrder.payment_method_title);
        const mappedPaymentStatus = mapWpPaymentStatus(wpOrder);

        const doc = {
          orderNumber,
          user: null, // Guest-first import
          items,
          shippingAddress: {
            fullName,
            phone: String(bill.phone || ship.phone || 'N/A').trim(),
            additionalPhone: '',
            email: String(bill.email || '').trim(),
            street: streetParts.join(', ') || 'Imported from WordPress',
            city: String(ship.city || bill.city || 'Dhaka').trim() || 'Dhaka',
            postalCode: String(ship.postcode || bill.postcode || '').trim(),
            country: String(ship.country || bill.country || 'Bangladesh').trim() || 'Bangladesh',
            customFields: {},
          },
          deliveryMethod: 'STANDARD',
          subtotal,
          shippingFee,
          discountAmount,
          campaignDiscountAmount: 0,
          appliedCampaigns: [],
          totalAmount,
          couponCode: wpOrder.coupon_lines?.[0]?.code || null,
          paymentMethod: mappedPaymentMethod,
          paymentStatus: mappedPaymentStatus,
          orderStatus: mappedStatus,
          statusHistory: [
            {
              status: mappedStatus,
              note: `Imported from WordPress (original status: ${wpOrder.status})`,
              by: { id: null, name: 'WordPress Sync', role: 'SYSTEM' },
              updatedAt: createdAt,
            },
          ],
          notes: String(wpOrder.customer_note || '').slice(0, 500),
          adminNotes: `Imported from WooCommerce order #${wpOrder.number || wpOrder.id}`,
          tracking: {
            courierId: '',
            courierName: '',
            trackingNumber: '',
            trackingUrl: '',
            consignmentId: '',
            courierStatus: '',
            bookingMode: '',
            codAmount: mappedPaymentMethod === 'COD' ? totalAmount : 0,
            deliveryCharge: 0,
            codFee: 0,
            netPayable: totalAmount,
            weightKg: 0.5,
            bookedAt: null,
            lastSyncedAt: null,
            settlementStatus: 'NA',
            settledAmount: 0,
            settledAt: null,
            settlementRef: '',
          },
          fraudCheck: {
            score: 0,
            level: 'LOW',
            status: 'CLEARED',
            reasons: [],
            otpRequired: false,
            otpVerified: false,
          },
          readAt: createdAt,
          readBy: { id: null, name: 'WordPress Sync' },
          createdAt,
          updatedAt,
        };

        // Write straight via MongoDB collection so original createdAt/updatedAt are preserved!
        if (existingDoc) {
          await Order.collection.replaceOne({ _id: existingDoc._id }, { ...doc, _id: existingDoc._id });
          summary.ordersUpdated += 1;
        } else {
          await Order.collection.insertOne(doc);
          summary.ordersCreated += 1;
        }

        if (mappedStatus !== 'CANCELLED') {
          summary.totalRevenueImported += totalAmount;
        }
        const isoDate = createdAt.toISOString();
        if (!summary.earliestDate || isoDate < summary.earliestDate) summary.earliestDate = isoDate;
        if (!summary.latestDate || isoDate > summary.latestDate) summary.latestDate = isoDate;
      } catch (err) {
        summary.errors.push(`Order #${wpOrder?.id}: ${err.message}`);
      }
    }
  }

  // Refresh Sales Analytics cache immediately so historical revenue/charts appear right away
  await invalidate('analytics:');

  return res
    .status(200)
    .json(new ApiResponse(200, { summary }, 'WordPress orders imported for orders & analytics'));
});
