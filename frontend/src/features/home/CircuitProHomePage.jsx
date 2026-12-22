import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight,
  ChevronLeft,
  ShoppingCart,
  Star,
  Flame,
  Heart,
  Eye,
  Truck,
  ShieldCheck,
  RotateCcw,
  Headphones,
  CreditCard,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { DEFAULT_CIRCUITPRO_CONFIG } from '../../utils/siteThemeDefaults';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';
import { useCircuitReveal, useFlashCountdown } from '../../hooks/useCircuitScroll';

const BRAND_NAMES = [
  'SAMSUNG', 'SONY', 'APPLE', 'ASUS', 'BOSE', 'DELL', 'LOGITECH', 'ANKER', 'LENOVO', 'XIAOMI', 'JBL', 'CANON',
];

const HERO_SLIDES = [
  {
    eyebrow: 'THE NEW STANDARD',
    titleLine1: 'Under favorable',
    titleLine2: 'smartwatches & tech',
    priceLabel: 'FROM',
    priceValue: '৳1,490',
    cta: 'Start Buying',
    to: '/shop',
    image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1000&q=85',
  },
  {
    eyebrow: 'END SEASON DEALS',
    titleLine1: 'Studio sound,',
    titleLine2: 'wireless freedom',
    priceLabel: 'SAVE UP TO',
    priceValue: '35% OFF',
    cta: 'Shop Audio',
    to: '/shop?sort=popular',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=85',
  },
  {
    eyebrow: 'PRO WORKSTATIONS',
    titleLine1: 'Power up your',
    titleLine2: 'daily desk setup',
    priceLabel: '0% EMI',
    priceValue: 'UP TO 12M',
    cta: 'Explore Gear',
    to: '/shop?sort=newest',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=85',
  },
];

const PROMO_TILES = [
  {
    labelA: 'CATCH BIG',
    labelBold: 'DEALS',
    labelB: 'ON CAMERAS',
    to: '/shop?sort=popular',
    img: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=500&q=80',
  },
  {
    labelA: 'TABLETS,',
    labelBold: 'PHONES',
    labelB: '& MORE',
    to: '/shop?sort=newest',
    img: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=500&q=80',
  },
  {
    labelA: 'SHOP THE',
    labelBold: 'HOTTEST',
    labelB: 'AUDIO',
    to: '/shop?sort=rating',
    img: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=500&q=80',
  },
  {
    labelA: 'GAMING &',
    labelBold: 'ACCESSORIES',
    labelB: 'DROPS',
    to: '/campaigns',
    img: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=500&q=80',
  },
];

function getProdImg(p) {
  return p?.images?.find((i) => i?.isPrimary)?.url || p?.images?.[0]?.url || p?.image || DEFAULT_PRODUCT_IMAGE;
}

// Matches backend MongoDB schema: basePrice, discountPrice, totalStock, ratingsAvg, soldCount
function getProdMeta(p) {
  const base = Number(p?.basePrice ?? p?.price ?? 0);
  const hasDisc =
    p?.discountPrice !== null &&
    p?.discountPrice !== undefined &&
    Number(p.discountPrice) > 0 &&
    Number(p.discountPrice) < base;
  const price = hasDisc ? Number(p.discountPrice) : base;
  const compare = hasDisc ? base : null;
  const disc = compare ? getDiscountPercent(compare, price) : 0;
  const stock = Number(p?.totalStock ?? p?.stock ?? 0);
  const rating = Number(p?.ratingsAvg ?? p?.ratingAvg ?? 0);
  const sold = Number(p?.soldCount ?? 0);
  const catName = p?.category?.name || p?.categories?.[0]?.name || 'Electronics';
  return { price, compare, disc, stock, inStock: stock > 0, rating, sold, catName };
}

function ElectroGridCard({ product, onAdd, onWish, isWished }) {
  const { price, compare, disc, inStock, rating, catName } = getProdMeta(product);

  return (
    <div className="cp-electro-card group flex flex-col justify-between rounded-xl p-4">
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-medium text-[#76808A]">{catName}</span>
          {!inStock ? (
            <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600">
              Out of Stock
            </span>
          ) : disc > 0 ? (
            <span className="shrink-0 rounded-full bg-[#FED700] px-2 py-0.5 text-[10px] font-black text-[#333E48]">
              -{disc}%
            </span>
          ) : null}
        </div>
        <Link
          to={`/product/${product.slug}`}
          className="line-clamp-2 min-h-[38px] text-[13.5px] font-bold leading-snug text-[#0062BD] transition hover:text-[#004E98] hover:underline"
        >
          {product.title}
        </Link>
        <Link to={`/product/${product.slug}`} className="relative my-3 block aspect-square overflow-hidden rounded-lg bg-[#FAFAFA]">
          <img
            src={getProdImg(product)}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
          />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onWish(product);
            }}
            aria-label="Toggle wishlist"
            className={`absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-2xs transition ${
              isWished
                ? 'border-[#D9381E] text-[#D9381E]'
                : 'border-[#EAEAEA] text-[#76808A] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:border-[#FED700] hover:text-[#333E48]'
            }`}
          >
            <Heart className="h-3.5 w-3.5" fill={isWished ? 'currentColor' : 'none'} />
          </button>
        </Link>
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[17px] font-extrabold leading-none tracking-tight text-[#333E48]">
              {formatPrice(price)}
            </p>
            {compare && (
              <p className="mt-0.5 text-[11.5px] text-[#9AA2A9] line-through">{formatPrice(compare)}</p>
            )}
          </div>
          <button
            type="button"
            disabled={!inStock}
            onClick={(e) => onAdd(product, e)}
            aria-label={inStock ? `Add ${product.title} to cart` : 'Out of stock'}
            title={inStock ? 'Add to Cart' : 'Out of Stock'}
            className={`inline-flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full transition duration-200 ${
              inStock
                ? 'bg-[#EAEAEA] text-[#333E48] group-hover:bg-[#FED700] hover:!bg-[#E5C200]'
                : 'cursor-not-allowed bg-[#F3F4F6] text-[#B0B7BF]'
            }`}
          >
            <ShoppingCart className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-[#F2F2F2] pt-2 text-[11px] text-[#76808A] opacity-80 transition group-hover:opacity-100">
          <Link to={`/product/${product.slug}`} className="inline-flex items-center gap-1 hover:text-[#0062BD]">
            <Eye className="h-3 w-3" /> Quick View
          </Link>
          {rating > 0 ? (
            <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
              <Star className="h-3 w-3 fill-amber-400" /> {rating.toFixed(1)}
            </span>
          ) : (
            <span className="text-[10.5px] font-semibold text-[#9AA2A9]">
              {inStock ? 'In Stock' : 'Sold Out'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ElectroHorizontalCard({ product, onAdd }) {
  const { price, compare, inStock, catName, rating } = getProdMeta(product);

  return (
    <div className="cp-electro-card group flex items-center gap-3.5 rounded-xl p-3">
      <Link to={`/product/${product.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#FAFAFA] p-1.5">
        <img
          src={getProdImg(product)}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
        />
      </Link>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[10.5px] font-medium text-[#76808A]">{catName}</span>
          {rating > 0 && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[10.5px] font-bold text-amber-500">
              <Star className="h-2.5 w-2.5 fill-amber-400" /> {rating.toFixed(1)}
            </span>
          )}
        </div>
        <Link
          to={`/product/${product.slug}`}
          className="line-clamp-2 text-[13px] font-bold leading-snug text-[#0062BD] hover:underline"
        >
          {product.title}
        </Link>
        <div className="flex items-center justify-between pt-1">
          <div>
            <span className="text-[15px] font-extrabold text-[#333E48]">{formatPrice(price)}</span>
            {compare && (
              <span className="ml-1.5 text-[11px] text-[#9AA2A9] line-through">{formatPrice(compare)}</span>
            )}
          </div>
          <button
            type="button"
            disabled={!inStock}
            onClick={(e) => onAdd(product, e)}
            aria-label={inStock ? 'Add to cart' : 'Out of stock'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
              inStock
                ? 'bg-[#EFEFEF] text-[#333E48] group-hover:bg-[#FED700]'
                : 'cursor-not-allowed bg-[#F3F4F6] text-[#B0B7BF]'
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ElectroMiniRow({ product }) {
  const { price, compare, rating } = getProdMeta(product);
  const fullStars = Math.round(rating);

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group flex items-center gap-3.5 rounded-lg p-1.5 transition hover:bg-[#F8F8F8]"
    >
      <div className="h-18 w-18 shrink-0 overflow-hidden rounded-lg border border-[#EAEAEA] bg-white p-1">
        <img
          src={getProdImg(product)}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-contain transition group-hover:scale-105"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="line-clamp-2 text-[12.5px] font-bold leading-snug text-[#0062BD] group-hover:underline">
          {product.title}
        </p>
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`h-3 w-3 ${
                rating > 0 && n <= fullStars
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-[#E5E7EB] text-[#E5E7EB]'
              }`}
            />
          ))}
        </div>
        <div className="flex items-baseline gap-2">
          <p className="text-[14px] font-extrabold text-[#333E48]">{formatPrice(price)}</p>
          {compare && (
            <p className="text-[11px] text-[#9AA2A9] line-through">{formatPrice(compare)}</p>
          )}
        </div>
      </div>
    </Link>
  );
}

export function CircuitProHomePage() {
  const navigate = useNavigate();
  const rootRef = useRef(null);
  const railRef = useRef(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [mainTab, setMainTab] = useState('featured'); // 'featured' | 'sale' | 'rated'
  const [bestCat, setBestCat] = useState('all');

  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.circuitpro) || DEFAULT_CIRCUITPRO_CONFIG;
  const addItem = useCartStore((s) => s.addItem);
  const triggerFly = useCartStore((s) => s.triggerFly);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const countdown = useFlashCountdown(14); // returns { h, m, s }

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'home-electro'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const { data: allResp, isLoading } = useQuery({
    queryKey: ['products', 'home-electro-all'],
    queryFn: () => productApi.getProducts({ limit: 24, sort: 'newest' }),
    staleTime: 30000,
  });

  const { data: popResp } = useQuery({
    queryKey: ['products', 'home-electro-pop'],
    queryFn: () => productApi.getProducts({ limit: 12, sort: 'popular' }),
    staleTime: 30000,
  });

  const { data: ratedResp } = useQuery({
    queryKey: ['products', 'home-electro-rated'],
    queryFn: () => productApi.getProducts({ limit: 12, sort: 'rating' }),
    staleTime: 30000,
  });

  // Live API query for Best Sellers category filter pills
  const { data: bestResp, isFetching: bestFetching } = useQuery({
    queryKey: ['products', 'home-electro-best', bestCat],
    queryFn: () =>
      productApi.getProducts({
        limit: 6,
        sort: 'popular',
        ...(bestCat !== 'all' ? { category: bestCat } : {}),
      }),
    staleTime: 30000,
  });

  const products = allResp?.products || [];
  const popular = popResp?.products || products;
  const topRated = ratedResp?.products || popular;
  const bestProducts = bestResp?.products || [];
  const onSale = products.filter((p) => getProdMeta(p).disc > 0);
  const specialOffer =
    onSale.find((p) => getProdMeta(p).inStock) ||
    products.find((p) => getProdMeta(p).inStock) ||
    onSale[0] ||
    products[0] ||
    null;

  useCircuitReveal(rootRef, [products.length]);

  const tabProducts =
    mainTab === 'sale'
      ? (onSale.length ? onSale : products).slice(0, 8)
      : mainTab === 'rated'
        ? topRated.slice(0, 8)
        : products.slice(0, 8);

  const handleAdd = async (product, e) => {
    const { inStock } = getProdMeta(product);
    if (!inStock) {
      toast.error('This product is currently out of stock');
      return;
    }
    const defaultVariant =
      product.variants?.find((v) => v.stock > 0) || product.variants?.[0] || null;
    const sourceRect = e?.currentTarget?.getBoundingClientRect();
    try {
      await addItem({ product, variant: defaultVariant, quantity: 1 }, isAuthenticated);
      if (sourceRect) triggerFly({ image: getProdImg(product), sourceRect });
      toast.success(`Added ${product.title} to cart`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not add item to cart');
    }
  };

  const handleWish = async (product) => {
    try {
      const added = await toggleWishlist(product, isAuthenticated);
      toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch {
      toast.error('Unable to update wishlist');
    }
  };

  const isWished = (id) => wishlistItems?.some((w) => (w._id || w.product?._id) === id);

  const activeSlide = HERO_SLIDES[heroIdx] || HERO_SLIDES[0];

  const scrollRail = (dir) => {
    railRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const specialMeta = specialOffer ? getProdMeta(specialOffer) : null;
  const specialSave = specialMeta?.compare ? Math.max(0, specialMeta.compare - specialMeta.price) : 0;
  const specialTotalPool = Math.max(1, (specialMeta?.stock || 0) + (specialMeta?.sold || 0));
  const specialSoldPct = specialMeta?.sold
    ? Math.min(95, Math.max(10, Math.round((specialMeta.sold / specialTotalPool) * 100)))
    : 35;

  return (
    <div ref={rootRef} className="bg-white text-[#333E48]">
      {/* 1. Signature Electro Hero Band: Vertical Department Sidebar + Bright Animated Studio Slider */}
      <section className="cp-electro-grid border-b border-[#EAEAEA]">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_1fr]">
            {/* Left Floating All Departments Sidebar */}
            <aside className="hidden overflow-hidden rounded-b-xl border border-t-0 border-[#EAEAEA] bg-white shadow-[0_10px_28px_-18px_rgba(51,62,72,0.2)] lg:block">
              <ul className="divide-y divide-[#F1F1F1] py-1">
                <li>
                  <Link
                    to="/campaigns"
                    className="flex items-center justify-between px-4 py-2.5 text-[13px] font-extrabold text-[#D9381E] transition hover:bg-[#FFFBEB]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Flame className="h-3.5 w-3.5" /> Value of the Day
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                  </Link>
                </li>
                <li>
                  <Link
                    to="/shop?sort=popular"
                    className="flex items-center justify-between px-4 py-2.5 text-[13px] font-bold text-[#333E48] transition hover:bg-[#FFFBEB]"
                  >
                    Top 100 Offers
                    <ChevronRight className="h-3.5 w-3.5 text-[#9AA2A9]" />
                  </Link>
                </li>
                {categories.slice(0, 9).map((cat) => (
                  <li key={cat._id}>
                    <Link
                      to={`/category/${cat.slug}`}
                      className="flex items-center justify-between px-4 py-2.5 text-[13px] text-[#4B5563] transition hover:bg-[#F8F8F8] hover:font-semibold hover:text-[#333E48]"
                    >
                      <span className="truncate">{cat.name}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9AA2A9]" />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/shop"
                    className="flex items-center justify-between px-4 py-2.5 text-[13px] font-bold text-[#0062BD] transition hover:bg-[#F8F8F8]"
                  >
                    View All Departments
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </li>
              </ul>
            </aside>

            {/* Right Bright Studio Hero Slider */}
            <div className="relative flex min-h-[380px] flex-col justify-center overflow-hidden py-8 sm:min-h-[430px] lg:py-10">
              <div key={heroIdx} className="grid items-center gap-6 md:grid-cols-12">
                <div className="cp-hero-enter space-y-4 md:col-span-7">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#FED700] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#333E48]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#333E48] cp-pulse-dot" />
                    {heroIdx === 0 ? cfg.heroEyebrow : activeSlide.eyebrow}
                  </span>
                  <h1 className="text-[36px] font-light leading-[1.06] tracking-[-0.02em] text-[#333E48] sm:text-[50px] lg:text-[54px]">
                    {heroIdx === 0 && cfg.heroTitle && cfg.heroTitle !== 'Under favorable smartwatches & tech' ? (
                      <strong className="font-extrabold">{cfg.heroTitle}</strong>
                    ) : (
                      <>
                        {activeSlide.titleLine1}
                        <br />
                        <strong className="font-extrabold">{activeSlide.titleLine2}</strong>
                      </>
                    )}
                  </h1>
                  <div className="pt-1">
                    <span className="block text-[11.5px] font-extrabold uppercase tracking-[0.16em] text-[#76808A]">
                      {activeSlide.priceLabel}
                    </span>
                    <span className="text-[32px] font-black tracking-tight text-[#333E48] sm:text-[38px]">
                      {activeSlide.priceValue}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      to={activeSlide.to}
                      className="cp-btn-electro inline-flex items-center gap-2 rounded-lg px-8 py-3 text-[13.5px] font-extrabold"
                    >
                      {activeSlide.cta}
                      <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                    </Link>
                    <Link
                      to="/campaigns"
                      className="inline-flex items-center rounded-lg border border-[#D4D4D4] bg-white px-5 py-3 text-[13px] font-bold text-[#333E48] transition hover:border-[#333E48]"
                    >
                      View Super Deals
                    </Link>
                  </div>
                </div>

                <div className="cp-hero-img-enter relative flex items-center justify-center md:col-span-5">
                  <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-[#FED700]/25 blur-3xl" />
                  <div className="cp-float-hw relative h-[240px] w-full max-w-[360px] overflow-hidden rounded-3xl border border-white/80 bg-white p-3 shadow-[0_24px_60px_-24px_rgba(51,62,72,0.28)] sm:h-[310px]">
                    <img
                      src={heroIdx === 0 ? (cfg.heroImageUrl || activeSlide.image) : activeSlide.image}
                      alt={activeSlide.titleLine2}
                      className="h-full w-full rounded-2xl object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Signature Yellow Pill Slide Dots */}
              <div className="mt-6 flex items-center gap-2 md:mt-0 md:pt-6">
                {HERO_SLIDES.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setHeroIdx(i)}
                    aria-label={`Slide ${i + 1}`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      heroIdx === i ? 'w-8 bg-[#FED700]' : 'w-2 bg-[#C8CFD6] hover:bg-[#9AA2A9]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-8 sm:px-6">
        {/* 2. 4-Column Light Promo Banners Strip */}
        <section className="cp-reveal grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROMO_TILES.map((tile, i) => (
            <Link
              key={i}
              to={tile.to}
              className="group flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-[#EAEAEA] bg-[#F5F5F5] p-4 transition duration-250 hover:border-[#FED700] hover:bg-white hover:shadow-[0_14px_30px_-18px_rgba(51,62,72,0.22)]"
            >
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white p-1">
                <img
                  src={tile.img}
                  alt={tile.labelBold}
                  loading="lazy"
                  className="h-full w-full rounded object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-[14px] leading-tight text-[#333E48]">
                  {tile.labelA}{' '}
                  <strong className="font-black">{tile.labelBold}</strong>
                  <br />
                  {tile.labelB}
                </p>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-extrabold text-[#333E48]">
                  Shop now
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FED700] transition-transform group-hover:translate-x-0.5">
                    <ChevronRight className="h-3 w-3" strokeWidth={3} />
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </section>

        {/* 3. Electro Trust Guarantees Strip */}
        <section className="cp-reveal grid grid-cols-2 divide-y divide-[#EAEAEA] rounded-xl border border-[#EAEAEA] bg-white sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
          {[
            { icon: Truck, title: 'Free Delivery', sub: 'Orders over ৳3,000' },
            { icon: RotateCcw, title: '7-Day Return', sub: 'If goods have issues' },
            { icon: ShieldCheck, title: 'Official Warranty', sub: '100% sealed genuine' },
            { icon: Headphones, title: '24/7 Support', sub: 'Dedicated tech desk' },
            { icon: CreditCard, title: '0% Easy EMI', sub: 'Up to 12 months' },
          ].map((item, idx) => (
            <div key={idx} className="flex items-center gap-3 p-4">
              <item.icon className="h-8 w-8 shrink-0 text-[#FED700]" strokeWidth={1.7} />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-extrabold text-[#333E48]">{item.title}</p>
                <p className="truncate text-[11.5px] text-[#76808A]">{item.sub}</p>
              </div>
            </div>
          ))}
        </section>

        {/* 4. ICONIC SPLIT: Thick Yellow-Bordered Special Offer Card + Tabbed Products Grid */}
        <section className="cp-reveal grid gap-6 lg:grid-cols-12">
          {/* Left: Signature Special Offer Box */}
          <div className="lg:col-span-4">
            {specialOffer && specialMeta ? (
              <div className="relative flex h-full flex-col justify-between rounded-2xl border-2 border-[#FED700] bg-white p-6 shadow-[0_14px_34px_-22px_rgba(254,215,0,0.65)]">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[20px] font-semibold leading-tight text-[#333E48]">
                    Special
                    <br />
                    <strong className="font-black">Offer</strong>
                  </h2>
                  {specialSave > 0 && (
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full bg-[#FED700] text-center text-[#333E48] shadow-xs">
                      <span className="text-[10px] font-bold leading-none">Save</span>
                      <span className="text-[12.5px] font-black leading-tight">{formatPrice(specialSave)}</span>
                    </div>
                  )}
                </div>

                <Link to={`/product/${specialOffer.slug}`} className="my-5 block aspect-square overflow-hidden rounded-xl bg-[#FAFAFA] p-4">
                  <img
                    src={getProdImg(specialOffer)}
                    alt={specialOffer.title}
                    className="cp-float-hw h-full w-full object-contain"
                  />
                </Link>

                <div className="space-y-3 text-center">
                  <Link
                    to={`/product/${specialOffer.slug}`}
                    className="line-clamp-2 text-[15px] font-extrabold text-[#0062BD] hover:underline"
                  >
                    {specialOffer.title}
                  </Link>
                  <div className="flex items-baseline justify-center gap-2.5">
                    <span className="text-[26px] font-black tracking-tight text-[#D9381E]">
                      {formatPrice(specialMeta.price)}
                    </span>
                    {specialMeta.compare && (
                      <span className="text-[15px] text-[#9AA2A9] line-through">
                        {formatPrice(specialMeta.compare)}
                      </span>
                    )}
                  </div>

                  {/* Real Stock Progress Bar */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-[12px] text-[#5A6570]">
                      <span>Available: <strong className="text-[#333E48]">{specialMeta.stock}</strong></span>
                      <span>Already Sold: <strong className="text-[#333E48]">{specialMeta.sold}</strong></span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFEFEF]">
                      <div
                        className="h-full rounded-full bg-[#FED700] transition-all duration-500"
                        style={{ width: `${specialSoldPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Live Countdown Boxes ({ h, m, s } from useFlashCountdown) */}
                  <div className="pt-2">
                    <p className="mb-2 text-[12px] font-semibold text-[#5A6570]">Hurry Up! Offer ends in:</p>
                    <div className="flex items-center justify-center gap-2">
                      {[
                        { val: countdown.h, lbl: 'HOURS' },
                        { val: countdown.m, lbl: 'MINS' },
                        { val: countdown.s, lbl: 'SECS' },
                      ].map((u, idx) => (
                        <div key={u.lbl} className="flex items-center gap-2">
                          <div className="min-w-[58px] rounded-lg bg-[#EFEFEF] px-2.5 py-2 text-center">
                            <span className="block font-mono text-[20px] font-black leading-none text-[#333E48]">
                              {u.val}
                            </span>
                            <span className="mt-1 block text-[9px] font-bold tracking-wider text-[#76808A]">
                              {u.lbl}
                            </span>
                          </div>
                          {idx < 2 && <span className="text-lg font-black text-[#333E48]">:</span>}
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!specialMeta.inStock}
                    onClick={(e) => handleAdd(specialOffer, e)}
                    className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-[13px] font-extrabold ${
                      specialMeta.inStock
                        ? 'cp-btn-electro'
                        : 'cursor-not-allowed bg-[#EFEFEF] text-[#9AA2A9]'
                    }`}
                  >
                    <ShoppingCart className="h-4 w-4" />
                    {specialMeta.inStock ? 'Add Offer to Cart' : 'Out of Stock'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[420px] animate-pulse rounded-2xl bg-[#F5F5F5]" />
            )}
          </div>

          {/* Right: Featured / On Sale / Top Rated Tabbed Grid */}
          <div className="flex flex-col lg:col-span-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA]">
              <div className="flex items-center gap-7">
                {[
                  { id: 'featured', label: 'Featured' },
                  { id: 'sale', label: `On Sale${onSale.length ? ` (${onSale.length})` : ''}` },
                  { id: 'rated', label: 'Top Rated' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMainTab(tab.id)}
                    className={`pb-3 text-[16px] transition ${
                      mainTab === tab.id ? 'cp-tab-active' : 'font-medium text-[#76808A] hover:text-[#333E48]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <Link to="/shop" className="pb-3 text-[12.5px] font-bold text-[#0062BD] hover:underline">
                View All Products &rarr;
              </Link>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="h-72 animate-pulse rounded-xl bg-[#F5F5F5]" />
                ))}
              </div>
            ) : (
              <div className="grid flex-1 grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-4">
                {tabProducts.map((product) => (
                  <ElectroGridCard
                    key={`${mainTab}-${product._id}`}
                    product={product}
                    onAdd={handleAdd}
                    onWish={handleWish}
                    isWished={isWished(product._id)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. Best Sellers / Deals Horizontal Micro-Card Band (Live API category filter!) */}
        <section className="cp-reveal -mx-4 bg-[#F7F7F7] px-4 py-10 sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-2xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E3E3]">
            <h2 className="cp-tab-active pb-3 text-[20px]">Best Sellers</h2>
            <div className="flex items-center gap-2 overflow-x-auto pb-2.5 cp-scroll-rail">
              <button
                type="button"
                onClick={() => setBestCat('all')}
                className={`shrink-0 rounded-full px-4 py-1.5 text-[12px] font-bold transition ${
                  bestCat === 'all' ? 'bg-[#FED700] text-[#333E48]' : 'bg-white text-[#5A6570] hover:text-[#333E48]'
                }`}
              >
                All Top Picks
              </button>
              {categories.slice(0, 8).map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setBestCat(cat.slug)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-[12px] font-bold transition ${
                    bestCat === cat.slug ? 'bg-[#FED700] text-[#333E48]' : 'bg-white text-[#5A6570] hover:text-[#333E48]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {bestFetching ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-xl bg-white" />
              ))}
            </div>
          ) : bestProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D6D6D6] bg-white px-6 py-10 text-center">
              <p className="text-sm font-bold text-[#333E48]">
                No products listed in this category yet.
              </p>
              <button
                type="button"
                onClick={() => setBestCat('all')}
                className="cp-btn-electro mt-3 rounded-full px-5 py-2 text-xs font-extrabold"
              >
                Show All Top Picks
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {bestProducts.map((product) => (
                <ElectroHorizontalCard key={product._id} product={product} onAdd={handleAdd} />
              ))}
            </div>
          )}
        </section>

        {/* 6. Signature Full-Width Thin Promo Callout */}
        <section className="cp-reveal flex flex-col items-center justify-between gap-4 rounded-xl border border-[#EAEAEA] bg-[#F5F5F5] px-6 py-5 sm:flex-row sm:px-10">
          <p className="text-center text-[19px] font-light tracking-tight text-[#333E48] sm:text-left sm:text-[22px]">
            SHOP AND <strong className="font-black">SAVE BIG</strong> ON HOTTEST ELECTRONICS
          </p>
          <button
            type="button"
            onClick={() => navigate('/campaigns')}
            className="cp-btn-electro inline-flex shrink-0 items-center gap-3 rounded-lg px-7 py-3 text-[13px] font-extrabold uppercase tracking-wider"
          >
            Starting At <span className="rounded bg-[#333E48] px-2.5 py-0.5 text-white">৳999</span>
          </button>
        </section>

        {/* 7. Recently Added / Trending Carousel */}
        <section className="cp-reveal space-y-5">
          <div className="flex items-center justify-between border-b border-[#EAEAEA]">
            <h2 className="cp-tab-active pb-3 text-[20px]">Recently Added</h2>
            <div className="flex items-center gap-2 pb-2">
              <button
                type="button"
                onClick={() => scrollRail(-1)}
                aria-label="Scroll left"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#EAEAEA] bg-white text-[#333E48] transition hover:border-[#FED700] hover:bg-[#FED700]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollRail(1)}
                aria-label="Scroll right"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#EAEAEA] bg-white text-[#333E48] transition hover:border-[#FED700] hover:bg-[#FED700]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div ref={railRef} className="cp-scroll-rail flex snap-x gap-4 overflow-x-auto pb-2">
            {products.slice(0, 10).map((product) => (
              <div key={product._id} className="w-[240px] shrink-0 snap-start sm:w-[260px]">
                <ElectroGridCard
                  product={product}
                  onAdd={handleAdd}
                  onWish={handleWish}
                  isWished={isWished(product._id)}
                />
              </div>
            ))}
          </div>
        </section>

        {/* 8. Signature Electro 3-Column Bottom Widget Lists */}
        <section className="cp-reveal grid gap-8 md:grid-cols-3">
          {[
            { title: 'Featured Products', list: products.slice(0, 3) },
            { title: 'Onsale Products', list: (onSale.length >= 3 ? onSale : popular).slice(0, 3) },
            { title: 'Top Rated Products', list: topRated.slice(0, 3) },
          ].map((col) => (
            <div key={col.title} className="space-y-4">
              <div className="border-b border-[#EAEAEA]">
                <h3 className="cp-tab-active inline-block pb-2.5 text-[18px]">{col.title}</h3>
              </div>
              <div className="space-y-3">
                {col.list.map((p) => (
                  <ElectroMiniRow key={`${col.title}-${p._id}`} product={p} />
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* 9. Infinite Partner Brands Marquee */}
        <section className="cp-reveal overflow-hidden border-y border-[#EAEAEA] py-5">
          <div className="cp-ticker-track items-center gap-14">
            {[...BRAND_NAMES, ...BRAND_NAMES].map((brand, idx) => (
              <span
                key={`${brand}-${idx}`}
                className="text-[19px] font-black tracking-[0.14em] text-[#B8C0C7] transition hover:text-[#333E48]"
              >
                {brand}
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
