import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useWishlistStore } from '../../store/wishlistStore';
import { ProductCard } from '../../components/shop/ProductCard';

export function WishlistPage() {
  const items = useWishlistStore((s) => s.items);

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
          Saved Pieces
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">
          Wishlist ({items.length})
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-ink">Your wishlist is empty</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Tap the heart icon on any product to save it here for later.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand"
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
