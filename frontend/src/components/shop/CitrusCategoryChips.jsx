import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';

function getParentId(cat) {
  if (!cat || !cat.parentId) return '';
  if (typeof cat.parentId === 'object') {
    return String(cat.parentId._id || cat.parentId.id || '');
  }
  return String(cat.parentId);
}

/**
 * Single-row, horizontally slideable, optionally sticky Category Chips bar
 * for the Citrus Meadow Archive / Shop page.
 *
 * - Default view (no category selected) shows ONLY main (root) categories.
 * - Multi-layer drill-down: selecting a parent category automatically reveals
 *   its direct subcategories (with a compact Back chip & "All <Parent>" chip).
 *   Selecting a leaf subcategory keeps its siblings visible so switching is fast.
 * - Supports 5 visual designs: 'pill' | 'card' | 'soft' | 'underline' | 'avatar'.
 */
export function CitrusCategoryChips({
  categories = [],
  activeCategorySlug = '',
  totalCount = 0,
  ctr = {},
}) {
  const scrollerRef = useRef(null);
  const stickyRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [stickyTop, setStickyTop] = useState(0);
  const [isStuck, setIsStuck] = useState(false);

  const chipStyle = ctr.archiveChipStyle || 'pill';
  const showImages = ctr.archiveChipShowImages !== false;
  const showArrows = ctr.archiveChipShowArrows !== false;
  const isSticky = Boolean(ctr.archiveChipsSticky);
  const stickyBottomRadius = Math.max(0, Math.min(48, Number(ctr.archiveChipsStickyBottomRadius ?? 16)));
  const autoSub = ctr.archiveChipAutoSubcategories !== false;
  const showBack = ctr.archiveChipShowBackButton !== false;
  const chipRadius = Number(ctr.archiveChipRadius ?? 999);
  const allChipLabel = ctr.archiveAllChipLabel || 'All Fresh';

  const primary = ctr.primaryColor || '#5F9C3F';
  const accent = ctr.accentColor || '#F5BD1E';
  const ink = ctr.inkColor || '#1F3314';
  const muted = ctr.mutedColor || '#4E6542';
  const line = ctr.lineColor || '#D6E4C9';
  const chipBg = ctr.archiveChipBg || '#FFFFFF';
  const chipText = ctr.archiveChipText || (chipStyle === 'pill' ? muted : ink);
  const chipBorder = ctr.archiveChipBorder || line;
  const activeBg = ctr.archiveChipActiveBg || primary;
  const activeText = ctr.archiveChipActiveText || '#FFFFFF';
  const stickyBg = ctr.archiveChipsStickyBg || ctr.bgColor || '#F7FBF3';

  // Build normalized lookup maps for multi-layer category tree
  const { rootCategories, byId, bySlug, childrenMap } = useMemo(() => {
    const idMap = new Map();
    const slugMap = new Map();
    const kidsMap = new Map();

    categories.forEach((cat) => {
      const id = String(cat._id || '');
      if (id) idMap.set(id, cat);
      if (cat.slug) slugMap.set(cat.slug, cat);
    });

    const roots = [];
    categories.forEach((cat) => {
      const pid = getParentId(cat);
      if (pid && idMap.has(pid)) {
        if (!kidsMap.has(pid)) kidsMap.set(pid, []);
        kidsMap.get(pid).push(cat);
      } else {
        roots.push(cat);
      }
    });

    return { rootCategories: roots, byId: idMap, bySlug: slugMap, childrenMap: kidsMap };
  }, [categories]);

  // Compute the current row items (single-row multi-layer drill-down)
  const { backItem, allItem, items, activeSlug } = useMemo(() => {
    const activeCat = activeCategorySlug ? bySlug.get(activeCategorySlug) : null;

    if (!activeCat) {
      return {
        backItem: null,
        allItem: {
          key: '__all__',
          label: `${allChipLabel} (${totalCount})`,
          to: '/shop',
          image: '',
          isActive: true,
        },
        items: rootCategories,
        activeSlug: '',
      };
    }

    if (!autoSub) {
      return {
        backItem: null,
        allItem: {
          key: '__all__',
          label: `${allChipLabel}`,
          to: '/shop',
          image: '',
          isActive: false,
        },
        items: rootCategories,
        activeSlug: activeCat.slug,
      };
    }

    const activeId = String(activeCat._id || '');
    const directChildren = childrenMap.get(activeId) || [];
    const parentId = getParentId(activeCat);
    const parentCat = parentId ? byId.get(parentId) : null;

    // Case B: Selected category HAS direct subcategories -> drill into its children
    if (directChildren.length > 0) {
      const grandParentId = parentCat ? getParentId(parentCat) : '';
      const grandParentCat = grandParentId ? byId.get(grandParentId) : null;
      return {
        backItem: showBack
          ? {
              key: '__back__',
              label: parentCat ? parentCat.name : allChipLabel,
              to: parentCat ? `/category/${encodeURIComponent(parentCat.slug)}` : '/shop',
            }
          : null,
        allItem: {
          key: `__all_${activeCat._id}__`,
          label: `All ${activeCat.name}`,
          to: `/category/${encodeURIComponent(activeCat.slug)}`,
          image: activeCat.image || '',
          isActive: true,
        },
        items: directChildren,
        activeSlug: activeCat.slug,
        _gp: grandParentCat,
      };
    }

    // Case C: Selected category is a LEAF with a parent -> show siblings + Back to parent's parent
    if (parentCat) {
      const grandParentId = getParentId(parentCat);
      const grandParentCat = grandParentId ? byId.get(grandParentId) : null;
      const siblings = childrenMap.get(String(parentCat._id || '')) || [];
      return {
        backItem: showBack
          ? {
              key: '__back__',
              label: grandParentCat ? grandParentCat.name : allChipLabel,
              to: grandParentCat ? `/category/${encodeURIComponent(grandParentCat.slug)}` : '/shop',
            }
          : null,
        allItem: {
          key: `__all_${parentCat._id}__`,
          label: `All ${parentCat.name}`,
          to: `/category/${encodeURIComponent(parentCat.slug)}`,
          image: parentCat.image || '',
          isActive: false,
        },
        items: siblings,
        activeSlug: activeCat.slug,
      };
    }

    // Case D: Root leaf category -> stay on root level with active highlighted
    return {
      backItem: null,
      allItem: {
        key: '__all__',
        label: allChipLabel,
        to: '/shop',
        image: '',
        isActive: false,
      },
      items: rootCategories,
      activeSlug: activeCat.slug,
    };
  }, [activeCategorySlug, allChipLabel, autoSub, byId, bySlug, childrenMap, rootCategories, showBack, totalCount]);

  // Update overflow chevron visibility
  const updateArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    return () => {
      el.removeEventListener('scroll', updateArrows);
      window.removeEventListener('resize', updateArrows);
    };
  }, [updateArrows, items.length, activeCategorySlug, chipStyle]);

  // Auto-scroll active chip into view when navigating
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const activeEl = el.querySelector('[data-chip-active="true"]');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [activeCategorySlug]);

  // Track visible <header> bottom offset synchronously so sticky background & position appear instantaneously
  useEffect(() => {
    if (!isSticky) {
      setStickyTop(0);
      setIsStuck(false);
      return undefined;
    }

    let animRaf = null;
    let animUntil = 0;

    const measure = () => {
      const wrap = stickyRef.current;
      const header = document.querySelector('header');
      let offset = 0;
      if (header) {
        const rect = header.getBoundingClientRect();
        offset = rect.bottom > 0 && rect.top <= 4 ? Math.max(0, Math.round(rect.bottom)) : 0;
      }

      if (wrap) {
        wrap.style.top = `${offset}px`;
        const wr = wrap.getBoundingClientRect();
        const stuckNow = wr.top <= offset + 2 && window.scrollY > 10;
        if (stuckNow) {
          wrap.style.backgroundColor = stickyBg;
          wrap.style.borderBottomColor = line;
          wrap.style.borderBottomLeftRadius = `${stickyBottomRadius}px`;
          wrap.style.borderBottomRightRadius = `${stickyBottomRadius}px`;
        } else {
          wrap.style.backgroundColor = 'transparent';
          wrap.style.borderBottomColor = 'transparent';
          wrap.style.borderBottomLeftRadius = '0px';
          wrap.style.borderBottomRightRadius = '0px';
        }
        setIsStuck((prev) => (prev === stuckNow ? prev : stuckNow));
      }
      setStickyTop((prev) => (prev === offset ? prev : offset));
    };

    const runFollow = (durationMs = 360) => {
      animUntil = Math.max(animUntil, performance.now() + durationMs);
      if (animRaf != null) return;
      const step = () => {
        measure();
        if (performance.now() < animUntil) {
          animRaf = window.requestAnimationFrame(step);
        } else {
          animRaf = null;
        }
      };
      animRaf = window.requestAnimationFrame(step);
    };

    const onScroll = () => {
      measure();
      // Keep tracking briefly while semi-sticky header finishes its CSS slide transition
      runFollow(320);
    };

    const header = document.querySelector('header');
    const onHeaderTransition = () => runFollow(360);

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    if (header) {
      header.addEventListener('transitionstart', onHeaderTransition);
      header.addEventListener('transitionrun', onHeaderTransition);
      header.addEventListener('transitionend', measure);
    }
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (header) {
        header.removeEventListener('transitionstart', onHeaderTransition);
        header.removeEventListener('transitionrun', onHeaderTransition);
        header.removeEventListener('transitionend', measure);
      }
      if (animRaf != null) window.cancelAnimationFrame(animRaf);
    };
  }, [isSticky, stickyBg, line, stickyBottomRadius]);

  // Smooth mouse drag-to-scroll (keeps link clicks clean via drag threshold)
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 5) {
      st.moved = true;
      const el = scrollerRef.current;
      if (el) el.scrollLeft = st.startScrollLeft - dx;
    }
  };

  const endDrag = () => {
    dragStateRef.current.active = false;
  };

  const onClickCapture = (e) => {
    if (dragStateRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.moved = false;
    }
  };

  const scrollByDir = (dir) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(200, el.clientWidth * 0.65), behavior: 'smooth' });
  };

  if (!categories.length) return null;

  // Per-design style builders
  const getChipAppearance = (isAct, isBackBtn = false) => {
    const radiusPx = chipStyle === 'underline' ? 0 : chipStyle === 'card' ? Math.min(chipRadius, 18) : chipRadius;
    if (isBackBtn) {
      return {
        style: {
          borderRadius: `${chipStyle === 'underline' ? 999 : radiusPx}px`,
          backgroundColor: chipStyle === 'soft' ? `${primary}14` : chipBg,
          borderColor: chipBorder,
          color: primary,
        },
        className:
          chipStyle === 'underline'
            ? 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-extrabold transition hover:opacity-85'
            : chipStyle === 'soft'
              ? 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-3.5 py-2 text-xs font-extrabold transition hover:brightness-95'
              : chipStyle === 'card'
                ? 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border px-3 py-2 text-xs font-extrabold transition hover:opacity-85'
                : chipStyle === 'avatar'
                  ? 'inline-flex shrink-0 flex-col items-center gap-1 whitespace-nowrap px-1.5 py-0.5 text-[11px] font-extrabold transition hover:opacity-85'
                  : 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap border-2 px-3 py-1.5 text-xs font-extrabold transition hover:opacity-85',
      };
    }

    if (chipStyle === 'underline') {
      return {
        style: {
          color: isAct ? (ctr.archiveChipActiveBg || primary) : chipText,
          borderBottomColor: isAct ? (ctr.archiveChipActiveBg || primary) : 'transparent',
        },
        className:
          'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 pb-2 pt-1 text-xs font-extrabold transition hover:opacity-85',
      };
    }

    if (chipStyle === 'soft') {
      return {
        style: {
          borderRadius: `${radiusPx}px`,
          backgroundColor: isAct ? activeBg : (ctr.archiveChipBg && ctr.archiveChipBg !== '#FFFFFF' ? ctr.archiveChipBg : `${primary}12`),
          color: isAct ? activeText : chipText,
        },
        className:
          'inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-3.5 py-2 text-xs font-bold transition hover:brightness-95',
      };
    }

    if (chipStyle === 'card') {
      return {
        style: {
          borderRadius: `${radiusPx}px`,
          backgroundColor: isAct ? activeBg : chipBg,
          color: isAct ? activeText : chipText,
          borderColor: isAct ? activeBg : chipBorder,
        },
        className:
          'inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap border px-2.5 py-1.5 pr-3.5 text-xs font-bold transition hover:opacity-90',
      };
    }

    if (chipStyle === 'avatar') {
      return {
        style: {
          color: isAct ? (ctr.archiveChipActiveBg || primary) : chipText,
        },
        className:
          'group inline-flex shrink-0 flex-col items-center gap-1 whitespace-nowrap px-1 py-0.5 text-[11px] font-bold transition',
      };
    }

    // Default: 'pill'
    return {
      style: {
        borderRadius: `${radiusPx}px`,
        backgroundColor: isAct ? activeBg : chipBg,
        color: isAct ? activeText : chipText,
        borderColor: isAct ? activeBg : chipBorder,
      },
      className:
        'inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-2 px-3.5 py-1.5 text-xs font-bold transition hover:opacity-90',
    };
  };

  const renderLeadingVisual = (image, isAct, fallbackIcon = false, isBackBtn = false) => {
    if (isBackBtn) {
      if (chipStyle === 'avatar') {
        return (
          <span
            style={{ backgroundColor: `${primary}15`, borderColor: `${primary}40`, color: primary }}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </span>
        );
      }
      return <ArrowLeft className="h-3.5 w-3.5 shrink-0" />;
    }

    if (chipStyle === 'avatar') {
      return (
        <span
          style={{
            borderColor: isAct ? activeBg : chipBorder,
            backgroundColor: isAct ? activeBg : chipBg,
            color: isAct ? activeText : primary,
          }}
          className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 p-0.5 transition group-hover:scale-105"
        >
          {image && showImages ? (
            <img src={image} alt="" className="h-full w-full rounded-full object-cover" draggable={false} />
          ) : (
            <LayoutGrid className="h-4 w-4" />
          )}
        </span>
      );
    }

    if (!showImages) return null;

    if (image) {
      if (chipStyle === 'card') {
        return (
          <img
            src={image}
            alt=""
            className="h-8 w-8 shrink-0 rounded-lg object-cover"
            draggable={false}
          />
        );
      }
      return (
        <img
          src={image}
          alt=""
          className="h-5 w-5 shrink-0 rounded-full object-cover"
          draggable={false}
        />
      );
    }

    if (fallbackIcon && chipStyle === 'card') {
      return (
        <span
          style={{
            backgroundColor: isAct ? 'rgba(255,255,255,0.22)' : `${primary}14`,
            color: isAct ? activeText : primary,
          }}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
        >
          <LayoutGrid className="h-4 w-4" />
        </span>
      );
    }

    return null;
  };

  const backVisual = backItem ? getChipAppearance(false, true) : null;
  const allVisual = getChipAppearance(allItem.isActive, false);

  return (
    <div
      ref={stickyRef}
      style={
        isSticky
          ? {
              top: `${stickyTop}px`,
              backgroundColor: isStuck ? stickyBg : 'transparent',
              borderBottomColor: isStuck ? line : 'transparent',
              borderBottomLeftRadius: isStuck ? `${stickyBottomRadius}px` : '0px',
              borderBottomRightRadius: isStuck ? `${stickyBottomRadius}px` : '0px',
            }
          : undefined
      }
      className={
        isSticky
          ? `sticky z-30 -mx-3 px-3 py-2 sm:-mx-0 sm:px-0 ${
              isStuck ? 'border-b shadow-sm sm:-mx-4 sm:px-4' : ''
            }`
          : 'relative'
      }
    >
      <div className="relative flex items-center">
        {showArrows && canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollByDir(-1)}
            aria-label="Scroll categories left"
            style={{ backgroundColor: chipBg, borderColor: chipBorder, color: ink }}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-sm transition hover:brightness-95 sm:inline-flex mr-1.5"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        <div
          ref={scrollerRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onClickCapture}
          className={`no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center overflow-x-auto select-none cursor-grab active:cursor-grabbing ${
            chipStyle === 'avatar'
              ? 'gap-3 py-1'
              : chipStyle === 'underline'
                ? 'gap-4 border-b pt-1'
                : 'gap-2 py-0.5'
          }`}
          style={chipStyle === 'underline' ? { borderBottomColor: line } : undefined}
        >
          {backItem && (
            <Link
              key={backItem.key}
              to={backItem.to}
              style={backVisual.style}
              className={backVisual.className}
              draggable={false}
              title={`Back to ${backItem.label}`}
            >
              {renderLeadingVisual('', false, false, true)}
              <span className={chipStyle === 'avatar' ? 'max-w-[70px] truncate' : ''}>{backItem.label}</span>
            </Link>
          )}

          <Link
            key={allItem.key}
            to={allItem.to}
            data-chip-active={allItem.isActive ? 'true' : undefined}
            style={allVisual.style}
            className={allVisual.className}
            draggable={false}
          >
            {renderLeadingVisual(allItem.image, allItem.isActive, true, false)}
            <span className={chipStyle === 'avatar' ? 'max-w-[78px] truncate' : ''}>{allItem.label}</span>
          </Link>

          {items.map((cat) => {
            const isAct = activeSlug === cat.slug;
            const visual = getChipAppearance(isAct, false);
            const hasKids = (childrenMap.get(String(cat._id || '')) || []).length > 0;
            return (
              <Link
                key={cat._id}
                to={`/category/${encodeURIComponent(cat.slug)}`}
                data-chip-active={isAct ? 'true' : undefined}
                style={visual.style}
                className={visual.className}
                draggable={false}
              >
                {renderLeadingVisual(cat.image, isAct, false, false)}
                <span className={chipStyle === 'avatar' ? 'max-w-[78px] truncate' : ''}>{cat.name}</span>
                {autoSub && hasKids && chipStyle !== 'avatar' && (
                  <ChevronRight
                    className="h-3 w-3 shrink-0 opacity-60"
                    style={isAct ? { color: activeText } : { color: accent === activeBg ? ink : muted }}
                  />
                )}
              </Link>
            );
          })}
        </div>

        {showArrows && canScrollRight && (
          <button
            type="button"
            onClick={() => scrollByDir(1)}
            aria-label="Scroll categories right"
            style={{ backgroundColor: chipBg, borderColor: chipBorder, color: ink }}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-sm transition hover:brightness-95 sm:inline-flex ml-1.5"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
