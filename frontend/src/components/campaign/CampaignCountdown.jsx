import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

function getTimeLeft(endsAt) {
  if (!endsAt) return null;
  const target = new Date(endsAt).getTime();
  if (Number.isNaN(target)) return null;
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { diff, days, hours, minutes, seconds, expired: diff <= 0 };
}

const pad = (n) => String(n).padStart(2, '0');

export function CampaignCountdown({
  endsAt,
  label = 'Offer Ends In',
  styleVariant = 'CARDS',
  themeTokens,
  compact = false,
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!endsAt) return undefined;
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  const left = tick >= 0 ? getTimeLeft(endsAt) : null;

  if (!left) return null;

  if (left.expired) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/40 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
        <Clock className="h-3.5 w-3.5" />
        <span>Campaign Ended</span>
      </div>
    );
  }

  const units = [
    { key: 'D', val: left.days, name: 'Days' },
    { key: 'H', val: left.hours, name: 'Hrs' },
    { key: 'M', val: left.minutes, name: 'Min' },
    { key: 'S', val: left.seconds, name: 'Sec' },
  ];

  if (styleVariant === 'PILL') {
    return (
      <div
        className={`inline-flex flex-wrap items-center gap-2.5 rounded-full px-4 py-2 text-xs font-bold shadow-sm ${
          themeTokens?.countdownBox || 'bg-white text-ink border border-line'
        }`}
      >
        <span className={`inline-flex items-center gap-1.5 uppercase tracking-wider ${themeTokens?.countdownAccent || 'text-rose-brand'}`}>
          <Clock className="h-3.5 w-3.5" />
          {label}
        </span>
        <span className="font-mono text-sm font-extrabold tabular-nums">
          {pad(left.days)}d : {pad(left.hours)}h : {pad(left.minutes)}m : {pad(left.seconds)}s
        </span>
      </div>
    );
  }

  if (styleVariant === 'MINIMAL') {
    return (
      <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-90">
        <Clock className="h-3.5 w-3.5" />
        <span>{label}:</span>
        <span className="font-mono font-bold tabular-nums">
          {pad(left.days)}:{pad(left.hours)}:{pad(left.minutes)}:{pad(left.seconds)}
        </span>
      </div>
    );
  }

  if (styleVariant === 'URGENT') {
    return (
      <div className="inline-flex flex-col gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-90">
          {label}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
          {units.map((u, idx) => (
            <div key={u.key} className="flex items-center gap-1 sm:gap-1.5">
              <div
                className={`flex flex-col items-center justify-center rounded-xl px-1.5 py-1.5 shadow-sm sm:px-2.5 ${
                  compact ? 'min-w-[40px]' : 'min-w-[44px] sm:min-w-[52px]'
                } ${themeTokens?.countdownBox || 'bg-ink text-white'}`}
              >
                <span className={`font-mono font-extrabold tabular-nums leading-none ${compact ? 'text-base' : 'text-lg sm:text-xl'}`}>
                  {pad(u.val)}
                </span>
                <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider opacity-70">
                  {u.name}
                </span>
              </div>
              {idx < units.length - 1 && <span className="font-bold opacity-70">:</span>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default: CARDS
  return (
    <div className="inline-flex flex-col gap-2">
      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] opacity-90">
        <Clock className="h-3.5 w-3.5" />
        {label}
      </span>
      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {units.map((u) => (
          <div
            key={u.key}
            className={`flex flex-col items-center justify-center rounded-2xl shadow-sm ${
              compact ? 'h-12 w-12' : 'h-[52px] w-[52px] sm:h-16 sm:w-16'
            } ${themeTokens?.countdownBox || 'bg-white text-ink border border-line'}`}
          >
            <span className={`font-mono font-extrabold tabular-nums leading-none ${compact ? 'text-base' : 'text-lg sm:text-2xl'}`}>
              {pad(u.val)}
            </span>
            <span className={`mt-1 text-[9px] font-bold uppercase tracking-wider ${themeTokens?.countdownAccent || 'text-rose-brand'}`}>
              {u.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
