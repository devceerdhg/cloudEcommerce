import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, Headphones } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';

export function MegaBazaarFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'MegaBazaar';
  const year = new Date().getFullYear();

  return (
    <footer className="mt-10 bg-[#111827] text-slate-300">
      {/* Top Crimson-Orange Trust Bar */}
      <div className="bg-[#EE4D2D] text-white">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-4 px-4 py-4 sm:px-6 lg:grid-cols-4">
          {[
            { icon: Truck, title: 'Express Delivery', sub: 'All 64 districts' },
            { icon: ShieldCheck, title: 'Buyer Protection', sub: '100% verified sellers' },
            { icon: RotateCcw, title: '7-Day Easy Return', sub: 'Fast refund policy' },
            { icon: Headphones, title: '24/7 Support', sub: 'Instant order help' },
          ].map(({ icon: Icon, title, sub }) => (
            <div key={title} className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white/20">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold">{title}</p>
                <p className="text-[11px] text-white/85">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="text-lg font-black text-white">{storeName}</p>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Your everyday mega marketplace for unbeatable flash deals, verified brands, and rapid Cash on Delivery.
          </p>
        </div>
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">Shop</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link to="/shop" className="hover:text-[#F97316]">All Products</Link></li>
            <li><Link to="/campaigns" className="hover:text-[#F97316]">Flash Deals</Link></li>
            <li><Link to="/wishlist" className="hover:text-[#F97316]">Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-[#F97316]">Shopping Cart</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">Customer Care</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link to="/track-order" className="hover:text-[#F97316]">Track Order</Link></li>
            <li><Link to="/account" className="hover:text-[#F97316]">My Account</Link></li>
            <li><Link to="/login" className="hover:text-[#F97316]">Sign In / Register</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">Accepted Payments</h4>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
            {['COD', 'bKash', 'Nagad', 'SSLCommerz', 'Visa/Master'].map((m) => (
              <span key={m} className="rounded bg-white/10 px-2.5 py-1 text-white">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 pb-24 text-center text-[11px] text-slate-400 md:pb-4">
        © {year} {storeName}. Powered by MegaBazaar Express Theme.
      </div>
    </footer>
  );
}
