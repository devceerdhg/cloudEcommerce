import { useEffect, useState } from 'react';
import { useCartStore } from '../../store/cartStore';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';

function FlyingThumbnail({ item }) {
  const [launched, setLaunched] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setLaunched(true));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const dx = item.endX - item.startX;
  const dy = item.endY - item.startY;

  return (
    <div
      style={{
        left: `${item.startX - 28}px`,
        top: `${item.startY - 28}px`,
        transform: launched
          ? `translate3d(${dx}px, ${dy}px, 0) scale(0.22)`
          : 'translate3d(0, 0, 0) scale(1)',
        opacity: launched ? 0.15 : 1,
        transition:
          'transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 650ms cubic-bezier(0.4, 0, 1, 1)',
      }}
      className="pointer-events-none fixed z-[100] h-14 w-14 overflow-hidden rounded-2xl border-2 border-rose-brand bg-white shadow-[0_12px_28px_-4px_rgba(194,89,114,0.45)]"
    >
      <img
        src={item.image || DEFAULT_PRODUCT_IMAGE}
        alt=""
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export function FlyToCartOverlay() {
  const flyingItems = useCartStore((s) => s.flyingItems);

  if (!flyingItems || flyingItems.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]">
      {flyingItems.map((item) => (
        <FlyingThumbnail key={item.id} item={item} />
      ))}
    </div>
  );
}
