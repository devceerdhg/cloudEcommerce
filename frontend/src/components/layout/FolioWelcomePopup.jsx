import { useEffect, useState } from 'react';
import { BookOpen, X, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'folio-exlibris-dismissed';

export function FolioWelcomePopup({ suppressed = false }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');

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
      // ignore
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success('Welcome to Folio & Quill! Use code FOLIO10 for 10% off + a free brass bookmark.');
    dismiss();
  };

  if (!open || suppressed) return null;

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-[#142B24]/65 p-4 backdrop-blur-xs">
      <div className="folio-modal-in folio-plate-frame relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[3px] bg-[#FBF9F4] p-6 text-center shadow-[0_32px_76px_-22px_rgba(15,33,27,0.6)] sm:p-10">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close popup"
          className="absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#DFD9CC] bg-white text-[#1E3F35] transition hover:bg-[#9B2C2C] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Top Burgundy Bookmark Badge */}
        <div className="folio-ribbon mx-auto -mt-12 mb-5 flex h-14 w-10 items-start justify-center pt-3 shadow-md">
          <BookOpen className="h-4 w-4" />
        </div>

        <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#9B2C2C]">
          Ex Libris &middot; Reader&apos;s Invitation
        </p>
        <h3 className="folio-serif mt-2 text-3xl font-bold leading-tight text-[#1E3F35] sm:text-4xl">
          10% off &amp; a <em className="italic text-[#9B2C2C]">free brass bookmark</em>
        </h3>
        <p className="mx-auto mt-3 max-w-sm text-[13.5px] leading-relaxed text-[#666B66]">
          Join our quiet monthly Reading Letter for staff picks, limited clothbound drops &amp; code{' '}
          <strong className="font-bold text-[#1E3F35]">FOLIO10</strong>.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            className="h-11 w-full rounded-[2px] border border-[#B8863B]/60 bg-white px-4 text-center text-sm text-[#1C2321] outline-none focus:border-[#1E3F35]"
          />
          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[2px] bg-[#1E3F35] text-[11px] font-bold uppercase tracking-[0.22em] text-[#FBF9F4] transition hover:bg-[#9B2C2C]"
          >
            Claim Reader Privilege <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <button
          type="button"
          onClick={dismiss}
          className="mt-4 text-[11px] tracking-wide text-[#7D817C] underline-offset-4 hover:text-[#1E3F35] hover:underline"
        >
          No thanks, take me to the shelves
        </button>
      </div>
    </div>
  );
}
