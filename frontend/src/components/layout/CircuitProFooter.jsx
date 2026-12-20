import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, ShieldCheck, Truck, RotateCcw, CreditCard, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';

export function CircuitProFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'CircuitPro';
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="mt-16 bg-[#050507] text-zinc-400">
      {/* Hardware Guarantee Bento Strip */}
      <div className="border-y border-zinc-800/90 bg-[#09090B]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-4 px-4 py-8 sm:px-6 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: 'Official Warranty', sub: '100% serial-verified boxes', glow: 'text-[#00D4FF]' },
            { icon: Truck, title: 'Same-Day Dispatch', sub: 'Dhaka express · 64 districts', glow: 'text-emerald-400' },
            { icon: RotateCcw, title: '7-Day DOA Swap', sub: 'Instant hardware replacement', glow: 'text-amber-400' },
            { icon: CreditCard, title: '0% EMI Ready', sub: 'bKash, Nagad, Cards & COD', glow: 'text-blue-400' },
          ].map(({ icon: Icon, title, sub, glow }) => (
            <div
              key={title}
              className="flex items-start gap-3.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 transition hover:border-zinc-700"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-black ${glow}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-white">
                  {title}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Footer Grid + Firmware / Drop Alert Signup */}
      <div className="mx-auto grid max-w-[1400px] gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-2.5 text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#00D4FF] text-[#09090B]">
              <Cpu className="h-4.5 w-4.5" />
            </span>
            <span className="font-mono text-base font-black tracking-wider">{storeName.toUpperCase()}</span>
          </div>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-zinc-400">
            Precision electronics, audio, smart wearables &amp; pro accessories engineered for modern creators and everyday power users.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-bold text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 cp-led-green" />
            ALL SYSTEMS OPERATIONAL · DISPATCH ACTIVE
          </div>
        </div>

        <div className="lg:col-span-2">
          <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white">
            Hardware
          </h4>
          <ul className="mt-4 space-y-2.5 text-xs">
            <li><Link to="/shop" className="transition hover:text-[#00D4FF]">All Catalog</Link></li>
            <li><Link to="/campaigns" className="transition hover:text-[#00D4FF]">Flash Drops</Link></li>
            <li><Link to="/wishlist" className="transition hover:text-[#00D4FF]">Saved Gear</Link></li>
            <li><Link to="/cart" className="transition hover:text-[#00D4FF]">Cart Summary</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white">
            Support
          </h4>
          <ul className="mt-4 space-y-2.5 text-xs">
            <li><Link to="/account" className="transition hover:text-[#00D4FF]">Member Console</Link></li>
            <li><Link to="/track-order" className="transition hover:text-[#00D4FF]">Track Shipment</Link></li>
            <li><Link to="/login" className="transition hover:text-[#00D4FF]">Sign In / Register</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-4">
          <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white">
            Drop &amp; Voucher Alerts
          </h4>
          <p className="mt-2 text-xs text-zinc-400">
            Get early access to limited hardware restocks and secret codes like <strong className="font-mono text-[#00D4FF]">CIRCUIT10</strong>.
          </p>
          {subscribed ? (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 font-mono text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> SUBSCRIBED TO DROP ALERTS
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="h-10 flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 font-mono text-xs text-white placeholder:text-zinc-500 outline-none focus:border-[#00D4FF]"
              />
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-4 font-mono text-[11px] font-black uppercase text-[#09090B] transition hover:brightness-110"
              >
                Join <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
          <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[10px] font-bold">
            {['COD', 'bKash', 'Nagad', 'SSLCommerz', 'Visa/MC'].map((p) => (
              <span key={p} className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-300">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-900 py-4 text-center font-mono text-[11px] text-zinc-500">
        © {new Date().getFullYear()} {storeName} · CircuitPro Flagship Tech Theme
      </div>
    </footer>
  );
}
