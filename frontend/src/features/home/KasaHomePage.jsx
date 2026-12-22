import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { DEFAULT_KASA_CONFIG } from '../../utils/siteThemeDefaults';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';
import { useKasaParallax, useKasaReveal } from '../../hooks/useKasaMotion';

const HERO_EDITIONS = [
  {
    num: '01',
    eyebrow: 'AUTUMN / WINTER COLLECTION · NO. 04',
    titleA: 'Timeless form',
    titleItalic: 'for quiet living.',
    subtitle: 'Heirloom solid timber furniture, kiln-fired ceramics, and tactile natural linens crafted to warm every room.',
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=85',
    to: '/shop',
    cta: 'Explore Collection',
  },
  {
    num: '02',
    eyebrow: 'SCULPTED SEATING & DINING',
    titleA: 'Gather around',
    titleItalic: 'natural warmth.',
    subtitle: 'Curved silhouettes shaped from kiln-dried teak and upholstered in breathable stone bouclé for effortless hosting.',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1400&q=85',
    to: '/shop?sort=popular',
    cta: 'Shop Living Room',
  },
  {
    num: '03',
    eyebrow: 'OBJECTS & LIGHTING',
    titleA: 'Soft light,',
    titleItalic: 'honest textures.',
    subtitle: 'Hand-thrown stoneware vessels, woven jute rugs, and brushed brass lamps curated for serene interiors.',
    image: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1400&q=85',
    to: '/shop?sort=newest',
    cta: 'Discover Objects',
  },
];

const HOTSPOT_COORDS = [
  { top: '38%', left: '28%', label: 'Sculptural Accent' },
  { top: '58%', left: '54%', label: 'Living Centerpiece' },
  { top: '44%', left: '76%', label: 'Ambient Detail' },
];

const MATERIALS = [
  {
    num: 'I',
    title: 'Kiln-Dried Teak',
    desc: 'Responsibly sourced solid timber dried to ideal moisture balance so joinery stays true across seasons.',
    img: 'https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=800&q=80',
  },
  {
    num: 'II',
    title: 'Raw Linen & Bouclé',
    desc: 'Unbleached natural weaves selected for breathable comfort, quiet sheen, and graceful everyday aging.',
    img: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80',
  },
  {
    num: 'III',
    title: 'Hand-Fired Clay',
    desc: 'Small-batch ceramic forms finished in matte mineral glazes — no two pieces share the exact same grain.',
    img: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80',
  },
];

const SPACES_REVIEWS = [
  {
    quote: 'The proportions and tactile finish transformed our dining corner into the calmest part of the apartment.',
    author: 'Nadia Rahman',
    space: 'Gulshan Penthouse, Dhaka',
  },
  {
    quote: 'White-glove delivery arrived right on time, assembled everything cleanly, and hauled away every box.',
    author: 'Arif Chowdhury',
    space: 'Architect, Banani',
  },
  {
    quote: 'Every ceramic piece feels like an heirloom object from a gallery rather than mass-produced decor.',
    author: 'Farhana Karim',
    space: 'Interior Stylist, Chattogram',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Do you provide assembly and white-glove delivery?',
    a: 'Yes. Orders inside Dhaka metro include complimentary placement and assembly by our studio crew. Nationwide deliveries ship crated and insured across all 64 districts.',
  },
  {
    q: 'Can I request custom dimensions or fabric finishes?',
    a: 'Select furniture pieces are available in alternate wood stains and upholstery weaves. Contact our studio hotline with your room dimensions for bespoke lead times.',
  },
  {
    q: 'How do I care for solid timber and natural stone surfaces?',
    a: 'Dust gently with a dry linen cloth, wipe spills immediately, and avoid direct harsh chemical cleaners. Each piece ships with a printed Atelier Care Card.',
  },
  {
    q: 'What does the 5-year structural warranty cover?',
    a: 'All solid timber frames and mortise-and-tenon joinery are covered against structural defects for 5 full years under normal residential use.',
  },
];

function getKasaMeta(p) {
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
  const catName = p?.category?.name || p?.categories?.[0]?.name || 'Atelier Object';
  const imgPrimary = p?.images?.find((i) => i?.isPrimary)?.url || p?.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE;
  const imgHover = p?.images?.[1]?.url || imgPrimary;
  return { price, compare, disc, stock, inStock: stock > 0, rating, catName, imgPrimary, imgHover };
}

function KasaProductCard({ product, onAdd, onWish, isWished }) {
  const { price, compare, disc, inStock, catName, imgPrimary, imgHover } = getKasaMeta(product);

  return (
    <article className="kasa-card group flex flex-col justify-between overflow-hidden rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9]">
      <div>
        <Link to={`/product/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-[#EFE9DF]">
          <img
            src={imgPrimary}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition-all duration-700 group-hover:scale-105 group-hover:opacity-0"
          />
          <img
            src={imgHover}
            alt=""
            loading="lazy"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 group-hover:scale-105 group-hover:opacity-100"
          />
          {!inStock ? (
            <span className="absolute left-3 top-3 rounded-[2px] bg-[#231F1B]/85 px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#F7F3ED]">
              Reserved
            </span>
          ) : disc > 0 ? (
            <span className="absolute left-3 top-3 rounded-[2px] bg-[#B85D3B] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#FFFDF9]">
              -{disc}%
            </span>
          ) : null}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onWish(product);
            }}
            aria-label="Save piece"
            className={`absolute right-3 top-3 inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border backdrop-blur-xs transition ${
              isWished
                ? 'border-[#B85D3B] bg-[#B85D3B] text-[#FFFDF9]'
                : 'border-white/70 bg-[#FFFDF9]/85 text-[#2A241E] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:border-[#B85D3B]'
            }`}
          >
            <Heart className="h-3.5 w-3.5" strokeWidth={1.6} fill={isWished ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            disabled={!inStock}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onAdd(product, e);
            }}
            className={`absolute bottom-3 left-3 right-3 inline-flex translate-y-2 items-center justify-center gap-2 rounded-[3px] py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] opacity-0 backdrop-blur-xs transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 ${
              inStock
                ? 'bg-[#231F1B]/92 text-[#F7F3ED] hover:bg-[#B85D3B]'
                : 'cursor-not-allowed bg-[#766A5E]/80 text-[#F7F3ED]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
            {inStock ? 'Add to Selection' : 'Out of Stock'}
          </button>
        </Link>
      </div>

      <div className="space-y-1.5 p-4">
        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8A7D6F]">
          {catName}
        </p>
        <Link
          to={`/product/${product.slug}`}
          className="kasa-serif line-clamp-2 block text-[19px] font-medium leading-snug text-[#2A241E] transition hover:text-[#B85D3B]"
        >
          {product.title}
        </Link>
        <div className="flex items-baseline gap-2.5 pt-1">
          <span className="text-[14px] font-semibold tracking-wide text-[#2A241E]">
            {formatPrice(price)}
          </span>
          {compare && (
            <span className="text-[12px] text-[#9D9082] line-through">{formatPrice(compare)}</span>
          )}
        </div>
      </div>
    </article>
  );
}

export function KasaHomePage() {
  const rootRef = useRef(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [activePin, setActivePin] = useState(0);
  const [roomTab, setRoomTab] = useState('all');
  const [openFaq, setOpenFaq] = useState(0);

  const parallaxHero = useKasaParallax(0.06, 36);
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.kasa) || DEFAULT_KASA_CONFIG;
  const addItem = useCartStore((s) => s.addItem);
  const triggerFly = useCartStore((s) => s.triggerFly);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'kasa-home'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const { data: allResp } = useQuery({
    queryKey: ['products', 'kasa-featured'],
    queryFn: () => productApi.getProducts({ limit: 8, sort: 'popular' }),
    staleTime: 30000,
  });

  // Live API query for Curated Pieces room tabs
  const { data: roomResp, isFetching: roomLoading } = useQuery({
    queryKey: ['products', 'kasa-room', roomTab],
    queryFn: () =>
      productApi.getProducts({
        limit: 8,
        sort: 'newest',
        ...(roomTab !== 'all' ? { category: roomTab } : {}),
      }),
    staleTime: 30000,
  });

  const hotspotProducts = (allResp?.products || []).slice(0, 3);
  const roomProducts = roomResp?.products || [];
  const activeHotspotProduct = hotspotProducts[activePin] || null;
  const activeHotspotMeta = activeHotspotProduct ? getKasaMeta(activeHotspotProduct) : null;

  useKasaReveal(rootRef, [categories.length, roomProducts.length]);

  const handleAdd = async (product, e) => {
    const { inStock, imgPrimary } = getKasaMeta(product);
    if (!inStock) {
      toast.error('This piece is currently out of stock');
      return;
    }
    const defaultVariant =
      product.variants?.find((v) => v.stock > 0) || product.variants?.[0] || null;
    const sourceRect = e?.currentTarget?.getBoundingClientRect();
    try {
      await addItem({ product, variant: defaultVariant, quantity: 1 }, isAuthenticated);
      if (sourceRect) triggerFly({ image: imgPrimary, sourceRect });
      toast.success(`Added ${product.title} to your selection`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to add piece');
    }
  };

  const handleWish = async (product) => {
    try {
      const added = await toggleWishlist(product, isAuthenticated);
      toast.success(added ? 'Saved to your room board' : 'Removed from room board');
    } catch {
      toast.error('Unable to update saved list');
    }
  };

  const isWished = (id) => wishlistItems?.some((w) => (w._id || w.product?._id) === id);
  const activeHero = HERO_EDITIONS[heroIdx] || HERO_EDITIONS[0];

  return (
    <div ref={rootRef} className="kasa-linen-bg text-[#2A241E]">
      {/* 1. Asymmetric Architectural Split Hero with Parallax & Ken Burns */}
      <section className="border-b border-[#E5DDD2]">
        <div className="mx-auto grid max-w-[1440px] lg:min-h-[640px] lg:grid-cols-12">
          {/* Left 7 cols: Full-height framed interior photograph */}
          <div className="relative overflow-hidden bg-[#E8DFD3] lg:col-span-7">
            <div
              className="h-[380px] w-full sm:h-[500px] lg:h-full"
              style={{ transform: `translate3d(0, ${parallaxHero}px, 0)` }}
            >
              <img
                key={heroIdx}
                src={heroIdx === 0 ? (cfg.heroImageUrl || activeHero.image) : activeHero.image}
                alt={activeHero.titleA}
                className="kasa-ken-burns h-full w-full object-cover"
              />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#231F1B]/35 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-[2px] border border-white/40 bg-[#FFFDF9]/85 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#2A241E] backdrop-blur-sm sm:bottom-8 sm:left-8">
              <Compass className="h-3.5 w-3.5 text-[#B85D3B]" strokeWidth={1.6} />
              Edition {activeHero.num} — Hand-Curated
            </div>
          </div>

          {/* Right 5 cols: Warm Travertine Editorial Copy Panel */}
          <div className="flex flex-col justify-between px-6 py-12 sm:px-12 lg:col-span-5 lg:py-16">
            <div key={`copy-${heroIdx}`} className="kasa-hero-text space-y-6 my-auto">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em] text-[#B85D3B]">
                {heroIdx === 0 ? cfg.heroEyebrow : activeHero.eyebrow}
              </p>
              <h1 className="kasa-serif text-[46px] font-light leading-[1.02] tracking-tight text-[#2A241E] sm:text-[58px] xl:text-[64px]">
                {heroIdx === 0 && cfg.heroTitle && cfg.heroTitle !== 'Timeless form for quiet living.' ? (
                  cfg.heroTitle
                ) : (
                  <>
                    {activeHero.titleA}
                    <br />
                    <em className="italic font-normal text-[#B85D3B]">{activeHero.titleItalic}</em>
                  </>
                )}
              </h1>
              <p className="max-w-md text-[14px] leading-relaxed text-[#6E6256]">
                {heroIdx === 0 ? cfg.heroSubtitle : activeHero.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-5 pt-2">
                <Link
                  to={activeHero.to}
                  className="inline-flex items-center gap-3 rounded-[3px] bg-[#231F1B] px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F7F3ED] transition duration-300 hover:bg-[#B85D3B]"
                >
                  {activeHero.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/campaigns"
                  className="kasa-link-underline text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2A241E] hover:text-[#B85D3B]"
                >
                  Seasonal Edits
                </Link>
              </div>
            </div>

            {/* Edition Switcher (01 / 02 / 03) */}
            <div className="mt-10 flex items-center justify-between border-t border-[#E0D7CA] pt-5">
              <div className="flex items-center gap-5">
                {HERO_EDITIONS.map((ed, i) => (
                  <button
                    key={ed.num}
                    type="button"
                    onClick={() => setHeroIdx(i)}
                    className={`pb-1 text-[11.5px] tracking-[0.22em] transition ${
                      heroIdx === i
                        ? 'border-b border-[#B85D3B] font-bold text-[#2A241E]'
                        : 'font-medium text-[#9D9082] hover:text-[#2A241E]'
                    }`}
                  >
                    {ed.num}
                  </button>
                ))}
              </div>
              <span className="text-[10.5px] uppercase tracking-[0.2em] text-[#8A7D6F]">
                Scroll to explore ↓
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Subtle Architectural Marquee Ribbon */}
      <div className="overflow-hidden border-b border-[#E5DDD2] bg-[#FFFDF9] py-3.5">
        <div className="kasa-marquee-track items-center gap-10 text-[10.5px] font-semibold uppercase tracking-[0.28em] text-[#766A5E]">
          {[
            'Solid Kiln-Dried Teak',
            'White-Glove Assembly',
            'Natural Belgian Linen',
            '5-Year Structural Warranty',
            'Artisanal Glazed Ceramics',
            '64-District Crated Delivery',
            'Solid Kiln-Dried Teak',
            'White-Glove Assembly',
            'Natural Belgian Linen',
            '5-Year Structural Warranty',
            'Artisanal Glazed Ceramics',
            '64-District Crated Delivery',
          ].map((txt, idx) => (
            <span key={idx} className="inline-flex shrink-0 items-center gap-10">
              {txt}
              <Sparkles className="h-3 w-3 text-[#C49B63]" />
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] space-y-20 px-4 py-16 sm:px-8 lg:space-y-24 lg:py-20">
        {/* 3. Signature Arch "Shop by Room" Gallery */}
        {categories.length > 0 && (
          <section className="kasa-reveal space-y-9">
            <div className="flex flex-col items-start justify-between gap-4 border-b border-[#E5DDD2] pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B85D3B]">
                  01 / Curated Spaces
                </p>
                <h2 className="kasa-serif mt-1.5 text-3xl font-light text-[#2A241E] sm:text-4xl">
                  Browse by <em className="italic">Room &amp; Form</em>
                </h2>
              </div>
              <Link
                to="/shop"
                className="kasa-link-underline text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2A241E] hover:text-[#B85D3B]"
              >
                View Full Index <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
              {categories.slice(0, 5).map((cat, idx) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={`kasa-reveal kasa-delay-${(idx % 3) + 1} group text-center`}
                >
                  <div className="kasa-arch relative mx-auto aspect-[3/4] overflow-hidden border border-[#E5DDD2] bg-[#EFE9DF] p-1.5 transition duration-500 group-hover:border-[#B85D3B]">
                    <img
                      src={cat.image || DEFAULT_PRODUCT_IMAGE}
                      alt={cat.name}
                      loading="lazy"
                      className="kasa-arch h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <p className="kasa-serif mt-3.5 text-[20px] font-medium text-[#2A241E] transition group-hover:text-[#B85D3B]">
                    {cat.name}
                  </p>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#8A7D6F]">
                    Explore →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 4. Interactive "Shop the Room" Hotspot Stage */}
        {hotspotProducts.length > 0 && (
          <section className="kasa-reveal space-y-6">
            <div className="text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B85D3B]">
                02 / Interactive Lookbook
              </p>
              <h2 className="kasa-serif mt-1.5 text-3xl font-light text-[#2A241E] sm:text-5xl">
                Shop the <em className="italic">Living Sanctuary</em>
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-[13px] text-[#766A5E]">
                Tap any pulsing brass marker below to inspect the piece and add it directly to your room selection.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
              <div className="relative overflow-hidden rounded-[6px] border border-[#E5DDD2] bg-[#E8DFD3] lg:col-span-8">
                <img
                  src={cfg.hotspotImageUrl}
                  alt="Interactive styled living room"
                  className="h-[360px] w-full object-cover sm:h-[490px]"
                />
                <div className="pointer-events-none absolute inset-0 bg-[#231F1B]/12" />
                {hotspotProducts.map((prod, idx) => {
                  const pos = HOTSPOT_COORDS[idx] || HOTSPOT_COORDS[0];
                  const isActive = activePin === idx;
                  return (
                    <button
                      key={prod._id}
                      type="button"
                      onClick={() => setActivePin(idx)}
                      style={{ top: pos.top, left: pos.left }}
                      aria-label={`Inspect ${prod.title}`}
                      className={`group absolute -translate-x-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border transition duration-300 ${
                        isActive
                          ? 'scale-110 border-[#FFFDF9] bg-[#B85D3B] text-[#FFFDF9] shadow-lg'
                          : 'border-[#FFFDF9] bg-[#231F1B]/80 text-[#FFFDF9] hover:bg-[#B85D3B]'
                      }`}
                    >
                      <span className="kasa-hotspot-pulse" />
                      <Plus className={`h-4 w-4 transition-transform ${isActive ? 'rotate-45' : ''}`} strokeWidth={2} />
                    </button>
                  );
                })}
              </div>

              {/* Active Hotspot Editorial Card */}
              <div className="lg:col-span-4">
                {activeHotspotProduct && activeHotspotMeta && (
                  <div
                    key={activeHotspotProduct._id}
                    className="kasa-panel-in space-y-5 rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9] p-6 shadow-[0_20px_48px_-30px_rgba(42,36,30,0.3)]"
                  >
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B85D3B]">
                      <span>Marker 0{activePin + 1} · {HOTSPOT_COORDS[activePin]?.label}</span>
                      <span className={activeHotspotMeta.inStock ? 'text-[#5F6F5E]' : 'text-[#8A7D6F]'}>
                        {activeHotspotMeta.inStock ? 'In Stock' : 'Sold Out'}
                      </span>
                    </div>
                    <Link
                      to={`/product/${activeHotspotProduct.slug}`}
                      className="block aspect-[4/3] overflow-hidden rounded-[4px] bg-[#EFE9DF]"
                    >
                      <img
                        src={activeHotspotMeta.imgPrimary}
                        alt={activeHotspotProduct.title}
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                    </Link>
                    <div className="space-y-1.5">
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#8A7D6F]">
                        {activeHotspotMeta.catName}
                      </p>
                      <Link
                        to={`/product/${activeHotspotProduct.slug}`}
                        className="kasa-serif block text-2xl font-medium leading-tight text-[#2A241E] hover:text-[#B85D3B]"
                      >
                        {activeHotspotProduct.title}
                      </Link>
                      <div className="flex items-baseline gap-2.5 pt-1">
                        <span className="text-lg font-semibold text-[#2A241E]">
                          {formatPrice(activeHotspotMeta.price)}
                        </span>
                        {activeHotspotMeta.compare && (
                          <span className="text-sm text-[#9D9082] line-through">
                            {formatPrice(activeHotspotMeta.compare)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={!activeHotspotMeta.inStock}
                        onClick={(e) => handleAdd(activeHotspotProduct, e)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-[3px] bg-[#B85D3B] py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFFDF9] transition hover:bg-[#984729] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {activeHotspotMeta.inStock ? 'Add to Selection' : 'Out of Stock'}
                      </button>
                      <Link
                        to={`/product/${activeHotspotProduct.slug}`}
                        className="inline-flex w-full items-center justify-center rounded-[3px] border border-[#2A241E]/25 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#2A241E] transition hover:border-[#2A241E] hover:bg-[#231F1B] hover:text-[#F7F3ED]"
                      >
                        Inspect Piece Details
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* 5. Curated Pieces Grid w/ Live API Category Filter Tabs */}
        <section className="kasa-reveal space-y-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5DDD2] pb-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B85D3B]">
                03 / Selected Editions
              </p>
              <h2 className="kasa-serif mt-1.5 text-3xl font-light text-[#2A241E] sm:text-4xl">
                Curated <em className="italic">Objects</em>
              </h2>
            </div>

            <div className="kasa-no-scrollbar flex items-center gap-5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setRoomTab('all')}
                className={`shrink-0 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
                  roomTab === 'all'
                    ? 'border-b-2 border-[#B85D3B] text-[#2A241E]'
                    : 'text-[#8A7D6F] hover:text-[#2A241E]'
                }`}
              >
                All Pieces
              </button>
              {categories.slice(0, 6).map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setRoomTab(cat.slug)}
                  className={`shrink-0 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
                    roomTab === cat.slug
                      ? 'border-b-2 border-[#B85D3B] text-[#2A241E]'
                      : 'text-[#8A7D6F] hover:text-[#2A241E]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {roomLoading ? (
            <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-[6px] bg-[#EFE9DF]" />
              ))}
            </div>
          ) : roomProducts.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-[#D8CEC0] bg-[#FFFDF9] px-6 py-14 text-center">
              <p className="kasa-serif text-2xl text-[#2A241E]">No pieces curated in this room yet.</p>
              <button
                type="button"
                onClick={() => setRoomTab('all')}
                className="mt-4 rounded-[3px] bg-[#231F1B] px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F7F3ED] hover:bg-[#B85D3B]"
              >
                View All Pieces
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {roomProducts.map((product) => (
                <KasaProductCard
                  key={product._id}
                  product={product}
                  onAdd={handleAdd}
                  onWish={handleWish}
                  isWished={isWished(product._id)}
                />
              ))}
            </div>
          )}

          <div className="flex justify-center pt-4">
            <Link
              to="/shop"
              className="inline-flex items-center gap-3 rounded-[3px] border border-[#2A241E] px-8 py-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#2A241E] transition hover:bg-[#231F1B] hover:text-[#F7F3ED]"
            >
              Explore Complete Archive <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>

      {/* 6. Charred-Timber Dark Material & Craftsmanship Story Band */}
      <section className="kasa-reveal bg-[#231F1B] py-20 text-[#E8DFD3]">
        <div className="mx-auto max-w-[1440px] space-y-12 px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-white/12 pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#C49B63]">
                04 / Honest Craftsmanship
              </p>
              <h2 className="kasa-serif mt-2 text-3xl font-light text-[#FFFDF9] sm:text-5xl">
                Materials chosen to <em className="italic text-[#C49B63]">age gracefully.</em>
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-6 text-center sm:gap-10">
              {[
                { val: '5 Yrs', lbl: 'Structural Warranty' },
                { val: '100%', lbl: 'Solid Joinery' },
                { val: '64', lbl: 'Districts Delivered' },
              ].map((stat) => (
                <div key={stat.lbl}>
                  <p className="kasa-serif text-3xl font-medium text-[#C49B63] sm:text-4xl">{stat.val}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#A89A8B]">{stat.lbl}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {MATERIALS.map((mat, i) => (
              <div key={mat.num} className={`kasa-reveal kasa-delay-${i + 1} group space-y-4`}>
                <div className="aspect-[4/3] overflow-hidden rounded-[4px] border border-white/10">
                  <img
                    src={mat.img}
                    alt={mat.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#C49B63]">
                  Material {mat.num}
                </p>
                <h3 className="kasa-serif text-2xl font-medium text-[#FFFDF9]">{mat.title}</h3>
                <p className="text-[13px] leading-relaxed text-[#B6A99A]">{mat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] space-y-20 px-4 py-16 sm:px-8 lg:py-20">
        {/* 7. Client Spaces Editorial Reviews */}
        <section className="kasa-reveal space-y-9">
          <div className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B85D3B]">
              05 / Client Spaces
            </p>
            <h2 className="kasa-serif mt-1.5 text-3xl font-light text-[#2A241E] sm:text-4xl">
              Voices from <em className="italic">lived-in homes</em>
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {SPACES_REVIEWS.map((rev, i) => (
              <div
                key={rev.author}
                className={`kasa-reveal kasa-delay-${i + 1} flex flex-col justify-between rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9] p-7`}
              >
                <div className="space-y-4">
                  <div className="flex gap-1 text-[#C49B63]">
                    {[...Array(5)].map((_, s) => (
                      <Star key={s} className="h-3.5 w-3.5 fill-[#C49B63]" />
                    ))}
                  </div>
                  <p className="kasa-serif text-[22px] italic leading-snug text-[#2A241E]">
                    &ldquo;{rev.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 border-t border-[#E5DDD2] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2A241E]">
                    {rev.author}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#8A7D6F]">{rev.space}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 8. Service Pillars + Care FAQ Accordion */}
        <section className="kasa-reveal grid gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B85D3B]">
              06 / Studio Care
            </p>
            <h2 className="kasa-serif text-3xl font-light leading-tight text-[#2A241E] sm:text-4xl">
              Questions on sizing, <em className="italic">care &amp; delivery.</em>
            </h2>
            <div className="space-y-4 pt-2 text-[13px] text-[#6E6256]">
              <p className="flex items-start gap-3">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#B85D3B]" strokeWidth={1.6} />
                Complimentary white-glove delivery inside Dhaka on orders over ৳5,000.
              </p>
              <p className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5F6F5E]" strokeWidth={1.6} />
                5-year structural warranty &amp; dedicated client care desk.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E5DDD2] border-y border-[#E5DDD2] lg:col-span-7">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="kasa-serif text-[21px] font-medium text-[#2A241E]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#B85D3B] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-[13.5px] leading-relaxed text-[#6E6256]">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
