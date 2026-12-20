import { Link } from 'react-router-dom';
import { useAdminMockStore } from '../../store/adminMockStore';

const CURRENT_YEAR = 2026;

export function Footer() {
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName || 'Maison Rose');

  return (
    <footer className="mt-auto border-t border-line bg-gradient-to-b from-ink via-[#281E22] to-[#1A1316] text-canvas antialiased">
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="font-serif text-2xl font-semibold tracking-tight text-canvas">
              {storeName}
            </Link>
            <p className="text-sm leading-relaxed text-canvas/75">
              Curated essentials and modern living collections delivered swiftly across Bangladesh.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-canvas/60">Explore</h4>
            <ul className="space-y-2.5 text-sm text-canvas/85">
              <li><Link to="/shop" className="transition hover:text-rose-brand">Shop All Products</Link></li>
              <li><Link to="/campaigns" className="transition hover:text-rose-brand">Offers &amp; Campaigns</Link></li>
              <li><Link to="/wishlist" className="transition hover:text-rose-brand">Saved Wishlist</Link></li>
              <li><Link to="/track-order" className="transition hover:text-rose-brand">Track Your Order</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-canvas/60">Account</h4>
            <ul className="space-y-2.5 text-sm text-canvas/85">
              <li><Link to="/account" className="transition hover:text-rose-brand">My Account</Link></li>
              <li><Link to="/login" className="transition hover:text-rose-brand">Sign In</Link></li>
              <li><Link to="/register" className="transition hover:text-rose-brand">Create Account</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-canvas/60">Payments &amp; Delivery</h4>
            <p className="text-sm leading-relaxed text-canvas/75">
              Cash on Delivery nationwide &amp; verified online checkout via bKash, Nagad, and SSLCommerz (Visa / Mastercard).
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-canvas/15 pt-6 text-xs text-canvas/60 sm:flex-row">
          <p>&copy; {CURRENT_YEAR} {storeName}. All rights reserved.</p>
          <p>Fast Delivery Across Bangladesh</p>
        </div>
      </div>
    </footer>
  );
}
