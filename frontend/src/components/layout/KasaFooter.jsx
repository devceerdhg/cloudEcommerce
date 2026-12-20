import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Phone, ShieldCheck, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_KASA_CONFIG } from '../../utils/siteThemeDefaults';

export function KasaFooter() {
  const [email, setEmail] = useState('');
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'KASA Atelier';
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.kasa) || DEFAULT_KASA_CONFIG;
  const brandWord = storeName.trim().split(/\s+/)[0].toUpperCase();

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success('Welcome to the Journal! Use code KASA10 for 10% off your first piece.');
    setEmail('');
  };

  return (
    <footer className="mt-20 overflow-hidden bg-[#231F1B] text-[#E8DFD3]">
      {/* Top Editorial Journal Row */}
      <div className="border-b border-white/10">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 sm:px-8 lg:grid-cols-12 lg:items-end">
          <div className="space-y-3 lg:col-span-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#C49B63]">
              The Atelier Journal
            </p>
            <h3 className="kasa-serif text-3xl font-light leading-tight text-[#FFFDF9] sm:text-4xl">
              Receive quiet invitations to seasonal releases &amp;{' '}
              <em className="italic text-[#C49B63]">10% off your first piece.</em>
            </h3>
          </div>
          <div className="lg:col-span-6">
            <form onSubmit={handleSubscribe} className="flex items-center border-b border-[#C49B63]/60 pb-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="w-full bg-transparent text-sm tracking-wide text-[#FFFDF9] placeholder:text-[#9D9082] outline-none"
              />
              <button
                type="submit"
                className="ml-4 inline-flex shrink-0 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C49B63] transition hover:text-[#FFFDF9]"
              >
                Join <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
            <p className="mt-2.5 text-[11px] text-[#9D9082]">
              Complimentary interior lookbooks only. Unsubscribe anytime.
            </p>
          </div>
        </div>
      </div>

      {/* Main Sitemap Columns */}
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <p className="kasa-serif text-3xl font-semibold tracking-[0.24em] text-[#FFFDF9]">
            {brandWord}
          </p>
          <p className="max-w-xs text-[13px] leading-relaxed text-[#B6A99A]">
            Thoughtfully shaped furniture, artisanal ceramics &amp; warm natural textiles designed for tranquil everyday spaces.
          </p>
          <div className="space-y-2 pt-2 text-[12px] text-[#C8BCAE]">
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#C49B63]" /> Dhaka Showroom · Nationwide Delivery
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#C49B63]" /> {cfg.hotlineText}
            </p>
          </div>
        </div>

        <div className="space-y-3.5 lg:col-span-2">
          <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#C49B63]">
            Collections
          </h4>
          <ul className="space-y-2.5 text-[13px] text-[#C8BCAE]">
            <li><Link to="/shop" className="transition hover:text-[#FFFDF9]">All Pieces</Link></li>
            <li><Link to="/shop?sort=newest" className="transition hover:text-[#FFFDF9]">New Editions</Link></li>
            <li><Link to="/shop?sort=popular" className="transition hover:text-[#FFFDF9]">Most Loved</Link></li>
            <li><Link to="/campaigns" className="transition hover:text-[#FFFDF9]">Seasonal Edits</Link></li>
          </ul>
        </div>

        <div className="space-y-3.5 lg:col-span-3">
          <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#C49B63]">
            Client Services
          </h4>
          <ul className="space-y-2.5 text-[13px] text-[#C8BCAE]">
            <li><Link to="/account" className="transition hover:text-[#FFFDF9]">Client Profile</Link></li>
            <li><Link to="/track-order" className="transition hover:text-[#FFFDF9]">Track Your Delivery</Link></li>
            <li><Link to="/wishlist" className="transition hover:text-[#FFFDF9]">Saved Room Board</Link></li>
            <li><Link to="/cart" className="transition hover:text-[#FFFDF9]">Your Selection</Link></li>
            <li><Link to="/checkout" className="transition hover:text-[#FFFDF9]">Concierge Checkout</Link></li>
          </ul>
        </div>

        <div className="space-y-3.5 lg:col-span-3">
          <h4 className="text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#C49B63]">
            Atelier Promise
          </h4>
          <div className="space-y-3 text-[12.5px] leading-relaxed text-[#B6A99A]">
            <p className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#C49B63]" />
              White-glove assembly inside Dhaka &amp; crated insured courier to all 64 districts.
            </p>
            <p className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C49B63]" />
              5-year structural guarantee on solid timber joinery and hardware.
            </p>
          </div>
        </div>
      </div>

      {/* Oversized Architectural Watermark Wordmark */}
      <div className="pointer-events-none select-none overflow-hidden px-4 leading-none">
        <p className="kasa-serif text-center text-[18vw] font-medium leading-[0.78] tracking-[0.18em] text-white/[0.04]">
          {brandWord}
        </p>
      </div>

      {/* Bottom Rule */}
      <div className="border-t border-white/10 pb-24 md:pb-0">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-4 text-[11px] tracking-wider text-[#9D9082] sm:flex-row sm:px-8">
          <p>&copy; {new Date().getFullYear()} {storeName}. Crafted for enduring homes.</p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] font-semibold uppercase tracking-[0.16em]">
            <span>bKash</span>
            <span>·</span>
            <span>Nagad</span>
            <span>·</span>
            <span>VISA / MC</span>
            <span>·</span>
            <span>COD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
