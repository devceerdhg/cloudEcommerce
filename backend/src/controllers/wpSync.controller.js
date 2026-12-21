import slugify from 'slugify';
import { Category } from '../models/category.model.js';
import { Product } from '../models/product.model.js';
import { downloadAndOptimizeToWebp } from '../utils/imageOptimizer.js';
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
  const timeout = setTimeout(() => controller.abort(), 20000);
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
        'User-Agent': 'ShopBD-WordPressSync/1.0',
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

function stripHtml(html = '') {
  return String(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Preview categories and products from a live WordPress/WooCommerce site
 * so the admin can selectively choose what to import.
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

  const [catRes, prodRes, existingCategories, existingProducts] = await Promise.all([
    wpFetch(siteUrl, '/wp-json/wc/v3/products/categories?per_page=100', authCtx),
    wpFetch(siteUrl, `/wp-json/wc/v3/products?${prodParams.toString()}`, authCtx),
    Category.find({}, 'slug name').lean(),
    Product.find({}, 'slug sku').lean(),
  ]);

  const existingCatSlugs = new Set(existingCategories.map((c) => c.slug));
  const existingProdSlugs = new Set(existingProducts.map((p) => p.slug));
  const existingProdSkus = new Set(existingProducts.map((p) => p.sku));

  const categories = (Array.isArray(catRes.data) ? catRes.data : []).map((c) => {
    const normSlug = c.slug || slugify(c.name || 'category', { lower: true, strict: true });
    return {
      wpId: c.id,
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
      type: p.type || 'simple',
      status: p.status || 'publish',
      basePrice: regularPrice,
      discountPrice: salePrice && salePrice < regularPrice ? salePrice : null,
      stock: p.stock_quantity ?? (p.stock_status === 'instock' ? 10 : 0),
      thumbnail: p.images?.[0]?.src || '',
      imageCount: p.images?.length || 0,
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
 * Import only the admin-selected categories and products from WordPress/WooCommerce,
 * with optional automatic image download & WebP optimization.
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
    productsCreated: 0,
    productsUpdated: 0,
    productsSkipped: 0,
    imagesOptimized: 0,
    errors: [],
  };

  // 1. Fetch all WP categories so we can resolve selected ones and product category refs
  const wpCatRes = await wpFetch(siteUrl, '/wp-json/wc/v3/products/categories?per_page=100', authCtx);
  const wpCatList = Array.isArray(wpCatRes.data) ? wpCatRes.data : [];
  const wpCatMap = new Map(wpCatList.map((c) => [c.id, c]));

  const localCatBySlug = new Map();
  const existingCats = await Category.find({});
  existingCats.forEach((c) => localCatBySlug.set(c.slug, c));

  const ensureCategory = async (wpCat) => {
    const normSlug = wpCat.slug || slugify(wpCat.name || 'category', { lower: true, strict: true });
    let local = localCatBySlug.get(normSlug);

    let imageUrl = wpCat.image?.src || '';
    if (imageUrl && importImages && optimizeImagesToWebp && (!local || overwriteExisting)) {
      try {
        const opt = await downloadAndOptimizeToWebp(imageUrl, {
          preset: 'square',
          fit: 'inside',
          quality: imageQuality,
          prefix: 'wp-cat',
        });
        imageUrl = opt.url;
        summary.imagesOptimized += 1;
      } catch {
        // Keep external URL on download failure
      }
    }

    if (local) {
      if (overwriteExisting) {
        local.name = wpCat.name;
        if (wpCat.description) local.description = stripHtml(wpCat.description).slice(0, 500);
        if (imageUrl) local.image = imageUrl;
        await local.save();
        summary.categoriesUpdated += 1;
      } else {
        summary.categoriesSkipped += 1;
      }
      return local;
    }

    local = await Category.create({
      name: wpCat.name,
      slug: normSlug,
      description: stripHtml(wpCat.description || '').slice(0, 500),
      image: imageUrl,
      isActive: true,
    });
    localCatBySlug.set(normSlug, local);
    summary.categoriesCreated += 1;
    return local;
  };

  // Import explicitly selected categories
  for (const wpCatId of selectedCategoryIds) {
    const wpCat = wpCatMap.get(Number(wpCatId));
    if (!wpCat) continue;
    try {
      await ensureCategory(wpCat);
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

  // 2. Import only selected products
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

      // Resolve all WordPress categories for multi-category assignment
      const resolvedCategories = [];
      if (Array.isArray(wpProd.categories) && wpProd.categories.length > 0) {
        for (const wpCatRef of wpProd.categories) {
          const fullWpCat = wpCatMap.get(wpCatRef.id) || wpCatRef;
          const catSlug =
            fullWpCat.slug || slugify(fullWpCat.name || 'category', { lower: true, strict: true });
          const resolved = localCatBySlug.get(catSlug) || (await ensureCategory(fullWpCat));
          if (resolved && !resolvedCategories.some((c) => String(c._id) === String(resolved._id))) {
            resolvedCategories.push(resolved);
          }
        }
      }
      if (resolvedCategories.length === 0) {
        resolvedCategories.push(await getFallbackCategory());
      }
      const targetCategory = resolvedCategories[0];

      // Process images
      const processedImages = [];
      if (importImages && Array.isArray(wpProd.images)) {
        for (let idx = 0; idx < Math.min(6, wpProd.images.length); idx++) {
          const srcUrl = wpProd.images[idx]?.src;
          if (!srcUrl) continue;
          let finalUrl = srcUrl;
          let publicId = '';

          if (optimizeImagesToWebp) {
            try {
              const opt = await downloadAndOptimizeToWebp(srcUrl, {
                preset: imagePreset,
                fit: 'inside',
                quality: imageQuality,
                prefix: 'wp-prod',
              });
              finalUrl = opt.url;
              publicId = opt.publicId;
              summary.imagesOptimized += 1;
            } catch {
              // Keep remote URL if optimization fails
            }
          }

          processedImages.push({
            url: finalUrl,
            publicId,
            isPrimary: idx === 0,
          });
        }
      }

      // Process variations if variable product
      const variants = [];
      if (wpProd.type === 'variable') {
        try {
          const { data: wpVars } = await wpFetch(
            siteUrl,
            `/wp-json/wc/v3/products/${wpProd.id}/variations?per_page=30`,
            authCtx
          );
          if (Array.isArray(wpVars)) {
            wpVars.forEach((v, idx) => {
              const attrs = v.attributes || [];
              const colorAttr = attrs.find((a) => /color|colour/i.test(a.name || ''));
              const sizeAttr = attrs.find((a) => /size/i.test(a.name || ''));
              variants.push({
                color: colorAttr?.option || '',
                size: sizeAttr?.option || '',
                imageUrl: v.image?.src || '',
                attributes: attrs
                  .filter((a) => a.name && a.option)
                  .map((a) => ({ name: a.name, value: a.option })),
                sku: (v.sku || `${sku}-V${idx + 1}`).trim(),
                priceOverride: v.price ? Number(v.price) : null,
                stock: v.stock_quantity ?? (v.stock_status === 'instock' ? 5 : 0),
              });
            });
          }
        } catch {
          // Ignore variation fetch errors and import base product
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
