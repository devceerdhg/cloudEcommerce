import { useEffect, useState } from 'react';

// Smooth reading-ribbon scroll progress (0..1)
export function useFolioScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const top = window.scrollY || document.documentElement.scrollTop || 0;
      const height =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setProgress(height > 0 ? Math.min(1, Math.max(0, top / height)) : 0);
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

// Gentle parallax depth for book display hero
export function useFolioParallax(factor = 0.05, maxOffset = 32) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const onScroll = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setOffset(Math.min(maxOffset, Math.max(-maxOffset, (window.scrollY || 0) * factor)));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [factor, maxOffset]);

  return offset;
}

// IntersectionObserver page reveal with guaranteed fallback
export function useFolioReveal(containerRef, deps = []) {
  useEffect(() => {
    const root = containerRef?.current || document;
    const els = Array.from(root.querySelectorAll('.folio-reveal'));
    if (els.length === 0) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('folio-revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('folio-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );

    els.forEach((el) => observer.observe(el));
    const timer = setTimeout(() => {
      els.forEach((el) => el.classList.add('folio-revealed'));
    }, 1000);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
