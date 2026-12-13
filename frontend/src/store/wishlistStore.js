import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { wishlistApi } from '../api/wishlist.api';
import { trackEvent } from '../utils/tracker';

export const useWishlistStore = create(
  persist(
    (set, get) => ({
      items: [],

      fetchWishlist: async () => {
        try {
          const products = await wishlistApi.getWishlist();
          set({ items: products || [] });
        } catch {
          // ignore if unauthenticated
        }
      },

      isWishlisted: (productId) => get().items.some((p) => p._id === productId),

      toggleItem: async (product, isAuthenticated) => {
        const snapshot = get().items;
        const exists = snapshot.some((p) => p._id === product._id);
        const optimistic = exists
          ? snapshot.filter((p) => p._id !== product._id)
          : [product, ...snapshot];
        set({ items: optimistic });

        if (!exists && product) {
          const price = product.discountPrice ?? product.basePrice ?? 0;
          trackEvent('AddToWishlist', {
            value: price,
            items: [
              {
                id: product._id,
                sku: product.sku || product._id,
                name: product.title,
                brand: product.brand || '',
                price,
                quantity: 1,
              },
            ],
          });
        }

        if (!isAuthenticated) {
          return !exists;
        }

        try {
          const data = await wishlistApi.toggleWishlist(product._id);
          set({ items: data.products || [] });
          return data.inWishlist;
        } catch (err) {
          set({ items: snapshot });
          throw err;
        }
      },

      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: 'maison-rose-wishlist',
      partialize: (state) => ({ items: state.items }),
    }
  )
);
