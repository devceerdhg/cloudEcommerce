import { Link } from 'react-router-dom';
import { Crown, ShieldCheck, Truck, Sparkles, RotateCcw } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';

export function VelvetMartFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'VelvetMart';
  const year = new Date().getFullYear();

  return (
    <footer className="mt-14 bg-[#1E1B4B] text-indigo-100">
      <div className="border-b border-white/10">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-4 px-4 py-7 sm:px-6 lg:grid-cols-4">
          {[
            { icon: Crown, title: 'Prime Cashback', sub: 'Earn rewards every order' },
            { icon: Truck, title: 'Express Shipping', sub: 'Free over ৳1,800' },
            { icon: ShieldCheck, title: 'Verified Mall', sub: 'Curated trusted sellers' },
            { icon: RotateCcw, title: 'Easy Exchanges', sub: 'Hassle-free 7 days' },
          ].map(({ icon: Icon, title, sub }) => (
            <div key={title} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D97706]/25 text-[#FCD34D]">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">{title}</p>
                <p className="text-[11px] text-indigo-200">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 text-white">
            <Crown className="h-5 w-5 text-[#FCD34D]" />
            <span className="font-serif text-lg font-bold">{storeName}</span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-indigo-200">
            An elevated department-store marketplace bringing curated essentials, exclusive Prime perks, and swift doorstep service together.
          </p>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Departments</h4>
          <ul className="mt-3 space-y-2 text-xs text-indigo-200">
            <li><Link to="/shop" className="hover:text-[#FCD34D]">All Products</Link></li>
            <li><Link to="/campaigns" className="hover:text-[#FCD34D]">Member Deals</Link></li>
            <li><Link to="/wishlist" className="hover:text-[#FCD34D]">Saved Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-[#FCD34D]">Shopping Bag</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Member Care</h4>
          <ul className="mt-3 space-y-2 text-xs text-indigo-200">
            <li><Link to="/account" className="hover:text-[#FCD34D]">Prime Account</Link></li>
            <li><Link to="/track-order" className="hover:text-[#FCD34D]">Track Order</Link></li>
            <li><Link to="/login" className="hover:text-[#FCD34D]">Sign In</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Join Prime Perks</h4>
          <div className="mt-3 rounded-2xl border border-white/15 bg-white/10 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#FCD34D]">
              <Sparkles className="h-3.5 w-3.5" /> Exclusive Member Code
            </p>
            <p className="mt-1 text-[11px] text-indigo-100">
              Use <span className="font-mono font-bold text-white">PRIME10</span> for instant member savings.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 pb-24 text-center text-[11px] text-indigo-300 md:pb-4">
        © {year} {storeName} · VelvetMart Prime Theme
      </div>
    </footer>
  );
}
