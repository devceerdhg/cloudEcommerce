import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Star, ShoppingBag, Heart, Check, Minus, Plus, ChevronRight, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi } from '../../api/product.api';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductReviews } from '../../components/shop/ProductReviews';
import { StickyMobileAddBar } from './components/StickyMobileAddBar';
import { TrustShowcaseLayout } from './layouts/TrustShowcaseLayout';
import { MinimalBoutiqueLayout } from './layouts/MinimalBoutiqueLayout';

export function ProductDetailsPage() {
  const { slug } = useParams();
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const mainImageRef = useRef(null);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addItem = useCartStore((s) => s.addItem);
  const triggerFly = useCartStore((s) => s.triggerFly);
  const isWishlisted = useWishlistStore((s) => s.isWishlisted);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const productPageStyle = useAdminMockStore((s) => s.storefrontCms?.productPageStyle || 'default');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => productApi.getProductBySlug(slug),
  });

  const product = data?.product;
  const relatedProducts = data?.relatedProducts || [];

  useEffect(() => {
    setSelectedImageIdx(0);
    setQuantity(1);
    if (product?.variants?.length > 0) {
      const firstInStock = product.variants.find((v) => v.stock > 0) || product.variants[0];
      setSelectedVariant(firstInStock);
    } else {
      setSelectedVariant(null);
    }
  }, [product]);

  if (isLoading) {
    return (
      <div className="space-y-10">
        <div className="h-4 w-56 animate-pulse rounded bg-line/60" />
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-3 lg:col-span-6">
            <div className="aspect-[4/5] animate-pulse rounded-3xl border border-line bg-white" />
            <div className="flex gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-20 w-16 animate-pulse rounded-xl bg-line/50" />
              ))}
            </div>
          </div>
          <div className="space-y-5 rounded-3xl border border-line bg-white p-6 lg:col-span-6">
            <div className="h-4 w-1/3 animate-pulse rounded bg-rose-tint" />
            <div className="h-9 w-4/5 animate-pulse rounded-xl bg-line/60" />
            <div className="h-16 w-full animate-pulse rounded-2xl bg-rose-tint/50" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-line/40" />
            <div className="flex gap-3">
              <div className="h-12 w-32 animate-pulse rounded-full bg-line/50" />
              <div className="h-12 flex-1 animate-pulse rounded-full bg-ink/15" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="rounded-3xl border border-line bg-white p-12 text-center">
        <h2 className="font-serif text-2xl font-semibold text-ink">Product not found</h2>
        <Link
          to="/shop"
          className="mt-4 inline-block rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const images = product.images?.length
    ? product.images
    : [{ url: DEFAULT_PRODUCT_IMAGE }];

  const currentStock = selectedVariant ? selectedVariant.stock : product.totalStock;
  const displayPrice =
    selectedVariant?.priceOverride ?? product.discountPrice ?? product.basePrice;
  const discountPct =
    selectedVariant?.priceOverride
      ? 0
      : getDiscountPercent(product.basePrice, product.discountPrice);

  const saved = isWishlisted(product._id);

  const handleAddToCart = async (e) => {
    if (currentStock <= 0) return;
    const sourceEl = mainImageRef.current || e?.currentTarget;
    const sourceRect = sourceEl?.getBoundingClientRect();
    try {
      await addItem({ product, variant: selectedVariant, quantity }, isAuthenticated);
      triggerFly({ image: images[selectedImageIdx]?.url, sourceRect });
      toast.success('Added to your bag');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add item');
    }
  };

  const handleWishlist = async () => {
    try {
      const added = await toggleWishlist(product, isAuthenticated);
      toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch {
      toast.error('Unable to update wishlist');
    }
  };

  const layoutProps = {
    product,
    relatedProducts,
    images,
    selectedImageIdx,
    setSelectedImageIdx,
    selectedVariant,
    setSelectedVariant,
    quantity,
    setQuantity,
    currentStock,
    displayPrice,
    discountPct,
    saved,
    mainImageRef,
    onAddToCart: handleAddToCart,
    onToggleWishlist: handleWishlist,
  };

  if (productPageStyle === 'trust-showcase') {
    return <TrustShowcaseLayout {...layoutProps} />;
  }

  if (productPageStyle === 'minimal-boutique') {
    return <MinimalBoutiqueLayout {...layoutProps} />;
  }

  return (
    <div className="space-y-14 pb-16 md:pb-0">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 overflow-x-auto text-xs font-medium text-ink-muted whitespace-nowrap">
        <Link to="/" className="hover:text-rose-brand">Home</Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <Link to="/shop" className="hover:text-rose-brand">Shop</Link>
        {product.category && (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <Link to={`/category/${product.category.slug}`} className="hover:text-rose-brand">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate text-ink">{product.title}</span>
      </nav>

      {/* Product Main */}
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Image Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <div className="aspect-[4/5] overflow-hidden rounded-3xl border border-line bg-white">
            <img
              ref={mainImageRef}
              src={images[selectedImageIdx]?.url}
              alt={product.title}
              className="h-full w-full object-cover"
            />
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    selectedImageIdx === idx
                      ? 'border-rose-brand'
                      : 'border-line opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em] text-rose-brand">
              <span>{product.brand}</span>
              <span className="text-line">|</span>
              <span className="text-ink-muted">SKU: {selectedVariant?.sku || product.sku}</span>
            </div>

            <h1 className="mt-2 font-serif text-2xl font-semibold leading-tight text-ink sm:text-4xl">
              {product.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1 font-semibold text-ink">
                <Star className="h-3.5 w-3.5 fill-rose-brand text-rose-brand" />
                <span>{product.ratingsAvg?.toFixed(1) || '0.0'}</span>
                <span className="text-ink-muted">({product.ratingsCount || 0} reviews)</span>
              </div>
              <span className="text-line">•</span>
              <span className={`font-semibold ${currentStock > 0 ? 'text-ink' : 'text-rose-brand'}`}>
                {currentStock > 0 ? `In Stock (${currentStock} left)` : 'Out of Stock'}
              </span>
            </div>
          </div>

          {/* Price Box */}
          <div className="flex items-baseline gap-3 rounded-2xl border border-line bg-rose-tint/45 px-5 py-4">
            <span className="text-2xl font-bold text-ink sm:text-3xl">
              {formatPrice(displayPrice)}
            </span>
            {discountPct > 0 && (
              <>
                <span className="text-base text-ink-muted line-through">
                  {formatPrice(product.basePrice)}
                </span>
                <span className="rounded-full bg-rose-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>

          <p className="text-sm leading-relaxed text-ink-muted">{product.description}</p>

          {/* Variants */}
          {product.variants?.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-ink">
                Select Option
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((variant) => {
                  const isSelected = selectedVariant?._id === variant._id;
                  const label = [variant.color, variant.size].filter(Boolean).join(' · ');
                  return (
                    <button
                      key={variant._id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(variant);
                        setQuantity(1);
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                        isSelected
                          ? 'border-rose-brand bg-rose-tint text-rose-deep'
                          : 'border-line bg-white text-ink hover:border-ink'
                      } ${variant.stock === 0 ? 'opacity-45' : ''}`}
                    >
                      {variant.colorHex && (
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-line"
                          style={{ backgroundColor: variant.colorHex }}
                        />
                      )}
                      <span>{label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-rose-brand" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Desktop Quantity, Add to Bag & Wishlist */}
          <div className="hidden items-center gap-3 pt-2 sm:flex">
            <div className="inline-flex h-12 items-center rounded-full border border-line bg-white px-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold text-ink">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={handleAddToCart}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-8 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              {currentStock > 0 ? 'Add to Bag' : 'Out of Stock'}
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              aria-label="Save to wishlist"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-rose-brand"
            >
              <Heart className={`h-5 w-5 ${saved ? 'fill-rose-brand text-rose-brand' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <ShieldCheck className="h-4 w-4 text-rose-brand" />
            <span>Cash on Delivery &amp; SSLCommerz online payment available.</span>
          </div>

          {/* Specifications */}
          {product.specifications?.length > 0 && (
            <div className="rounded-2xl border border-line bg-white p-5">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-ink">
                Specifications
              </h3>
              <dl className="divide-y divide-line text-sm">
                {product.specifications.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-4 py-2.5">
                    <dt className="text-ink-muted">{spec.key}</dt>
                    <dd className="col-span-2 font-medium text-ink">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <ProductReviews
        productId={product._id}
        ratingsAvg={product.ratingsAvg || 0}
        ratingsCount={product.ratingsCount || 0}
      />

      {/* Sticky Mobile Add to Bag Bar */}
      <StickyMobileAddBar
        displayPrice={displayPrice}
        quantity={quantity}
        currentStock={currentStock}
        saved={saved}
        onToggleWishlist={handleWishlist}
        onAddToCart={handleAddToCart}
      />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6 border-t border-line pt-10">
          <h2 className="font-serif text-2xl font-semibold text-ink">You May Also Like</h2>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
