import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { wishlistApi } from '../api/wishlist.api';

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
        if (isAuthenticated) {
          const data = await wishlistApi.toggleWishlist(product._id);
          set({ items: data.products || [] });
          return data.inWishlist;
        }

        const exists = get().items.some((p) => p._id === product._id);
        const next = exists
          ? get().items.filter((p) => p._id !== product._id)
          : [product, ...get().items];
        set({ items: next });
        return !exists;
      },

      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: 'maison-rose-wishlist',
      partialize: (state) => ({ items: state.items }),
    }
  )
);
