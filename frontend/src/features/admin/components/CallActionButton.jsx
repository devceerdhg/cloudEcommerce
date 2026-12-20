import { PhoneCall, Smartphone } from 'lucide-react';
import { useSoftphoneStore } from '../../../store/softphoneStore';

export function CallActionButton({
  phone,
  orderId = null,
  label = '',
  variant = 'pill', // 'pill' | 'button' | 'inline'
}) {
  const startCall = useSoftphoneStore((s) => s.startCall);

  if (!phone) return null;

  const isButton = variant === 'button';
  const isInline = variant === 'inline';

  const iconBtnSize = isButton ? 'h-8 w-8' : 'h-6 w-6';
  const iconSize = isButton ? 'h-3.5 w-3.5' : 'h-3 w-3';

  return (
    <div
      className="inline-flex max-w-full items-center gap-1"
      onClick={(e) => e.stopPropagation()}
    >
      <span
        className={
          isButton
            ? 'inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs font-semibold text-slate-700'
            : isInline
              ? 'font-mono text-xs font-medium text-slate-700 tabular-nums'
              : 'inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700'
        }
      >
        {label || phone}
      </span>

      <button
        type="button"
        onClick={() => startCall(phone, { orderId })}
        title={`Softphone Call ${phone}`}
        aria-label={`Softphone Call ${phone}`}
        className={`inline-flex ${iconBtnSize} shrink-0 items-center justify-center rounded-lg border border-emerald-200/80 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-600 hover:text-white`}
      >
        <PhoneCall className={iconSize} />
      </button>

      <a
        href={`tel:${phone}`}
        title={`Mobile Call ${phone}`}
        aria-label={`Mobile Call ${phone}`}
        className={`inline-flex ${iconBtnSize} shrink-0 items-center justify-center rounded-lg border border-indigo-200/80 bg-indigo-50 text-indigo-700 transition hover:bg-indigo-600 hover:text-white`}
      >
        <Smartphone className={iconSize} />
      </a>
    </div>
  );
}
