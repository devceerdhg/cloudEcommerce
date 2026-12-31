import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  Package,
  RefreshCw,
  Search,
  Sliders,
  Award,
  Store,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { themeApi } from '../../../api/theme.api';
import { useAdminMockStore } from '../../../store/adminMockStore';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { getInstalledThemes } from '../../../themes/registry';

export function ThemeManagerPanel() {
  const { confirm } = useConfirm();
  const navigate = useNavigate();
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const setActiveSiteTheme = useAdminMockStore((s) => s.setActiveSiteTheme);

  const localPackages = useMemo(() => getInstalledThemes(), []);
  const localIds = useMemo(() => new Set(localPackages.map((p) => p.id)), [localPackages]);

  const activeTheme = siteThemeConfig?.activeTheme || 'default';

  const [subTab, setSubTab] = useState('installed');

  // Backend synced state
  const [serverInstalled, setServerInstalled] = useState(null);
  const [marketplace, setMarketplace] = useState({
    source: 'local',
    portalUrl: '',
    portalSource: 'local',
    fallbackError: null,
    themes: [],
  });
  const [loadingInstalled, setLoadingInstalled] = useState(false);
  const [loadingMarketplace, setLoadingMarketplace] = useState(false);
  const [busyThemeId, setBusyThemeId] = useState(null);
  const [busyAction, setBusyAction] = useState('');
  const [needsReload, setNeedsReload] = useState(false);

  // Portal settings
  const [portalOpen, setPortalOpen] = useState(false);
  const [portalDraft, setPortalDraft] = useState('');
  const [savingPortal, setSavingPortal] = useState(false);

  // Marketplace filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const fetchInstalled = async () => {
    setLoadingInstalled(true);
    try {
      const data = await themeApi.getInstalled();
      setServerInstalled(data);
      const serverIds = new Set((data?.themes || []).map((t) => t.id));
      const mismatch =
        serverIds.size !== localIds.size || [...serverIds].some((id) => !localIds.has(id));
      if (mismatch) setNeedsReload(true);
    } catch {
      // Keep working smoothly with bundled registry if offline
    } finally {
      setLoadingInstalled(false);
    }
  };

  const fetchMarketplace = async () => {
    setLoadingMarketplace(true);
    try {
      const data = await themeApi.getMarketplace();
      setMarketplace(data);
      setPortalDraft(data?.portalUrl || '');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load theme marketplace');
    } finally {
      setLoadingMarketplace(false);
    }
  };

  useEffect(() => {
    fetchInstalled();
    fetchMarketplace();
  }, []);

  // Merge local packages with server installed metadata
  const installedList = useMemo(() => {
    const serverList = serverInstalled?.themes || [];
    if (serverList.length === 0) {
      return localPackages.map((p) => ({
        ...p.manifest,
        id: p.id,
        hasCustomizer: typeof p.Customizer === 'function',
        inBundle: true,
        active: p.id === activeTheme,
      }));
    }
    return serverList.map((t) => ({
      ...t,
      inBundle: localIds.has(t.id),
      active: t.id === activeTheme,
    }));
  }, [serverInstalled, localPackages, localIds, activeTheme]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    (marketplace.themes || []).forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return [...set];
  }, [marketplace.themes]);

  const filteredMarketplace = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (marketplace.themes || []).filter((t) => {
      if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.tagline || '').toLowerCase().includes(q) ||
        String(t.category || '').toLowerCase().includes(q)
      );
    });
  }, [marketplace.themes, searchQuery, selectedCategory]);

  const handleActivate = async (theme) => {
    setBusyThemeId(theme.id);
    setBusyAction('activate');
    try {
      await themeApi.activate(theme.id);
      setActiveSiteTheme(theme.id);
      toast.success(`"${theme.name}" is now active!`);
      await Promise.all([fetchInstalled(), fetchMarketplace()]);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not activate theme');
    } finally {
      setBusyThemeId(null);
      setBusyAction('');
    }
  };

  const handleInstall = async (theme) => {
    const ok = await confirm({
      title: `Install "${theme.name}"?`,
      message:
        'This will copy the theme package into your storefront, include its customizer, and run a quick frontend rebuild (~3–15 seconds).',
      confirmLabel: 'Install Theme',
      danger: false,
    });
    if (!ok) return;

    setBusyThemeId(theme.id);
    setBusyAction('install');
    const toastId = toast.loading(`Installing ${theme.name} & rebuilding storefront...`);
    try {
      await themeApi.install(theme.id);
      toast.success(`"${theme.name}" installed! Reloading to load its customizer...`, {
        id: toastId,
        duration: 2500,
      });
      setNeedsReload(true);
      await Promise.all([fetchInstalled(), fetchMarketplace()]);
      setTimeout(() => window.location.reload(), 1100);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Theme installation failed', { id: toastId });
    } finally {
      setBusyThemeId(null);
      setBusyAction('');
    }
  };

  const handleUninstall = async (theme) => {
    if (theme.id === activeTheme) {
      toast.error('Activate another theme before uninstalling this one.');
      return;
    }
    const ok = await confirm({
      title: `Uninstall "${theme.name}"?`,
      message:
        'This will permanently remove this theme package and its customizer from the storefront code, clean up its saved theme options, and rebuild the frontend.',
      confirmLabel: 'Uninstall Theme',
      danger: true,
    });
    if (!ok) return;

    setBusyThemeId(theme.id);
    setBusyAction('uninstall');
    const toastId = toast.loading(`Removing ${theme.name} & rebuilding storefront...`);
    try {
      await themeApi.uninstall(theme.id);
      toast.success(`"${theme.name}" uninstalled cleanly! Reloading...`, {
        id: toastId,
        duration: 2500,
      });
      setNeedsReload(true);
      await Promise.all([fetchInstalled(), fetchMarketplace()]);
      setTimeout(() => window.location.reload(), 1100);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not uninstall theme', { id: toastId });
    } finally {
      setBusyThemeId(null);
      setBusyAction('');
    }
  };

  const handleSavePortal = async (e) => {
    e.preventDefault();
    setSavingPortal(true);
    try {
      await themeApi.updatePortalConfig(portalDraft.trim());
      toast.success(
        portalDraft.trim() ? 'Remote Theme Portal connected' : 'Switched back to local catalog'
      );
      await fetchMarketplace();
      setPortalOpen(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Invalid portal URL');
    } finally {
      setSavingPortal(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2">
        <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('installed')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:gap-2 sm:px-4 ${
              subTab === 'installed'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Package className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Installed Themes</span>
            <span
              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] ${
                subTab === 'installed' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {installedList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('marketplace')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:gap-2 sm:px-4 ${
              subTab === 'marketplace'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Store className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Theme Marketplace</span>
            {marketplace.themes?.length > 0 && (
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] ${
                  subTab === 'marketplace' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {marketplace.themes.length}
              </span>
            )}
          </button>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
        >
          <span>View Storefront</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Reload banner when bundle differs from server */}
      {needsReload && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-medium">
            <Award className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Installed themes changed on the server. Reload the page to activate the updated theme bundle and customizers.
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload Now
          </button>
        </div>
      )}

      {/* TAB 1: INSTALLED THEMES + DYNAMIC CUSTOMIZER */}
      {subTab === 'installed' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {installedList.map((theme) => {
              const isActive = theme.active;
              const isBusy = busyThemeId === theme.id;
              const anyBusy = Boolean(busyThemeId);
              const swatches = Array.isArray(theme.previewColors) ? theme.previewColors : [];

              return (
                <div
                  key={theme.id}
                  className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-white transition ${
                    isActive
                      ? 'border-slate-900 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Visual Swatch Strip */}
                  <div className="flex h-20 w-full">
                    {swatches.length > 0 ? (
                      swatches.map((hex, i) => (
                        <div
                          key={`${theme.id}-sw-${i}`}
                          className="flex-1"
                          style={{ backgroundColor: hex }}
                        />
                      ))
                    ) : (
                      <div className="flex-1 bg-slate-100" />
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          <Check className="h-3 w-3" /> Active
                        </span>
                      )}
                      {theme.builtIn && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Default
                        </span>
                      )}
                      <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        v{theme.version || '1.0.0'}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-bold text-slate-900">{theme.name}</h3>
                    <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-slate-500">
                      {theme.tagline || theme.description}
                    </p>

                    {Array.isArray(theme.features) && theme.features.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {theme.features.slice(0, 3).map((feat) => (
                          <span
                            key={feat}
                            className="rounded-md border border-slate-100 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                          >
                            {feat}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto grid grid-cols-2 items-center gap-2 pt-4 sm:flex sm:flex-wrap">
                      {!isActive && (
                        <button
                          type="button"
                          disabled={anyBusy}
                          onClick={() => handleActivate(theme)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                        >
                          {isBusy && busyAction === 'activate' ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Activate
                        </button>
                      )}

                      {theme.inBundle && theme.hasCustomizer && (
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/themes/customize/${theme.id}`)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <Sliders className="h-3.5 w-3.5" />
                          Customize
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={anyBusy || isActive || installedList.length <= 1}
                        title={
                          isActive
                            ? 'Switch to another theme before uninstalling'
                            : 'Remove theme package & rebuild'
                        }
                        onClick={() => handleUninstall(theme)}
                        className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-2 text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white"
                      >
                        {isBusy && busyAction === 'uninstall' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {loadingInstalled && installedList.length === 0 && (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading installed themes...
            </div>
          )}

        </div>
      )}

      {/* TAB 2: THEME MARKETPLACE */}
      {subTab === 'marketplace' && (
        <div className="space-y-4">
          {/* Portal source bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Globe className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900">Marketplace Catalog Source</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        marketplace.source === 'remote'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {marketplace.source === 'remote' ? 'Remote Portal' : 'Local Catalog'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {marketplace.portalUrl
                      ? `Connected to ${marketplace.portalUrl}`
                      : 'Using built-in local catalog. Connect your remote Theme Portal URL anytime.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchMarketplace()}
                  disabled={loadingMarketplace}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingMarketplace ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setPortalOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Portal URL
                </button>
              </div>
            </div>

            {marketplace.fallbackError && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                {marketplace.fallbackError}
              </div>
            )}

            {portalOpen && (
              <form
                onSubmit={handleSavePortal}
                className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row"
              >
                <input
                  type="url"
                  value={portalDraft}
                  onChange={(e) => setPortalDraft(e.target.value)}
                  placeholder="https://themes.yourdomain.com (leave empty for local catalog)"
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={savingPortal}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {savingPortal ? 'Saving...' : 'Save URL'}
                  </button>
                  {marketplace.portalUrl && (
                    <button
                      type="button"
                      onClick={() => setPortalDraft('')}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Search & Category Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search marketplace themes..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Catalog Cards */}
          {loadingMarketplace && (marketplace.themes || []).length === 0 ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading theme marketplace...
            </div>
          ) : filteredMarketplace.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-500">
              No marketplace themes match your filter.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMarketplace.map((theme) => {
                const isBusy = busyThemeId === theme.id;
                const anyBusy = Boolean(busyThemeId);
                const swatches = Array.isArray(theme.previewColors) ? theme.previewColors : [];

                return (
                  <div
                    key={theme.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="flex h-24 w-full">
                      {swatches.length > 0 ? (
                        swatches.map((hex, i) => (
                          <div
                            key={`${theme.id}-mp-${i}`}
                            className="flex-1"
                            style={{ backgroundColor: hex }}
                          />
                        ))
                      ) : (
                        <div className="flex-1 bg-slate-100" />
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {theme.category || 'Storefront'}
                        </span>
                        <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          v{theme.version || '1.0.0'}
                        </span>
                        {theme.active ? (
                          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            <Check className="h-3 w-3" /> Active
                          </span>
                        ) : theme.entitled === false && !theme.installed ? (
                          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">
                            <Lock className="h-3 w-3" /> Upgrade
                          </span>
                        ) : theme.installed && theme.updateAvailable ? (
                          <span className="ml-auto rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 ring-1 ring-sky-200">
                            Update v{theme.version}
                          </span>
                        ) : theme.installed ? (
                          <span className="ml-auto rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            Installed
                          </span>
                        ) : null}
                      </div>

                      <h3 className="mt-2 text-sm font-bold text-slate-900">{theme.name}</h3>
                      <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-slate-500">
                        {theme.tagline || theme.description}
                      </p>

                      {Array.isArray(theme.features) && theme.features.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {theme.features.slice(0, 4).map((feat) => (
                            <span
                              key={feat}
                              className="rounded-md border border-slate-100 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                            >
                              {feat}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-auto grid grid-cols-2 items-center gap-2 pt-4 sm:flex sm:flex-wrap">
                        {theme.installed ? (
                          <>
                            {!theme.active && (
                              <button
                                type="button"
                                disabled={anyBusy}
                                onClick={() => handleActivate(theme)}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                              >
                                {isBusy && busyAction === 'activate' ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                Activate
                              </button>
                            )}
                            {theme.updateAvailable && theme.entitled !== false && (
                              <button
                                type="button"
                                disabled={anyBusy}
                                onClick={() => handleInstall(theme)}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                              >
                                {isBusy && busyAction === 'install' ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <RefreshCw className="h-3.5 w-3.5" />
                                )}
                                Update v{theme.version}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={anyBusy}
                              onClick={() => navigate(`/admin/themes/customize/${theme.id}`)}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                              <Sliders className="h-3.5 w-3.5" />
                              Customize
                            </button>
                          </>
                        ) : theme.entitled === false ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-400"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Upgrade Plan on Hub
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={anyBusy}
                            onClick={() => handleInstall(theme)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-600 disabled:opacity-50"
                          >
                            {isBusy && busyAction === 'install' ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Installing &amp; Building...
                              </>
                            ) : (
                              <>
                                <Download className="h-3.5 w-3.5" />
                                Install Theme
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
