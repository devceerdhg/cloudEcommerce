import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Phone, Mail, ShieldCheck, Truck, RotateCcw, Store } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MARKETPLACE_CONFIG } from '../../utils/siteThemeDefaults';

export function MarketplaceFooter() {
  const generalSettings = useAdminMockStore((s) => s.generalSettings);
  const mp = useAdminMockStore((s) => s.siteThemeConfig?.marketplace) || DEFAULT_MARKETPLACE_CONFIG;
  const { data: cmsBootstrap } = useQuery({
    queryKey: ['cms', 'public', 'bootstrap'],
    queryFn: () => adminApi.getPublicCmsBootstrap(),
    staleTime: 60 * 1000,
  });
  const quickItems = cmsBootstrap?.menus?.FOOTER_QUICK?.items || [];
  const policyItems = cmsBootstrap?.menus?.FOOTER_POLICY?.items || [];
  const containerClass = mp.containerWidth === 'wide' ? 'max-w-[1400px]' : 'max-w-7xl';

  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-950 text-slate-300">
      {/* Top Customer Assurance Strip */}
      <div className="border-b border-slate-800 bg-slate-900/70">
        <div className={`mx-auto grid ${containerClass} gap-4 px-4 py-5 sm:grid-cols-3 sm:px-6 lg:px-8`}>
          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: mp.primaryColor }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
            >
              <Truck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold text-white">Fast Nationwide Courier</p>
              <p className="text-[11px] text-slate-400">24–48h in Dhaka · All 64 districts</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: mp.primaryColor }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
            >
              <RotateCcw className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold text-white">7-Day Easy Replacement</p>
              <p className="text-[11px] text-slate-400">Transparent QC &amp; instant support</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: mp.primaryColor }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
            >
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold text-white">100% Verified Checkout</p>
              <p className="text-[11px] text-slate-400">Cash on Delivery &amp; SSLCommerz</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Directory */}
      <div className={`mx-auto ${containerClass} px-4 pb-28 pt-10 sm:px-6 md:pb-10 lg:px-8`}>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              {generalSettings.logoUrl ? (
                <img
                  src={generalSettings.logoUrl}
                  alt={generalSettings.storeName || 'Store Logo'}
                  className="h-9 max-w-[140px] rounded-xl bg-white/10 object-contain p-1"
                />
              ) : (
                <span
                  style={{ backgroundColor: mp.primaryColor }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                >
                  <Store className="h-5 w-5" />
                </span>
              )}
              <span className="text-xl font-extrabold tracking-tight">
                {generalSettings.storeName || 'ShopBD Mart'}
              </span>
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              {generalSettings.seoDescription ||
                'Your trusted multi-category online marketplace for electronics, fashion, lifestyle, and daily essentials across Bangladesh.'}
            </p>
            <div className="space-y-1.5 pt-1 text-xs text-slate-300">
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-amber-400" />
                <span>{mp.hotlineText || generalSettings.supportPhone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-amber-400" />
                <span>{generalSettings.supportEmail}</span>
              </p>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Quick Links</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              {quickItems.length > 0 ? (
                quickItems.map((it) => (
                  <li key={it.id}>
                    <Link to={it.url} className="hover:text-white">{it.label}</Link>
                  </li>
                ))
              ) : (
                <>
                  <li><Link to="/shop" className="hover:text-white">All Products</Link></li>
                  <li><Link to="/campaigns" className="hover:text-white">Flash Deals &amp; Campaigns</Link></li>
                  <li><Link to="/updates" className="hover:text-white">Updates &amp; Blog</Link></li>
                  <li><Link to="/account" className="hover:text-white">My Orders</Link></li>
                </>
              )}
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Policies &amp; Info</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              {policyItems.length > 0 ? (
                policyItems.map((it) => (
                  <li key={it.id}>
                    <Link to={it.url} className="hover:text-white">{it.label}</Link>
                  </li>
                ))
              ) : (
                <>
                  <li><Link to="/page/about" className="hover:text-white">About Us</Link></li>
                  <li><Link to="/page/shipping-policy" className="hover:text-white">Shipping &amp; Delivery</Link></li>
                  <li><Link to="/page/returns" className="hover:text-white">7-Day Return Policy</Link></li>
                  <li><Link to="/page/privacy" className="hover:text-white">Privacy Policy</Link></li>
                </>
              )}
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Verified Payment Channels
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {['Cash on Delivery', 'bKash', 'Nagad', 'SSLCommerz', 'Visa', 'Mastercard'].map(
                (badge) => (
                  <span
                    key={badge}
                    className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200"
                  >
                    {badge}
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            &copy; 2026 {generalSettings.storeName || 'ShopBD Mart'}. All rights reserved.
          </p>
          <p>Powered by Multi-Theme Commerce Engine · Bangladesh</p>
        </div>
      </div>
    </footer>
  );
}
