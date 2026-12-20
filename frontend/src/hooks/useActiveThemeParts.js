import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/axios';

export const ACTIVE_THEME_PARTS_KEY = ['cms', 'public', 'active-theme-parts'];

export function matchesDisplayCondition(template, pathname = '/') {
  const includes = template?.displayConditions?.include || ['ENTIRE_SITE'];
  if (!Array.isArray(includes) || includes.length === 0 || includes.includes('ENTIRE_SITE')) {
    return true;
  }
  const p = String(pathname || '/');
  return includes.some((rule) => {
    if (rule === 'HOME') return p === '/';
    if (rule === 'ALL_PRODUCTS') return p.startsWith('/product/');
    if (rule === 'SHOP') return p.startsWith('/shop') || p.startsWith('/category/');
    if (rule === 'CART') return p.startsWith('/cart');
    if (rule === 'CHECKOUT') return p.startsWith('/checkout');
    return true;
  });
}

export function getVariantFromTemplate(tpl) {
  return tpl?.builderData?.pageSettings?.designMeta?.variant || '';
}

export function useActiveThemeParts() {
  const query = useQuery({
    queryKey: ACTIVE_THEME_PARTS_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get('/cms/public/active-theme-parts');
      return data?.data || { slots: {}, popups: [] };
    },
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });

  const slots = query.data?.slots || {};
  const popups = Array.isArray(query.data?.popups) ? query.data.popups : [];

  return {
    slots,
    popups,
    isLoading: query.isLoading,
    getSlotVariant: (type, pathname = '/') => {
      const tpl = slots[type];
      if (!tpl) return null;
      if (!matchesDisplayCondition(tpl, pathname)) return null;
      return getVariantFromTemplate(tpl) || null;
    },
  };
}
