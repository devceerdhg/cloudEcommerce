import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight, ShoppingCart, Trash2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useWishlistStore } from '../../store/wishlistStore';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { ProductCard } from '../../components/shop/ProductCard';

const getProductImage = (product) => {
  if (product?.images?.length > 0) {
    const primary = product.images.find((i) => i.isPrimary) || product.images[0];
    return typeof primary === 'string' ? primary : primary?.url || DEFAULT_PRODUCT_IMAGE;
  }
  return product?.image || DEFAULT_PRODUCT_IMAGE;
};

const getProductPrice = (product) => Number(product?.discountPrice ?? product?.basePrice ?? 0);

const getProductStock = (product) => {
  if (Array.isArray(product?.variants) && product.variants.length > 0) {
    return product.variants.some((v) => (v.stockQuantity ?? 1) > 0);
  }
  if (typeof product?.stockQuantity === 'number') {
    return product.stockQuantity > 0;
  }
  return true;
};

export function WishlistPage() {
  const items = useWishlistStore((s) => s.items);
  const toggleItem = useWishlistStore((s) => s.toggleItem);
  const clearWishlist = useWishlistStore((s) => s.clearWishlist);
  const addItem = useCartStore((s) => s.addItem);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const roseCfg = useAdminMockStore((s) => s.siteThemeConfig?.default) || {};
  const meta = getThemePageMeta(activeTheme);
  const isDefaultTheme = activeTheme === 'default';
  const isDefaultOrFashion = isDefaultTheme || activeTheme === 'fashion';

  const [busyId, setBusyId] = useState('');
  const [addingAll, setAddingAll] = useState(false);

  const layoutStyle = isDefaultTheme ? roseCfg.wishlistLayoutStyle || 'editorial-grid' : 'editorial-grid';
  const isListLayout = layoutStyle === 'boutique-list';
  const isBannerLayout = layoutStyle === 'split-banner';
  const colsDesktop = Number(roseCfg.wishlistColsDesktop) || 4;
  const gridColsClass =
    colsDesktop === 2
      ? 'lg:grid-cols-2'
      : colsDesktop === 3
        ? 'lg:grid-cols-3'
        : colsDesktop === 5
          ? 'lg:grid-cols-5'
          : 'lg:grid-cols-4';

  const eyebrowText = isDefaultTheme
    ? roseCfg.wishlistEyebrow || `${meta.brandLabel} · Saved Pieces`
    : `${meta.brandLabel} · Saved Pieces`;
  const titleText = (isDefaultTheme && roseCfg.wishlistTitle) || 'Wishlist';
  const subtitleText =
    (isDefaultTheme && roseCfg.wishlistSubtitle) ||
    'Your favorite picks saved in one place for fast checkout.';
  const emptyTitleText = (isDefaultTheme && roseCfg.wishlistEmptyTitle) || 'Your wishlist is empty';
  const emptySubtitleText =
    (isDefaultTheme && roseCfg.wishlistEmptySubtitle) ||
    'Tap the heart icon on any product to save it here for later.';
  const emptyBtnLabel = (isDefaultTheme && roseCfg.wishlistEmptyBtnLabel) || 'Explore Shop';

  const showAddAllBtn = isDefaultTheme ? roseCfg.wishlistShowAddAllBtn !== false : false;
  const showClearBtn = isDefaultTheme ? roseCfg.wishlistShowClearBtn !== false : false;
  const showSummaryValue = isDefaultTheme ? roseCfg.wishlistShowSummaryValue !== false : false;

  const totalSavedValue = items.reduce((sum, p) => sum + getProductPrice(p), 0);

  const handleMoveToCart = async (product, removeAfter = false) => {
    setBusyId(product._id);
    try {
      const variant = product?.variants?.[0] || null;
      await addItem({ product, variant, quantity: 1 }, isAuthenticated);
      if (removeAfter) {
        await toggleItem(product, isAuthenticated);
      }
      toast.success(`Added "${product.title}" to cart`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not add item to cart');
    } finally {
      setBusyId('');
    }
  };

  const handleRemove = async (product) => {
    setBusyId(product._id);
    try {
      await toggleItem(product, isAuthenticated);
      toast.success('Removed from wishlist');
    } catch {
      toast.error('Could not remove item');
    } finally {
      setBusyId('');
    }
  };

  const handleAddAllToCart = async () => {
    if (items.length === 0) return;
    setAddingAll(true);
    let addedCount = 0;
    try {
      for (const product of items) {
        if (!getProductStock(product)) continue;
        try {
          await addItem(
            { product, variant: product?.variants?.[0] || null, quantity: 1 },
            isAuthenticated
          );
          addedCount += 1;
        } catch {
          // continue with remaining items
        }
      }
      if (addedCount > 0) {
        toast.success(`${addedCount} item${addedCount > 1 ? 's' : ''} added to cart`);
      } else {
        toast.error('No in-stock items could be added');
      }
    } finally {
      setAddingAll(false);
    }
  };

  const renderEmptyState = () => (
    <div className={`mx-auto max-w-lg p-12 text-center ${meta.cardClass}`}>
      <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center ${meta.emptyIconClass}`}>
        <Heart className="h-7 w-7" />
      </div>
      <h2 className={`text-2xl ${meta.headingClass}`}>{emptyTitleText}</h2>
      <p className="mt-2 text-sm text-ink-muted">{emptySubtitleText}</p>
      <Link
        to="/shop"
        className={`mt-6 inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
      >
        {emptyBtnLabel} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );

  // ==================== DESIGN 2: BOUTIQUE ATELIER LIST ====================
  if (isListLayout) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2 border-b border-line pb-6 text-center">
          <p className={meta.eyebrowClass}>{eyebrowText}</p>
          <h1 className={`text-3xl sm:text-4xl ${meta.headingClass}`}>
            {titleText} ({items.length})
          </h1>
          <p className="mx-auto max-w-md text-xs text-ink-muted sm:text-sm">{subtitleText}</p>
          {items.length > 0 && (showSummaryValue || showAddAllBtn || showClearBtn) && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-3">
              {showSummaryValue && (
                <span className="rounded-full bg-rose-tint px-3.5 py-1.5 text-xs font-bold text-rose-deep">
                  Total Value: {formatPrice(totalSavedValue)}
                </span>
              )}
              {showAddAllBtn && (
                <button
                  type="button"
                  disabled={addingAll}
                  onClick={handleAddAllToCart}
                  className={`inline-flex h-9 items-center gap-1.5 px-5 text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${meta.buttonPrimary}`}
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  {addingAll ? 'Adding...' : 'Add All to Cart'}
                </button>
              )}
              {showClearBtn && (
                <button
                  type="button"
                  onClick={() => {
                    clearWishlist();
                    toast.success('Wishlist cleared');
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[11px] font-semibold text-ink-muted transition hover:border-rose-brand hover:text-rose-brand"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear All
                </button>
              )}
            </div>
          )}
        </div>

        {items.length === 0 ? (
          renderEmptyState()
        ) : (
          <div className="space-y-3">
            {items.map((product) => {
              const price = getProductPrice(product);
              const regularPrice = Number(product?.basePrice ?? price);
              const hasDiscount = regularPrice > price;
              const inStock = getProductStock(product);
              const isBusy = busyId === product._id;

              return (
                <div
                  key={product._id}
                  className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-3.5 transition hover:border-rose-brand/40 sm:flex-row sm:items-center sm:p-4"
                >
                  <Link
                    to={`/products/${product.slug || product._id}`}
                    className="flex min-w-0 flex-1 items-center gap-4"
                  >
                    <img
                      src={getProductImage(product)}
                      alt={product.title}
                      className="h-24 w-20 shrink-0 rounded-xl border border-line object-cover sm:h-24 sm:w-20"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-serif text-base font-semibold text-ink sm:text-lg">
                        {product.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-rose-brand">
                          {formatPrice(price)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-ink-muted line-through">
                            {formatPrice(regularPrice)}
                          </span>
                        )}
                      </div>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          inStock
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-tint text-rose-deep'
                        }`}
                      >
                        {inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>
                  </Link>

                  <div className="flex items-center gap-2 sm:shrink-0">
                    <button
                      type="button"
                      disabled={!inStock || isBusy}
                      onClick={() => handleMoveToCart(product, false)}
                      className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 px-5 text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-50 sm:flex-none ${meta.buttonPrimary}`}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {isBusy ? '...' : 'Add to Cart'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(product)}
                      title="Remove from wishlist"
                      aria-label="Remove from wishlist"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-canvas text-ink-muted transition hover:border-rose-brand hover:bg-rose-tint hover:text-rose-brand disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ==================== DESIGN 3: CURATED HERO BANNER ====================
  if (isBannerLayout) {
    return (
      <div className="space-y-7">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-ink to-rose-deep px-6 py-8 text-white shadow-sm sm:px-10 sm:py-9">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-xs">
                <Sparkles className="h-3 w-3 text-rose-tint" /> {eyebrowText}
              </p>
              <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
                {titleText} ({items.length})
              </h1>
              <p className="max-w-lg text-xs text-white/80 sm:text-sm">{subtitleText}</p>
            </div>
            {items.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                {showSummaryValue && (
                  <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-right backdrop-blur-xs">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                      Saved Value
                    </p>
                    <p className="text-lg font-bold text-white">{formatPrice(totalSavedValue)}</p>
                  </div>
                )}
                {showAddAllBtn && (
                  <button
                    type="button"
                    disabled={addingAll}
                    onClick={handleAddAllToCart}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-xs font-bold uppercase tracking-wider text-ink shadow-xs transition hover:bg-rose-tint disabled:opacity-60"
                  >
                    <ShoppingCart className="h-4 w-4 text-rose-brand" />
                    {addingAll ? 'Adding...' : 'Add All to Cart'}
                  </button>
                )}
                {showClearBtn && (
                  <button
                    type="button"
                    onClick={() => {
                      clearWishlist();
                      toast.success('Wishlist cleared');
                    }}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          renderEmptyState()
        ) : (
          <div className={`grid grid-cols-2 gap-3.5 sm:gap-5 ${gridColsClass}`}>
            {items.map((product) => {
              const price = getProductPrice(product);
              const inStock = getProductStock(product);
              const isBusy = busyId === product._id;

              return (
                <div
                  key={product._id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-md"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-canvas">
                    <Link to={`/products/${product.slug || product._id}`} className="block h-full w-full">
                      <img
                        src={getProductImage(product)}
                        alt={product.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </Link>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(product)}
                      title="Remove from wishlist"
                      aria-label="Remove from wishlist"
                      className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink shadow-xs backdrop-blur-xs transition hover:bg-rose-brand hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                    <div>
                      <Link
                        to={`/products/${product.slug || product._id}`}
                        className="line-clamp-2 text-xs font-semibold text-ink hover:text-rose-brand sm:text-sm"
                      >
                        {product.title}
                      </Link>
                      <p className="mt-1 text-sm font-bold text-rose-brand">{formatPrice(price)}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!inStock || isBusy}
                      onClick={() => handleMoveToCart(product, true)}
                      className={`inline-flex h-9 w-full items-center justify-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${meta.buttonPrimary}`}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {inStock ? (isBusy ? '...' : 'Move to Cart') : 'Out of Stock'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ==================== DESIGN 1: EDITORIAL GALLERY GRID ====================
  return (
    <div className="space-y-8">
      <div
        className={`flex flex-wrap items-end justify-between gap-4 ${
          isDefaultOrFashion ? 'border-b border-line pb-5' : meta.heroHeaderClass
        }`}
      >
        <div>
          <p className={isDefaultOrFashion ? meta.eyebrowClass : meta.heroEyebrowClass}>
            {eyebrowText}
          </p>
          <h1
            className={`mt-1 ${
              isDefaultOrFashion ? `text-3xl ${meta.headingClass}` : meta.heroTitleClass
            }`}
          >
            {titleText} ({items.length})
          </h1>
          <p className={`mt-1 text-xs ${isDefaultOrFashion ? 'text-ink-muted' : meta.heroMetaClass}`}>
            {subtitleText}
          </p>
        </div>

        {isDefaultTheme && items.length > 0 && (showSummaryValue || showAddAllBtn || showClearBtn) && (
          <div className="flex flex-wrap items-center gap-2.5">
            {showSummaryValue && (
              <span className="rounded-full bg-rose-tint px-3.5 py-1.5 text-xs font-bold text-rose-deep">
                {formatPrice(totalSavedValue)}
              </span>
            )}
            {showAddAllBtn && (
              <button
                type="button"
                disabled={addingAll}
                onClick={handleAddAllToCart}
                className={`inline-flex h-9 items-center gap-1.5 px-4 text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${meta.buttonPrimary}`}
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                {addingAll ? 'Adding...' : 'Add All to Cart'}
              </button>
            )}
            {showClearBtn && (
              <button
                type="button"
                onClick={() => {
                  clearWishlist();
                  toast.success('Wishlist cleared');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[11px] font-semibold text-ink-muted transition hover:border-rose-brand hover:text-rose-brand"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        renderEmptyState()
      ) : (
        <div className={`grid grid-cols-2 gap-3.5 sm:gap-6 ${isDefaultTheme ? gridColsClass : 'lg:grid-cols-4'}`}>
          {items.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
