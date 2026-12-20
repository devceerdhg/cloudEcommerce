import { useEffect, useState } from 'react';

// Smooth live scroll progress (0..1) for telemetry bar inside header
export function useScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const next = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setProgress(next);
    };
    const onScroll = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return progress;
}

// Activates IntersectionObserver for all `.cp-reveal` elements inside a container ref
// Includes a 1.2s fallback so nothing ever stays stuck invisible on short/fast jumps.
export function useCircuitReveal(containerRef, deps = []) {
  useEffect(() => {
    const root = containerRef?.current || document;
    const els = Array.from(root.querySelectorAll('.cp-reveal'));
    if (els.length === 0) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('cp-revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('cp-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    els.forEach((el) => observer.observe(el));

    const fallbackTimer = setTimeout(() => {
      els.forEach((el) => el.classList.add('cp-revealed'));
    }, 1200);

    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// Live ticking countdown timer for Flash Drops (ticks every 1s)
export function useFlashCountdown(hoursOffset = 7) {
  const [timeLeft, setTimeLeft] = useState({ h: '06', m: '59', s: '59' });

  useEffect(() => {
    const target = Date.now() + hoursOffset * 3600 * 1000;
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setTimeLeft({ h, m, s });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [hoursOffset]);

  return timeLeft;
}
