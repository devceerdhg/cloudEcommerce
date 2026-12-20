import { Link } from 'react-router-dom';
import { Phone, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_HARVEST_CONFIG } from '../../utils/siteThemeDefaults';

export function HarvestFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const hrv = useAdminMockStore((s) => s.siteThemeConfig?.harvest) || DEFAULT_HARVEST_CONFIG;

  const primary = hrv.primaryColor || '#059669';
  const secondary = hrv.secondaryColor || '#0D9488';
  const accent = hrv.accentColor || '#F59E0B';
  const coral = hrv.coralColor || '#F43F5E';

  return (
    <footer
      style={{
        background: `linear-gradient(135deg, #064E3B 0%, #0F5257 52%, #4C1D43 100%)`,
      }}
      className="mt-auto text-white"
    >
      {/* Top Rainbow Accent Line */}
      <div
        className="h-1.5 w-full"
        style={{ background: `linear-gradient(90deg, ${primary}, ${secondary}, ${accent}, ${coral})` }}
      />

      <div className="mx-auto max-w-[1400px] px-4 pb-28 pt-14 sm:px-6 md:pb-12 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2 font-serif text-2xl font-bold text-white">
              <span
                style={{ background: `linear-gradient(135deg, ${accent}, ${coral})` }}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
              >
                <Sparkles className="h-5 w-5" />
              </span>
              <span>{storeName || 'Mango Berry'}</span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-white/80">
              Colorful, authentic organic essentials sourced with care and delivered fresh across all 64 districts of Bangladesh.
            </p>
            {hrv.hotlineText && (
              <p className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                <Phone className="h-3.5 w-3.5" />
                <span>{hrv.hotlineText}</span>
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
              Explore
            </h4>
            <ul className="space-y-2 text-sm text-white/85">
              <li><Link to="/shop" className="transition hover:text-amber-200">All Harvest</Link></li>
              <li><Link to="/campaigns" className="transition hover:text-amber-200">Combo Offers</Link></li>
              <li><Link to="/shop?sort=newest" className="transition hover:text-amber-200">New Drops</Link></li>
              <li><Link to="/updates" className="transition hover:text-amber-200">Journal</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
              Account
            </h4>
            <ul className="space-y-2 text-sm text-white/85">
              <li><Link to="/account" className="transition hover:text-amber-200">My Profile</Link></li>
              <li><Link to="/wishlist" className="transition hover:text-amber-200">Wishlist</Link></li>
              <li><Link to="/track-order" className="transition hover:text-amber-200">Track Order</Link></li>
              <li><Link to="/login" className="transition hover:text-amber-200">Sign In</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
              Fresh Delivery
            </h4>
            <div className="space-y-2 text-xs text-white/85">
              <p className="flex items-center gap-2"><Truck className="h-4 w-4 shrink-0 text-emerald-300" /> Fast delivery to all 64 districts</p>
              <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-amber-300" /> COD, bKash, Nagad &amp; Card</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {storeName || 'Mango Berry'}. All rights reserved.</p>
          <p>Vibrant · Organic · Pure</p>
        </div>
      </div>
    </footer>
  );
}
