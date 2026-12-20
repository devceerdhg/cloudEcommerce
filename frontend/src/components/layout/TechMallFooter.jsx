import { Link } from 'react-router-dom';
import { Cpu, ShieldCheck, Truck, Award, Headphones } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';

export function TechMallFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'NexTech';
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 bg-[#020617] text-slate-400">
      <div className="border-b border-slate-800 bg-[#0F172A]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-4 px-4 py-6 sm:px-6 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: 'Official Warranty', sub: 'Authentic sealed boxes' },
            { icon: Truck, title: 'Same-Day Dispatch', sub: 'Dhaka express courier' },
            { icon: Award, title: 'Verified Sellers', sub: 'QA tested every batch' },
            { icon: Headphones, title: 'Tech Support', sub: 'Dedicated specialists' },
          ].map(({ icon: Icon, title, sub }) => (
            <div key={title} className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3">
              <Icon className="h-5 w-5 shrink-0 text-cyan-400" />
              <div>
                <p className="text-xs font-bold text-white">{title}</p>
                <p className="text-[11px] text-slate-400">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 text-white">
            <Cpu className="h-5 w-5 text-cyan-400" />
            <span className="font-mono text-base font-bold">{storeName}</span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed">
            Built for precision shopping — authentic electronics, accessories, and everyday gear with transparent pricing.
          </p>
        </div>
        <div>
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-white">Catalog</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link to="/shop" className="hover:text-cyan-400">All Products</Link></li>
            <li><Link to="/campaigns" className="hover:text-cyan-400">Tech Deals</Link></li>
            <li><Link to="/wishlist" className="hover:text-cyan-400">Saved Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-cyan-400">Cart Summary</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-white">Account</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link to="/account" className="hover:text-cyan-400">Dashboard</Link></li>
            <li><Link to="/track-order" className="hover:text-cyan-400">Order Tracker</Link></li>
            <li><Link to="/login" className="hover:text-cyan-400">Sign In</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-white">Payments</h4>
          <div className="mt-3 flex flex-wrap gap-2 font-mono text-[10px] font-bold">
            {['COD', 'bKash', 'Nagad', 'SSLCommerz'].map((p) => (
              <span key={p} className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-900 py-4 pb-24 text-center font-mono text-[11px] text-slate-500 md:pb-4">
        © {year} {storeName} · NexTech Mall Theme
      </div>
    </footer>
  );
}
