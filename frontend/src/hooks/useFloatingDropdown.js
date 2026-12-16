import { useCallback, useLayoutEffect, useState } from 'react';

function getScrollBounds(el) {
  let topBound = 0;
  let bottomBound = window.innerHeight;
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
    const { topBound, bottomBound } = getScrollBounds(rootEl);

    const spaceBelow = Math.max(0, Math.min(window.innerHeight, bottomBound) - rect.bottom);
    const spaceAbove = Math.max(0, rect.top - Math.max(0, topBound));
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const availableSpace = openUp ? spaceAbove : spaceBelow;
    const computedMaxHeight = Math.max(140, Math.min(maxHeight, availableSpace - 12));

    const width = fixedWidth || Math.max(rect.width, minWidth);
    const maxRight = window.innerWidth - 12;
    let left = align === 'right' ? rect.right - width : rect.left;
    if (left + width > maxRight) left = Math.max(12, maxRight - width);
    if (left < 12) left = 12;

    const style = {
      position: 'fixed',
      left,
      width: fixedWidth ? fixedWidth : undefined,
      minWidth: fixedWidth ? undefined : width,
      maxWidth: window.innerWidth - 24,
      maxHeight: computedMaxHeight,
      zIndex: 9999,
      ...(openUp
        ? { bottom: Math.max(12, window.innerHeight - rect.top + offset) }
        : { top: Math.min(window.innerHeight - 12, rect.bottom + offset) }),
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
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, menuRef, updatePosition]);

  return state;
}
