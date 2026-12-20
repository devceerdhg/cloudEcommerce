import { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { lazyWithRetry } from '../../utils/lazyWithRetry';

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
import { MobileBottomNav } from './MobileBottomNav';
import { FloatingSupportWidget } from './FloatingSupportWidget';
import { CartDrawer } from '../shop/CartDrawer';
import { FlyToCartOverlay } from '../shop/FlyToCartOverlay';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import {
  DEFAULT_CITRUS_CONFIG,
  DEFAULT_FASHION_CONFIG,
  DEFAULT_HARVEST_CONFIG,
  DEFAULT_MARKETPLACE_CONFIG,
  DEFAULT_MINT_CONFIG,
  DEFAULT_ORGANIC_CONFIG,
} from '../../utils/siteThemeDefaults';
import { isBackofficeUser } from '../../utils/permissions';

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
  const maintenanceMode = useAdminMockStore((s) => s.generalSettings.maintenanceMode);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const mp = useAdminMockStore((s) => s.siteThemeConfig?.marketplace) || DEFAULT_MARKETPLACE_CONFIG;
  const fsh = useAdminMockStore((s) => s.siteThemeConfig?.fashion) || DEFAULT_FASHION_CONFIG;
  const org = useAdminMockStore((s) => s.siteThemeConfig?.organic) || DEFAULT_ORGANIC_CONFIG;
  const mnt = useAdminMockStore((s) => s.siteThemeConfig?.mint) || DEFAULT_MINT_CONFIG;
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;
  const hrv = useAdminMockStore((s) => s.siteThemeConfig?.harvest) || DEFAULT_HARVEST_CONFIG;
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  const isMarketplace = activeTheme === 'marketplace';
  const isFashion = activeTheme === 'fashion';
  const isOrganic = activeTheme === 'organic';
  const isMint = activeTheme === 'mint';
  const isCitrus = activeTheme === 'citrus';
  const isHarvest = activeTheme === 'harvest';

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-site-theme', activeTheme);
    if (!isMarketplace && !isFashion && !isOrganic && !isMint && !isCitrus && !isHarvest) {
      THEME_CSS_VARS.forEach((v) => root.style.removeProperty(v));
      return () => {
        root.removeAttribute('data-site-theme');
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
      root.style.setProperty('--color-ink', ctr.inkColor || '#1F3314');
      root.style.setProperty('--color-ink-muted', ctr.mutedColor || '#4E6542');
      root.style.setProperty('--color-line', ctr.lineColor || '#D6E4C9');
      root.style.setProperty('--color-rose-brand', ctr.primaryColor || '#5F9C3F');
      root.style.setProperty('--color-rose-deep', ctr.primaryDarkColor || '#45782B');
      root.style.setProperty('--color-rose-tint', ctr.tintColor || '#EFF5E8');
      root.style.removeProperty('--font-serif');
      return () => {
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
        '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif'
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
    ctr.canvasColor,
    ctr.inkColor,
    ctr.mutedColor,
    ctr.lineColor,
    ctr.primaryColor,
    ctr.primaryDarkColor,
    ctr.tintColor,
    isHarvest,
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
    (isFashion || isOrganic || isMint || isCitrus || isHarvest) && location.pathname === '/';
  const containerClass =
    (isMarketplace && mp.containerWidth === 'wide') || isFashion || isOrganic || isMint || isCitrus || isHarvest
      ? 'max-w-[1400px]'
      : 'max-w-7xl';

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {isMarketplace ? (
        <Suspense fallback={<div className="h-24 border-b border-line bg-white" />}>
          <MarketplaceNavbar />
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
        className={
          isFullBleedHome
            ? 'w-full flex-1'
            : `mx-auto w-full ${containerClass} flex-1 px-4 ${
                isMarketplace ? 'py-4 sm:py-6' : 'py-6 sm:py-10'
              } sm:px-6 lg:px-8`
        }
      >
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>
      {isMarketplace ? (
        <Suspense fallback={null}>
          <MarketplaceFooter />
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
    </div>
  );
}
