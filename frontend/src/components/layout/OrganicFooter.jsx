import { Link } from 'react-router-dom';
import { Leaf, Phone, ShieldCheck, Truck } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_ORGANIC_CONFIG } from '../../utils/siteThemeDefaults';

export function OrganicFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const org = useAdminMockStore((s) => s.siteThemeConfig?.organic) || DEFAULT_ORGANIC_CONFIG;

  const primary = org.primaryColor || '#1B4332';
  const primaryDark = org.primaryDarkColor || '#122E22';
  const accent = org.accentColor || '#D97706';

  return (
    <footer
      style={{ background: `linear-gradient(180deg, ${primary} 0%, ${primaryDark} 100%)` }}
      className="mt-auto text-[#FAF8F3]"
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-28 pt-14 sm:px-6 md:pb-12 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2 font-serif text-2xl font-bold text-white">
              <Leaf className="h-5 w-5" style={{ color: accent }} />
              <span>{storeName || 'Pure Harvest'}</span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-white/75">
              Trusted farm-direct pure foods, cold-pressed oils, raw honey, desi ghee, and pantry staples delivered nationwide with Cash on Delivery.
            </p>
            {org.hotlineText && (
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Phone className="h-3.5 w-3.5" />
                <span>{org.hotlineText}</span>
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">Shop</h4>
            <ul className="space-y-2 text-sm text-white/85">
              <li><Link to="/shop" className="transition hover:text-amber-300">All Products</Link></li>
              <li><Link to="/campaigns" className="transition hover:text-amber-300">Combo &amp; Offers</Link></li>
              <li><Link to="/shop?sort=newest" className="transition hover:text-amber-300">New Harvest</Link></li>
              <li><Link to="/updates" className="transition hover:text-amber-300">Health Notes</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">Customer Care</h4>
            <ul className="space-y-2 text-sm text-white/85">
              <li><Link to="/account" className="transition hover:text-amber-300">My Account</Link></li>
              <li><Link to="/wishlist" className="transition hover:text-amber-300">Saved Items</Link></li>
              <li><Link to="/login" className="transition hover:text-amber-300">Sign In</Link></li>
              <li><Link to="/register" className="transition hover:text-amber-300">Create Account</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">Freshness &amp; Payment</h4>
            <div className="space-y-2 text-xs text-white/80">
              <p className="flex items-center gap-2"><Truck className="h-4 w-4 shrink-0 text-amber-300" /> Home delivery across all 64 districts</p>
              <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-amber-300" /> COD, bKash, Nagad &amp; Card payments</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/60 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {storeName || 'Pure Harvest'}. All rights reserved.</p>
          <p>Pure · Authentic · Delivered Fresh</p>
        </div>
      </div>
    </footer>
  );
}
