import { useEffect } from 'react';

const SKIP_ATTR = 'data-no-skeleton';

function shouldEnhance(img) {
  if (!img || img.tagName !== 'IMG') return false;
  if (img.hasAttribute(SKIP_ATTR)) return false;
  if (img.getAttribute('fetchpriority') === 'high') return false;
  const src = img.getAttribute('src') || '';
  if (!src || src.startsWith('data:') || src.startsWith('blob:')) return false;
  // Skip tiny UI icons / avatars if explicitly sized small via HTML width attribute
  const wAttr = Number(img.getAttribute('width'));
  if (wAttr > 0 && wAttr <= 40) return false;
  return true;
}

function markLoaded(img) {
  img.removeAttribute('data-img-loading');
  img.setAttribute('data-img-loaded', 'true');
  const parent = img.parentElement;
  if (parent) {
    parent.removeAttribute('data-img-skeleton');
  }
}

function markLoading(img) {
  if (!shouldEnhance(img)) return;
  if (!img.hasAttribute('decoding')) {
    img.setAttribute('decoding', 'async');
  }
  if (!img.hasAttribute('loading')) {
    const rect = img.getBoundingClientRect?.();
    const isNearViewport = rect && rect.top < (window.innerHeight || 800) + 120;
    img.setAttribute('loading', isNearViewport ? 'eager' : 'lazy');
  }
  if (img.complete && img.naturalWidth > 0) {
    markLoaded(img);
    return;
  }
  if (img.getAttribute('data-img-loaded') === 'true') return;
  img.setAttribute('data-img-loading', 'true');
  const parent = img.parentElement;
  const targetParent = parent && parent.tagName === 'PICTURE' ? parent.parentElement : parent;
  // Only show shimmer skeleton on parent when it isn't crowded with other already-loaded images
  if (targetParent) {
    targetParent.setAttribute('data-img-skeleton', 'true');
  }
  // Safety: never leave an image permanently invisible if browser throttles/skips load event
  window.setTimeout(() => {
    if (img.getAttribute('data-img-loading') === 'true' && img.complete) {
      markLoaded(img);
    }
  }, 1500);
}

/**
 * Lightweight storefront image skeleton & smooth lazy-load reveal.
 * Uses a single capturing load/error listener + MutationObserver with zero React re-renders.
 */
export function useStorefrontImageLoader(containerRef) {
  useEffect(() => {
    const root = containerRef?.current;
    if (!root || typeof window === 'undefined') return undefined;

    // Process currently mounted images
    root.querySelectorAll('img').forEach(markLoading);

    const onLoadOrError = (e) => {
      const target = e.target;
      if (!target || target.tagName !== 'IMG') return;
      if (e.type === 'load') {
        markLoaded(target);
      } else {
        target.removeAttribute('data-img-loading');
        const parent = target.parentElement;
        if (parent) parent.removeAttribute('data-img-skeleton');
        if (parent?.tagName === 'PICTURE' && parent.parentElement) {
          parent.parentElement.removeAttribute('data-img-skeleton');
        }
      }
    };

    root.addEventListener('load', onLoadOrError, true);
    root.addEventListener('error', onLoadOrError, true);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.target?.tagName === 'IMG') {
          const img = m.target;
          img.removeAttribute('data-img-loaded');
          markLoading(img);
          continue;
        }
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.tagName === 'IMG') {
            markLoading(node);
          } else if (node.querySelectorAll) {
            node.querySelectorAll('img').forEach(markLoading);
          }
        }
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src'],
    });

    return () => {
      observer.disconnect();
      root.removeEventListener('load', onLoadOrError, true);
      root.removeEventListener('error', onLoadOrError, true);
    };
  }, [containerRef]);
}
