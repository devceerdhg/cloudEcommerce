import { create } from 'zustand';
import { authApi } from '../api/auth.api';

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: true,

  setUser: (user) =>
    set({
      user,
      isAuthenticated: Boolean(user),
      isInitializing: false,
    }),

  fetchCurrentUser: async () => {
    try {
      const data = await authApi.getMe();
      set({
        user: data.user,
        isAuthenticated: true,
        isInitializing: false,
      });
    } catch {
      set({
        user: null,
        isAuthenticated: false,
        isInitializing: false,
      });
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      set({
        user: null,
        isAuthenticated: false,
      });
    }
  },
}));
