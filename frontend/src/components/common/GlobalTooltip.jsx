import { useEffect, useState } from 'react';

export function GlobalTooltip() {
  const [tip, setTip] = useState(null); // { text, x, y, placement }

  useEffect(() => {
    let showTimer = null;
    let activeEl = null;

    const findTooltipTarget = (startEl) => {
      let el = startEl;
      while (el && el !== document.body && el !== document.documentElement) {
        if (el.getAttribute) {
          const existing = el.getAttribute('title');
          if (existing && existing.trim()) {
            // Suppress ugly native browser tooltip permanently on this element
            el.setAttribute('data-tooltip', existing.trim());
            el.removeAttribute('title');
            return el;
          }
          const saved = el.getAttribute('data-tooltip');
          if (saved && saved.trim()) {
            return el;
          }
        }
        el = el.parentElement;
      }
      return null;
    };

    const showForElement = (el) => {
      const text = el.getAttribute('data-tooltip');
      if (!text) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const padding = 10;
      const showBelow = rect.top < 46;
      const centerX = Math.max(padding + 60, Math.min(window.innerWidth - padding - 60, rect.left + rect.width / 2));
      const y = showBelow ? rect.bottom + 8 : rect.top - 8;

      setTip({
        text,
        x: centerX,
        y,
        placement: showBelow ? 'bottom' : 'top',
      });
    };

    const hide = () => {
      if (showTimer) {
        clearTimeout(showTimer);
        showTimer = null;
      }
      activeEl = null;
      setTip(null);
    };

    const onPointerOver = (e) => {
      if (e.pointerType === 'touch') return;
      const target = findTooltipTarget(e.target);
      if (!target) {
        if (activeEl) hide();
        return;
      }
      if (target === activeEl) return;
      if (showTimer) clearTimeout(showTimer);
      activeEl = target;
      showTimer = setTimeout(() => {
        if (activeEl === target && document.contains(target)) {
          showForElement(target);
        }
      }, 120);
    };

    const onPointerOut = (e) => {
      if (!activeEl) return;
      const next = e.relatedTarget;
      if (next && activeEl.contains && activeEl.contains(next)) return;
      hide();
    };

    document.addEventListener('pointerover', onPointerOver, true);
    document.addEventListener('pointerout', onPointerOut, true);
    document.addEventListener('pointerdown', hide, true);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    const onKey = (e) => {
      if (e.key === 'Escape') hide();
    };
    document.addEventListener('keydown', onKey);

    return () => {
      if (showTimer) clearTimeout(showTimer);
      document.removeEventListener('pointerover', onPointerOver, true);
      document.removeEventListener('pointerout', onPointerOut, true);
      document.removeEventListener('pointerdown', hide, true);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  if (!tip) return null;

  return (
    <div
      role="tooltip"
      style={{
        left: `${tip.x}px`,
        top: `${tip.y}px`,
        transform: tip.placement === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
      }}
      className="pointer-events-none fixed z-[9999] max-w-[260px] break-words rounded-lg border border-white/10 bg-[#1F171A]/95 px-2.5 py-1.5 text-center text-[11px] font-medium leading-snug text-[#FAF7F5] shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)] backdrop-blur-sm transition-opacity duration-150"
    >
      {tip.text}
    </div>
  );
}
