import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { ProductCard } from '../../components/shop/ProductCard';

export function WishlistPage() {
  const items = useWishlistStore((s) => s.items);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);
  const isDefaultOrFashion = activeTheme === 'default' || activeTheme === 'fashion';

  return (
    <div className="space-y-8">
      <div className={isDefaultOrFashion ? 'border-b border-line pb-5' : meta.heroHeaderClass}>
        <p className={isDefaultOrFashion ? meta.eyebrowClass : meta.heroEyebrowClass}>
          {meta.brandLabel} · Saved Pieces
        </p>
        <h1 className={`mt-1 ${isDefaultOrFashion ? `text-3xl ${meta.headingClass}` : meta.heroTitleClass}`}>
          Wishlist ({items.length})
        </h1>
        <p className={`mt-1 text-xs ${isDefaultOrFashion ? 'text-ink-muted' : meta.heroMetaClass}`}>
          Your favorite picks saved in one place for fast checkout.
        </p>
      </div>

      {items.length === 0 ? (
        <div className={`mx-auto max-w-lg p-12 text-center ${meta.cardClass}`}>
          <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center ${meta.emptyIconClass}`}>
            <Heart className="h-7 w-7" />
          </div>
          <h2 className={`text-2xl ${meta.headingClass}`}>Your wishlist is empty</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Tap the heart icon on any product to save it here for later.
          </p>
          <Link
            to="/shop"
            className={`mt-6 inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
          >
            Explore Shop <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
