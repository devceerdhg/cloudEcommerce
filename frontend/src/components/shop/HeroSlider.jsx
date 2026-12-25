import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../../utils/defaultImages';

const ANIMATION_CLASS = {
  fade: 'animate-hero-fade',
  'slide-left': 'animate-hero-slide-left',
  'zoom-in': 'animate-hero-zoom-in',
  'slide-up': 'animate-hero-slide-up',
};

function SlideLinkWrapper({ linkUrl, children, className }) {
  if (!linkUrl) {
    return <div className={className}>{children}</div>;
  }
  const isExternal = linkUrl.startsWith('http://') || linkUrl.startsWith('https://');
  if (isExternal) {
    return (
      <a href={linkUrl} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={linkUrl} className={className}>
      {children}
    </Link>
  );
}

const DESKTOP_RATIO_CLASS = {
  '16/5.5': 'sm:aspect-[16/7] lg:aspect-[16/5.5]',
  '16/6': 'sm:aspect-[16/7] lg:aspect-[16/6]',
  '16/7': 'sm:aspect-[16/7]',
  '21/9': 'sm:aspect-[21/9]',
  '16/9': 'sm:aspect-[16/9]',
  auto: 'sm:aspect-auto',
};

const MOBILE_RATIO_CLASS = {
  '4/3': 'aspect-[4/3]',
  '1/1': 'aspect-square',
  '16/9': 'aspect-[16/9]',
  '3/4': 'aspect-[3/4]',
  auto: 'aspect-auto',
};

export function HeroSlider({ slides = [], variant = 'default', settings = null }) {
  const isMarketplace = variant === 'marketplace';
  const activeSlides = slides.filter((s) => s.active !== false);
  const autoplay = settings?.autoplay !== false;
  const intervalMs = Math.max(2000, Math.min(12000, (Number(settings?.intervalSec) || 5) * 1000));
  const pauseOnHover = settings?.pauseOnHover !== false;
  const showArrows = settings?.showArrows !== false;
  const showDots = settings?.showDots !== false;
  const desktopRatioCls = DESKTOP_RATIO_CLASS[settings?.desktopRatio || '16/5.5'] || DESKTOP_RATIO_CLASS['16/5.5'];
  const mobileRatioCls = MOBILE_RATIO_CLASS[settings?.mobileRatio || '4/3'] || MOBILE_RATIO_CLASS['4/3'];
  const isAutoDesktop = settings?.desktopRatio === 'auto';
  const isAutoMobile = settings?.mobileRatio === 'auto';
  const borderRadius = settings?.borderRadius !== undefined ? Number(settings.borderRadius) : null;

  const [currentIdx, setCurrentIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  const safeIdx = currentIdx >= activeSlides.length ? 0 : currentIdx;

  useEffect(() => {
    if (!autoplay || activeSlides.length <= 1 || (pauseOnHover && paused)) return;
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % activeSlides.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [autoplay, intervalMs, pauseOnHover, activeSlides.length, paused]);

  if (activeSlides.length === 0) return null;

  const slide = activeSlides[safeIdx];
  const desktopSrc = slide.imageUrl || HERO_BANNER_IMAGE;
  const mobileSrc = slide.mobileImageUrl || desktopSrc;
  const animClass = ANIMATION_CLASS[slide.animation] || ANIMATION_CLASS.fade;

  const goPrev = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setCurrentIdx((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const goNext = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setCurrentIdx((prev) => (prev + 1) % activeSlides.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || activeSlides.length <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (endX === undefined) return;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{
        backgroundColor: slide.bgColor || undefined,
        borderRadius: borderRadius !== null ? `${borderRadius}px` : undefined,
      }}
      className={`group relative overflow-hidden rounded-2xl border border-line bg-ink sm:rounded-3xl ${
        isMarketplace ? 'lg:h-full' : ''
      }`}
    >
      <SlideLinkWrapper
        linkUrl={slide.linkUrl}
        className={
          isMarketplace
            ? 'relative block aspect-[4/3] w-full sm:aspect-[16/8] lg:aspect-auto lg:h-full lg:min-h-[370px]'
            : `relative block w-full ${mobileRatioCls} ${desktopRatioCls}`
        }
      >
        <div key={slide.id} className={`h-full w-full ${animClass}`}>
          <picture className="block h-full w-full">
            <source media="(max-width: 639px)" srcSet={mobileSrc} />
            <img
              fetchPriority="high"
              decoding="async"
              src={desktopSrc}
              alt={slide.title || 'Featured Banner'}
              style={{
                objectFit: slide.imageFit || 'cover',
                objectPosition: slide.imagePosition || 'center',
              }}
              className={`w-full ${
                isAutoMobile ? 'h-auto' : 'h-full'
              } ${isAutoDesktop ? 'sm:h-auto' : 'sm:h-full'}`}
            />
          </picture>

          {slide.showTextOverlay && (
            <>
              <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/45 to-rose-deep/20" />
              <div
                className={`absolute inset-0 flex flex-col justify-center pb-9 sm:pb-0 ${
                  isMarketplace ? 'px-5 sm:px-9 lg:px-10' : 'px-5 sm:px-14 lg:px-16'
                }`}
              >
                <div className="max-w-md space-y-2 sm:max-w-lg sm:space-y-3">
                  {slide.eyebrow && (
                    <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-tint sm:text-xs">
                      <span className="h-px w-4 bg-rose-brand sm:w-5" />
                      {slide.eyebrow}
                    </p>
                  )}

                  {slide.title && (
                    <h1
                      className={`font-serif font-bold leading-tight tracking-tight text-white ${
                        isMarketplace
                          ? 'text-xl sm:text-3xl lg:text-[2rem] lg:leading-[1.15]'
                          : 'text-xl sm:text-4xl lg:text-5xl'
                      }`}
                    >
                      {slide.title}
                    </h1>
                  )}

                  {slide.subtitle && (
                    <p className="line-clamp-2 max-w-sm text-[11px] leading-relaxed text-white/85 sm:max-w-md sm:text-sm">
                      {slide.subtitle}
                    </p>
                  )}

                  {slide.ctaText && (
                    <div className="pt-1 sm:pt-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-white to-rose-tint px-4 py-2 text-[11px] font-semibold text-ink shadow-sm transition group-hover:from-rose-brand group-hover:to-rose-deep group-hover:text-white sm:gap-2 sm:px-6 sm:py-3 sm:text-xs">
                        {slide.ctaText}
                        <ArrowRight strokeWidth={1.5} className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </SlideLinkWrapper>

      {/* Desktop Prev / Next Arrows (hidden on mobile so text is never covered; mobile uses touch swipe + dots) */}
      {showArrows && activeSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="hidden sm:flex absolute left-3 top-1/2 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink opacity-0 shadow-sm backdrop-blur-xs transition group-hover:opacity-100 hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="hidden sm:flex absolute right-3 top-1/2 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink opacity-0 shadow-sm backdrop-blur-xs transition group-hover:opacity-100 hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}

      {/* Pill Indicator Dots */}
      {showDots && activeSlides.length > 1 && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink/30 px-2.5 py-1.5 backdrop-blur-xs sm:bottom-4">
          {activeSlides.map((sl, idx) => (
            <button
              key={sl.id}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCurrentIdx(idx);
              }}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIdx ? 'w-5 bg-white sm:w-6' : 'w-1.5 bg-white/55 hover:bg-white/80 sm:w-2'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
