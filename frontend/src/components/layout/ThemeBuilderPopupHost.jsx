import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, Gift, Flame, Crown, Truck, Tag } from 'lucide-react';
import { matchesDisplayCondition, hasCustomBuilderSections } from '../../hooks/useActiveThemeParts';
import { PageBuilderRenderer } from '../../features/cms/builder/PageBuilderRenderer';

function isCoolingDown(popup) {
  const hours = Number(popup?.popupConfig?.frequencyHours ?? 24);
  if (hours <= 0) return false;
  try {
    const raw = localStorage.getItem(`tb_popup_dismissed_${popup._id}`);
    if (!raw) return false;
    return Date.now() - Number(raw) < hours * 3600 * 1000;
  } catch {
    return false;
  }
}

function markDismissed(popup) {
  try {
    localStorage.setItem(`tb_popup_dismissed_${popup._id}`, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export function ThemeBuilderPopupHost({ popups = [] }) {
  const location = useLocation();
  const [activePopup, setActivePopup] = useState(null);

  useEffect(() => {
    if (activePopup) return undefined;
    const eligible = popups.filter(
      (p) =>
        p.status === 'ACTIVE' &&
        matchesDisplayCondition(p, location.pathname) &&
        !isCoolingDown(p)
    );
    if (eligible.length === 0) return undefined;

    const cleanups = [];

    for (const popup of eligible) {
      const trigger = popup.popupConfig?.trigger || 'ON_LOAD';
      if (trigger === 'ON_LOAD') {
        const delayMs = Math.max(1000, Number(popup.popupConfig?.delaySec ?? 4) * 1000);
        const timer = setTimeout(() => {
          if (!isCoolingDown(popup)) setActivePopup((cur) => cur || popup);
        }, delayMs);
        cleanups.push(() => clearTimeout(timer));
      } else if (trigger === 'SCROLL_PCT') {
        const targetPct = Math.min(95, Math.max(10, Number(popup.popupConfig?.scrollPct ?? 40)));
        const onScroll = () => {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          if (max <= 0) return;
          const pct = (window.scrollY / max) * 100;
          if (pct >= targetPct && !isCoolingDown(popup)) {
            setActivePopup((cur) => cur || popup);
          }
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        cleanups.push(() => window.removeEventListener('scroll', onScroll));
      } else if (trigger === 'EXIT_INTENT') {
        const onLeave = (e) => {
          if (e.clientY <= 10 && !isCoolingDown(popup)) {
            setActivePopup((cur) => cur || popup);
          }
        };
        document.addEventListener('mouseout', onLeave);
        cleanups.push(() => document.removeEventListener('mouseout', onLeave));
      }
    }

    return () => cleanups.forEach((fn) => fn());
  }, [popups, location.pathname, activePopup]);

  if (!activePopup) return null;

  const meta = activePopup.builderData?.pageSettings?.designMeta || {};
  const variant = meta.variant || 'welcome-10';
  const accent = meta.accent || '#C25972';
  const surface = meta.surface || '#FFFFFF';
  const ink = meta.ink || '#1F171A';
  const widgets = activePopup.builderData?.sections?.[0]?.columns?.[0]?.widgets || [];
  const badgeText = widgets.find((w) => w.id?.endsWith('_badge'))?.content?.text || 'SPECIAL OFFER';
  const headingText = widgets.find((w) => w.id?.endsWith('_h'))?.content?.text || activePopup.name;
  const bodyHtml = widgets.find((w) => w.id?.endsWith('_p'))?.content?.html || `<p>${activePopup.description}</p>`;
  const ctaText = widgets.find((w) => w.id?.endsWith('_btn'))?.content?.text || 'Shop Now';

  const Icon =
    variant === 'flash-spotlight'
      ? Flame
      : variant === 'vip-dark'
      ? Crown
      : variant === 'free-ship'
      ? Truck
      : variant === 'exit-save'
      ? Tag
      : Gift;

  const handleClose = () => {
    markDismissed(activePopup);
    setActivePopup(null);
  };

  if (hasCustomBuilderSections(activePopup)) {
    return (
      <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4">
        <div className="animate-backdrop-in fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={handleClose} />
        <div
          style={{ backgroundColor: surface, color: ink }}
          className="animate-modal-pop relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-black/10 shadow-2xl"
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close popup"
            className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
          <PageBuilderRenderer builderData={activePopup.builderData} />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4">
      <div className="animate-backdrop-in fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={handleClose} />
      <div
        style={{ backgroundColor: surface, color: ink }}
        className="animate-modal-pop relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-black/10 p-6 text-center shadow-2xl sm:p-9"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close popup"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-black/10 transition hover:bg-black/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          style={{ backgroundColor: accent }}
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md"
        >
          <Icon className="h-7 w-7" />
        </div>

        <p
          style={{ color: variant === 'flash-spotlight' ? '#FDE047' : accent }}
          className="text-[11px] font-extrabold uppercase tracking-[0.2em]"
        >
          {badgeText}
        </p>

        <h3 className="mt-2 font-serif text-2xl font-bold leading-snug sm:text-3xl">
          {headingText}
        </h3>

        <div
          className="mt-2.5 text-sm opacity-85"
          dangerouslySetInnerHTML={{ __html: bodyHtml }}
        />

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            to="/shop"
            onClick={handleClose}
            style={{ backgroundColor: accent }}
            className="flex h-12 w-full items-center justify-center rounded-full text-xs font-extrabold uppercase tracking-[0.16em] text-white shadow-md transition hover:opacity-95"
          >
            {ctaText}
          </Link>
          <button
            type="button"
            onClick={handleClose}
            className="text-xs font-semibold opacity-65 hover:opacity-100"
          >
            No thanks, continue browsing
          </button>
        </div>
      </div>
    </div>
  );
}
