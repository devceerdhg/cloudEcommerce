import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { cartApi } from '../api/cart.api';
import { couponApi } from '../api/coupon.api';
import { trackEvent } from '../utils/tracker';

const recalculateGuest = (items, appliedCoupon = null) => {
  const normalized = items.map((item) => ({
    ...item,
    lineTotal: item.unitPrice * item.quantity,
  }));
  const itemCount = normalized.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = normalized.reduce((sum, i) => sum + i.lineTotal, 0);

  let discountAmount = 0;
  let validCoupon = appliedCoupon;

  if (appliedCoupon && subtotal > 0) {
    if (appliedCoupon.discountType === 'PERCENTAGE') {
      discountAmount = Math.round((subtotal * appliedCoupon.discountValue) / 100);
      if (appliedCoupon.maxDiscount !== null && appliedCoupon.maxDiscount !== undefined) {
        discountAmount = Math.min(discountAmount, Number(appliedCoupon.maxDiscount));
      }
    } else if (appliedCoupon.discountType === 'FIXED') {
      discountAmount = Number(appliedCoupon.discountValue || 0);
    } else if (appliedCoupon.discountType === 'FREE_SHIPPING') {
      discountAmount = 0;
    } else if (appliedCoupon.discountType === 'BUY_X_GET_Y') {
      discountAmount = Number(appliedCoupon.discountAmount || 0);
    }
    discountAmount = Math.min(discountAmount, subtotal);
    validCoupon = {
      ...appliedCoupon,
      discountAmount,
      freeShippingUnlocked: Boolean(
        appliedCoupon.freeShippingUnlocked || appliedCoupon.discountType === 'FREE_SHIPPING'
      ),
    };
  } else {
    validCoupon = null;
  }

  return {
    items: normalized,
    itemCount,
    subtotal,
    discountAmount,
    total: Math.max(0, subtotal - discountAmount),
    appliedCoupon: validCoupon,
  };
};

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      itemCount: 0,
      subtotal: 0,
      discountAmount: 0,
      couponDiscountAmount: 0,
      campaignDiscountAmount: 0,
      total: 0,
      appliedCoupon: null,
      hasGuestItems: false,
      isDrawerOpen: false,
      isSyncing: false,
      flyingItems: [],
      cartBumpKey: 0,

      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),

      triggerFly: ({ image, sourceRect }) => {
        if (!sourceRect) return;
        const targets = Array.from(document.querySelectorAll('[data-cart-target="true"]'));
        const visibleTarget = targets.find((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        if (!visibleTarget) return;

        const targetRect = visibleTarget.getBoundingClientRect();
        const id = `fly-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        set((state) => ({
          flyingItems: [
            ...state.flyingItems,
            {
              id,
              image,
              startX: sourceRect.left + sourceRect.width / 2,
              startY: sourceRect.top + sourceRect.height / 2,
              endX: targetRect.left + targetRect.width / 2,
              endY: targetRect.top + targetRect.height / 2,
            },
          ],
        }));

        setTimeout(() => {
          set((state) => ({
            flyingItems: state.flyingItems.filter((f) => f.id !== id),
            cartBumpKey: state.cartBumpKey + 1,
          }));
        }, 680);
      },

      applyServerCart: (serverCart) =>
        set({
          items: serverCart.items || [],
          itemCount: serverCart.itemCount || 0,
          subtotal: serverCart.subtotal || 0,
          discountAmount: serverCart.discountAmount || 0,
          couponDiscountAmount:
            serverCart.couponDiscountAmount ?? serverCart.appliedCoupon?.discountAmount ?? 0,
          campaignDiscountAmount: serverCart.campaignDiscountAmount ?? 0,
          total: serverCart.total || 0,
          appliedCoupon: serverCart.appliedCoupon || null,
          hasGuestItems: false,
        }),

      syncOnLogin: async () => {
        const guestItems = get().items;
        const shouldMerge = get().hasGuestItems && guestItems.length > 0;
        set({ isSyncing: true });
        try {
          let data;
          if (shouldMerge) {
            data = await cartApi.mergeCart(
              guestItems.map((i) => ({
                productId: i.productId,
                variantId: i.variantId || null,
                quantity: i.quantity,
              }))
            );
          } else {
            data = await cartApi.getCart();
          }
          get().applyServerCart(data);
        } finally {
          set({ isSyncing: false });
        }
      },

      addItem: async ({ product, variant, quantity = 1 }, isAuthenticated) => {
        const snapshot = {
          items: get().items,
          itemCount: get().itemCount,
          subtotal: get().subtotal,
          discountAmount: get().discountAmount,
          total: get().total,
          appliedCoupon: get().appliedCoupon,
          hasGuestItems: get().hasGuestItems,
        };

        const variantId = variant?._id || null;
        const unitPrice = variant?.priceOverride ?? product.discountPrice ?? product.basePrice;
        const stock = variant ? variant.stock : product.totalStock;
        const primaryImage =
          product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url || '';
        const variantLabel = variant ? [variant.color, variant.size].filter(Boolean).join(' · ') : '';

        const items = [...get().items];
        const existingIdx = items.findIndex(
          (i) => i.productId === product._id && (i.variantId || null) === variantId
        );

        if (existingIdx > -1) {
          const nextQty = Math.min(stock, items[existingIdx].quantity + quantity);
          items[existingIdx] = { ...items[existingIdx], quantity: nextQty };
        } else {
          items.push({
            _id: `${product._id}-${variantId || 'default'}`,
            productId: product._id,
            slug: product.slug,
            title: product.title,
            brand: product.brand,
            image: primaryImage,
            variantId,
            variantLabel,
            unitPrice,
            stock,
            quantity: Math.min(stock, quantity),
          });
        }

        set({
          ...recalculateGuest(items, get().appliedCoupon),
          hasGuestItems: !isAuthenticated,
        });

        trackEvent('AddToCart', {
          value: unitPrice * quantity,
          items: [
            {
              id: product._id,
              sku: variant?.sku || product.sku || product._id,
              name: product.title,
              brand: product.brand || '',
              category: product.category?.name || '',
              variant: variantLabel,
              price: unitPrice,
              quantity,
            },
          ],
        });

        if (isAuthenticated) {
          try {
            const data = await cartApi.addItem({
              productId: product._id,
              variantId: variant?._id || null,
              quantity,
            });
            get().applyServerCart(data);
          } catch (err) {
            set(snapshot);
            throw err;
          }
        }
      },

      updateQuantity: async (itemId, quantity, isAuthenticated) => {
        const snapshot = {
          items: get().items,
          itemCount: get().itemCount,
          subtotal: get().subtotal,
          discountAmount: get().discountAmount,
          total: get().total,
          appliedCoupon: get().appliedCoupon,
        };

        const nextItems =
          quantity <= 0
            ? get().items.filter((i) => i._id !== itemId)
            : get().items.map((i) =>
                i._id === itemId ? { ...i, quantity: Math.min(i.stock, quantity) } : i
              );
        set(recalculateGuest(nextItems, get().appliedCoupon));

        if (isAuthenticated) {
          try {
            const data = await cartApi.updateItem(itemId, quantity);
            get().applyServerCart(data);
          } catch (err) {
            set(snapshot);
            throw err;
          }
        }
      },

      removeItem: async (itemId, isAuthenticated) => {
        const snapshot = {
          items: get().items,
          itemCount: get().itemCount,
          subtotal: get().subtotal,
          discountAmount: get().discountAmount,
          total: get().total,
          appliedCoupon: get().appliedCoupon,
        };

        const nextItems = get().items.filter((i) => i._id !== itemId);
        set(recalculateGuest(nextItems, get().appliedCoupon));

        if (isAuthenticated) {
          try {
            const data = await cartApi.removeItem(itemId);
            get().applyServerCart(data);
          } catch (err) {
            set(snapshot);
            throw err;
          }
        }
      },

      clearCart: async (isAuthenticated) => {
        if (isAuthenticated) {
          const data = await cartApi.clearCart();
          get().applyServerCart(data);
          return;
        }
        set(recalculateGuest([], null));
      },

      applyCoupon: async (code, isAuthenticated, context = {}) => {
        if (isAuthenticated) {
          const data = await cartApi.applyCoupon(code);
          get().applyServerCart(data);
          return data;
        }

        const subtotal = get().subtotal;
        const items = get().items.map((i) => ({
          productId: i.productId || i._id,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          lineTotal: i.lineTotal,
        }));
        const couponResult = await couponApi.validateCoupon(code, subtotal, {
          items,
          stage: 'CART',
          ...context,
        });
        set(recalculateGuest(get().items, couponResult));
        return couponResult;
      },

      removeCoupon: async (isAuthenticated) => {
        if (isAuthenticated) {
          const data = await cartApi.removeCoupon();
          get().applyServerCart(data);
          return;
        }
        set(recalculateGuest(get().items, null));
      },

      resetLocalCart: () => set({ ...recalculateGuest([], null), hasGuestItems: false }),
    }),
    {
      name: 'maison-rose-cart',
      partialize: (state) => ({
        items: state.items,
        itemCount: state.itemCount,
        subtotal: state.subtotal,
        discountAmount: state.discountAmount,
        total: state.total,
        appliedCoupon: state.appliedCoupon,
        hasGuestItems: state.hasGuestItems,
      }),
    }
  )
);
