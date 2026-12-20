import { useEffect, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_KASA_CONFIG } from '../../utils/siteThemeDefaults';

const STORAGE_KEY = 'kasa-welcome-dismissed';

export function KasaWelcomePopup({ suppressed = false }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.kasa) || DEFAULT_KASA_CONFIG;

  useEffect(() => {
    if (suppressed || typeof window === 'undefined') return undefined;
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') return undefined;
    } catch {
      return undefined;
    }
    const timer = setTimeout(() => setOpen(true), 4500);
    return () => clearTimeout(timer);
  }, [suppressed]);

  const dismiss = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore storage restrictions
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success('Invitation sent! Enjoy 10% off with code KASA10');
    dismiss();
  };

  if (!open || suppressed) return null;

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-[#231F1B]/60 p-4 backdrop-blur-xs">
      <div className="kasa-modal-in relative grid max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[6px] border border-[#E5DDD2] bg-[#F7F3ED] shadow-[0_32px_80px_-24px_rgba(35,31,27,0.55)] md:grid-cols-12 md:overflow-hidden">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close invitation"
          className="absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D8CEC0] bg-[#FFFDF9]/90 text-[#2A241E] transition hover:bg-[#231F1B] hover:text-[#F7F3ED]"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>

        {/* Left: Signature Arch Interior Vignette */}
        <div className="hidden bg-[#EFE9DF] p-6 md:col-span-5 md:flex md:items-center md:justify-center">
          <div className="kasa-arch h-full max-h-[340px] w-full overflow-hidden border border-[#DDD1C1] bg-white p-1.5">
            <img
              src={cfg.heroImageUrl}
              alt="KASA Atelier Interior"
              className="kasa-arch h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Right: Editorial First-Order Invitation */}
        <div className="flex flex-col justify-center space-y-5 p-8 sm:p-10 md:col-span-7">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B85D3B]">
            Private Studio Invitation
          </p>
          <h3 className="kasa-serif text-3xl font-medium leading-tight text-[#2A241E] sm:text-[36px]">
            A warmer home begins with <em className="italic text-[#B85D3B]">10% off.</em>
          </h3>
          <p className="text-[13px] leading-relaxed text-[#766A5E]">
            Receive early access to handcrafted small-batch releases, room lookbooks &amp; code{' '}
            <strong className="font-semibold text-[#2A241E]">KASA10</strong> for your first order.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="kasa-underline-input w-full py-2.5 text-sm text-[#2A241E] placeholder:text-[#9D9082]"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#231F1B] py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F7F3ED] transition hover:bg-[#B85D3B]"
            >
              Claim Invitation <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <button
            type="button"
            onClick={dismiss}
            className="text-center text-[11px] tracking-wider text-[#8C7F72] underline-offset-4 hover:text-[#2A241E] hover:underline"
          >
            Continue browsing the studio
          </button>
        </div>
      </div>
    </div>
  );
}
