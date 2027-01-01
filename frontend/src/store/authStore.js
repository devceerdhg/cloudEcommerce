import { create } from 'zustand';
import { authApi } from '../api/auth.api';

const SESSION_HINT_KEY = 'maison_has_session';
const SSO_HINT_COOKIE = 'maison_sso_hint=';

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

const clearSsoHintCookie = () => {
  try {
    if (typeof document !== 'undefined' && document.cookie.includes(SSO_HINT_COOKIE)) {
      document.cookie = 'maison_sso_hint=; Max-Age=0; path=/';
    }
  } catch {
    // ignore cookie errors
  }
};

const shouldForceSessionCheck = () => {
  if (typeof window === 'undefined') return false;
  if (window.location.pathname.startsWith('/admin')) return true;
  if (typeof document !== 'undefined' && document.cookie.includes(SSO_HINT_COOKIE)) return true;
  return false;
};

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: shouldForceSessionCheck() || readSessionHint() !== '0',
  impersonation: { active: false },

  setUser: (user, impersonation = null) => {
    writeSessionHint(user ? '1' : '0');
    clearSsoHintCookie();
    set({
      user,
      isAuthenticated: Boolean(user),
      isInitializing: false,
      ...(impersonation !== null ? { impersonation } : {}),
    });
  },

  fetchCurrentUser: async () => {
    // Avoid firing 2 sequential 401 requests (/auth/me -> /auth/refresh-token) on repeat guest visits,
    // while always verifying HTTP-only session cookies on /admin or after Cloud E Hub SSO handoff.
    if (readSessionHint() === '0' && !shouldForceSessionCheck()) {
      set({ user: null, isAuthenticated: false, isInitializing: false, impersonation: { active: false } });
      return;
    }
    try {
      const data = await authApi.getMe();
      writeSessionHint('1');
      clearSsoHintCookie();
      set({
        user: data.user,
        isAuthenticated: true,
        isInitializing: false,
        impersonation: data.impersonation || { active: false },
      });
    } catch {
      writeSessionHint('0');
      clearSsoHintCookie();
      set({
        user: null,
        isAuthenticated: false,
        isInitializing: false,
        impersonation: { active: false },
      });
    }
  },

  stopImpersonation: async () => {
    const data = await authApi.stopImpersonation();
    writeSessionHint('1');
    set({
      user: data.user,
      isAuthenticated: true,
      isInitializing: false,
      impersonation: { active: false },
    });
    return data.user;
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      writeSessionHint('0');
      set({
        user: null,
        isAuthenticated: false,
        impersonation: { active: false },
      });
    }
  },
}));
