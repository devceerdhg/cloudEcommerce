import { Link } from 'react-router-dom';
import { Leaf, Phone, ShieldCheck, Truck } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG } from '../../utils/siteThemeDefaults';

export function CitrusFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;

  const primary = ctr.primaryColor || '#5F9C3F';
  const primaryDark = ctr.primaryDarkColor || '#45782B';
  const sun = ctr.sunColor || '#FFE134';
  const accent = ctr.accentColor || '#F5BD1E';

  return (
    <footer
      style={{ background: `linear-gradient(180deg, ${primary} 0%, ${primaryDark} 100%)` }}
      className="mt-auto text-white"
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-28 pt-14 sm:px-6 md:pb-12 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2 font-serif text-2xl font-bold text-white">
              <span
                style={{ backgroundColor: sun, color: '#1F3314' }}
                className="flex h-9 w-9 items-center justify-center rounded-xl shadow-xs"
              >
                <Leaf className="h-5 w-5" />
              </span>
              <span>{storeName || 'Citrus Meadow'}</span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-white/85">
              Bright, sun-ripened organic essentials harvested cleanly and delivered fresh across all 64 districts of Bangladesh.
            </p>
            {ctr.hotlineText && (
              <p className="inline-flex items-center gap-2 text-xs font-bold" style={{ color: sun }}>
                <Phone className="h-3.5 w-3.5" />
                <span>{ctr.hotlineText}</span>
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: sun }}>
              Market
            </h4>
            <ul className="space-y-2 text-sm text-white/90">
              <li><Link to="/shop" className="transition hover:underline">All Fresh Items</Link></li>
              <li><Link to="/campaigns" className="transition hover:underline">Honey Deals</Link></li>
              <li><Link to="/shop?sort=newest" className="transition hover:underline">New Harvest</Link></li>
              <li><Link to="/updates" className="transition hover:underline">Updates</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: sun }}>
              Account
            </h4>
            <ul className="space-y-2 text-sm text-white/90">
              <li><Link to="/account" className="transition hover:underline">My Profile</Link></li>
              <li><Link to="/wishlist" className="transition hover:underline">Wishlist</Link></li>
              <li><Link to="/track-order" className="transition hover:underline">Track Order</Link></li>
              <li><Link to="/login" className="transition hover:underline">Sign In</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: sun }}>
              Guarantee
            </h4>
            <div className="space-y-2 text-xs text-white/90">
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0" style={{ color: accent }} />
                Fast nationwide home delivery
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: accent }} />
                COD, bKash, Nagad &amp; Card accepted
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/20 pt-6 text-xs text-white/75 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {storeName || 'Citrus Meadow'}. All rights reserved.</p>
          <p>Fresh · Natural · Joyfully Pure</p>
        </div>
      </div>
    </footer>
  );
}
