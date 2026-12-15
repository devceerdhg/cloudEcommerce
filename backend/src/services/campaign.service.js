import { Campaign } from '../models/campaign.model.js';
import { Order } from '../models/order.model.js';
import { cached } from '../utils/memoryCache.js';

const PRODUCT_PREVIEW_SELECT =
  'title slug brand basePrice discountPrice totalStock images variants category categories isActive';

export const isCampaignActiveNow = (campaign, now = new Date()) => {
  if (!campaign || campaign.status !== 'ACTIVE') return false;
  if (campaign.startsAt && new Date(campaign.startsAt) > now) return false;
  if (campaign.endsAt && new Date(campaign.endsAt) < now) return false;
  if (
    campaign.rules?.usageLimit !== null &&
    campaign.rules?.usageLimit !== undefined &&
    (campaign.rules?.usedCount || 0) >= campaign.rules.usageLimit
  ) {
    return false;
  }
  return true;
};

export const doesProductMatchCampaign = (product, campaign) => {
  if (!product || !campaign) return false;
  if (campaign.targetScope === 'ALL_PRODUCTS') return true;

  const prodId = String(product._id);
  if (campaign.targetScope === 'SELECTED_PRODUCTS') {
    const ids = (campaign.productIds || []).map((p) => String(p._id || p));
    return ids.includes(prodId);
  }

  if (campaign.targetScope === 'CATEGORIES') {
    const campCats = new Set((campaign.categoryIds || []).map((c) => String(c._id || c)));
    const prodCats = [
      ...(product.category ? [String(product.category._id || product.category)] : []),
      ...((product.categories || []).map((c) => String(c._id || c))),
    ];
    return prodCats.some((cid) => campCats.has(cid));
  }

  return false;
};

const formatPreviewProduct = (product) => {
  if (!product) return null;
  const primaryImage =
    product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url || '';
  const regularPrice = product.discountPrice ?? product.basePrice ?? 0;
  return {
    _id: product._id,
    title: product.title,
    slug: product.slug,
    brand: product.brand,
    image: primaryImage,
    basePrice: product.basePrice,
    discountPrice: product.discountPrice,
    regularPrice,
    totalStock: product.totalStock,
    variants: product.variants || [],
  };
};

export const getActiveCampaignsList = async (now = new Date()) => {
  const docs = await cached('campaigns:active:docs', 30 * 1000, () =>
    Campaign.find({ status: 'ACTIVE' })
      .sort({ priority: -1, createdAt: -1 })
      .populate('offer.specialProductId', PRODUCT_PREVIEW_SELECT)
      .populate('offer.rewardProductId', PRODUCT_PREVIEW_SELECT)
      .populate('productIds', PRODUCT_PREVIEW_SELECT)
      .populate('categoryIds', 'name slug')
      .lean()
  );

  return docs.filter((c) => isCampaignActiveNow(c, now));
};

/**
 * Authoritative campaign evaluation engine used by Cart, Checkout preview, and Order creation.
 * @param {Array} items - Array of { product, variantId, quantity, unitPrice }
 * @param {Object} options - { user, paymentMethod, campaignSlug, checkFirstOrder }
 */
export const evaluateCartAgainstCampaigns = async (items = [], options = {}) => {
  const {
    user = null,
    paymentMethod = null,
    campaignSlug = null,
    checkFirstOrder = false,
  } = options;

  const now = new Date();
  const activeCampaigns = await getActiveCampaignsList(now);

  const normalizedItems = items
    .filter((i) => i && i.product && i.quantity > 0)
    .map((i) => {
      const unitPrice = Number(
        i.unitPrice ?? i.product.discountPrice ?? i.product.basePrice ?? 0
      );
      return {
        product: i.product,
        productId: String(i.product._id),
        variantId: i.variantId ? String(i.variantId) : null,
        quantity: Number(i.quantity),
        unitPrice,
        lineTotal: unitPrice * Number(i.quantity),
      };
    });

  const subtotal = normalizedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const totalQty = normalizedItems.reduce((sum, i) => sum + i.quantity, 0);

  let isFirstOrder = true;
  if (checkFirstOrder && user?._id) {
    const needsFirstOrderCheck = activeCampaigns.some((c) => c.rules?.firstOrderOnly);
    if (needsFirstOrderCheck) {
      const existingOrderCount = await Order.countDocuments({
        user: user._id,
        orderStatus: { $ne: 'CANCELLED' },
      });
      isFirstOrder = existingOrderCount === 0;
    }
  }

  const appliedCampaigns = [];
  const checkoutBlockers = [];
  const orderBumps = [];
  const nominalUnlocks = [];
  const bogoNotices = [];
  const progressNotices = [];
  const itemDiscountMap = new Map(); // productId -> discount total for display
  let campaignDiscountAmount = 0;
  let freeShippingUnlocked = false;
  let allowCouponStacking = true;

  const addItemDiscount = (productId, amount) => {
    if (amount <= 0) return;
    itemDiscountMap.set(productId, (itemDiscountMap.get(productId) || 0) + amount);
  };

  for (const campaign of activeCampaigns) {
    const rules = campaign.rules || {};
    const offer = campaign.offer || {};

    const specialProduct =
      offer.specialProductId && offer.specialProductId.isActive !== false
        ? offer.specialProductId
        : null;
    const specialProdId = specialProduct ? String(specialProduct._id) : null;

    const rewardProduct =
      offer.rewardProductId && offer.rewardProductId.isActive !== false
        ? offer.rewardProductId
        : null;
    const rewardProdId = rewardProduct ? String(rewardProduct._id) : null;

    const matchingItems = normalizedItems.filter((item) =>
      doesProductMatchCampaign(item.product, campaign)
    );
    const matchingSubtotal = matchingItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const matchingQty = matchingItems.reduce((sum, i) => sum + i.quantity, 0);
    const hasMatchingItems = matchingItems.length > 0;

    const specialCartItems = specialProdId
      ? normalizedItems.filter((i) => i.productId === specialProdId)
      : [];
    const hasSpecialInCart = specialCartItems.length > 0;
    const isFocusedCampaign = Boolean(campaignSlug && campaign.slug === campaignSlug);

    const campaignTouchesCart =
      normalizedItems.length > 0 &&
      (Boolean(rules.enforceCheckoutGlobally) ||
        hasMatchingItems ||
        hasSpecialInCart ||
        isFocusedCampaign);

    // 1. Checkout Guard Rules (Minimum order amount, min/max qty, category combo, auth, payment method)
    if (campaignTouchesCart) {
      if (rules.minOrderAmountToCheckout && rules.minOrderAmountToCheckout > 0) {
        if (subtotal < rules.minOrderAmountToCheckout) {
          const remaining = rules.minOrderAmountToCheckout - subtotal;
          checkoutBlockers.push({
            campaignId: String(campaign._id),
            campaignTitle: campaign.title,
            slug: campaign.slug,
            code: 'MIN_ORDER_AMOUNT',
            minRequired: rules.minOrderAmountToCheckout,
            currentAmount: subtotal,
            remainingAmount: remaining,
            message: `Minimum order of ৳${rules.minOrderAmountToCheckout.toLocaleString()} is required for "${campaign.title}" (add ৳${remaining.toLocaleString()} more to checkout).`,
          });
        }
      }

      if (rules.minQtyToCheckout && rules.minQtyToCheckout > 0) {
        if (totalQty < rules.minQtyToCheckout) {
          const remainingQty = rules.minQtyToCheckout - totalQty;
          checkoutBlockers.push({
            campaignId: String(campaign._id),
            campaignTitle: campaign.title,
            slug: campaign.slug,
            code: 'MIN_QTY',
            minRequired: rules.minQtyToCheckout,
            currentAmount: totalQty,
            remainingAmount: remainingQty,
            message: `Minimum ${rules.minQtyToCheckout} item(s) required to checkout under "${campaign.title}".`,
          });
        }
      }

      if (rules.maxQtyPerOrder && rules.maxQtyPerOrder > 0 && hasMatchingItems) {
        if (matchingQty > rules.maxQtyPerOrder) {
          checkoutBlockers.push({
            campaignId: String(campaign._id),
            campaignTitle: campaign.title,
            slug: campaign.slug,
            code: 'MAX_QTY',
            maxAllowed: rules.maxQtyPerOrder,
            currentAmount: matchingQty,
            message: `Maximum ${rules.maxQtyPerOrder} campaign unit(s) allowed per order for "${campaign.title}".`,
          });
        }
      }

      if (Array.isArray(rules.requiredCategoryIds) && rules.requiredCategoryIds.length > 0) {
        const cartCatIds = new Set();
        for (const item of normalizedItems) {
          if (item.product.category) cartCatIds.add(String(item.product.category._id || item.product.category));
          for (const cid of item.product.categories || []) {
            cartCatIds.add(String(cid._id || cid));
          }
        }
        const missingReqCat = rules.requiredCategoryIds.some(
          (reqCat) => !cartCatIds.has(String(reqCat._id || reqCat))
        );
        if (missingReqCat) {
          checkoutBlockers.push({
            campaignId: String(campaign._id),
            campaignTitle: campaign.title,
            slug: campaign.slug,
            code: 'REQUIRED_CATEGORY_MISSING',
            message: `Your bag must include an item from the required combo category for "${campaign.title}".`,
          });
        }
      }

      if (rules.requireLoggedIn && !user && (hasSpecialInCart || rules.enforceCheckoutGlobally)) {
        checkoutBlockers.push({
          campaignId: String(campaign._id),
          campaignTitle: campaign.title,
          slug: campaign.slug,
          code: 'LOGIN_REQUIRED',
          message: `Please sign in to your account to claim "${campaign.title}".`,
        });
      }

      if (
        paymentMethod &&
        rules.requiredPaymentMethod &&
        rules.requiredPaymentMethod !== 'ANY' &&
        (hasSpecialInCart || (hasMatchingItems && campaign.campaignType !== 'ORDER_BUMP'))
      ) {
        if (paymentMethod !== rules.requiredPaymentMethod) {
          const methodLabel =
            rules.requiredPaymentMethod === 'SSLCOMMERZ'
              ? 'Online Payment (SSLCommerz / bKash / Card)'
              : 'Cash on Delivery (COD)';
          checkoutBlockers.push({
            campaignId: String(campaign._id),
            campaignTitle: campaign.title,
            slug: campaign.slug,
            code: 'PAYMENT_METHOD_REQUIRED',
            requiredPaymentMethod: rules.requiredPaymentMethod,
            message: `"${campaign.title}" requires ${methodLabel} to complete checkout.`,
          });
        }
      }
    }

    // Skip discount application if user does not satisfy audience gates
    const audienceEligible =
      (!rules.requireLoggedIn || Boolean(user)) &&
      (!rules.firstOrderOnly || isFirstOrder);

    // 2. Free shipping rule
    if (
      rules.freeShippingAbove !== null &&
      rules.freeShippingAbove !== undefined &&
      normalizedItems.length > 0 &&
      (hasMatchingItems || campaign.targetScope === 'ALL_PRODUCTS' || hasSpecialInCart)
    ) {
      if (subtotal >= rules.freeShippingAbove && audienceEligible) {
        freeShippingUnlocked = true;
      }
    }

    // 3. Campaign-Type Specific Pricing & Interactive Merchandising
    let thisCampaignDiscount = 0;

    if (campaign.campaignType === 'NOMINAL_UNLOCK' && specialProduct) {
      const regularPrice = specialProduct.discountPrice ?? specialProduct.basePrice ?? 0;
      const specialPrice = Number(offer.specialPrice ?? 1);
      const specialMaxQty = Number(offer.specialMaxQty || 1);
      const minSpend = Number(rules.nominalMinQualifyingSpend || 0);
      const conditionMode = rules.nominalConditionMode || 'OTHER_ITEMS_SUBTOTAL';

      const otherItemsSubtotal = normalizedItems
        .filter((i) => i.productId !== specialProdId)
        .reduce((sum, i) => sum + i.lineTotal, 0);

      const specialTotalQty = specialCartItems.reduce((s, i) => s + i.quantity, 0);
      const estimatedPayableWithSpecial =
        otherItemsSubtotal +
        Math.min(specialTotalQty, specialMaxQty) * specialPrice +
        Math.max(0, specialTotalQty - specialMaxQty) * regularPrice;

      const qualifyingAmount =
        conditionMode === 'PAYABLE_TOTAL'
          ? hasSpecialInCart
            ? estimatedPayableWithSpecial
            : subtotal + specialPrice
          : otherItemsSubtotal;

      const paymentOk =
        !paymentMethod ||
        !rules.requiredPaymentMethod ||
        rules.requiredPaymentMethod === 'ANY' ||
        paymentMethod === rules.requiredPaymentMethod;

      const unlocked = qualifyingAmount >= minSpend && audienceEligible;
      const remainingToUnlock = Math.max(0, minSpend - qualifyingAmount);

      nominalUnlocks.push({
        campaignId: String(campaign._id),
        slug: campaign.slug,
        title: campaign.title,
        product: formatPreviewProduct(specialProduct),
        regularPrice,
        specialPrice,
        specialMaxQty,
        minSpend,
        conditionMode,
        requiredPaymentMethod: rules.requiredPaymentMethod || 'ANY',
        currentQualifyingAmount: qualifyingAmount,
        remainingToUnlock,
        unlocked,
        inCart: hasSpecialInCart,
        headline: offer.bumpHeadline || `Get ${specialProduct.title} at just ৳${specialPrice}!`,
        description:
          offer.bumpDescription ||
          `Unlock this special price when you order at least ৳${minSpend.toLocaleString()}.`,
      });

      if (hasSpecialInCart) {
        if (unlocked && paymentOk) {
          let remainingQuota = specialMaxQty;
          for (const item of specialCartItems) {
            if (remainingQuota <= 0) break;
            const discountedQty = Math.min(item.quantity, remainingQuota);
            const perUnitSave = Math.max(0, item.unitPrice - specialPrice);
            thisCampaignDiscount += perUnitSave * discountedQty;
            addItemDiscount(item.productId, perUnitSave * discountedQty);
            remainingQuota -= discountedQty;
          }
        } else if (rules.enforceNominalGate !== false && !unlocked) {
          checkoutBlockers.push({
            campaignId: String(campaign._id),
            campaignTitle: campaign.title,
            slug: campaign.slug,
            code: 'NOMINAL_CONDITION_UNMET',
            minRequired: minSpend,
            currentAmount: qualifyingAmount,
            remainingAmount: remainingToUnlock,
            message: `To buy "${specialProduct.title}" at ৳${specialPrice}, you must order at least ৳${minSpend.toLocaleString()} (${
              conditionMode === 'OTHER_ITEMS_SUBTOTAL' ? 'of other products' : 'total payable'
            }). Add ৳${remainingToUnlock.toLocaleString()} more to unlock checkout.`,
          });
        }
      } else if (minSpend > 0 && !unlocked && normalizedItems.length > 0) {
        progressNotices.push({
          campaignId: String(campaign._id),
          slug: campaign.slug,
          message: `Add ৳${remainingToUnlock.toLocaleString()} more to unlock "${specialProduct.title}" for only ৳${specialPrice}!`,
          progressPct: Math.min(100, Math.round((qualifyingAmount / minSpend) * 100)),
        });
      }
    } else if (campaign.campaignType === 'ORDER_BUMP' && specialProduct) {
      const regularPrice = specialProduct.discountPrice ?? specialProduct.basePrice ?? 0;
      const specialPrice =
        offer.specialPrice !== null && offer.specialPrice !== undefined
          ? Number(offer.specialPrice)
          : Math.round(regularPrice * 0.5);
      const specialMaxQty = Number(offer.specialMaxQty || 1);
      const minSpend = Number(rules.nominalMinQualifyingSpend || rules.minOrderAmountToCheckout || 0);

      const otherItemsSubtotal = normalizedItems
        .filter((i) => i.productId !== specialProdId)
        .reduce((sum, i) => sum + i.lineTotal, 0);

      const unlocked = normalizedItems.length > 0 && otherItemsSubtotal >= minSpend && audienceEligible;
      const remainingToUnlock = Math.max(0, minSpend - otherItemsSubtotal);
      const savingsPercent =
        regularPrice > 0 ? Math.max(0, Math.round(((regularPrice - specialPrice) / regularPrice) * 100)) : 0;

      orderBumps.push({
        campaignId: String(campaign._id),
        slug: campaign.slug,
        title: campaign.title,
        product: formatPreviewProduct(specialProduct),
        regularPrice,
        specialPrice,
        specialMaxQty,
        minSpend,
        currentQualifyingAmount: otherItemsSubtotal,
        remainingToUnlock,
        unlocked,
        inCart: hasSpecialInCart,
        savingsPercent,
        showInCart: offer.showBumpInCart !== false,
        showInCheckout: offer.showBumpInCheckout !== false,
        headline: offer.bumpHeadline || `One-Time Add-on: ${specialProduct.title}`,
        description:
          offer.bumpDescription || `Add to your order for ৳${specialPrice.toLocaleString()} (Save ${savingsPercent}%)`,
      });

      if (hasSpecialInCart) {
        if (unlocked) {
          let remainingQuota = specialMaxQty;
          for (const item of specialCartItems) {
            if (remainingQuota <= 0) break;
            const discountedQty = Math.min(item.quantity, remainingQuota);
            const perUnitSave = Math.max(0, item.unitPrice - specialPrice);
            thisCampaignDiscount += perUnitSave * discountedQty;
            addItemDiscount(item.productId, perUnitSave * discountedQty);
            remainingQuota -= discountedQty;
          }
        } else if (minSpend > 0 && rules.enforceNominalGate) {
          checkoutBlockers.push({
            campaignId: String(campaign._id),
            campaignTitle: campaign.title,
            slug: campaign.slug,
            code: 'BUMP_CONDITION_UNMET',
            minRequired: minSpend,
            currentAmount: otherItemsSubtotal,
            remainingAmount: remainingToUnlock,
            message: `Add ৳${remainingToUnlock.toLocaleString()} more in regular items to keep "${specialProduct.title}" at ৳${specialPrice}.`,
          });
        }
      }
    } else if (campaign.campaignType === 'BOGO' && audienceEligible) {
      const buyQty = Math.max(1, Number(offer.buyQty || 1));
      const getQty = Math.max(1, Number(offer.getQty || 1));
      const getDiscountPercent = Math.min(100, Math.max(1, Number(offer.getDiscountPercent || 100)));

      if (rewardProduct) {
        // Buy X qualifying items -> get Y of rewardProduct at getDiscountPercent% off
        const qualifyingItems = matchingItems.filter((i) => i.productId !== rewardProdId);
        const qualifyingQty = qualifyingItems.reduce((s, i) => s + i.quantity, 0);
        const earnedRewardUnits = Math.floor(qualifyingQty / buyQty) * getQty;
        const rewardInCartItems = normalizedItems.filter((i) => i.productId === rewardProdId);

        if (qualifyingQty > 0) {
          bogoNotices.push({
            campaignId: String(campaign._id),
            slug: campaign.slug,
            title: campaign.title,
            buyQty,
            getQty,
            getDiscountPercent,
            qualifyingQty,
            earnedRewardUnits,
            rewardProduct: formatPreviewProduct(rewardProduct),
            rewardInCart: rewardInCartItems.length > 0,
          });
        }

        if (earnedRewardUnits > 0 && rewardInCartItems.length > 0) {
          let remainingReward = earnedRewardUnits;
          for (const rItem of rewardInCartItems) {
            if (remainingReward <= 0) break;
            const units = Math.min(rItem.quantity, remainingReward);
            const disc = Math.round((rItem.unitPrice * getDiscountPercent) / 100) * units;
            thisCampaignDiscount += disc;
            addItemDiscount(rItem.productId, disc);
            remainingReward -= units;
          }
        }
      } else if (hasMatchingItems) {
        // Same-pool BOGO (Buy X Get Y on cheapest matching items)
        const unitPrices = [];
        for (const item of matchingItems) {
          for (let q = 0; q < item.quantity; q += 1) {
            unitPrices.push({ productId: item.productId, unitPrice: item.unitPrice });
          }
        }
        const groupSize = buyQty + getQty;
        const freeUnits = Math.floor(unitPrices.length / groupSize) * getQty;
        if (freeUnits > 0) {
          unitPrices.sort((a, b) => a.unitPrice - b.unitPrice);
          for (let idx = 0; idx < freeUnits; idx += 1) {
            const disc = Math.round((unitPrices[idx].unitPrice * getDiscountPercent) / 100);
            thisCampaignDiscount += disc;
            addItemDiscount(unitPrices[idx].productId, disc);
          }
        }
      }
    } else if (campaign.campaignType === 'BUNDLE' && audienceEligible) {
      const bundleIds = (campaign.productIds || []).map((p) => String(p._id || p));
      if (bundleIds.length >= 2 && offer.bundlePrice !== null && offer.bundlePrice !== undefined) {
        const qtyMap = new Map();
        const priceMap = new Map();
        for (const item of normalizedItems) {
          qtyMap.set(item.productId, (qtyMap.get(item.productId) || 0) + item.quantity);
          if (!priceMap.has(item.productId)) priceMap.set(item.productId, item.unitPrice);
        }
        const bundleCount = Math.min(...bundleIds.map((id) => qtyMap.get(id) || 0));
        if (bundleCount > 0) {
          const regularSum = bundleIds.reduce((sum, id) => sum + (priceMap.get(id) || 0), 0);
          const perBundleSave = Math.max(0, regularSum - Number(offer.bundlePrice));
          thisCampaignDiscount = perBundleSave * bundleCount;
        }
      }
    } else if (
      ['DISCOUNT', 'FLASH_SALE'].includes(campaign.campaignType) &&
      hasMatchingItems &&
      audienceEligible
    ) {
      const tiers = Array.isArray(offer.tiers) ? [...offer.tiers] : [];
      if (tiers.length > 0) {
        tiers.sort((a, b) => Number(b.minSpend) - Number(a.minSpend));
        const matchedTier = tiers.find((t) => matchingSubtotal >= Number(t.minSpend));
        if (matchedTier) {
          if (matchedTier.discountType === 'PERCENTAGE') {
            thisCampaignDiscount = Math.round(
              (matchingSubtotal * Number(matchedTier.discountValue)) / 100
            );
          } else {
            thisCampaignDiscount = Number(matchedTier.discountValue);
          }
        }
      } else if (offer.discountType === 'PERCENTAGE' && offer.discountValue > 0) {
        thisCampaignDiscount = Math.round((matchingSubtotal * Number(offer.discountValue)) / 100);
        if (offer.maxDiscount !== null && offer.maxDiscount !== undefined) {
          thisCampaignDiscount = Math.min(thisCampaignDiscount, Number(offer.maxDiscount));
        }
      } else if (offer.discountType === 'FIXED' && offer.discountValue > 0) {
        thisCampaignDiscount = Number(offer.discountValue);
      }
      thisCampaignDiscount = Math.min(thisCampaignDiscount, matchingSubtotal);
    }

    if (thisCampaignDiscount > 0) {
      thisCampaignDiscount = Math.min(thisCampaignDiscount, subtotal - campaignDiscountAmount);
      if (thisCampaignDiscount > 0) {
        campaignDiscountAmount += thisCampaignDiscount;
        if (rules.stackableWithCoupon === false) {
          allowCouponStacking = false;
        }
        appliedCampaigns.push({
          campaignId: String(campaign._id),
          slug: campaign.slug,
          title: campaign.title,
          campaignType: campaign.campaignType,
          discountAmount: thisCampaignDiscount,
        });
      }
    }
  }

  const itemCampaignDiscounts = Object.fromEntries(itemDiscountMap.entries());

  return {
    appliedCampaigns,
    campaignDiscountAmount,
    freeShippingUnlocked,
    allowCouponStacking,
    checkoutBlockers,
    orderBumps,
    nominalUnlocks,
    bogoNotices,
    progressNotices,
    itemCampaignDiscounts,
  };
};
