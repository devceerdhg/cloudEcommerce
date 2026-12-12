import { create } from 'zustand';
import { authApi } from '../api/auth.api';

const SESSION_HINT_KEY = 'maison_has_session';

const readSessionHint = () => {
  try {
    return localStorage.getItem(SESSION_HINT_KEY);
  } catch {
    return null;
  }
};

const writeSessionHint = (val) => {
  try {
    localStorage.setItem(SESSION_HINT_KEY, val);
  } catch {
    // ignore storage errors
  }
};

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: readSessionHint() !== '0',

  setUser: (user) => {
    writeSessionHint(user ? '1' : '0');
    set({
      user,
      isAuthenticated: Boolean(user),
      isInitializing: false,
    });
  },

  fetchCurrentUser: async () => {
    // Avoid firing 2 sequential 401 requests (/auth/me -> /auth/refresh-token) on repeat guest visits.
    if (readSessionHint() === '0') {
      set({ user: null, isAuthenticated: false, isInitializing: false });
      return;
    }
    try {
      const data = await authApi.getMe();
      writeSessionHint('1');
      set({
        user: data.user,
        isAuthenticated: true,
        isInitializing: false,
      });
    } catch {
      writeSessionHint('0');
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
      writeSessionHint('0');
      set({
        user: null,
        isAuthenticated: false,
      });
    }
  },
}));
