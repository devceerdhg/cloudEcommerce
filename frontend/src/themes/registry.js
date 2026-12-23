// Auto-discovers every self-contained theme package inside frontend/src/themes/<themeId>/
// Installing a new theme folder or uninstalling an existing one automatically updates this registry on build.

const modules = import.meta.glob('./*/index.js', { eager: true });

const themeMap = new Map();

for (const [path, mod] of Object.entries(modules)) {
  const pkg = mod?.default || mod;
  if (!pkg?.manifest?.id) continue;
  const id = String(pkg.manifest.id).trim();
  themeMap.set(id, {
    ...pkg,
    id,
    __path: path,
  });
}

const DEFAULT_ORDER = ['default', 'marketplace', 'citrus'];

export function getInstalledThemes() {
  return [...themeMap.values()].sort((a, b) => {
    const ai = DEFAULT_ORDER.indexOf(a.id);
    const bi = DEFAULT_ORDER.indexOf(b.id);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return String(a.manifest?.name || a.id).localeCompare(String(b.manifest?.name || b.id));
  });
}

export function getInstalledThemeIds() {
  return getInstalledThemes().map((t) => t.id);
}

export function isThemeInstalled(id) {
  return Boolean(id && themeMap.has(String(id)));
}

export function getThemePackage(id) {
  if (id && themeMap.has(String(id))) {
    return themeMap.get(String(id));
  }
  if (themeMap.has('default')) return themeMap.get('default');
  return getInstalledThemes()[0] || null;
}

export function getThemeManifests() {
  return getInstalledThemes().map((t) => ({
    ...t.manifest,
    hasCustomizer: typeof t.Customizer === 'function',
  }));
}
