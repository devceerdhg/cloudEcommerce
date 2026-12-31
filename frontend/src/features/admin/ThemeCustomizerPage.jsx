import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  Loader2,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Save,
  Sliders,
  Smartphone,
  Tablet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { storeConfigApi } from '../../api/storeConfig.api';
import { themeApi } from '../../api/theme.api';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { StyledSelect } from '../../components/common/StyledControls';
import { getInstalledThemes, getThemePackage, isThemeInstalled } from '../../themes/registry';

const PREVIEW_PAGES = [
  { path: '/', label: 'Homepage' },
  { path: '/shop', label: 'Shop / Archive' },
  { path: '/cart', label: 'Cart Page' },
  { path: '/checkout', label: 'Checkout' },
];

const VIEWPORTS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor },
  { id: 'tablet', label: 'Tablet', icon: Tablet },
  { id: 'mobile', label: 'Mobile', icon: Smartphone },
];

export function ThemeCustomizerPage() {
  const { themeId } = useParams();
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const iframeRef = useRef(null);

  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const setActiveSiteTheme = useAdminMockStore((s) => s.setActiveSiteTheme);

  const installedThemes = useMemo(() => getInstalledThemes(), []);
  const targetId = isThemeInstalled(themeId) ? themeId : installedThemes[0]?.id || 'default';
  const pkg = useMemo(() => getThemePackage(targetId), [targetId]);
  const Customizer = pkg?.Customizer || null;

  const liveActiveTheme = siteThemeConfig?.activeTheme || 'default';
  const isLiveTheme = targetId === liveActiveTheme;

  const [viewport, setViewport] = useState('desktop');
  const [previewPath, setPreviewPath] = useState('/');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobilePane, setMobilePane] = useState('controls'); // 'controls' | 'preview'
  const [saving, setSaving] = useState(false);
  const [activating, setActivating] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeLoading, setIframeLoading] = useState(true);

  const initialSnapshotRef = useRef(null);
  if (initialSnapshotRef.current === null && siteThemeConfig) {
    initialSnapshotRef.current = JSON.stringify(siteThemeConfig);
  }
  const currentSnapshot = useMemo(
    () => (siteThemeConfig ? JSON.stringify(siteThemeConfig) : ''),
    [siteThemeConfig]
  );
  const isDirty = Boolean(
    initialSnapshotRef.current !== null &&
      currentSnapshot &&
      currentSnapshot !== initialSnapshotRef.current
  );

  // Warn before browser refresh / tab close when there are unsaved edits
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const handleBack = async () => {
    if (isDirty) {
      const ok = await confirm({
        title: 'Leave without saving?',
        message:
          'You have unsaved theme changes. Are you sure you want to leave this page?',
        confirmLabel: 'Leave Page',
        danger: true,
      });
      if (!ok) return;
    }
    navigate('/admin/appearance');
  };

  // Build preview config that temporarily previews the theme being customized
  // without changing the real live storefront for shoppers until Activated.
  const previewPayload = useMemo(
    () => ({
      ...(siteThemeConfig || {}),
      activeTheme: targetId,
    }),
    [siteThemeConfig, targetId]
  );

  const pushPreviewToIframe = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        { type: 'THEME_CUSTOMIZER_PREVIEW', siteThemeConfig: previewPayload },
        window.location.origin
      );
    } catch {
      // Ignore cross-origin edge cases
    }
  }, [previewPayload]);

  // Push live changes to preview iframe smoothly
  useEffect(() => {
    const timer = setTimeout(pushPreviewToIframe, 60);
    return () => clearTimeout(timer);
  }, [pushPreviewToIframe]);

  const handleIframeLoad = () => {
    setIframeLoading(false);
    // Push right after load and again slightly later once React hydrates inside iframe
    pushPreviewToIframe();
    setTimeout(pushPreviewToIframe, 180);
    setTimeout(pushPreviewToIframe, 600);
  };

  const handleRefreshPreview = () => {
    setIframeLoading(true);
    setIframeKey((k) => k + 1);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await storeConfigApi.updateConfig({ siteThemeConfig });
      initialSnapshotRef.current = JSON.stringify(siteThemeConfig || {});
      toast.success('Theme settings saved');
      pushPreviewToIframe();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save theme settings');
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async () => {
    setActivating(true);
    try {
      const nextCfg = { ...(siteThemeConfig || {}), activeTheme: targetId };
      await storeConfigApi.updateConfig({ siteThemeConfig: nextCfg });
      await themeApi.activate(targetId);
      setActiveSiteTheme(targetId);
      initialSnapshotRef.current = JSON.stringify(nextCfg);
      toast.success(`"${pkg?.manifest?.name || targetId}" is now live!`);
      handleRefreshPreview();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not activate theme');
    } finally {
      setActivating(false);
    }
  };

  if (!pkg || !Customizer) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
        <p className="text-sm font-bold text-slate-800">Theme customizer not found</p>
        <p className="text-xs text-slate-500">
          This theme may have been uninstalled or does not include a customizer package.
        </p>
        <Link
          to="/admin/appearance"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Store Themes
        </Link>
      </div>
    );
  }

  const swatches = Array.isArray(pkg.manifest?.previewColors) ? pkg.manifest.previewColors : [];

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-100">
      {/* Slim Full-Page Top Toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:px-4">
        {/* Left: Back + Theme Info */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
            title="Back to Store Themes"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 lg:inline-flex"
            title={sidebarOpen ? 'Hide customizer panel' : 'Show customizer panel'}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="hidden items-center -space-x-1 sm:flex">
                {swatches.slice(0, 3).map((hex, i) => (
                  <span
                    key={`${targetId}-dot-${i}`}
                    className="h-3 w-3 rounded-full border border-white shadow-2xs"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <h1 className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                {pkg.manifest?.name || targetId}
              </h1>
              {isLiveTheme ? (
                <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  Live
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Preview
                </span>
              )}
              {isDirty && (
                <span className="hidden shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 sm:inline">
                  Unsaved
                </span>
              )}
            </div>
            <p className="hidden truncate text-[10.5px] text-slate-500 sm:block">
              Full-Page Theme Customizer · Changes auto-save &amp; preview live
            </p>
          </div>
        </div>

        {/* Center: Page Switcher + Responsive Viewport Toggle (Desktop) */}
        <div className="hidden items-center gap-2 lg:flex">
          <StyledSelect
            value={previewPath}
            onChange={(val) => {
              setIframeLoading(true);
              setPreviewPath(val);
            }}
            options={PREVIEW_PAGES.map((p) => ({
              value: p.path,
              label: `Preview: ${p.label}`,
            }))}
            className="w-44"
            buttonClassName="h-9 rounded-xl bg-slate-50 px-3 font-semibold"
          />

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {VIEWPORTS.map((vp) => {
              const Icon = vp.icon;
              const active = viewport === vp.id;
              return (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() => setViewport(vp.id)}
                  title={vp.label}
                  className={`inline-flex h-7 w-8 items-center justify-center rounded-lg transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleRefreshPreview}
            title="Reload preview"
            className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${iframeLoading ? 'animate-spin' : ''}`} />
          </button>

          <a
            href={previewPath}
            target="_blank"
            rel="noopener noreferrer"
            title="Open live page"
            className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {!isLiveTheme && (
            <button
              type="button"
              disabled={activating}
              onClick={handleActivate}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
            >
              {activating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Activate</span>
            </button>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>Save</span>
          </button>
        </div>
      </header>

      {/* Mobile / Tablet (<1024px) Pane Toggle */}
      <div className="flex shrink-0 border-b border-slate-200 bg-white p-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane('controls')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
            mobilePane === 'controls'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          Customize Controls
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
            mobilePane === 'preview'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Live Preview
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Scrollable Theme Controls Sidebar */}
        <aside
          className={`min-h-0 shrink-0 overflow-y-auto border-r border-slate-200 bg-[#F8F9FB] transition-all duration-200 ${
            mobilePane === 'controls' ? 'block w-full' : 'hidden'
          } ${sidebarOpen ? 'lg:block lg:w-[420px]' : 'lg:hidden'}`}
        >
          <div className="p-3 sm:p-4">
            <Customizer />
          </div>
        </aside>

        {/* Right Live Storefront Preview Stage */}
        <main
          className={`relative min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-200/70 ${
            mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Compact Mobile/Tablet Preview Route Switcher Sub-bar (<1024px) */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 lg:hidden">
            <StyledSelect
              value={previewPath}
              onChange={(val) => {
                setIframeLoading(true);
                setPreviewPath(val);
              }}
              options={PREVIEW_PAGES.map((p) => ({
                value: p.path,
                label: `Preview: ${p.label}`,
              }))}
              className="min-w-0 flex-1"
              buttonClassName="h-9 rounded-xl bg-slate-50 px-3 font-semibold"
            />
            <button
              type="button"
              onClick={handleRefreshPreview}
              title="Reload preview"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${iframeLoading ? 'animate-spin' : ''}`} />
            </button>
            <a
              href={previewPath}
              target="_blank"
              rel="noopener noreferrer"
              title="Open live page"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="relative flex min-h-0 flex-1 items-start justify-center overflow-auto">
            {iframeLoading && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-slate-100/70">
                <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-900" />
                  Loading live preview...
                </div>
              </div>
            )}

            <div
              className={`transition-all duration-300 ${
                viewport === 'desktop'
                  ? 'h-full w-full bg-white'
                  : viewport === 'tablet'
                  ? 'my-4 h-[calc(100%-32px)] w-[768px] max-w-[calc(100%-24px)] overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-xl'
                  : 'my-4 h-[min(844px,calc(100%-32px))] w-[390px] max-w-[calc(100%-24px)] overflow-hidden rounded-[28px] border-[6px] border-slate-900 bg-white shadow-2xl'
              }`}
            >
              <iframe
                key={`${iframeKey}-${previewPath}`}
                ref={iframeRef}
                src={previewPath}
                title="Storefront Live Preview"
                onLoad={handleIframeLoad}
                className="h-full w-full border-0 bg-white"
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
