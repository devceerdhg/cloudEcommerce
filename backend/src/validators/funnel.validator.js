import { z } from 'zod';
import { FUNNEL_NICHES, FUNNEL_STATUSES } from '../models/funnel.model.js';

const packageItemSchema = z.object({
  productId: z.string().trim().min(1, 'Product is required in package item'),
  variantId: z.string().trim().nullable().optional().default(null),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
});

const packageSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1, 'Package name is required'),
  subtitle: z.string().trim().optional().default(''),
  badgeText: z.string().trim().optional().default(''),
  isDefault: z.boolean().optional().default(false),
  isPopular: z.boolean().optional().default(false),
  items: z.array(packageItemSchema).optional().default([]),
  regularPrice: z.coerce.number().min(0).default(0),
  offerPrice: z.coerce.number().min(0).default(0),
  freeShipping: z.boolean().optional().default(false),
  imageUrl: z.string().trim().optional().default(''),
});

const orderBumpSchema = z.object({
  id: z.string().trim().min(1),
  productId: z.string().trim().min(1, 'Bump product is required'),
  variantId: z.string().trim().nullable().optional().default(null),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
  badgeText: z.string().trim().optional().default('ONE-TIME OFFER'),
  headline: z.string().trim().optional().default(''),
  description: z.string().trim().optional().default(''),
  regularPrice: z.coerce.number().min(0).default(0),
  offerPrice: z.coerce.number().min(0).default(0),
  imageUrl: z.string().trim().optional().default(''),
  preChecked: z.boolean().optional().default(false),
  enabled: z.boolean().optional().default(true),
});

const sectionSchema = z.object({
  id: z.string().trim().min(1),
  type: z.enum([
    'announcement',
    'hero',
    'problemSolution',
    'benefits',
    'gallery',
    'comparison',
    'timeline',
    'reviews',
    'faq',
    'checkout',
  ]),
  enabled: z.boolean().default(true),
});

const checkoutSchema = z
  .object({
    heading: z.string().trim().optional(),
    subheading: z.string().trim().optional(),
    ctaText: z.string().trim().optional(),
    guaranteeText: z.string().trim().optional(),
    dhakaShippingFee: z.coerce.number().min(0).optional(),
    outsideDhakaShippingFee: z.coerce.number().min(0).optional(),
    freeShippingAbove: z.coerce.number().min(0).optional(),
    defaultShippingZone: z.enum(['DHAKA', 'OUTSIDE', 'NONE']).optional(),
    dhakaLabel: z.string().trim().max(80).optional(),
    outsideDhakaLabel: z.string().trim().max(80).optional(),
    fields: z.record(z.string(), z.any()).optional(),
    allowCod: z.boolean().optional(),
    allowSslcommerz: z.boolean().optional(),
    allowCoupon: z.boolean().optional(),
    allowMultiSelect: z.boolean().optional(),
    showEmailField: z.boolean().optional(),
    showNotesField: z.boolean().optional(),
    whatsappNumber: z.string().trim().optional(),
    callNumber: z.string().trim().optional(),
    showStickyMobileBar: z.boolean().optional(),
    thankYouMode: z.enum(['REDIRECT_ORDER_SUCCESS', 'INLINE_THANK_YOU']).optional(),
    thankYouHeadline: z.string().trim().optional(),
    thankYouMessage: z.string().trim().optional(),
  })
  .optional();

const styleSchema = z
  .object({
    primaryColor: z.string().trim().optional(),
    accentColor: z.string().trim().optional(),
    bgColor: z.string().trim().optional(),
    surfaceColor: z.string().trim().optional(),
    textColor: z.string().trim().optional(),
    fontPairing: z.enum(['sans', 'serif', 'bold']).optional(),
    buttonRadius: z.enum(['rounded', 'pill', 'sharp']).optional(),
  })
  .optional();

const seoSchema = z
  .object({
    metaTitle: z.string().trim().optional(),
    metaDescription: z.string().trim().optional(),
    ogImage: z.string().trim().optional(),
  })
  .optional();

const socialProofSchema = z
  .object({
    visitorCounterEnabled: z.boolean().optional(),
    visitorMin: z.coerce.number().int().min(1).max(50000).optional(),
    visitorMax: z.coerce.number().int().min(1).max(50000).optional(),
    visitorLabel: z.string().trim().max(120).optional(),
    orderPopupEnabled: z.boolean().optional(),
    orderPopupMode: z.enum(['REAL', 'FAKE']).optional(),
    orderPopupIntervalSec: z.coerce.number().int().min(0).max(120).optional(),
    orderPopupDurationSec: z.coerce.number().int().min(2).max(30).optional(),
    orderPopupTemplate: z.string().trim().max(160).optional(),
    orderPopupImageUrl: z.string().trim().max(500).optional(),
    fakeNames: z.array(z.string().trim().max(60)).max(200).optional(),
    useAll64Districts: z.boolean().optional(),
    fakeDistricts: z.array(z.string().trim().max(60)).max(100).optional(),
  })
  .optional();

const createFunnelBody = z.object({
  title: z.string().trim().min(2, 'Funnel title is required').max(160),
  slug: z.string().trim().optional(),
  status: z.enum(FUNNEL_STATUSES).optional().default('DRAFT'),
  templateId: z.string().trim().optional().default('organic-honey-pure'),
  niche: z.enum(FUNNEL_NICHES).optional().default('ORGANIC'),
  seo: seoSchema,
  packages: z.array(packageSchema).optional().default([]),
  orderBumps: z.array(orderBumpSchema).optional().default([]),
  checkout: checkoutSchema,
  socialProof: socialProofSchema,
  sections: z.array(sectionSchema).optional().default([]),
  builderVersion: z.coerce.number().int().min(1).max(10).optional(),
  renderMode: z.enum(['builder', 'raw_html']).optional().default('builder'),
  rawHtml: z.string().optional().default(''),
  builderData: z.record(z.string(), z.any()).nullable().optional(),
  content: z.record(z.string(), z.any()).optional().default({}),
  style: styleSchema,
});

// IMPORTANT: update schema must NOT have .default(...) on fields, otherwise Zod injects
// empty arrays/strings (e.g. packages: [], orderBumps: []) on partial PATCH updates and wipes saved data!
const updateFunnelBody = z.object({
  title: z.string().trim().min(2, 'Funnel title is required').max(160).optional(),
  slug: z.string().trim().optional(),
  status: z.enum(FUNNEL_STATUSES).optional(),
  templateId: z.string().trim().optional(),
  niche: z.enum(FUNNEL_NICHES).optional(),
  seo: seoSchema,
  packages: z.array(packageSchema).optional(),
  orderBumps: z.array(orderBumpSchema).optional(),
  checkout: checkoutSchema,
  socialProof: socialProofSchema,
  sections: z.array(sectionSchema).optional(),
  builderVersion: z.coerce.number().int().min(1).max(10).optional(),
  renderMode: z.enum(['builder', 'raw_html']).optional(),
  rawHtml: z.string().optional(),
  builderData: z.record(z.string(), z.any()).nullable().optional(),
  content: z.record(z.string(), z.any()).optional(),
  style: styleSchema,
});

export const createFunnelSchema = z.object({
  body: createFunnelBody,
});

export const updateFunnelSchema = z.object({
  body: updateFunnelBody,
});

export const updateFunnelStatusSchema = z.object({
  body: z.object({
    status: z.enum(FUNNEL_STATUSES),
  }),
});

export const createFunnelOrderSchema = z.object({
  body: z
    .object({
      packageId: z.string().trim().min(1).optional(),
      packageQuantity: z.coerce.number().int().min(1).max(20).optional().default(1),
      selectedPackages: z
        .array(
          z.object({
            packageId: z.string().trim().min(1),
            quantity: z.coerce.number().int().min(1).max(20).optional().default(1),
          })
        )
        .min(1)
        .max(30)
        .optional(),
      bumpIds: z.array(z.string().trim()).optional().default([]),
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Full name is required'),
      phone: z
        .string()
        .trim()
        .transform((val) => {
          let digits = val.replace(/\D/g, '');
          if (digits.startsWith('8801')) digits = digits.slice(2);
          else if (digits.startsWith('881') && digits.length >= 11) digits = `0${digits.slice(2)}`;
          if (digits.startsWith('1')) digits = `0${digits}`;
          return digits.slice(0, 11);
        })
        .refine((val) => /^01[2-9]\d{8}$/.test(val), {
          message: 'Phone must be an 11-digit Bangladesh mobile number (012–019)',
        }),
      email: z.string().trim().email('Valid email is required').optional().or(z.literal('')),
      street: z.string().trim().min(4, 'Street address is required'),
      city: z.string().trim().optional().default(''),
      postalCode: z.string().trim().optional().default(''),
      country: z.string().trim().optional().default('Bangladesh'),
    }),
    shippingZone: z.enum(['DHAKA', 'OUTSIDE']).optional(),
    paymentMethod: z.enum(['COD', 'SSLCOMMERZ']).optional().default('COD'),
    notes: z.string().trim().max(500).optional().default(''),
    couponCode: z.string().trim().nullable().optional().default(null),
    attribution: z
      .object({
        utmSource: z.string().trim().max(120).optional(),
        utmMedium: z.string().trim().max(120).optional(),
        utmCampaign: z.string().trim().max(160).optional(),
        utmContent: z.string().trim().max(160).optional(),
        utmTerm: z.string().trim().max(160).optional(),
        fbclid: z.string().trim().max(300).optional(),
        fbc: z.string().trim().max(350).optional(),
        fbp: z.string().trim().max(200).optional(),
        gclid: z.string().trim().max(300).optional(),
        ttclid: z.string().trim().max(300).optional(),
        ttp: z.string().trim().max(200).optional(),
        gaClientId: z.string().trim().max(120).optional(),
        landingPage: z.string().trim().max(500).optional(),
        referrer: z.string().trim().max(500).optional(),
        checkoutUrl: z.string().trim().max(500).optional(),
        purchaseEventId: z.string().trim().max(120).optional(),
      })
      .optional(),
    fraudSignals: z
      .object({
        deviceFingerprint: z.string().trim().max(120).optional(),
        cookieId: z.string().trim().max(120).optional(),
        isIncognito: z.boolean().optional(),
        timezone: z.string().trim().max(80).optional(),
        language: z.string().trim().max(40).optional(),
        screen: z.string().trim().max(40).optional(),
        webdriver: z.boolean().optional(),
        checkoutDurationSec: z.number().min(0).max(86400).nullable().optional(),
      })
      .optional(),
    checkoutSessionId: z.string().trim().max(120).optional(),
    recoveryToken: z.string().trim().max(120).optional(),
  })
    .refine(
      (b) =>
        Boolean(b.packageId) ||
        (Array.isArray(b.selectedPackages) && b.selectedPackages.length > 0),
      { message: 'Please select at least one package', path: ['packageId'] }
    ),
});
