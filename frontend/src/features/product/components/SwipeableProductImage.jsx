import { useRef } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';

/**
 * Swipeable main product image viewer with touch swipe, prev/next arrows,
 * and mobile dot indicators while preserving thumbnail click sync.
 */
export function SwipeableProductImage({
  images = [],
  selectedIdx = 0,
  onSelectIdx,
  alt = '',
  mainImageRef,
  className = 'aspect-[4/5] rounded-3xl border border-line bg-white',
  imgClassName = 'h-full w-full object-cover',
  onImageClick,
  children,
}) {
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  const count = images.length;
  const safeIdx = count > 0 ? Math.min(selectedIdx, count - 1) : 0;

  const goPrev = (e) => {
    e?.stopPropagation();
    if (count <= 1) return;
    onSelectIdx?.((safeIdx - 1 + count) % count);
  };

  const goNext = (e) => {
    e?.stopPropagation();
    if (count <= 1) return;
    onSelectIdx?.((safeIdx + 1) % count);
  };

  const handleTouchStart = (e) => {
    if (count <= 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (count <= 1 || touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    // Only trigger swipe if horizontal movement dominates vertical scroll
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        onSelectIdx?.((safeIdx + 1) % count);
      } else {
        onSelectIdx?.((safeIdx - 1 + count) % count);
      }
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`group relative overflow-hidden select-none ${className}`}
    >
      <img fetchPriority="high" decoding="async"
        ref={mainImageRef}
        src={images[safeIdx]?.url}
        alt={alt}
        onClick={onImageClick}
        className={`${imgClassName} transition-opacity duration-200 ${onImageClick ? 'cursor-zoom-in' : ''}`}
        draggable={false}
      />

      {onImageClick && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onImageClick();
          }}
          aria-label="Zoom image"
          title="Preview image"
          className="absolute bottom-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white/90 text-ink shadow-sm backdrop-blur-sm transition hover:bg-white"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      )}

      {children}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous image"
            className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/90 text-ink shadow-sm backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next image"
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/90 text-ink shadow-sm backdrop-blur-sm transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink/55 px-2.5 py-1 backdrop-blur-sm">
            {images.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
