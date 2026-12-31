import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ShoppingBag, X } from 'lucide-react';
import {
  BD_64_DISTRICTS_BN,
  DEFAULT_FUNNEL_SOCIAL_PROOF,
  SAMPLE_CUSTOMER_NAMES_BN,
  parseOrderProofSegments,
} from '../../utils/bdDistrictsBn';

function randomInt(min, max) {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}

export function FunnelSocialProofOverlay({
  socialProof = null,
  recentOrders = [],
  hasStickyMobileBar = false,
  hasPreviewBanner = false,
}) {
  const cfg = useMemo(
    () => ({
      ...DEFAULT_FUNNEL_SOCIAL_PROOF,
      ...(socialProof || {}),
    }),
    [socialProof]
  );

  const minVisitors = Math.max(1, Math.min(50000, Number(cfg.visitorMin) || 12));
  const maxVisitors = Math.max(minVisitors, Math.min(50000, Number(cfg.visitorMax) || 48));

  const [visitorDismissed, setVisitorDismissed] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [visitorCount, setVisitorCount] = useState(() => randomInt(minVisitors, maxVisitors));

  const [currentToast, setCurrentToast] = useState(null);
  const [toastVisible, setToastVisible] = useState(false);
  const lastNameRef = useRef('');
  const realIdxRef = useRef(0);

  // Sync visitor count when min/max changes
  useEffect(() => {
    setVisitorCount((prev) => {
      if (prev < minVisitors || prev > maxVisitors) {
        return randomInt(minVisitors, maxVisitors);
      }
      return prev;
    });
  }, [minVisitors, maxVisitors]);

  // Dynamic visitor counter tick
  useEffect(() => {
    if (!cfg.visitorCounterEnabled || visitorDismissed) return undefined;
    const id = setInterval(() => {
      setVisitorCount((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2; // -2..+2
        const next = prev + (delta === 0 ? 1 : delta);
        return Math.max(minVisitors, Math.min(maxVisitors, next));
      });
    }, 4500);
    return () => clearInterval(id);
  }, [cfg.visitorCounterEnabled, visitorDismissed, minVisitors, maxVisitors]);

  // Build order popup pool
  const pool = useMemo(() => {
    if (!cfg.orderPopupEnabled) return null;
    if (cfg.orderPopupMode === 'REAL') {
      const realList = Array.isArray(recentOrders)
        ? recentOrders.filter((o) => o && (o.name || o.district))
        : [];
      return realList.length > 0 ? { kind: 'REAL', items: realList } : null;
    }

    const customNames = Array.isArray(cfg.fakeNames)
      ? cfg.fakeNames.map((n) => String(n || '').trim()).filter(Boolean)
      : [];
    const names = customNames.length > 0 ? customNames : SAMPLE_CUSTOMER_NAMES_BN;

    const customDistricts = Array.isArray(cfg.fakeDistricts)
      ? cfg.fakeDistricts.map((d) => String(d || '').trim()).filter(Boolean)
      : [];
    const districts =
      cfg.useAll64Districts !== false || customDistricts.length === 0
        ? BD_64_DISTRICTS_BN
        : customDistricts;

    return { kind: 'FAKE', names, districts };
  }, [
    cfg.orderPopupEnabled,
    cfg.orderPopupMode,
    cfg.fakeNames,
    cfg.fakeDistricts,
    cfg.useAll64Districts,
    recentOrders,
  ]);

  // Sliding recent order popup loop
  useEffect(() => {
    if (!pool || popupDismissed) {
      setToastVisible(false);
      return undefined;
    }

    const isRandomInterval = Number(cfg.orderPopupIntervalSec) === 0;
    const getNextIntervalMs = () =>
      isRandomInterval
        ? randomInt(5, 25) * 1000
        : Math.max(3, Math.min(120, Number(cfg.orderPopupIntervalSec) || 10)) * 1000;
    const durationMs = Math.max(2, Math.min(30, Number(cfg.orderPopupDurationSec) || 5)) * 1000;
    const initialDelayMs = isRandomInterval
      ? randomInt(3, 6) * 1000
      : Math.min(4000, getNextIntervalMs());

    let cancelled = false;
    let showTimer = null;
    let hideTimer = null;

    const pickNext = () => {
      if (pool.kind === 'REAL') {
        const item = pool.items[realIdxRef.current % pool.items.length];
        realIdxRef.current += 1;
        return {
          name: item?.name || 'একজন ক্রেতা',
          district: item?.district || 'ঢাকা',
        };
      }

      const { names, districts } = pool;
      let chosenName = names[Math.floor(Math.random() * names.length)];
      if (names.length > 1 && chosenName === lastNameRef.current) {
        const filtered = names.filter((n) => n !== lastNameRef.current);
        chosenName = filtered[Math.floor(Math.random() * filtered.length)] || chosenName;
      }
      lastNameRef.current = chosenName;
      const chosenDistrict = districts[Math.floor(Math.random() * districts.length)] || 'ঢাকা';
      return { name: chosenName, district: chosenDistrict };
    };

    const scheduleShow = (delay) => {
      showTimer = setTimeout(() => {
        if (cancelled) return;
        const picked = pickNext();
        setCurrentToast({
          ...picked,
          segments: parseOrderProofSegments(cfg.orderPopupTemplate, picked.name, picked.district),
          id: Date.now(),
        });
        setToastVisible(true);

        hideTimer = setTimeout(() => {
          if (cancelled) return;
          setToastVisible(false);
          scheduleShow(getNextIntervalMs());
        }, durationMs);
      }, delay);
    };

    scheduleShow(initialDelayMs);

    return () => {
      cancelled = true;
      if (showTimer) clearTimeout(showTimer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [pool, popupDismissed, cfg.orderPopupIntervalSec, cfg.orderPopupDurationSec, cfg.orderPopupTemplate]);

  const showVisitor = Boolean(cfg.visitorCounterEnabled && !visitorDismissed);
  const showOrderPopup = Boolean(pool && !popupDismissed && currentToast);

  if (!showVisitor && !showOrderPopup) return null;

  return (
    <>
      {/* Dynamic Live Visitor Counter Pill (Right Edge, 90° Rotated) */}
      {showVisitor && (
        <div
          className="fixed right-0 top-1/2 z-30"
          role="status"
          aria-live="polite"
        >
          <div
            style={{ transform: 'translateX(calc(50% - 18px)) translateY(-50%) rotate(-90deg)' }}
            className="absolute right-0 top-1/2 flex h-9 items-center gap-2 whitespace-nowrap rounded-t-2xl border border-b-0 border-[#E6DCDF] bg-white/95 pl-3 pr-2 text-xs text-[#1F171A] shadow-lg backdrop-blur-md"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <span className="leading-tight">
              <strong className="font-bold tabular-nums text-[#1F171A]">{visitorCount}</strong>{' '}
              <span className="text-[#4F4046]">{cfg.visitorLabel || 'জন এখন এই পেজটি দেখছেন'}</span>
            </span>
            <button
              type="button"
              onClick={() => setVisitorDismissed(true)}
              aria-label="Hide visitor counter"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8A7980] transition hover:bg-[#FAF7F5] hover:text-[#1F171A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sliding Recent Order Notification Toast (Top Center) */}
      {showOrderPopup && (
        <div
          className={`fixed left-1/2 z-30 w-[calc(100vw-1.5rem)] max-w-xs -translate-x-1/2 transition-all duration-500 ease-out sm:max-w-sm ${
            hasPreviewBanner ? 'top-14' : 'top-3'
          } ${
            toastVisible
              ? 'translate-y-0 opacity-100'
              : 'pointer-events-none -translate-y-4 opacity-0'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start gap-3 rounded-2xl border border-[#E6DCDF] bg-white/95 p-3 shadow-[0_14px_34px_rgba(31,23,26,0.14)] backdrop-blur-md">
            {cfg.orderPopupImageUrl ? (
              <img
                src={cfg.orderPopupImageUrl}
                alt={currentToast.name || 'Order'}
                className="h-11 w-11 shrink-0 rounded-xl border border-[#E6DCDF] bg-white object-cover"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShoppingBag className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0 flex-1 pr-1">
              <p className="text-xs font-normal leading-snug text-[#4F4046]">
                {(currentToast.segments || []).map((seg, i) => {
                  if (seg.type === 'name') {
                    return (
                      <strong key={i} className="font-bold text-[#C25972]">
                        {seg.text}
                      </strong>
                    );
                  }
                  if (seg.type === 'district') {
                    return (
                      <span key={i} className="font-normal text-emerald-700">
                        {seg.text}
                      </span>
                    );
                  }
                  return <span key={i}>{seg.text}</span>;
                })}
              </p>
              <div className="mt-1 flex items-center gap-1.5 text-[10.5px] font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Verified Order</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPopupDismissed(true)}
              aria-label="Close order notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8A7980] transition hover:bg-[#FAF7F5] hover:text-[#1F171A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
