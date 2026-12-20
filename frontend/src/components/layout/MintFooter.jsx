import { Link } from 'react-router-dom';
import { ShieldCheck, Sprout, Truck } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MINT_CONFIG } from '../../utils/siteThemeDefaults';

export function MintFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const mnt = useAdminMockStore((s) => s.siteThemeConfig?.mint) || DEFAULT_MINT_CONFIG;

  const tint = mnt.tintColor || '#DCEEE6';
  const line = mnt.lineColor || '#CBE0D5';
  const primary = mnt.primaryColor || '#1C5B47';
  const accent = mnt.accentColor || '#2B9D77';
  const ink = mnt.inkColor || '#132A22';
  const muted = mnt.mutedColor || '#4A685D';

  return (
    <footer
      style={{ backgroundColor: tint, borderColor: line, color: ink }}
      className="mt-auto border-t"
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-28 pt-14 sm:px-6 md:pb-12 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2 font-serif text-2xl font-bold" style={{ color: primary }}>
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white shadow-2xs" style={{ color: accent }}>
                <Sprout className="h-5 w-5" />
              </span>
              <span>{storeName || 'Botanica'}</span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed" style={{ color: muted }}>
              Calm, thoughtfully curated everyday essentials with fresh design, careful packaging, and reliable delivery nationwide.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: primary }}>
              Explore
            </h4>
            <ul className="space-y-2 text-sm" style={{ color: muted }}>
              <li><Link to="/shop" className="transition hover:text-[#1C5B47]">All Products</Link></li>
              <li><Link to="/shop?sort=newest" className="transition hover:text-[#1C5B47]">New Arrivals</Link></li>
              <li><Link to="/campaigns" className="transition hover:text-[#1C5B47]">Bundle Offers</Link></li>
              <li><Link to="/updates" className="transition hover:text-[#1C5B47]">Journal</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: primary }}>
              Account
            </h4>
            <ul className="space-y-2 text-sm" style={{ color: muted }}>
              <li><Link to="/account" className="transition hover:text-[#1C5B47]">My Profile</Link></li>
              <li><Link to="/wishlist" className="transition hover:text-[#1C5B47]">Saved Items</Link></li>
              <li><Link to="/track-order" className="transition hover:text-[#1C5B47]">Track Order</Link></li>
              <li><Link to="/login" className="transition hover:text-[#1C5B47]">Sign In</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: primary }}>
              Promise
            </h4>
            <div className="space-y-2 text-xs" style={{ color: muted }}>
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0" style={{ color: accent }} />
                All 64 districts fast home delivery
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: accent }} />
                Cash on Delivery, bKash, Nagad &amp; Cards
              </p>
            </div>
          </div>
        </div>

        <div
          style={{ borderColor: line, color: muted }}
          className="mt-10 flex flex-col items-center justify-between gap-3 border-t pt-6 text-xs sm:flex-row"
        >
          <p>&copy; {new Date().getFullYear()} {storeName || 'Botanica'}. All rights reserved.</p>
          <p>Freshly curated · Dhaka, Bangladesh</p>
        </div>
      </div>
    </footer>
  );
}
