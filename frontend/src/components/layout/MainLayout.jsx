import { Link, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { FloatingSupportWidget } from './FloatingSupportWidget';
import { CartDrawer } from '../shop/CartDrawer';
import { FlyToCartOverlay } from '../shop/FlyToCartOverlay';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';

export function MainLayout() {
  const maintenanceMode = useAdminMockStore((s) => s.generalSettings.maintenanceMode);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (maintenanceMode && user?.role !== 'ADMIN') {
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

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
      <FloatingSupportWidget />
      <CartDrawer />
      <FlyToCartOverlay />
    </div>
  );
}
