import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronDown,
  Feather,
  Gift,
  PenTool,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { DEFAULT_FOLIO_CONFIG } from '../../utils/siteThemeDefaults';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';
import { useFolioParallax, useFolioReveal } from '../../hooks/useFolioMotion';

const QUOTES = [
  {
    text: 'I have always imagined that Paradise will be a kind of library.',
    author: 'Jorge Luis Borges',
    role: 'Essayist & Poet',
  },
  {
    text: 'Fill your paper with the breathings of your heart.',
    author: 'William Wordsworth',
    role: 'Romantic Poet',
  },
  {
    text: 'A book is a dream that you hold in your hand.',
    author: 'Neil Gaiman',
    role: 'Novelist',
  },
];

const STAFF_NOTES = [
  '“Quietly devastating, brilliantly paced — our most-gifted hardcover this season.”',
  '“Lay-flat 120 GSM ivory stock that handles fountain-pen ink with zero bleed.”',
  '“A timeless desk companion bound in tactile bookcloth with ribbon marker.”',
];

const FAQ_ITEMS = [
  {
    q: 'Do orders include complimentary gift wrapping & bookmarks?',
    a: 'Every parcel ships wrapped in crisp kraft tissue with a stamped brass bookmark — simply leave a gift note at checkout.',
  },
  {
    q: 'How are books protected during nationwide courier shipping?',
    a: 'Each stack is sealed in moisture-resistant sleeve wrapping with rigid corner guards so hardcovers arrive crisp across all 64 districts.',
  },
  {
    q: 'Are your notebooks and journals fountain-pen friendly?',
    a: 'Our curated stationery features acid-free, 100–120 GSM ivory stock tested with broad nibs and wet dye inks to prevent feathering.',
  },
  {
    q: 'Can schools, libraries, or book clubs order in bulk?',
    a: 'Yes! Call our desk hotline for institutional quotes, curated reading boxes, and custom embossed stationery orders.',
  },
];

function getFolioMeta(p) {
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
  const rating = Number(p?.ratingsAvg ?? 0);
  const catName = p?.category?.name || p?.categories?.[0]?.name || 'Edition';
  const img = p?.images?.find((i) => i?.isPrimary)?.url || p?.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE;
  return { price, compare, disc, stock, inStock: stock > 0, rating, catName, img };
}

function FolioBookCard({ product, onAdd, onWish, isWished }) {
  const { price, compare, disc, inStock, rating, catName, img } = getFolioMeta(product);

  return (
    <article className="group flex flex-col justify-between">
      <div>
        <div className="folio-book-stage relative px-2 pt-3 pb-4">
          <Link to={`/product/${product.slug}`} className="relative block">
            {disc > 0 && (
              <span className="folio-ribbon absolute left-3 top-0 z-10 px-2 pb-3 pt-1.5 text-[9.5px] font-bold tracking-wider shadow-sm">
                -{disc}%
              </span>
            )}
            <div className="folio-book-3d aspect-[3/4] overflow-hidden rounded-[2px] border border-[#DFD9CC] bg-white">
              <img
                src={img}
                alt={product.title}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </Link>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onWish(product);
            }}
            aria-label="Save to reading list"
            className={`absolute right-4 top-5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-[2px] border shadow-xs transition ${
              isWished
                ? 'border-[#9B2C2C] bg-[#9B2C2C] text-white'
                : 'border-[#DFD9CC] bg-[#FBF9F4]/95 text-[#1E3F35] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:border-[#9B2C2C]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isWished ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="space-y-1 px-2">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.22em] text-[#B8863B]">
            {catName}
          </p>
          <Link
            to={`/product/${product.slug}`}
            className="folio-serif line-clamp-2 block text-[17px] font-bold leading-snug text-[#1C2321] transition hover:text-[#9B2C2C]"
          >
            {product.title}
          </Link>
          {rating > 0 && (
            <div className="flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-[#B8863B]">
              <Star className="h-3 w-3 fill-[#B8863B]" /> {rating.toFixed(1)}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E6DFD0] px-2 pt-2.5">
        <div>
          <span className="text-[15px] font-bold text-[#1E3F35]">{formatPrice(price)}</span>
          {compare && (
            <span className="ml-1.5 text-[11.5px] text-[#8E918D] line-through">{formatPrice(compare)}</span>
          )}
        </div>
        <button
          type="button"
          disabled={!inStock}
          onClick={(e) => onAdd(product, e)}
          className={`inline-flex items-center gap-1 rounded-[2px] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] transition ${
            inStock
              ? 'bg-[#1E3F35] text-[#FBF9F4] hover:bg-[#9B2C2C]'
              : 'cursor-not-allowed bg-[#E5E0D5] text-[#8E918D]'
          }`}
        >
          <ShoppingBag className="h-3 w-3" /> {inStock ? 'Add' : 'Out'}
        </button>
      </div>
    </article>
  );
}

function FolioSpineRow({ product }) {
  const { price, compare, img, rating } = getFolioMeta(product);
  return (
    <Link
      to={`/product/${product.slug}`}
      className="group flex items-center gap-4 border-b border-[#E5DEC9] py-3 transition hover:bg-[#F4EFE3] px-2 -mx-2 rounded-[2px]"
    >
      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-[2px] border border-[#DFD9CC] bg-white shadow-sm transition group-hover:-translate-y-0.5">
        <img src={img} alt={product.title} loading="lazy" className="h-full w-full object-cover" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="folio-serif line-clamp-2 text-[15px] font-bold leading-snug text-[#1C2321] group-hover:text-[#9B2C2C]">
          {product.title}
        </p>
        {rating > 0 && (
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#B8863B]">
            <Star className="h-2.5 w-2.5 fill-[#B8863B]" /> {rating.toFixed(1)}
          </span>
        )}
        <div className="flex items-baseline gap-2">
          <span className="text-[13.5px] font-bold text-[#1E3F35]">{formatPrice(price)}</span>
          {compare && <span className="text-[11px] text-[#8E918D] line-through">{formatPrice(compare)}</span>}
        </div>
      </div>
    </Link>
  );
}

export function FolioHomePage() {
  const rootRef = useRef(null);
  const [genreTab, setGenreTab] = useState('all');
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const parallaxY = useFolioParallax(0.05, 28);

  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.folio) || DEFAULT_FOLIO_CONFIG;
  const addItem = useCartStore((s) => s.addItem);
  const triggerFly = useCartStore((s) => s.triggerFly);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'folio-home'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const { data: newestResp } = useQuery({
    queryKey: ['products', 'folio-newest'],
    queryFn: () => productApi.getProducts({ limit: 12, sort: 'newest' }),
    staleTime: 30000,
  });

  const { data: popResp } = useQuery({
    queryKey: ['products', 'folio-popular'],
    queryFn: () => productApi.getProducts({ limit: 8, sort: 'popular' }),
    staleTime: 30000,
  });

  const { data: ratedResp } = useQuery({
    queryKey: ['products', 'folio-rated'],
    queryFn: () => productApi.getProducts({ limit: 8, sort: 'rating' }),
    staleTime: 30000,
  });

  const { data: genreResp, isFetching: genreLoading } = useQuery({
    queryKey: ['products', 'folio-genre', genreTab],
    queryFn: () =>
      productApi.getProducts({
        limit: 8,
        sort: 'newest',
        ...(genreTab !== 'all' ? { category: genreTab } : {}),
      }),
    staleTime: 30000,
  });

  const newest = newestResp?.products || [];
  const popular = popResp?.products || newest;
  const topRated = ratedResp?.products || popular;
  const genreItems = genreResp?.products || [];
  const heroBooks = (popular.length >= 3 ? popular : newest).slice(0, 3);
  const staffPicks = heroBooks;

  useFolioReveal(rootRef, [newest.length, categories.length]);

  const handleAdd = async (product, e) => {
    const { inStock, img } = getFolioMeta(product);
    if (!inStock) {
      toast.error('This edition is currently out of stock');
      return;
    }
    const defaultVariant =
      product.variants?.find((v) => v.stock > 0) || product.variants?.[0] || null;
    const sourceRect = e?.currentTarget?.getBoundingClientRect();
    try {
      await addItem({ product, variant: defaultVariant, quantity: 1 }, isAuthenticated);
      if (sourceRect) triggerFly({ image: img, sourceRect });
      toast.success(`Added "${product.title}" to your stack`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to add item');
    }
  };

  const handleWish = async (product) => {
    try {
      const added = await toggleWishlist(product, isAuthenticated);
      toast.success(added ? 'Bookmarked to Reading List' : 'Removed from Reading List');
    } catch {
      toast.error('Unable to update Reading List');
    }
  };

  const isWished = (id) => wishlistItems?.some((w) => (w._id || w.product?._id) === id);
  const activeQuote = QUOTES[quoteIdx] || QUOTES[0];

  return (
    <div ref={rootRef} className="folio-paper-bg text-[#1C2321]">
      {/* 1. Literary Bookshop Hero: Double-Framed Plate + 3D Tabletop Display */}
      <section className="border-b border-[#DFD9CC] bg-[#F6F1E5]">
        <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          {/* Left: Ex-Libris Framed Headline */}
          <div className="folio-hero-enter space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 border-b border-[#B8863B] pb-1 text-[10.5px] font-bold uppercase tracking-[0.28em] text-[#9B2C2C]">
              <Feather className="h-3.5 w-3.5" />
              {cfg.heroEyebrow}
            </span>
            <h1 className="folio-serif text-[42px] font-bold leading-[1.06] tracking-tight text-[#1E3F35] sm:text-[54px] lg:text-[60px]">
              {cfg.heroTitle && cfg.heroTitle !== 'Stories worth keeping on every shelf.' ? (
                cfg.heroTitle
              ) : (
                <>
                  Stories worth keeping <em className="italic font-normal text-[#9B2C2C]">on every shelf.</em>
                </>
              )}
            </h1>
            <p className="max-w-lg text-[15px] leading-relaxed text-[#585E58]">
              {cfg.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2.5 rounded-[2px] bg-[#1E3F35] px-7 py-3.5 text-[11.5px] font-bold uppercase tracking-[0.2em] text-[#FBF9F4] transition hover:bg-[#9B2C2C]"
              >
                Browse the Stacks <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/shop?sort=newest"
                className="inline-flex items-center gap-2 rounded-[2px] border border-[#1E3F35]/40 bg-white px-6 py-3.5 text-[11.5px] font-bold uppercase tracking-[0.2em] text-[#1E3F35] transition hover:border-[#1E3F35]"
              >
                New Releases
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 border-t border-[#DFD6C3] pt-5 text-[12px] text-[#5F645E]">
              <span className="inline-flex items-center gap-1.5"><Gift className="h-4 w-4 text-[#9B2C2C]" /> Free Gift Wrap</span>
              <span className="inline-flex items-center gap-1.5"><Bookmark className="h-4 w-4 text-[#B8863B]" /> Brass Bookmark</span>
              <span className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-[#1E3F35]" /> Safe Corner-Guard Delivery</span>
            </div>
          </div>

          {/* Right: 3D Tabletop Hardcover Trio with Parallax */}
          <div
            className="folio-book-stage relative flex min-h-[340px] items-center justify-center lg:col-span-6 lg:min-h-[430px]"
            style={{ transform: `translate3d(0, ${parallaxY}px, 0)` }}
          >
            <div className="folio-plate-frame absolute inset-4 rounded-[2px] bg-[#FBF9F4]/80 sm:inset-6" />
            <div className="relative z-10 flex items-end justify-center gap-2.5 px-3 py-6 sm:gap-6 sm:px-6 sm:py-8">
              {heroBooks.length > 0 ? (
                heroBooks.map((book, idx) => {
                  const meta = getFolioMeta(book);
                  const heightClass = idx === 1 ? 'w-28 sm:w-48 -translate-y-4 z-20 folio-float-book' : 'w-20 sm:w-36 opacity-95';
                  return (
                    <Link
                      key={book._id}
                      to={`/product/${book.slug}`}
                      className={`group block shrink-0 ${heightClass}`}
                    >
                      <div className="folio-book-3d aspect-[3/4] overflow-hidden rounded-[2px] border border-[#DFD9CC] bg-white">
                        <img src={meta.img} alt={book.title} className="h-full w-full object-cover" />
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div className="folio-book-3d h-64 w-48 rounded-[2px] bg-[#1E3F35] p-6 text-center text-[#E6C380] flex flex-col justify-between">
                  <span className="text-[10px] tracking-[0.28em]">EX LIBRIS</span>
                  <BookOpen className="mx-auto h-10 w-10" />
                  <span className="folio-serif text-lg">Folio &amp; Quill</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Literary Marquee Ribbon */}
      <div className="overflow-hidden border-b border-[#B8863B]/40 bg-[#1E3F35] py-3 text-[#E6C380]">
        <div className="folio-marquee-track items-center gap-12 text-[10.5px] font-bold uppercase tracking-[0.26em]">
          {[
            'Clothbound Classics',
            '120 GSM Ivory Notebooks',
            'Free Brass Bookmark',
            'Complimentary Gift Wrapping',
            'Fountain Pen Friendly',
            'Monthly Book Club Picks',
            'Clothbound Classics',
            '120 GSM Ivory Notebooks',
            'Free Brass Bookmark',
            'Complimentary Gift Wrapping',
            'Fountain Pen Friendly',
            'Monthly Book Club Picks',
          ].map((txt, idx) => (
            <span key={idx} className="inline-flex shrink-0 items-center gap-12">
              {txt}
              <Feather className="h-3 w-3 text-[#B8863B]" />
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] space-y-20 px-4 py-14 sm:px-6 lg:py-20">
        {/* 3. Staff Picks Hanging Bookmark Shelf */}
        {staffPicks.length > 0 && (
          <section className="folio-reveal space-y-8">
            <div className="flex flex-col items-start justify-between gap-3 border-b-2 border-[#1E3F35] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#9B2C2C]">
                  Shelf No. 01 &middot; Curated Notes
                </p>
                <h2 className="folio-serif mt-1 text-3xl font-bold text-[#1E3F35] sm:text-4xl">
                  Staff Picks &amp; <em className="italic font-normal">Handwritten Notes</em>
                </h2>
              </div>
              <Link to="/shop?sort=popular" className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#9B2C2C] hover:underline">
                View All Bestsellers &rarr;
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {staffPicks.map((book, idx) => {
                const meta = getFolioMeta(book);
                return (
                  <div
                    key={book._id}
                    className={`folio-reveal folio-delay-${idx + 1} group relative flex gap-5 rounded-[3px] border border-[#DFD9CC] bg-white p-5 shadow-[0_14px_30px_-24px_rgba(20,43,36,0.28)]`}
                  >
                    <span className="folio-ribbon absolute right-5 top-0 px-2 pb-3 pt-1 text-[9px] font-bold uppercase tracking-wider">
                      Pick {idx + 1}
                    </span>
                    <Link to={`/product/${book.slug}`} className="folio-book-stage w-28 shrink-0">
                      <div className="folio-book-3d aspect-[3/4] overflow-hidden rounded-[2px] border border-[#DFD9CC] bg-white">
                        <img src={meta.img} alt={book.title} className="h-full w-full object-cover" />
                      </div>
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col justify-between pt-4">
                      <div className="space-y-1.5">
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#B8863B]">{meta.catName}</p>
                        <Link to={`/product/${book.slug}`} className="folio-serif line-clamp-2 block text-[18px] font-bold leading-snug text-[#1C2321] hover:text-[#9B2C2C]">
                          {book.title}
                        </Link>
                        <p className="folio-serif text-[13px] italic leading-relaxed text-[#666B66]">
                          {STAFF_NOTES[idx % STAFF_NOTES.length]}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between pt-2">
                        <span className="text-[15px] font-bold text-[#1E3F35]">{formatPrice(meta.price)}</span>
                        <button
                          type="button"
                          disabled={!meta.inStock}
                          onClick={(e) => handleAdd(book, e)}
                          className="rounded-[2px] bg-[#1E3F35] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FBF9F4] transition hover:bg-[#9B2C2C] disabled:opacity-40"
                        >
                          {meta.inStock ? 'Add to Stack' : 'Out'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Interactive "Discover by Genre & Shelf" Live API Category Tabs */}
        <section className="folio-reveal space-y-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#DFD9CC] pb-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#9B2C2C]">
                Shelf No. 02 &middot; Browse the Catalog
              </p>
              <h2 className="folio-serif mt-1 text-3xl font-bold text-[#1E3F35] sm:text-4xl">
                By Genre &amp; <em className="italic font-normal">Discipline</em>
              </h2>
            </div>

            <div className="folio-no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setGenreTab('all')}
                className={`shrink-0 rounded-[2px] border px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] transition ${
                  genreTab === 'all'
                    ? 'border-[#1E3F35] bg-[#1E3F35] text-[#FBF9F4]'
                    : 'border-[#DFD9CC] bg-white text-[#585E58] hover:border-[#1E3F35]'
                }`}
              >
                All Shelves
              </button>
              {categories.slice(0, 7).map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setGenreTab(cat.slug)}
                  className={`shrink-0 rounded-[2px] border px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] transition ${
                    genreTab === cat.slug
                      ? 'border-[#1E3F35] bg-[#1E3F35] text-[#FBF9F4]'
                      : 'border-[#DFD9CC] bg-white text-[#585E58] hover:border-[#1E3F35]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {genreLoading ? (
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-[2px] bg-[#EDE7D9]" />
              ))}
            </div>
          ) : genreItems.length === 0 ? (
            <div className="folio-plate-frame rounded-[2px] bg-white px-6 py-14 text-center">
              <p className="folio-serif text-2xl font-bold text-[#1E3F35]">No volumes shelved under this genre yet.</p>
              <button
                type="button"
                onClick={() => setGenreTab('all')}
                className="mt-4 rounded-[2px] bg-[#1E3F35] px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#FBF9F4] hover:bg-[#9B2C2C]"
              >
                Return to All Shelves
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {genreItems.map((book) => (
                <FolioBookCard
                  key={book._id}
                  product={book}
                  onAdd={handleAdd}
                  onWish={handleWish}
                  isWished={isWished(book._id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* 5. Ruled-Notebook "Fine Stationery & Desk" Split Feature */}
        <section className="folio-reveal folio-ruled-bg grid items-center gap-8 overflow-hidden rounded-[3px] border border-[#B8863B]/55 p-6 sm:p-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] text-[#9B2C2C]">
              <PenTool className="h-3.5 w-3.5" /> Desk &amp; Paper Atelier
            </span>
            <h2 className="folio-serif text-3xl font-bold leading-tight text-[#1E3F35] sm:text-4xl">
              Crafted for slow writing, <em className="italic font-normal text-[#9B2C2C]">deep thinking</em> &amp; crisp lines.
            </h2>
            <p className="max-w-md text-[14px] leading-relaxed text-[#585E58]">
              Explore archival thread-bound journals, brass pens, wax seals, and study organizers made to feel substantial beneath your hand.
            </p>
            <div className="flex flex-wrap gap-2.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#1E3F35]">
              {['120 GSM Ivory', 'Acid-Free Stock', 'Lay-Flat Binding', 'Fountain-Pen Safe'].map((tag) => (
                <span key={tag} className="rounded-[2px] border border-[#B8863B]/60 bg-white/90 px-3 py-1">
                  {tag}
                </span>
              ))}
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-[2px] bg-[#9B2C2C] px-7 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#FBF9F4] transition hover:bg-[#1E3F35]"
            >
              Shop Stationery <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="lg:col-span-6">
            <div className="folio-plate-frame overflow-hidden rounded-[2px] bg-white p-2">
              <img
                src={cfg.stationeryImageUrl}
                alt="Fine stationery desk flatlay"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </section>
      </div>

      {/* 6. Midnight Bookcloth "Folio Reading Club" Quote Band */}
      <section className="folio-reveal bg-[#142B24] py-18 text-[#FBF9F4]">
        <div className="mx-auto max-w-4xl space-y-8 px-4 text-center sm:px-6">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.3em] text-[#E6C380]">
            The Folio Reading Club &middot; Commonplace Book
          </p>
          <div key={quoteIdx} className="folio-hero-enter min-h-[120px] space-y-4">
            <p className="folio-serif text-3xl italic leading-snug text-[#FBF9F4] sm:text-4xl lg:text-[42px]">
              &ldquo;{activeQuote.text}&rdquo;
            </p>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#E6C380]">
              &mdash; {activeQuote.author} <span className="font-normal text-[#B7B09E]">({activeQuote.role})</span>
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            {QUOTES.map((q, i) => (
              <button
                key={q.author}
                type="button"
                onClick={() => setQuoteIdx(i)}
                aria-label={`Quote by ${q.author}`}
                className={`h-2 rounded-full transition-all ${quoteIdx === i ? 'w-8 bg-[#B8863B]' : 'w-2 bg-white/30 hover:bg-white/60'}`}
              />
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-20 px-4 py-14 sm:px-6 lg:py-20">
        {/* 7. 3-Column Bookstore Ledger Lists */}
        <section className="folio-reveal grid gap-10 md:grid-cols-3">
          {[
            { title: 'Fresh Off the Press', list: newest.slice(0, 4) },
            { title: 'Most Read This Week', list: popular.slice(0, 4) },
            { title: 'Reader Favorites', list: topRated.slice(0, 4) },
          ].map((col) => (
            <div key={col.title} className="space-y-3">
              <h3 className="folio-serif border-b-2 border-[#1E3F35] pb-2.5 text-xl font-bold text-[#1E3F35]">
                {col.title}
              </h3>
              <div>
                {col.list.map((p) => (
                  <FolioSpineRow key={`${col.title}-${p._id}`} product={p} />
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* 8. Bookshop Guarantees & Reader FAQ */}
        <section className="folio-reveal grid gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#9B2C2C]">
              Reader&apos;s Guide &amp; FAQ
            </p>
            <h2 className="folio-serif text-3xl font-bold text-[#1E3F35]">
              Every parcel packed like a <em className="italic font-normal">personal letter.</em>
            </h2>
            <div className="space-y-3 text-[13px] text-[#585E58]">
              <p className="flex items-start gap-2.5"><Truck className="mt-0.5 h-4 w-4 text-[#1E3F35]" /> Free delivery &amp; bookmark over ৳1,500.</p>
              <p className="flex items-start gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 text-[#9B2C2C]" /> Corner-guard protective shipping nationwide.</p>
            </div>
          </div>

          <div className="divide-y divide-[#DFD9CC] border-y border-[#DFD9CC] lg:col-span-7">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left"
                  >
                    <span className="folio-serif text-lg font-bold text-[#1E3F35]">{item.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-[#9B2C2C] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && <p className="pb-4 text-[13.5px] leading-relaxed text-[#585E58]">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
