import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Headphones, Globe, Mail, PhoneCall, Share2, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CIRCUITPRO_CONFIG } from '../../utils/siteThemeDefaults';

export function CircuitProFooter() {
  const [email, setEmail] = useState('');
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'electro';
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.circuitpro) || DEFAULT_CIRCUITPRO_CONFIG;
  const wordmark = storeName.trim().split(/\s+/)[0].toLowerCase();

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success('Subscribed! Your ৳500 welcome voucher code: ELECTRO10');
    setEmail('');
  };

  return (
    <footer className="mt-16 bg-white">
      {/* Iconic Full-Width Electro Yellow Newsletter Strip */}
      <div className="bg-[#FED700]">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-4 px-4 py-4.5 sm:px-6 lg:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-3 text-center text-[#333E48] lg:justify-start lg:text-left">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/50">
              <Send className="h-5 w-5" />
            </span>
            <span className="text-[19px] font-medium tracking-tight">
              Sign up to <strong className="font-extrabold">Newsletter</strong>
            </span>
            <span className="text-[13.5px] text-[#333E48]/85">
              ...and receive <strong className="font-extrabold">৳500 coupon for first shopping</strong>
            </span>
          </div>
          <form onSubmit={handleSubscribe} className="flex w-full max-w-[460px] overflow-hidden rounded-full bg-white shadow-2xs">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="h-11 flex-1 bg-transparent px-5 text-[13px] text-[#333E48] placeholder:text-[#8E969E] outline-none"
            />
            <button
              type="submit"
              className="h-11 shrink-0 rounded-r-full bg-[#333E48] px-7 text-[13px] font-extrabold text-white transition hover:bg-[#1E262D]"
            >
              Sign Up
            </button>
          </form>
        </div>
      </div>

      {/* Main White Sitemap Footer */}
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Hotline Block */}
          <div className="space-y-5 lg:col-span-4">
            <Link to="/" className="inline-flex items-baseline">
              <span className="text-[36px] font-black leading-none tracking-[-0.04em] text-[#333E48]">
                {wordmark}
              </span>
              <span className="ml-0.5 inline-block h-2.5 w-2.5 rounded-full bg-[#FED700]" />
            </Link>

            <div className="flex items-start gap-3.5">
              <Headphones className="mt-1 h-10 w-10 shrink-0 text-[#FED700]" strokeWidth={1.6} />
              <div>
                <p className="text-[12px] text-[#76808A]">Got Questions? Call us 24/7!</p>
                <p className="text-[20px] font-semibold tracking-tight text-[#333E48]">
                  {cfg.hotlineText}
                </p>
              </div>
            </div>

            <div className="space-y-1 text-[13px] text-[#5A6570]">
              <p className="font-extrabold text-[#333E48]">Contact Info</p>
              <p>Dhaka, Bangladesh · Insured Nationwide Express Delivery</p>
            </div>

            <div className="flex items-center gap-2.5">
              {[
                { Icon: Globe, label: 'Browse Shop', to: '/shop' },
                { Icon: Share2, label: 'Super Deals', to: '/campaigns' },
                { Icon: Mail, label: 'Track Order', to: '/track-order' },
                { Icon: PhoneCall, label: 'Call Hotline', href: `tel:${(cfg.hotlineText || '').replace(/\s+/g, '')}` },
              ].map(({ Icon, label, to, href }) =>
                to ? (
                  <Link
                    key={label}
                    to={to}
                    title={label}
                    aria-label={label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EAEAEA] text-[#5A6570] transition hover:border-[#FED700] hover:bg-[#FED700] hover:text-[#333E48]"
                  >
                    <Icon className="h-4 w-4" />
                  </Link>
                ) : (
                  <a
                    key={label}
                    href={href}
                    title={label}
                    aria-label={label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EAEAEA] text-[#5A6570] transition hover:border-[#FED700] hover:bg-[#FED700] hover:text-[#333E48]"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                )
              )}
            </div>
          </div>

          {/* Link Columns */}
          <div className="space-y-3 lg:col-span-3">
            <h4 className="text-[14px] font-extrabold text-[#333E48]">Find It Fast</h4>
            <ul className="space-y-2.5 text-[13px] text-[#5A6570]">
              <li><Link to="/shop" className="transition hover:text-[#0062BD]">All Products</Link></li>
              <li><Link to="/campaigns" className="transition hover:text-[#0062BD]">Super Deals &amp; Offers</Link></li>
              <li><Link to="/shop?sort=popular" className="transition hover:text-[#0062BD]">Best Sellers</Link></li>
              <li><Link to="/shop?sort=newest" className="transition hover:text-[#0062BD]">New Arrivals</Link></li>
              <li><Link to="/shop?sort=rating" className="transition hover:text-[#0062BD]">Top Rated Gear</Link></li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h4 className="text-[14px] font-extrabold text-[#333E48]">Customer Care</h4>
            <ul className="space-y-2.5 text-[13px] text-[#5A6570]">
              <li><Link to="/account" className="transition hover:text-[#0062BD]">My Account</Link></li>
              <li><Link to="/track-order" className="transition hover:text-[#0062BD]">Track Your Order</Link></li>
              <li><Link to="/wishlist" className="transition hover:text-[#0062BD]">Wishlist</Link></li>
              <li><Link to="/cart" className="transition hover:text-[#0062BD]">Shopping Cart</Link></li>
              <li><Link to="/checkout" className="transition hover:text-[#0062BD]">Checkout</Link></li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h4 className="text-[14px] font-extrabold text-[#333E48]">Assurance</h4>
            <div className="space-y-2.5 text-[12.5px] text-[#5A6570]">
              <p className="inline-flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0062BD]" />
                100% Authentic &amp; Official Sealed Warranty
              </p>
              <p>7-Day Easy Replacement</p>
              <p>0% EMI on Select Cards</p>
              <p>Cash on Delivery Nationwide</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Payment Badges Bar */}
      <div className="bg-[#EAEAEA] pb-24 md:pb-0">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-3 px-4 py-3.5 text-[12px] text-[#5A6570] sm:flex-row sm:px-6">
          <p>
            &copy; {new Date().getFullYear()} <strong className="font-bold text-[#333E48]">{storeName}</strong> — All Rights Reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[10.5px] font-extrabold uppercase tracking-wider text-[#333E48]">
            {['VISA', 'MasterCard', 'bKash', 'Nagad', 'SSLCommerz', 'COD'].map((badge) => (
              <span key={badge} className="rounded bg-white px-2.5 py-1 shadow-2xs">
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
