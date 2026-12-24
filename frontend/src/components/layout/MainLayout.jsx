import { Suspense, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import { useStorefrontImageLoader } from '../../hooks/useStorefrontImageLoader';

const MarketplaceNavbar = lazyWithRetry(() =>
  import('./MarketplaceNavbar').then((m) => ({ default: m.MarketplaceNavbar }))
);
const MarketplaceFooter = lazyWithRetry(() =>
  import('./MarketplaceFooter').then((m) => ({ default: m.MarketplaceFooter }))
);
const FashionNavbar = lazyWithRetry(() =>
  import('./FashionNavbar').then((m) => ({ default: m.FashionNavbar }))
);
const FashionFooter = lazyWithRetry(() =>
  import('./FashionFooter').then((m) => ({ default: m.FashionFooter }))
);
const OrganicNavbar = lazyWithRetry(() =>
  import('./OrganicNavbar').then((m) => ({ default: m.OrganicNavbar }))
);
const OrganicFooter = lazyWithRetry(() =>
  import('./OrganicFooter').then((m) => ({ default: m.OrganicFooter }))
);
const MintNavbar = lazyWithRetry(() =>
  import('./MintNavbar').then((m) => ({ default: m.MintNavbar }))
);
const MintFooter = lazyWithRetry(() =>
  import('./MintFooter').then((m) => ({ default: m.MintFooter }))
);
const CitrusNavbar = lazyWithRetry(() =>
  import('./CitrusNavbar').then((m) => ({ default: m.CitrusNavbar }))
);
const CitrusFooter = lazyWithRetry(() =>
  import('./CitrusFooter').then((m) => ({ default: m.CitrusFooter }))
);
const HarvestNavbar = lazyWithRetry(() =>
  import('./HarvestNavbar').then((m) => ({ default: m.HarvestNavbar }))
);
const HarvestFooter = lazyWithRetry(() =>
  import('./HarvestFooter').then((m) => ({ default: m.HarvestFooter }))
);
const MegaBazaarNavbar = lazyWithRetry(() =>
  import('./MegaBazaarNavbar').then((m) => ({ default: m.MegaBazaarNavbar }))
);
const MegaBazaarFooter = lazyWithRetry(() =>
  import('./MegaBazaarFooter').then((m) => ({ default: m.MegaBazaarFooter }))
);
const TechMallNavbar = lazyWithRetry(() =>
  import('./TechMallNavbar').then((m) => ({ default: m.TechMallNavbar }))
);
const TechMallFooter = lazyWithRetry(() =>
  import('./TechMallFooter').then((m) => ({ default: m.TechMallFooter }))
);
const VelvetMartNavbar = lazyWithRetry(() =>
  import('./VelvetMartNavbar').then((m) => ({ default: m.VelvetMartNavbar }))
);
const VelvetMartFooter = lazyWithRetry(() =>
  import('./VelvetMartFooter').then((m) => ({ default: m.VelvetMartFooter }))
);
const CircuitProNavbar = lazyWithRetry(() =>
  import('./CircuitProNavbar').then((m) => ({ default: m.CircuitProNavbar }))
);
const CircuitProFooter = lazyWithRetry(() =>
  import('./CircuitProFooter').then((m) => ({ default: m.CircuitProFooter }))
);
const KasaNavbar = lazyWithRetry(() =>
  import('./KasaNavbar').then((m) => ({ default: m.KasaNavbar }))
);
const KasaFooter = lazyWithRetry(() =>
  import('./KasaFooter').then((m) => ({ default: m.KasaFooter }))
);
const KasaWelcomePopup = lazyWithRetry(() =>
  import('./KasaWelcomePopup').then((m) => ({ default: m.KasaWelcomePopup }))
);
const FolioNavbar = lazyWithRetry(() =>
  import('./FolioNavbar').then((m) => ({ default: m.FolioNavbar }))
);
const FolioFooter = lazyWithRetry(() =>
  import('./FolioFooter').then((m) => ({ default: m.FolioFooter }))
);
const FolioWelcomePopup = lazyWithRetry(() =>
  import('./FolioWelcomePopup').then((m) => ({ default: m.FolioWelcomePopup }))
);
import { MobileBottomNav } from './MobileBottomNav';
import { FloatingSupportWidget } from './FloatingSupportWidget';
import { CartDrawer } from '../shop/CartDrawer';
import { FlyToCartOverlay } from '../shop/FlyToCartOverlay';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import { applyCitrusGlobalStyles, removeCitrusGlobalStyles } from '../../themes/citrus/globalStyles';
import { applyRoseGlobalStyles, removeRoseGlobalStyles } from '../../themes/default/globalStyles';
import {
  DEFAULT_CIRCUITPRO_CONFIG,
  DEFAULT_KASA_CONFIG,
  DEFAULT_FOLIO_CONFIG,
  DEFAULT_ROSE_CONFIG,
  DEFAULT_CITRUS_CONFIG,
  DEFAULT_FASHION_CONFIG,
  DEFAULT_HARVEST_CONFIG,
  DEFAULT_MARKETPLACE_CONFIG,
  DEFAULT_MEGABAZAAR_CONFIG,
  DEFAULT_MINT_CONFIG,
  DEFAULT_ORGANIC_CONFIG,
  DEFAULT_TECHMALL_CONFIG,
  DEFAULT_VELVETMART_CONFIG,
} from '../../utils/siteThemeDefaults';
import { isBackofficeUser } from '../../utils/permissions';
import { getInstalledThemeIds, isThemeInstalled } from '../../themes/registry';

const THEME_CSS_VARS = [
  '--color-canvas',
  '--color-ink',
  '--color-ink-muted',
  '--color-line',
  '--color-rose-brand',
  '--color-rose-deep',
  '--color-rose-tint',
  '--font-serif',
];

export function MainLayout() {
  const hydrated = useAdminMockStore((s) => s.hydrated);
  const maintenanceMode = useAdminMockStore((s) => s.generalSettings.maintenanceMode);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const rawActiveTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const activeTheme = isThemeInstalled(rawActiveTheme)
    ? rawActiveTheme
    : getInstalledThemeIds()[0] || 'default';
  const mp = useAdminMockStore((s) => s.siteThemeConfig?.marketplace) || DEFAULT_MARKETPLACE_CONFIG;
  const fsh = useAdminMockStore((s) => s.siteThemeConfig?.fashion) || DEFAULT_FASHION_CONFIG;
  const org = useAdminMockStore((s) => s.siteThemeConfig?.organic) || DEFAULT_ORGANIC_CONFIG;
  const mnt = useAdminMockStore((s) => s.siteThemeConfig?.mint) || DEFAULT_MINT_CONFIG;
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;
  const hrv = useAdminMockStore((s) => s.siteThemeConfig?.harvest) || DEFAULT_HARVEST_CONFIG;
  const mb = useAdminMockStore((s) => s.siteThemeConfig?.megabazaar) || DEFAULT_MEGABAZAAR_CONFIG;
  const tm = useAdminMockStore((s) => s.siteThemeConfig?.techmall) || DEFAULT_TECHMALL_CONFIG;
  const vm = useAdminMockStore((s) => s.siteThemeConfig?.velvetmart) || DEFAULT_VELVETMART_CONFIG;
  const cp = useAdminMockStore((s) => s.siteThemeConfig?.circuitpro) || DEFAULT_CIRCUITPRO_CONFIG;
  const ks = useAdminMockStore((s) => s.siteThemeConfig?.kasa) || DEFAULT_KASA_CONFIG;
  const fl = useAdminMockStore((s) => s.siteThemeConfig?.folio) || DEFAULT_FOLIO_CONFIG;
  const def = useAdminMockStore((s) => s.siteThemeConfig?.default) || DEFAULT_ROSE_CONFIG;
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const mainRef = useRef(null);
  useStorefrontImageLoader(mainRef);

  const isMarketplace = activeTheme === 'marketplace';
  const isMegaBazaar = activeTheme === 'megabazaar';
  const isTechMall = activeTheme === 'techmall';
  const isVelvetMart = activeTheme === 'velvetmart';
  const isCircuitPro = activeTheme === 'circuitpro';
  const isKasa = activeTheme === 'kasa';
  const isFolio = activeTheme === 'folio';
  const isFashion = activeTheme === 'fashion';
  const isOrganic = activeTheme === 'organic';
  const isMint = activeTheme === 'mint';
  const isCitrus = activeTheme === 'citrus';
  const isHarvest = activeTheme === 'harvest';

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-site-theme', activeTheme);
    if (!isMarketplace && !isMegaBazaar && !isTechMall && !isVelvetMart && !isCircuitPro && !isKasa && !isFolio && !isFashion && !isOrganic && !isMint && !isCitrus && !isHarvest) {
      root.style.setProperty('--color-canvas', def.canvasColor || '#FAF8F6');
      root.style.setProperty('--color-ink', def.inkColor || '#272023');
      root.style.setProperty('--color-ink-muted', def.mutedColor || '#5C4F54');
      root.style.setProperty('--color-line', def.lineColor || '#E8E0E3');
      root.style.setProperty('--color-rose-brand', def.primaryColor || '#BA566F');
      root.style.setProperty('--color-rose-deep', def.primaryDarkColor || '#9C4258');
      root.style.setProperty('--color-rose-tint', def.tintColor || '#F9F0F2');
      if (def.headingFont === 'sans') {
        root.style.setProperty('--font-serif', '"DM Sans", "Hind Siliguri", "Plus Jakarta Sans", system-ui, sans-serif');
      } else {
        root.style.removeProperty('--font-serif');
      }
      root.style.setProperty('--color-surface', def.surfaceColor || '#FFFFFF');
      applyRoseGlobalStyles(def);
      return () => {
        removeRoseGlobalStyles();
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isFolio) {
      root.style.setProperty('--color-canvas', fl.canvasColor || '#FBF9F4');
      root.style.setProperty('--color-ink', fl.inkColor || '#1C2321');
      root.style.setProperty('--color-ink-muted', fl.mutedColor || '#666B66');
      root.style.setProperty('--color-line', fl.lineColor || '#DFD9CC');
      root.style.setProperty('--color-rose-brand', fl.primaryColor || '#1E3F35');
      root.style.setProperty('--color-rose-deep', fl.primaryDarkColor || '#142B24');
      root.style.setProperty('--color-rose-tint', '#F6F1E5');
      root.style.setProperty('--font-serif', '"Lora", "Cormorant Garamond", "Hind Siliguri", Georgia, serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isKasa) {
      root.style.setProperty('--color-canvas', ks.canvasColor || '#F7F3ED');
      root.style.setProperty('--color-ink', ks.inkColor || '#2A241E');
      root.style.setProperty('--color-ink-muted', ks.mutedColor || '#766A5E');
      root.style.setProperty('--color-line', ks.lineColor || '#E5DDD2');
      root.style.setProperty('--color-rose-brand', ks.primaryColor || '#B85D3B');
      root.style.setProperty('--color-rose-deep', ks.primaryDarkColor || '#984729');
      root.style.setProperty('--color-rose-tint', '#EFE9DF');
      root.style.setProperty('--font-serif', '"Lora", "Cormorant Garamond", "Hind Siliguri", Georgia, serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isCircuitPro) {
      root.style.setProperty('--color-canvas', cp.canvasColor || '#FFFFFF');
      root.style.setProperty('--color-ink', cp.inkColor || '#333E48');
      root.style.setProperty('--color-ink-muted', cp.mutedColor || '#76808A');
      root.style.setProperty('--color-line', cp.lineColor || '#EAEAEA');
      root.style.setProperty('--color-rose-brand', cp.voltColor || '#0062BD');
      root.style.setProperty('--color-rose-deep', '#004E98');
      root.style.setProperty('--color-rose-tint', cp.tintColor || '#FFFBEB');
      root.style.setProperty('--font-serif', '"DM Sans", "Hind Siliguri", "Plus Jakarta Sans", system-ui, sans-serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isMegaBazaar) {
      root.style.setProperty('--color-canvas', mb.canvasColor || '#F5F5F5');
      root.style.setProperty('--color-ink', mb.inkColor || '#1F2937');
      root.style.setProperty('--color-ink-muted', mb.mutedColor || '#6B7280');
      root.style.setProperty('--color-line', mb.lineColor || '#E5E7EB');
      root.style.setProperty('--color-rose-brand', mb.primaryColor || '#EE4D2D');
      root.style.setProperty('--color-rose-deep', mb.primaryDarkColor || '#C83B1F');
      root.style.setProperty('--color-rose-tint', mb.tintColor || '#FFF1EE');
      root.style.setProperty('--font-serif', '"DM Sans", "Hind Siliguri", "Plus Jakarta Sans", system-ui, sans-serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isTechMall) {
      root.style.setProperty('--color-canvas', tm.canvasColor || '#F1F5F9');
      root.style.setProperty('--color-ink', tm.inkColor || '#0F172A');
      root.style.setProperty('--color-ink-muted', tm.mutedColor || '#475569');
      root.style.setProperty('--color-line', tm.lineColor || '#CBD5E1');
      root.style.setProperty('--color-rose-brand', tm.primaryColor || '#2563EB');
      root.style.setProperty('--color-rose-deep', tm.primaryDarkColor || '#1D4ED8');
      root.style.setProperty('--color-rose-tint', tm.tintColor || '#EFF6FF');
      root.style.setProperty('--font-serif', '"DM Sans", "Hind Siliguri", "Plus Jakarta Sans", system-ui, sans-serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isVelvetMart) {
      root.style.setProperty('--color-canvas', vm.canvasColor || '#F8F9FC');
      root.style.setProperty('--color-ink', vm.inkColor || '#18181B');
      root.style.setProperty('--color-ink-muted', vm.mutedColor || '#52525B');
      root.style.setProperty('--color-line', vm.lineColor || '#E4E4E7');
      root.style.setProperty('--color-rose-brand', vm.primaryColor || '#3730A3');
      root.style.setProperty('--color-rose-deep', vm.primaryDarkColor || '#312E81');
      root.style.setProperty('--color-rose-tint', vm.tintColor || '#EEF2FF');
      root.style.removeProperty('--font-serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isHarvest) {
      root.style.setProperty('--color-canvas', hrv.canvasColor || '#FFFDF8');
      root.style.setProperty('--color-ink', hrv.inkColor || '#1E1B2E');
      root.style.setProperty('--color-ink-muted', hrv.mutedColor || '#5B566E');
      root.style.setProperty('--color-line', hrv.lineColor || '#E6E2DC');
      root.style.setProperty('--color-rose-brand', hrv.primaryColor || '#059669');
      root.style.setProperty('--color-rose-deep', hrv.secondaryColor || '#0D9488');
      root.style.setProperty('--color-rose-tint', hrv.tintColor || '#ECFDF5');
      root.style.removeProperty('--font-serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isCitrus) {
      root.style.setProperty('--color-canvas', ctr.canvasColor || '#FAFBF2');
      root.style.setProperty('--color-surface', ctr.surfaceColor || '#FFFFFF');
      root.style.setProperty('--color-ink', ctr.inkColor || '#1F3314');
      root.style.setProperty('--color-ink-muted', ctr.mutedColor || '#4E6542');
      root.style.setProperty('--color-line', ctr.lineColor || '#D6E4C9');
      root.style.setProperty('--color-rose-brand', ctr.primaryColor || '#5F9C3F');
      root.style.setProperty('--color-rose-deep', ctr.primaryDarkColor || '#45782B');
      root.style.setProperty('--color-rose-tint', ctr.tintColor || '#EFF5E8');
      root.style.removeProperty('--font-serif');
      applyCitrusGlobalStyles(ctr);
      return () => {
        removeCitrusGlobalStyles();
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isMint) {
      root.style.setProperty('--color-canvas', mnt.canvasColor || '#F1F7F4');
      root.style.setProperty('--color-ink', mnt.inkColor || '#132A22');
      root.style.setProperty('--color-ink-muted', mnt.mutedColor || '#4A685D');
      root.style.setProperty('--color-line', mnt.lineColor || '#CBE0D5');
      root.style.setProperty('--color-rose-brand', mnt.primaryColor || '#1C5B47');
      root.style.setProperty('--color-rose-deep', mnt.primaryDarkColor || '#134233');
      root.style.setProperty('--color-rose-tint', mnt.tintColor || '#DCEEE6');
      root.style.removeProperty('--font-serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isOrganic) {
      root.style.setProperty('--color-canvas', org.canvasColor || '#FAF8F3');
      root.style.setProperty('--color-ink', org.inkColor || '#1B2A22');
      root.style.setProperty('--color-ink-muted', org.mutedColor || '#56675D');
      root.style.setProperty('--color-line', org.lineColor || '#E2E6DE');
      root.style.setProperty('--color-rose-brand', org.primaryColor || '#1B4332');
      root.style.setProperty('--color-rose-deep', org.primaryDarkColor || '#122E22');
      root.style.setProperty('--color-rose-tint', org.tintColor || '#EEF5F0');
      root.style.removeProperty('--font-serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    if (isFashion) {
      root.style.setProperty('--color-canvas', fsh.canvasColor || '#FAF8F5');
      root.style.setProperty('--color-ink', fsh.inkColor || '#141414');
      root.style.setProperty('--color-ink-muted', fsh.mutedColor || '#66635E');
      root.style.setProperty('--color-line', fsh.lineColor || '#E5E0D8');
      root.style.setProperty('--color-rose-brand', fsh.accentColor || '#9C7A54');
      root.style.setProperty('--color-rose-deep', fsh.accentDarkColor || '#7C5E3C');
      root.style.setProperty('--color-rose-tint', fsh.tintColor || '#F3EDE4');
      root.style.removeProperty('--font-serif');
      return () => {
        root.removeAttribute('data-site-theme');
        THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      };
    }

    root.style.setProperty('--color-canvas', mp.canvasColor || '#F3F4F6');
    root.style.setProperty('--color-ink', mp.inkColor || '#0F172A');
    root.style.setProperty('--color-ink-muted', mp.mutedColor || '#64748B');
    root.style.setProperty('--color-line', mp.lineColor || '#E2E8F0');
    root.style.setProperty('--color-rose-brand', mp.primaryColor || '#EA580C');
    root.style.setProperty('--color-rose-deep', mp.primaryDarkColor || '#C2410C');
    root.style.setProperty('--color-rose-tint', mp.tintColor || '#FFF7ED');
    if (mp.headingFont === 'sans') {
      root.style.setProperty(
        '--font-serif',
        '"DM Sans", "Hind Siliguri", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif'
      );
    } else {
      root.style.removeProperty('--font-serif');
    }

    return () => {
      root.removeAttribute('data-site-theme');
      THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
    };
  }, [
    activeTheme,
    isMarketplace,
    isFashion,
    isOrganic,
    mp.canvasColor,
    mp.inkColor,
    mp.mutedColor,
    mp.lineColor,
    mp.primaryColor,
    mp.primaryDarkColor,
    mp.tintColor,
    mp.headingFont,
    fsh.canvasColor,
    fsh.inkColor,
    fsh.mutedColor,
    fsh.lineColor,
    fsh.accentColor,
    fsh.accentDarkColor,
    fsh.tintColor,
    org.canvasColor,
    org.inkColor,
    org.mutedColor,
    org.lineColor,
    org.primaryColor,
    org.primaryDarkColor,
    org.tintColor,
    isMint,
    mnt.canvasColor,
    mnt.inkColor,
    mnt.mutedColor,
    mnt.lineColor,
    mnt.primaryColor,
    mnt.primaryDarkColor,
    mnt.tintColor,
    isCitrus,
    ctr,
    isHarvest,
    isMegaBazaar,
    isTechMall,
    isVelvetMart,
    isCircuitPro,
    isKasa,
    isFolio,
    fl.canvasColor,
    fl.primaryColor,
    fl.primaryDarkColor,
    fl.inkColor,
    fl.lineColor,
    ks.primaryDarkColor,
    ks.inkColor,
    ks.lineColor,
    cp.voltColor,
    cp.primaryDarkColor,
    cp.inkColor,
    cp.lineColor,
    cp.tintColor,
    mb.primaryDarkColor,
    mb.tintColor,
    mb.inkColor,
    mb.lineColor,
    tm.primaryDarkColor,
    tm.tintColor,
    tm.inkColor,
    tm.lineColor,
    vm.primaryDarkColor,
    vm.tintColor,
    vm.inkColor,
    vm.lineColor,
    def,
    def.canvasColor,
    def.primaryColor,
    def.primaryDarkColor,
    def.tintColor,
    def.inkColor,
    def.lineColor,
    def.headingFont,
    ks.canvasColor,
    ks.primaryColor,
    cp.canvasColor,
    cp.primaryColor,
    mb.canvasColor,
    mb.primaryColor,
    tm.canvasColor,
    tm.primaryColor,
    vm.canvasColor,
    vm.primaryColor,
    hrv.canvasColor,
    hrv.inkColor,
    hrv.mutedColor,
    hrv.lineColor,
    hrv.primaryColor,
    hrv.secondaryColor,
    hrv.tintColor,
  ]);

  const isAuthRoute = location.pathname === '/login' || location.pathname === '/register';

  if (maintenanceMode && !isBackofficeUser(user) && !isAuthRoute) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-brand">
          Scheduled Maintenance
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-ink">
          {storeName} will be right back
        </h1>
        <p className="mt-2 max-w-md text-sm text-ink-muted">
          We are updating our storefront catalog. Please check back shortly.
        </p>
        <Link
          to="/login"
          className="mt-6 rounded-full border border-line bg-white px-5 py-2 text-xs font-semibold text-ink hover:border-ink"
        >
          Admin Sign In
        </Link>
      </div>
    );
  }

  const isFullBleedHome =
    (isFashion || isOrganic || isMint || isCitrus || isHarvest || isCircuitPro || isKasa || isFolio) && location.pathname === '/';
  const containerClass =
    (isMarketplace && mp.containerWidth === 'wide') || isMegaBazaar || isTechMall || isVelvetMart || isCircuitPro || isKasa || isFolio || isFashion || isOrganic || isMint || isCitrus || isHarvest
      ? 'max-w-[1400px]'
      : 'max-w-7xl';

  const isDistractionFreeMobile =
    location.pathname.startsWith('/checkout') || location.pathname.startsWith('/payment');

  if (!hydrated) {
    return (
      <div className="flex min-h-screen flex-col bg-white text-slate-900">
        <div className="h-[72px] border-b border-slate-100 bg-white">
          <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="h-7 w-32 animate-pulse rounded-lg bg-slate-100" />
            <div className="hidden h-9 flex-1 max-w-md animate-pulse rounded-full bg-slate-100 md:block" />
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 animate-pulse rounded-full bg-slate-100" />
              <div className="h-8 w-8 animate-pulse rounded-full bg-slate-100" />
            </div>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="h-[320px] w-full animate-pulse rounded-3xl bg-slate-100 sm:h-[400px]" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-2.5 rounded-2xl border border-slate-100 p-3">
                <div className="aspect-square w-full animate-pulse rounded-xl bg-slate-100" />
                <div className="h-3 w-3/4 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex min-h-screen flex-col bg-canvas text-ink ${
        isDistractionFreeMobile || isCitrus || activeTheme === 'default' ? '' : 'pb-24 md:pb-0'
      }`}
    >
      {isMarketplace ? (
        <Suspense fallback={<div className="h-24 border-b border-line bg-white" />}>
          <MarketplaceNavbar />
        </Suspense>
      ) : isMegaBazaar ? (
        <Suspense fallback={<div className="h-28 bg-[#EE4D2D]" />}>
          <MegaBazaarNavbar />
        </Suspense>
      ) : isTechMall ? (
        <Suspense fallback={<div className="h-28 bg-[#0F172A]" />}>
          <TechMallNavbar />
        </Suspense>
      ) : isVelvetMart ? (
        <Suspense fallback={<div className="h-28 border-b border-indigo-100 bg-white" />}>
          <VelvetMartNavbar />
        </Suspense>
      ) : isCircuitPro ? (
        <Suspense fallback={<div className="h-32 border-b border-[#EAEAEA] bg-white" />}>
          <CircuitProNavbar />
        </Suspense>
      ) : isKasa ? (
        <Suspense fallback={<div className="h-24 border-b border-[#E5DDD2] bg-[#F7F3ED]" />}>
          <KasaNavbar />
        </Suspense>
      ) : isFolio ? (
        <Suspense fallback={<div className="h-28 border-b border-[#DFD9CC] bg-[#FBF9F4]" />}>
          <FolioNavbar />
        </Suspense>
      ) : isFashion ? (
        <Suspense fallback={<div className="h-[104px] border-b border-line bg-canvas" />}>
          <FashionNavbar />
        </Suspense>
      ) : isOrganic ? (
        <Suspense fallback={<div className="h-[116px] border-b border-line bg-white" />}>
          <OrganicNavbar />
        </Suspense>
      ) : isMint ? (
        <Suspense fallback={<div className="h-[106px] border-b border-line bg-canvas" />}>
          <MintNavbar />
        </Suspense>
      ) : isCitrus ? (
        <Suspense fallback={<div className="h-[116px] border-b border-line bg-white" />}>
          <CitrusNavbar />
        </Suspense>
      ) : isHarvest ? (
        <Suspense fallback={<div className="h-[118px] border-b border-line bg-white" />}>
          <HarvestNavbar />
        </Suspense>
      ) : (
        <Navbar />
      )}
      <main
        ref={mainRef}
        className={`storefront-scope ${
          isFullBleedHome
            ? 'w-full flex-1'
            : `mx-auto w-full ${containerClass} flex-1 px-4 ${
                isMarketplace ? 'py-4 sm:py-6' : 'py-6 sm:py-10'
              } sm:px-6 lg:px-8`
        }`}
      >
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>
      {isMarketplace ? (
        <Suspense fallback={null}>
          <MarketplaceFooter />
        </Suspense>
      ) : isMegaBazaar ? (
        <Suspense fallback={null}>
          <MegaBazaarFooter />
        </Suspense>
      ) : isTechMall ? (
        <Suspense fallback={null}>
          <TechMallFooter />
        </Suspense>
      ) : isVelvetMart ? (
        <Suspense fallback={null}>
          <VelvetMartFooter />
        </Suspense>
      ) : isCircuitPro ? (
        <Suspense fallback={null}>
          <CircuitProFooter />
        </Suspense>
      ) : isKasa ? (
        <Suspense fallback={null}>
          <KasaFooter />
        </Suspense>
      ) : isFolio ? (
        <Suspense fallback={null}>
          <FolioFooter />
        </Suspense>
      ) : isFashion ? (
        <Suspense fallback={null}>
          <FashionFooter />
        </Suspense>
      ) : isOrganic ? (
        <Suspense fallback={null}>
          <OrganicFooter />
        </Suspense>
      ) : isMint ? (
        <Suspense fallback={null}>
          <MintFooter />
        </Suspense>
      ) : isCitrus ? (
        <Suspense fallback={null}>
          <CitrusFooter />
        </Suspense>
      ) : isHarvest ? (
        <Suspense fallback={null}>
          <HarvestFooter />
        </Suspense>
      ) : (
        <Footer />
      )}
      <MobileBottomNav />
      <FloatingSupportWidget />
      <CartDrawer />
      <FlyToCartOverlay />
      {isKasa && (
        <Suspense fallback={null}>
          <KasaWelcomePopup />
        </Suspense>
      )}
      {isFolio && (
        <Suspense fallback={null}>
          <FolioWelcomePopup />
        </Suspense>
      )}
    </div>
  );
}
