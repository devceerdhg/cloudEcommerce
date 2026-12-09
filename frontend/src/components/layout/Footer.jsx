import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-gradient-to-b from-ink via-[#28181E] to-[#140D10] text-canvas">
      <div className="mx-auto max-w-7xl px-4 pb-28 pt-12 sm:px-6 md:pb-12 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="font-serif text-2xl font-semibold tracking-tight text-canvas">
              Maison <span className="italic text-rose-brand">Rose</span>
            </Link>
            <p className="text-xs leading-relaxed text-canvas/70">
              Curated everyday essentials, refined tech, and modern wardrobe pieces delivered across Bangladesh.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-canvas/60">Shop</h4>
            <ul className="space-y-2 text-sm text-canvas/85">
              <li><Link to="/shop" className="hover:text-rose-brand transition">All Products</Link></li>
              <li><Link to="/category/electronics" className="hover:text-rose-brand transition">Electronics</Link></li>
              <li><Link to="/category/fashion" className="hover:text-rose-brand transition">Fashion</Link></li>
              <li><Link to="/category/accessories" className="hover:text-rose-brand transition">Accessories</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-canvas/60">Account</h4>
            <ul className="space-y-2 text-sm text-canvas/85">
              <li><Link to="/account" className="hover:text-rose-brand transition">My Profile</Link></li>
              <li><Link to="/login" className="hover:text-rose-brand transition">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-rose-brand transition">Create Account</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-canvas/60">Payments</h4>
            <p className="text-xs leading-relaxed text-canvas/70">
              Cash on Delivery nationwide &amp; SSLCommerz verified online checkout (bKash, Nagad, Visa, Mastercard).
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-canvas/15 pt-6 text-xs text-canvas/55 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Maison Rose. All rights reserved.</p>
          <p>Crafted with care · Dhaka, Bangladesh</p>
        </div>
      </div>
    </footer>
  );
}
