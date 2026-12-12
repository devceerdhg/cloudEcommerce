import slugify from 'slugify';
import { Campaign } from '../models/campaign.model.js';
import { Product } from '../models/product.model.js';
import {
  evaluateCartAgainstCampaigns,
  getActiveCampaignsList,
  isCampaignActiveNow,
} from '../services/campaign.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cached } from '../utils/memoryCache.js';

const sanitizeCampaignPayload = (body) => {
  const payload = { ...body };
  if (payload.offer) {
    payload.offer = {
      ...payload.offer,
      rewardProductId: payload.offer.rewardProductId || null,
      specialProductId: payload.offer.specialProductId || null,
    };
  }
  return payload;
};

export const getPublicActiveCampaigns = asyncHandler(async (_req, res) => {
  const campaigns = await cached('campaigns:active', 20 * 1000, async () => {
    return getActiveCampaignsList(new Date());
  });
  return res.status(200).json(new ApiResponse(200, { campaigns }, 'Active campaigns fetched'));
});

export const getCampaignBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const campaign = await Campaign.findOne({ slug: slug.toLowerCase() })
    .populate('productIds', 'title slug brand basePrice discountPrice totalStock images variants ratingsAvg ratingsCount isActive category')
    .populate('categoryIds', 'name slug image')
    .populate('offer.specialProductId', 'title slug brand basePrice discountPrice totalStock images variants ratingsAvg ratingsCount isActive')
    .populate('offer.rewardProductId', 'title slug brand basePrice discountPrice totalStock images variants ratingsAvg ratingsCount isActive')
    .populate('rules.requiredCategoryIds', 'name slug')
    .lean();

  if (!campaign) {
    throw new ApiError(404, 'Campaign not found');
  }

  let products = [];
  if (campaign.targetScope === 'ALL_PRODUCTS') {
    products = await Product.find({ isActive: true })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(24)
      .populate('category', 'name slug')
      .lean();
  } else if (campaign.targetScope === 'CATEGORIES' && campaign.categoryIds?.length > 0) {
    const catIds = campaign.categoryIds.map((c) => c._id || c);
    products = await Product.find({
      isActive: true,
      $or: [{ category: { $in: catIds } }, { categories: { $in: catIds } }],
    })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(36)
      .populate('category', 'name slug')
      .lean();
  } else {
    products = (campaign.productIds || []).filter((p) => p && p.isActive !== false);
  }

  // Track view asynchronously
  Campaign.updateOne({ _id: campaign._id }, { $inc: { 'analytics.views': 1 } }).catch(() => {});

  const isCurrentlyActive = isCampaignActiveNow(campaign, new Date());

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        campaign,
        products,
        isCurrentlyActive,
      },
      'Campaign fetched'
    )
  );
});

export const evaluateCartCampaigns = asyncHandler(async (req, res) => {
  const { items = [], paymentMethod = null, campaignSlug = null } = req.body;

  if (!items || items.length === 0) {
    const emptyEval = await evaluateCartAgainstCampaigns([], {
      user: req.user || null,
      paymentMethod,
      campaignSlug,
      checkFirstOrder: Boolean(req.user),
    });
    return res.status(200).json(new ApiResponse(200, emptyEval, 'Campaigns evaluated'));
  }

  const prodIds = [...new Set(items.map((i) => i.productId))];
  const products = await Product.find({ _id: { $in: prodIds }, isActive: true }).lean();
  const prodMap = new Map(products.map((p) => [String(p._id), p]));

  const resolvedItems = [];
  for (const item of items) {
    const prod = prodMap.get(String(item.productId));
    if (!prod) continue;
    const variant = item.variantId
      ? prod.variants?.find((v) => String(v._id) === String(item.variantId))
      : null;
    const unitPrice = variant?.priceOverride ?? prod.discountPrice ?? prod.basePrice;
    resolvedItems.push({
      product: prod,
      variantId: variant?._id || null,
      quantity: Math.max(1, Number(item.quantity) || 1),
      unitPrice,
    });
  }

  const evaluation = await evaluateCartAgainstCampaigns(resolvedItems, {
    user: req.user || null,
    paymentMethod,
    campaignSlug,
    checkFirstOrder: Boolean(req.user),
  });

  return res.status(200).json(new ApiResponse(200, evaluation, 'Campaigns evaluated'));
});

export const getAdminCampaigns = asyncHandler(async (_req, res) => {
  const campaigns = await Campaign.find()
    .sort({ priority: -1, createdAt: -1 })
    .populate('productIds', 'title slug basePrice discountPrice images')
    .populate('categoryIds', 'name slug')
    .populate('offer.specialProductId', 'title slug basePrice discountPrice images')
    .populate('offer.rewardProductId', 'title slug basePrice discountPrice images')
    .lean();

  const stats = {
    total: campaigns.length,
    active: campaigns.filter((c) => c.status === 'ACTIVE').length,
    totalOrders: campaigns.reduce((sum, c) => sum + (c.analytics?.ordersCount || 0), 0),
    totalRevenue: campaigns.reduce((sum, c) => sum + (c.analytics?.revenueGenerated || 0), 0),
  };

  return res.status(200).json(new ApiResponse(200, { campaigns, stats }, 'Admin campaigns fetched'));
});

export const getAdminCampaignById = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id)
    .populate('productIds', 'title slug basePrice discountPrice images totalStock')
    .populate('categoryIds', 'name slug')
    .populate('offer.specialProductId', 'title slug basePrice discountPrice images totalStock')
    .populate('offer.rewardProductId', 'title slug basePrice discountPrice images totalStock')
    .populate('rules.requiredCategoryIds', 'name slug')
    .lean();

  if (!campaign) {
    throw new ApiError(404, 'Campaign not found');
  }

  return res.status(200).json(new ApiResponse(200, { campaign }, 'Campaign fetched'));
});

export const createCampaign = asyncHandler(async (req, res) => {
  const payload = sanitizeCampaignPayload(req.body);
  const baseSlug = slugify(payload.slug || payload.title, { lower: true, strict: true }) || 'campaign';
  const existing = await Campaign.findOne({ slug: baseSlug }).lean();
  if (existing) {
    payload.slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
  } else {
    payload.slug = baseSlug;
  }

  const campaign = await Campaign.create(payload);
  return res.status(201).json(new ApiResponse(201, { campaign }, 'Campaign created'));
});

export const updateCampaign = asyncHandler(async (req, res) => {
  const payload = sanitizeCampaignPayload(req.body);
  if (payload.slug) {
    const cleanSlug = slugify(payload.slug, { lower: true, strict: true });
    const clash = await Campaign.findOne({ slug: cleanSlug, _id: { $ne: req.params.id } }).lean();
    if (clash) {
      throw new ApiError(400, 'Another campaign already uses this URL slug');
    }
    payload.slug = cleanSlug;
  }

  const campaign = await Campaign.findByIdAndUpdate(
    req.params.id,
    { $set: payload },
    { new: true, runValidators: true }
  );

  if (!campaign) {
    throw new ApiError(404, 'Campaign not found');
  }

  return res.status(200).json(new ApiResponse(200, { campaign }, 'Campaign updated'));
});

export const updateCampaignStatus = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findByIdAndUpdate(
    req.params.id,
    { $set: { status: req.body.status } },
    { new: true }
  );
  if (!campaign) {
    throw new ApiError(404, 'Campaign not found');
  }
  return res.status(200).json(new ApiResponse(200, { campaign }, 'Campaign status updated'));
});

export const duplicateCampaign = asyncHandler(async (req, res) => {
  const source = await Campaign.findById(req.params.id).lean();
  if (!source) {
    throw new ApiError(404, 'Campaign not found');
  }

  const { _id, createdAt, updatedAt, analytics, ...rest } = source;
  const copySlug = `${source.slug}-copy-${Date.now().toString(36).slice(-4)}`;
  const duplicated = await Campaign.create({
    ...rest,
    title: `${source.title} (Copy)`,
    slug: copySlug,
    status: 'DRAFT',
    rules: {
      ...(rest.rules || {}),
      usedCount: 0,
    },
    analytics: { views: 0, ordersCount: 0, revenueGenerated: 0 },
  });

  return res.status(201).json(new ApiResponse(201, { campaign: duplicated }, 'Campaign duplicated'));
});

export const deleteCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findByIdAndDelete(req.params.id);
  if (!campaign) {
    throw new ApiError(404, 'Campaign not found');
  }
  return res.status(200).json(new ApiResponse(200, null, 'Campaign deleted'));
});
