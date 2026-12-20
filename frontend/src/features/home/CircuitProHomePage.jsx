import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Cpu,
  Zap,
  ShieldCheck,
  Truck,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
  ChevronDown,
  ShoppingCart,
  ScanLine,
  PackageCheck,
  Headphones,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { DEFAULT_CIRCUITPRO_CONFIG } from '../../utils/siteThemeDefaults';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';
import { useCircuitReveal, useFlashCountdown } from '../../hooks/useCircuitScroll';

const FAQ_ITEMS = [
  {
    q: 'Are all products 100% genuine with official warranty?',
    a: 'Yes. Every unit undergoes serial-number verification before sealing and ships with official warranty support plus our 7-day DOA instant swap guarantee.',
  },
  {
    q: 'How fast is delivery inside Dhaka and nationwide?',
    a: 'Dhaka metro orders placed before 3 PM qualify for same-day / next-day express dispatch. All 64 districts receive insured courier delivery within 48–72 hours.',
  },
  {
    q: 'Do you support Cash on Delivery and 0% EMI?',
    a: 'Absolutely. You can pay via Cash on Delivery nationwide, or via bKash, Nagad, SSLCommerz and cards with 3/6/12-month EMI options on eligible orders.',
  },
  {
    q: 'What if my item arrives damaged in transit?',
    a: 'Report within 7 days with an unboxing photo/video and we arrange a free courier pickup and brand-new replacement unit with zero hassle.',
  },
];

const REVIEWS = [
  {
    name: 'Tanvir Ahmed',
    city: 'Dhaka',
    role: 'Software Engineer',
    quote: 'Unboxing experience felt genuinely premium — sealed box, verified serial, and delivered the very next afternoon.',
  },
  {
    name: 'Sadia Islam',
    city: 'Chattogram',
    role: 'UI/UX Designer',
    quote: 'Clear spec sheets and zero guesswork. Ordering tech accessories here feels as polished as a flagship global store.',
  },
  {
    name: 'Rakib Hasan',
    city: 'Sylhet',
    role: 'Content Creator',
    quote: 'Super fast COD courier to Sylhet and responsive tech support desk when I asked about compatibility before ordering.',
  },
];

export function CircuitProHomePage() {
  const navigate = useNavigate();
  const rootRef = useRef(null);
  const railRef = useRef(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [emiMonths, setEmiMonths] = useState(6);
  const [openFaq, setOpenFaq] = useState(0);

  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.circuitpro) || DEFAULT_CIRCUITPRO_CONFIG;
  const isAuth = useAuthStore((s) => s.isAuthenticated);
  const addItem = useCartStore((s) => s.addItem);
  const countdown = useFlashCountdown(8);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'home-cp'],
    queryFn: () => categoryApi.getCategories(),
  });

  const { data: popularData, isLoading: popLoading } = useQuery({
    queryKey: ['products', 'home-cp-popular'],
    queryFn: () => productApi.getProducts({ sort: 'popular', limit: 8 }),
  });

  const { data: newestData, isLoading: newLoading } = useQuery({
    queryKey: ['products', 'home-cp-newest'],
    queryFn: () => productApi.getProducts({ sort: 'newest', limit: 10 }),
  });

  const popularProducts = popularData?.products || [];
  const newestProducts = newestData?.products || [];

  useCircuitReveal(rootRef, [popularProducts.length, newestProducts.length, categories.length]);

  const heroSlides = [
    {
      eyebrow: cfg.heroEyebrow,
      title: cfg.heroTitle,
      subtitle: cfg.heroSubtitle,
      image: popularProducts[0]?.images?.[0]?.url || cfg.heroImageUrl,
      tag: 'FLAGSHIP 01',
      to: popularProducts[0] ? `/product/${popularProducts[0].slug}` : '/shop',
    },
    {
      eyebrow: 'AUDIO & PRECISION GEAR',
      title: 'Zero compromise. Pure performance.',
      subtitle: 'Curated studio-grade audio, fast charging ecosystems & everyday power essentials tested for durability.',
      image: popularProducts[1]?.images?.[0]?.url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=85',
      tag: 'FLAGSHIP 02',
      to: popularProducts[1] ? `/product/${popularProducts[1].slug}` : '/shop',
    },
    {
      eyebrow: 'NEXT-DAY EXPRESS DISPATCH',
      title: 'Verified stock. Ready to ship.',
      subtitle: 'Order before 3 PM for rapid dispatch with anti-static packaging and Cash on Delivery across 64 districts.',
      image: popularProducts[2]?.images?.[0]?.url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85',
      tag: 'FLAGSHIP 03',
      to: popularProducts[2] ? `/product/${popularProducts[2].slug}` : '/shop',
    },
  ];
  const currentHero = heroSlides[heroIdx] || heroSlides[0];
  const spotlightProduct = popularProducts[spotlightIdx] || popularProducts[0] || null;
  const spotPrice = spotlightProduct
    ? spotlightProduct.discountPrice ?? spotlightProduct.basePrice
    : 0;
  const spotDisc = spotlightProduct
    ? getDiscountPercent(spotlightProduct.basePrice, spotlightProduct.discountPrice)
    : 0;

  const handleQuickAdd = async (prod) => {
    if (!prod) return;
    try {
      const defaultVariant = prod.variants?.find((v) => v.stock > 0) || prod.variants?.[0] || null;
      await addItem({ product: prod, variant: defaultVariant, quantity: 1 }, isAuth);
      toast.success(`${prod.title} added to cart`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add item');
    }
  };

  const handleQuickBuy = (prod) => {
    if (!prod) return;
    const defaultVariant = prod.variants?.find((v) => v.stock > 0) || prod.variants?.[0] || null;
    const unitPrice = defaultVariant?.priceOverride ?? prod.discountPrice ?? prod.basePrice;
    const quickOrderItem = {
      productId: prod._id,
      slug: prod.slug,
      title: prod.title,
      brand: prod.brand,
      image: prod.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE,
      variantId: defaultVariant?._id || null,
      variantLabel: defaultVariant
        ? [defaultVariant.color, defaultVariant.size].filter(Boolean).join(' · ')
        : '',
      unitPrice,
      stock: defaultVariant ? defaultVariant.stock : prod.totalStock,
      quantity: 1,
      lineTotal: unitPrice,
    };
    sessionStorage.setItem('maison-rose-quick-order', JSON.stringify(quickOrderItem));
    navigate('/checkout?mode=quick', { state: { quickOrderItem } });
  };

  const scrollRail = (dir) => {
    railRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const tickerItems = [
    'OFFICIAL SEALED WARRANTY',
    'SAME-DAY DHAKA DISPATCH',
    '0% EMI AVAILABLE',
    '7-DAY DOA INSTANT SWAP',
    'SERIAL-VERIFIED HARDWARE',
    'COD ALL 64 DISTRICTS',
    '24/7 TECH SUPPORT DESK',
    'USE CODE: CIRCUIT10',
  ];

  return (
    <div ref={rootRef} className="w-full space-y-14 pb-12 sm:space-y-20">
      {/* 1. Full-Bleed Animated Obsidian Hero Stage */}
      <section className="relative overflow-hidden bg-[#09090B] text-white cp-dot-grid">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#2563EB]/25 blur-[100px] cp-orb-blue" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-[#00D4FF]/20 blur-[100px] cp-orb-cyan" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#00D4FF]/35 bg-[#00D4FF]/10 px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#00D4FF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00D4FF] cp-led-cyan" />
                {currentHero.eyebrow}
              </div>

              <h1 className="text-4xl font-black leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">
                {currentHero.title}
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-zinc-400 sm:text-base">
                {currentHero.subtitle}
              </p>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="cp-sheen-card inline-flex h-12 items-center gap-2 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-7 text-xs font-black uppercase tracking-[0.14em] text-[#09090B] shadow-[0_0_28px_-6px_rgba(0,212,255,0.65)] transition hover:brightness-110"
                >
                  Shop Hardware <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={currentHero.to}
                  className="inline-flex h-12 items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/70 px-6 font-mono text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#00D4FF] hover:text-[#00D4FF]"
                >
                  Inspect Featured
                </Link>
              </div>

              {/* Telemetry Stats */}
              <div className="grid grid-cols-3 gap-3 border-t border-zinc-800/80 pt-6">
                {[
                  { value: '100%', label: 'GENUINE SEALED' },
                  { value: '64', label: 'DISTRICTS COD' },
                  { value: '4.9★', label: 'BUYER RATING' },
                ].map((stat) => (
                  <div key={stat.label}>
                    <p className="font-mono text-2xl font-black text-white sm:text-3xl">
                      {stat.value}
                    </p>
                    <p className="font-mono text-[9px] font-bold tracking-[0.18em] text-[#00D4FF]">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Interactive Hardware Showcase Frame */}
            <div className="space-y-4 lg:col-span-6">
              <div className="cp-scan-wrap overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 to-black p-2 shadow-2xl">
                <div className="relative overflow-hidden rounded-xl bg-zinc-950">
                  <img
                    src={currentHero.image}
                    alt={currentHero.title}
                    className="h-64 w-full object-cover transition duration-700 sm:h-[360px]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded bg-black/70 px-2.5 py-1 font-mono text-[10px] font-bold text-[#00D4FF] backdrop-blur-md">
                      <Cpu className="h-3 w-3" /> {currentHero.tag}
                    </span>
                    <span className="rounded bg-emerald-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300 backdrop-blur-md">
                      ● IN STOCK
                    </span>
                  </div>
                </div>
              </div>

              {/* Hero Switcher Tabs */}
              <div className="grid grid-cols-3 gap-2">
                {heroSlides.map((s, idx) => (
                  <button
                    key={s.tag}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    className={`rounded-lg border px-3 py-2 text-left font-mono text-[10px] font-bold transition ${
                      idx === heroIdx
                        ? 'border-[#00D4FF] bg-[#00D4FF]/10 text-[#00D4FF]'
                        : 'border-zinc-800 bg-zinc-900/60 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
                    }`}
                  >
                    <span className="block">{s.tag}</span>
                    <span className="mt-0.5 block truncate font-sans text-[11px] font-semibold text-white">
                      {s.title.split('.')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Infinite Scrolling Marquee Spec Ticker */}
      <div className="-mt-14 overflow-hidden border-y border-zinc-800 bg-[#111318] py-3 sm:-mt-20">
        <div className="cp-ticker-track gap-8 font-mono text-[11px] font-bold tracking-[0.2em] text-zinc-300">
          {[...tickerItems, ...tickerItems].map((item, i) => (
            <span key={i} className="inline-flex shrink-0 items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00D4FF]" />
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Container for inner sections */}
      <div className="mx-auto max-w-[1400px] space-y-16 px-4 sm:space-y-24 sm:px-6">
        {/* 3. Category Matrix Bento */}
        {categories.length > 0 && (
          <section className="cp-reveal space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2563EB]">
                  // DEPARTMENTS
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-tight text-[#09090B] sm:text-3xl">
                  Browse by Hardware Category
                </h2>
              </div>
              <Link to="/shop" className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#2563EB] hover:underline">
                VIEW_ALL_DEPARTMENTS <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {categories.slice(0, 10).map((cat, idx) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={`cp-sheen-card cp-reveal cp-reveal-delay-${(idx % 4) + 1} group flex items-center gap-3 rounded-xl border border-[#E2E5EC] bg-white p-3 transition hover:border-[#2563EB] hover:shadow-md`}
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                    {cat.image && (
                      <img src={cat.image} alt={cat.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-110" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-xs font-extrabold text-[#09090B] group-hover:text-[#2563EB]">
                      {cat.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[9px] font-bold text-zinc-400 group-hover:text-[#00D4FF]">
                      EXPLORE →
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 4. Live Flash Drop with Real Ticking Countdown */}
        <section className="cp-reveal overflow-hidden rounded-2xl border border-zinc-800 bg-[#09090B] p-5 text-white shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1 font-mono text-[11px] font-black text-[#09090B]">
                <Zap className="h-3.5 w-3.5" /> FLASH_DROP
              </span>
              <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                Limited Hardware Offers
              </h2>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <Clock className="h-4 w-4 text-[#00D4FF]" />
              <span className="text-zinc-400">ENDS IN:</span>
              {[countdown.h, countdown.m, countdown.s].map((unit, i) => (
                <span key={i} className="inline-flex items-center gap-1">
                  <span className="rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-sm font-black text-[#00D4FF]">
                    {unit}
                  </span>
                  {i < 2 && <span className="text-zinc-500">:</span>}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {popLoading
              ? [...Array(4)].map((_, i) => <ProductSkeleton key={i} />)
              : popularProducts.slice(0, 4).map((p) => (
                  <div key={p._id} className="rounded-xl bg-white p-0.5 transition hover:ring-2 hover:ring-[#00D4FF]">
                    <ProductCard product={p} />
                  </div>
                ))}
          </div>
        </section>

        {/* 5. Interactive Featured Tech Spotlight + Live EMI Calculator */}
        {spotlightProduct && (
          <section className="cp-reveal grid overflow-hidden rounded-2xl border border-[#E2E5EC] bg-white shadow-sm lg:grid-cols-12">
            <div className="relative bg-[#09090B] lg:col-span-6">
              <img
                src={spotlightProduct.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                alt={spotlightProduct.title}
                className="h-72 w-full object-cover opacity-90 sm:h-full"
              />
              {spotDisc > 0 && (
                <span className="absolute left-4 top-4 rounded-md bg-[#00D4FF] px-3 py-1 font-mono text-xs font-black text-[#09090B]">
                  SAVE {spotDisc}%
                </span>
              )}
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
                {popularProducts.slice(0, 3).map((p, idx) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => setSpotlightIdx(idx)}
                    className={`rounded-md px-3 py-1.5 font-mono text-[10px] font-bold backdrop-blur-md transition ${
                      idx === spotlightIdx
                        ? 'bg-[#00D4FF] text-[#09090B]'
                        : 'bg-black/65 text-zinc-200 hover:bg-black/90'
                    }`}
                  >
                    PICK 0{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6">
              <div className="space-y-4">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#2563EB]">
                  <Sparkles className="h-3.5 w-3.5" /> SPOTLIGHT_UNIT
                </p>
                <h2 className="text-2xl font-black tracking-tight text-[#09090B] sm:text-3xl">
                  {spotlightProduct.title}
                </h2>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-3xl font-black text-[#09090B]">
                    {formatPrice(spotPrice)}
                  </span>
                  {spotDisc > 0 && (
                    <span className="font-mono text-sm text-zinc-400 line-through">
                      {formatPrice(spotlightProduct.basePrice)}
                    </span>
                  )}
                </div>

                {/* Interactive EMI Calculator */}
                <div className="rounded-xl border border-blue-100 bg-[#EFF6FF] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                      0% EMI Estimate
                    </span>
                    <div className="flex gap-1">
                      {[3, 6, 12].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setEmiMonths(m)}
                          className={`rounded px-2.5 py-0.5 font-mono text-[10px] font-bold transition ${
                            emiMonths === m
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-white text-zinc-600 hover:text-[#2563EB]'
                          }`}
                        >
                          {m}M
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 font-mono text-sm font-black text-[#09090B]">
                    {formatPrice(Math.ceil(spotPrice / emiMonths))} / month{' '}
                    <span className="text-xs font-medium text-zinc-500">for {emiMonths} months</span>
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleQuickAdd(spotlightProduct)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-[#09090B] px-5 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#2563EB]"
                >
                  <ShoppingCart className="h-4 w-4 text-[#00D4FF]" /> Add to Cart
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickBuy(spotlightProduct)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-5 text-xs font-black uppercase tracking-wider text-[#09090B] transition hover:brightness-110"
                >
                  <Zap className="h-4 w-4" /> Buy Now
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 6. New Releases Horizontal Carousel Rail */}
        <section className="cp-reveal space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2563EB]">
                // FRESH_BATCH
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-[#09090B] sm:text-3xl">
                Latest Hardware Releases
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollRail(-1)}
                aria-label="Scroll left"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#09090B] transition hover:border-[#2563EB] hover:text-[#2563EB]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollRail(1)}
                aria-label="Scroll right"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#09090B] text-[#00D4FF] transition hover:bg-[#2563EB] hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={railRef}
            className="no-scrollbar flex gap-4 overflow-x-auto pb-2 snap-x"
          >
            {newLoading
              ? [...Array(5)].map((_, i) => (
                  <div key={i} className="w-64 shrink-0"><ProductSkeleton /></div>
                ))
              : newestProducts.map((p) => (
                  <div key={p._id} className="w-64 shrink-0 snap-start">
                    <ProductCard product={p} />
                  </div>
                ))}
          </div>
        </section>

        {/* 7. 4-Step Serial & QA Assurance Timeline */}
        <section className="cp-reveal space-y-6">
          <div className="text-center">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2563EB]">
              // QUALITY_PROTOCOL
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-[#09090B] sm:text-3xl">
              Verified Before Every Dispatch
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', icon: ScanLine, title: 'Serial Scan', desc: 'Manufacturer seal & serial checked against verified batches.' },
              { step: '02', icon: ShieldCheck, title: 'QA Diagnostics', desc: 'Visual & authenticity verification by hardware specialists.' },
              { step: '03', icon: PackageCheck, title: 'Shockproof Pack', desc: 'Multi-layer anti-static protective wrapping for safe transit.' },
              { step: '04', icon: Truck, title: 'Live Courier', desc: 'Real-time SMS tracking straight to your door nationwide.' },
            ].map(({ step, icon: Icon, title, desc }, idx) => (
              <div
                key={step}
                className={`cp-reveal cp-reveal-delay-${idx + 1} rounded-2xl border border-[#E2E5EC] bg-white p-6 transition hover:border-[#2563EB]`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#09090B] text-[#00D4FF]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-2xl font-black text-zinc-200">{step}</span>
                </div>
                <h3 className="mt-4 text-sm font-black text-[#09090B]">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 8. Verified Buyer Reviews */}
        <section className="cp-reveal grid gap-4 md:grid-cols-3">
          {REVIEWS.map((r, idx) => (
            <div
              key={r.name}
              className={`cp-reveal cp-reveal-delay-${idx + 1} flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#09090B] p-6 text-white`}
            >
              <div>
                <div className="flex items-center gap-1 text-amber-400">
                  {[...Array(5)].map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />)}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-zinc-200">&ldquo;{r.quote}&rdquo;</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-zinc-800 pt-4">
                <div>
                  <p className="text-xs font-bold text-white">{r.name}</p>
                  <p className="font-mono text-[10px] text-[#00D4FF]">{r.role} · {r.city}</p>
                </div>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
            </div>
          ))}
        </section>

        {/* 9. Interactive Technical FAQ Accordion */}
        <section className="cp-reveal mx-auto max-w-3xl space-y-4">
          <div className="text-center">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#2563EB]">
              // SUPPORT_DESK
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-[#09090B]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`overflow-hidden rounded-xl border bg-white transition ${
                    isOpen ? 'border-[#2563EB] shadow-sm' : 'border-[#E2E5EC]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#09090B]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-[#2563EB] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 text-xs leading-relaxed text-zinc-600">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-2 pt-2 font-mono text-xs text-zinc-500">
            <Headphones className="h-4 w-4 text-[#2563EB]" />
            <span>Need help picking gear? Call {cfg.hotlineText}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
