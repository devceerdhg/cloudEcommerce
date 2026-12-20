import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Feather, Gift, Phone, ShieldCheck, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_FOLIO_CONFIG } from '../../utils/siteThemeDefaults';

export function FolioFooter() {
  const [email, setEmail] = useState('');
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'Folio & Quill';
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.folio) || DEFAULT_FOLIO_CONFIG;

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success('Subscribed to the Reading Letter! Use code FOLIO10 for 10% off your first stack.');
    setEmail('');
  };

  return (
    <footer className="mt-20 bg-[#142B24] text-[#FBF9F4]">
      {/* Gold-Foil Framed Reading Letter Banner */}
      <div className="border-b border-[#B8863B]/35 bg-[#1E3F35]">
        <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
          <div className="folio-plate-frame flex flex-col items-center justify-between gap-6 rounded-[2px] bg-[#142B24] px-6 py-8 lg:flex-row lg:px-10">
            <div className="space-y-2 text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.28em] text-[#E6C380]">
                <Feather className="h-3.5 w-3.5" /> The Monthly Reading Letter
              </span>
              <h3 className="folio-serif text-2xl font-bold text-[#FBF9F4] sm:text-3xl">
                Dispatches on new editions &amp; <em className="italic text-[#E6C380]">10% off your first stack.</em>
              </h3>
            </div>
            <form onSubmit={handleSubscribe} className="flex w-full max-w-md overflow-hidden rounded-[2px] border border-[#B8863B] bg-[#FBF9F4]">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="h-11 flex-1 bg-transparent px-4 text-[13px] text-[#1C2321] placeholder:text-[#7E827D] outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-11 shrink-0 items-center gap-1.5 bg-[#9B2C2C] px-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#FBF9F4] transition hover:bg-[#7D2222]"
              >
                Subscribe <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Library Columns */}
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#B8863B] text-[#E6C380]">
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="folio-serif text-2xl font-bold text-[#FBF9F4]">{storeName}</span>
          </Link>
          <p className="max-w-xs text-[13px] leading-relaxed text-[#CFC8B6]">
            An independent bookshop and fine stationery house curating timeless literature, artisan paper goods, and thoughtful gifts for lifelong readers.
          </p>
          <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#E6C380]">
            <Phone className="h-3.5 w-3.5" /> {cfg.hotlineText}
          </p>
        </div>

        <div className="space-y-3 lg:col-span-2">
          <h4 className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#E6C380]">The Stacks</h4>
          <ul className="space-y-2.5 text-[13px] text-[#CFC8B6]">
            <li><Link to="/shop" className="transition hover:text-[#FBF9F4]">All Titles &amp; Goods</Link></li>
            <li><Link to="/shop?sort=newest" className="transition hover:text-[#FBF9F4]">New Releases</Link></li>
            <li><Link to="/shop?sort=popular" className="transition hover:text-[#FBF9F4]">Bestsellers</Link></li>
            <li><Link to="/campaigns" className="transition hover:text-[#FBF9F4]">Book Club Bundles</Link></li>
          </ul>
        </div>

        <div className="space-y-3 lg:col-span-3">
          <h4 className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#E6C380]">Reader Services</h4>
          <ul className="space-y-2.5 text-[13px] text-[#CFC8B6]">
            <li><Link to="/account" className="transition hover:text-[#FBF9F4]">Library Member Card</Link></li>
            <li><Link to="/wishlist" className="transition hover:text-[#FBF9F4]">My Reading List</Link></li>
            <li><Link to="/track-order" className="transition hover:text-[#FBF9F4]">Track Your Parcel</Link></li>
            <li><Link to="/cart" className="transition hover:text-[#FBF9F4]">Your Reading Stack</Link></li>
            <li><Link to="/checkout" className="transition hover:text-[#FBF9F4]">Checkout</Link></li>
          </ul>
        </div>

        <div className="space-y-3 lg:col-span-3">
          <h4 className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#E6C380]">Colophon &amp; Care</h4>
          <div className="space-y-2.5 text-[12.5px] leading-relaxed text-[#CFC8B6]">
            <p className="flex items-start gap-2">
              <Gift className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C380]" />
              Complimentary kraft gift wrapping &amp; brass bookmark included on every parcel.
            </p>
            <p className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C380]" />
              Protected corner-guard packaging with 7-day easy replacement nationwide.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Colophon Strip */}
      <div className="border-t border-[#B8863B]/25 bg-[#0F211B] pb-24 md:pb-0">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-3 px-4 py-4 text-[11.5px] text-[#B7B09E] sm:flex-row sm:px-6">
          <p className="folio-serif italic">
            Printed &amp; bound with care &middot; &copy; {new Date().getFullYear()} {storeName}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#E6C380]">
            <span>bKash</span><span>&middot;</span><span>Nagad</span><span>&middot;</span><span>VISA / MC</span><span>&middot;</span><span>COD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
