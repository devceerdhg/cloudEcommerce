import { useCallback, useLayoutEffect, useState } from 'react';

function getScrollBounds(el, viewportHeight) {
  let topBound = 0;
  let bottomBound = viewportHeight;
  let parent = el?.parentElement;

  while (parent && parent !== document.body) {
    const style = window.getComputedStyle(parent);
    if (/(auto|scroll|overlay)/.test(style.overflowY)) {
      const r = parent.getBoundingClientRect();
      topBound = Math.max(topBound, r.top);
      bottomBound = Math.min(bottomBound, r.bottom);
    }
    parent = parent.parentElement;
  }

  return { topBound, bottomBound };
}

/**
 * Computes fixed-position coordinates + portal target for dropdowns/pickers so
 * they never stretch page/modal height and auto-flip upward when space below is tight.
 */
export function useFloatingDropdown({
  open,
  rootRef,
  menuRef,
  minWidth = 170,
  fixedWidth = null,
  estimatedHeight = 250,
  maxHeight = 260,
  align = 'left',
  offset = 6,
}) {
  const [state, setState] = useState({
    openUp: false,
    style: null,
    portalTarget: null,
  });

  const updatePosition = useCallback(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const rect = rootEl.getBoundingClientRect();
    const viewportHeight = window.visualViewport?.height || window.innerHeight;
    const viewportWidth = window.visualViewport?.width || window.innerWidth;
    const { topBound, bottomBound } = getScrollBounds(rootEl, viewportHeight);

    const spaceBelow = Math.max(0, Math.min(viewportHeight, bottomBound) - rect.bottom);
    const spaceAbove = Math.max(0, rect.top - Math.max(0, topBound));
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const availableSpace = openUp ? spaceAbove : spaceBelow;
    const crampedBothSides =
      estimatedHeight >= 300 && spaceBelow < estimatedHeight && spaceAbove < estimatedHeight;

    const maxAllowedHeight = Math.max(160, Math.min(maxHeight, viewportHeight - 24));
    const computedMaxHeight = crampedBothSides
      ? maxAllowedHeight
      : Math.max(160, Math.min(maxHeight, availableSpace - 12));

    const width = fixedWidth ? Math.min(fixedWidth, viewportWidth - 24) : Math.max(rect.width, minWidth);
    const maxRight = viewportWidth - 12;
    let left = align === 'right' ? rect.right - width : rect.left;
    if (left + width > maxRight) left = Math.max(12, maxRight - width);
    if (left < 12) left = 12;

    const verticalPos = crampedBothSides
      ? {
          top: Math.max(
            12,
            Math.min(rect.bottom + offset, viewportHeight - Math.min(estimatedHeight, maxAllowedHeight) - 12)
          ),
        }
      : openUp
        ? { bottom: Math.max(12, viewportHeight - rect.top + offset) }
        : { top: Math.min(viewportHeight - 12, rect.bottom + offset) };

    const style = {
      position: 'fixed',
      left,
      width: fixedWidth ? width : undefined,
      minWidth: fixedWidth ? undefined : width,
      maxWidth: viewportWidth - 24,
      maxHeight: computedMaxHeight,
      zIndex: 9999,
      ...verticalPos,
    };

    const portalTarget = rootEl.closest('.admin-shell') || document.body;
    setState({ openUp, style, portalTarget });
  }, [align, estimatedHeight, fixedWidth, maxHeight, minWidth, offset, rootRef]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();

    const handleScrollOrResize = (e) => {
      if (e?.type === 'scroll' && menuRef?.current && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.visualViewport?.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.visualViewport?.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, menuRef, updatePosition]);

  return state;
}
