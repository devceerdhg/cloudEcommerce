import { z } from 'zod';

const nullablePositiveNum = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().min(0).nullable().optional()
);

const nullableIntMin1 = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().int().min(1).nullable().optional()
);

const nullableDate = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : v),
  z.string().nullable().optional()
);

const campaignBodySchema = z.object({
  title: z.string().trim().min(2, 'Campaign title must be at least 2 characters').max(140),
  slug: z.string().trim().max(160).optional(),
  description: z.string().trim().max(1000).optional().default(''),
  campaignType: z
    .enum([
      'DISCOUNT',
      'BOGO',
      'ORDER_BUMP',
      'NOMINAL_UNLOCK',
      'BUNDLE',
      'FLASH_SALE',
      'FREE_SHIPPING',
    ])
    .default('DISCOUNT'),
  status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED']).default('DRAFT'),
  startsAt: nullableDate,
  endsAt: nullableDate,
  priority: z.coerce.number().int().min(0).max(999).default(10),
  showOnHome: z.boolean().optional().default(true),
  showInNavbar: z.boolean().optional().default(false),

  targetScope: z
    .enum(['SELECTED_PRODUCTS', 'CATEGORIES', 'ALL_PRODUCTS'])
    .default('SELECTED_PRODUCTS'),
  productIds: z.array(z.string()).optional().default([]),
  categoryIds: z.array(z.string()).optional().default([]),

  offer: z
    .object({
      discountType: z.enum(['PERCENTAGE', 'FIXED', 'NONE']).default('PERCENTAGE'),
      discountValue: z.coerce.number().min(0).default(0),
      maxDiscount: nullablePositiveNum,
      buyQty: z.coerce.number().int().min(1).default(1),
      getQty: z.coerce.number().int().min(1).default(1),
      getDiscountPercent: z.coerce.number().min(1).max(100).default(100),
      rewardProductId: z.string().nullable().optional(),
      specialProductId: z.string().nullable().optional(),
      specialPrice: nullablePositiveNum,
      specialMaxQty: z.coerce.number().int().min(1).default(1),
      bumpHeadline: z.string().trim().max(200).optional().default(''),
      bumpDescription: z.string().trim().max(500).optional().default(''),
      showBumpInCart: z.boolean().optional().default(true),
      showBumpInCheckout: z.boolean().optional().default(true),
      bundlePrice: nullablePositiveNum,
      tiers: z
        .array(
          z.object({
            minSpend: z.coerce.number().min(0),
            discountType: z.enum(['PERCENTAGE', 'FIXED']).default('PERCENTAGE'),
            discountValue: z.coerce.number().min(0),
            label: z.string().trim().max(100).optional().default(''),
          })
        )
        .optional()
        .default([]),
    })
    .optional(),

  rules: z
    .object({
      minOrderAmountToCheckout: nullablePositiveNum,
      enforceCheckoutGlobally: z.boolean().optional().default(false),
      minQtyToCheckout: nullableIntMin1,
      maxQtyPerOrder: nullableIntMin1,
      nominalMinQualifyingSpend: nullablePositiveNum,
      nominalConditionMode: z
        .enum(['OTHER_ITEMS_SUBTOTAL', 'PAYABLE_TOTAL'])
        .optional()
        .default('OTHER_ITEMS_SUBTOTAL'),
      enforceNominalGate: z.boolean().optional().default(true),
      requiredPaymentMethod: z.enum(['ANY', 'SSLCOMMERZ', 'COD']).optional().default('ANY'),
      requireLoggedIn: z.boolean().optional().default(false),
      firstOrderOnly: z.boolean().optional().default(false),
      freeShippingAbove: nullablePositiveNum,
      requiredCategoryIds: z.array(z.string()).optional().default([]),
      usageLimit: nullableIntMin1,
      stackableWithCoupon: z.boolean().optional().default(true),
      customRules: z
        .array(
          z.object({
            id: z.string(),
            type: z.string(),
            label: z.string().optional().default(''),
            value: z.any().optional(),
            enabled: z.boolean().optional().default(true),
          })
        )
        .optional()
        .default([]),
    })
    .optional(),

  design: z
    .object({
      themeId: z.string().optional().default('rose-editorial'),
      bannerImageUrl: z.string().optional().default(''),
      mobileBannerImageUrl: z.string().optional().default(''),
      bannerOverlayOpacity: z.coerce.number().min(0).max(90).optional().default(45),
      bannerHeight: z.enum(['COMPACT', 'STANDARD', 'TALL']).optional().default('STANDARD'),
      announcementBarText: z.string().trim().max(240).optional().default(''),
      badgeText: z.string().trim().max(80).optional().default('LIMITED CAMPAIGN'),
      headline: z.string().trim().max(200).optional().default(''),
      subheadline: z.string().trim().max(500).optional().default(''),
      ctaText: z.string().trim().max(60).optional().default('Shop Offer Now'),
      showCountdown: z.boolean().optional().default(true),
      countdownLabel: z.string().trim().max(80).optional().default('Offer Ends In'),
      countdownStyle: z.enum(['CARDS', 'PILL', 'MINIMAL', 'URGENT']).optional().default('CARDS'),
      expiredAction: z.enum(['SHOW_ENDED', 'HIDE_OFFER']).optional().default('SHOW_ENDED'),
      showLogicBanner: z.boolean().optional().default(true),
      highlights: z.array(z.string().trim().max(120)).optional().default([]),
      termsText: z.string().trim().max(1500).optional().default(''),
      accentColor: z.string().trim().max(30).optional().default(''),
    })
    .optional(),
});

export const createCampaignSchema = z.object({
  body: campaignBodySchema,
});

export const updateCampaignSchema = z.object({
  body: campaignBodySchema.partial(),
});

export const updateCampaignStatusSchema = z.object({
  body: z.object({
    status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED']),
  }),
});

export const evaluateCartCampaignSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().nullable().optional(),
          quantity: z.coerce.number().int().min(1).max(999).default(1),
        })
      )
      .optional()
      .default([]),
    paymentMethod: z.enum(['COD', 'SSLCOMMERZ']).nullable().optional(),
    campaignSlug: z.string().trim().nullable().optional(),
  }),
});
