import { Link } from 'react-router-dom';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_FASHION_CONFIG } from '../../utils/siteThemeDefaults';

export function FashionFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const fsh = useAdminMockStore((s) => s.siteThemeConfig?.fashion) || DEFAULT_FASHION_CONFIG;

  const ink = fsh.inkColor || '#141414';
  const canvas = fsh.canvasColor || '#FAF8F5';
  const accent = fsh.accentColor || '#9C7A54';

  return (
    <footer
      style={{ backgroundColor: ink, color: canvas }}
      className="mt-auto border-t border-white/10"
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-28 pt-14 sm:px-6 md:pb-12 lg:px-10">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link
              to="/"
              className="font-serif text-2xl font-medium uppercase tracking-[0.2em] text-white"
            >
              {storeName || 'ATELIER'}
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-white/65">
              Curated seasonal collections designed for timeless silhouettes, effortless wear, and nationwide doorstep delivery.
            </p>
            <div
              style={{ backgroundColor: accent }}
              className="h-0.5 w-10"
            />
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/50">
              Collections
            </h4>
            <ul className="space-y-2.5 text-xs uppercase tracking-[0.12em] text-white/80">
              <li><Link to="/shop" className="transition hover:text-white">All Pieces</Link></li>
              <li><Link to="/shop?sort=newest" className="transition hover:text-white">New Arrivals</Link></li>
              <li><Link to="/campaigns" className="transition hover:text-white">Seasonal Edit</Link></li>
              <li><Link to="/updates" className="transition hover:text-white">Journal</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/50">
              Client Care
            </h4>
            <ul className="space-y-2.5 text-xs uppercase tracking-[0.12em] text-white/80">
              <li><Link to="/account" className="transition hover:text-white">My Account</Link></li>
              <li><Link to="/wishlist" className="transition hover:text-white">Saved Pieces</Link></li>
              <li><Link to="/login" className="transition hover:text-white">Sign In</Link></li>
              <li><Link to="/register" className="transition hover:text-white">Create Account</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/50">
              Delivery &amp; Payment
            </h4>
            <p className="text-xs leading-relaxed text-white/65">
              Express shipping across all 64 districts of Bangladesh. Cash on Delivery, bKash, Nagad, and card payments accepted.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-[11px] uppercase tracking-[0.14em] text-white/50 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {storeName || 'ATELIER'}. All rights reserved.</p>
          <p>Dhaka, Bangladesh</p>
        </div>
      </div>
    </footer>
  );
}
