/**
 * Reads the non-sensitive `enabledModules` list injected into `window.__INITIAL_STORE_CONFIG__`
 * so storefront widgets hide cleanly when their module is disabled in Cloud E Hub.
 */
export function isStorefrontModuleEnabled(moduleKey) {
  if (typeof window === 'undefined') return true;
  const list = window.__INITIAL_STORE_CONFIG__?.enabledModules;
  if (!Array.isArray(list)) return true;
  return list.includes(moduleKey);
}
