import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Phone, PhoneCall, Smartphone } from 'lucide-react';
import { useSoftphoneStore } from '../../../store/softphoneStore';

export function CallActionButton({
  phone,
  orderId = null,
  label = '',
  variant = 'pill', // 'pill' | 'button' | 'inline'
  showDirectSoftphone = false,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const startCall = useSoftphoneStore((s) => s.startCall);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  if (!phone) return null;

  return (
    <div
      ref={wrapRef}
      className="relative inline-flex items-center gap-1"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={
          variant === 'button'
            ? 'inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50'
            : variant === 'inline'
              ? 'inline-flex items-center gap-1 font-mono text-xs font-medium text-indigo-600 hover:underline'
              : 'inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100'
        }
      >
        <Phone className={variant === 'button' ? 'h-3.5 w-3.5 text-indigo-600' : 'h-3 w-3'} />
        <span>{label || phone}</span>
        <ChevronDown className="h-3 w-3 opacity-65" />
      </button>

      {showDirectSoftphone && (
        <button
          type="button"
          onClick={() => startCall(phone, { orderId })}
          title={`Softphone Call ${phone}`}
          className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
        >
          <PhoneCall className="h-3 w-3" />
        </button>
      )}

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              startCall(phone, { orderId });
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <PhoneCall className="h-3.5 w-3.5 text-emerald-600" />
            <span>Call via Softphone</span>
          </button>
          <a
            href={`tel:${phone}`}
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Smartphone className="h-3.5 w-3.5 text-indigo-600" />
            <span>Call on Mobile</span>
          </a>
        </div>
      )}
    </div>
  );
}
