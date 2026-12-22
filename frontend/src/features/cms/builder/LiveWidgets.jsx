import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  ShoppingCart,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi } from '../../../api/product.api';
import { categoryApi } from '../../../api/category.api';
import { ProductCard } from '../../../components/shop/ProductCard';
import { useCartStore } from '../../../store/cartStore';
import { formatPrice } from '../../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';

// --- 1. Live Product Grid (with optional Interactive Tab Filters) ---
export function ProductGridWidget({ content = {}, style = {}, isEditing = false }) {
  const limit = Math.max(1, Math.min(24, Number(content.limit) || 4));
  const cols = Math.max(1, Math.min(5, Number(content.columns) || 4));
  const primaryColor = content.primaryColor || style.primaryColor || '#1F171A';
  const accentColor = content.accentColor || style.accentColor || '#C25972';
  const inkColor = content.inkColor || style.color || '#1F171A';
  const mutedColor = content.mutedColor || '#6B5B61';
  const borderColor = content.borderColor || '#E6DCDF';
  const headingFont = content.headingFont || style.fontFamily || undefined;
  const tabs =
    content.showTabs && Array.isArray(content.tabs) && content.tabs.length > 0
      ? content.tabs
      : content.showTabs
      ? [
          { label: 'All Arrivals', filter: 'NEWEST', category: '' },
          { label: 'Featured', filter: 'FEATURED', category: '' },
          { label: 'Top Rated', filter: 'TOP_RATED', category: '' },
          { label: 'Best Value', filter: 'PRICE_LOW', category: '' },
        ]
      : [];

  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const safeTabIdx = activeTabIdx < tabs.length ? activeTabIdx : 0;
  const activeTab = tabs[safeTabIdx] || null;

  const filter = activeTab?.filter || content.filter || 'FEATURED';
  const category = activeTab?.category ?? content.category ?? '';
  const tabStyle = content.tabStyle || 'pills';

  const queryParams = { limit };
  if (category) queryParams.category = category;
  if (filter === 'FEATURED') queryParams.isFeatured = 'true';
  if (filter === 'NEWEST') queryParams.sort = 'newest';
  if (filter === 'PRICE_LOW') queryParams.sort = 'price_asc';
  if (filter === 'PRICE_HIGH') queryParams.sort = 'price_desc';
  if (filter === 'TOP_RATED') queryParams.sort = 'rating';

  const { data, isLoading } = useQuery({
    queryKey: ['cms-widget-products', queryParams],
    queryFn: () => productApi.getProducts(queryParams),
    staleTime: 60 * 1000,
  });

  const products = Array.isArray(data?.products)
    ? data.products
    : Array.isArray(data)
    ? data
    : [];

  const gridColsClass =
    cols === 1
      ? 'grid-cols-1'
      : cols === 2
      ? 'grid-cols-2'
      : cols === 3
      ? 'grid-cols-2 md:grid-cols-3'
      : cols === 5
      ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5'
      : 'grid-cols-2 md:grid-cols-4';

  const isCentered = content.headerAlign === 'center';

  return (
    <div className="space-y-5">
      {(content.title || content.eyebrow || content.subtitle || tabs.length > 0) && (
        <div
          className={`flex flex-wrap gap-3 ${
            isCentered ? 'flex-col items-center text-center' : 'items-end justify-between'
          }`}
        >
          {(content.title || content.eyebrow || content.subtitle) && (
            <div>
              {content.eyebrow && (
                <p
                  style={{
                    color: content.eyebrowColor || accentColor,
                    backgroundColor: content.eyebrowBg || undefined,
                    padding: content.eyebrowBg ? '3px 12px' : undefined,
                    borderRadius: content.eyebrowBg ? '9999px' : undefined,
                  }}
                  className={`${
                    content.eyebrowBg ? 'mb-1.5 inline-block text-[10px] font-extrabold' : 'text-[11px] font-bold'
                  } uppercase tracking-[0.16em]`}
                >
                  {content.eyebrow}
                </p>
              )}
              {content.title && (
                <h3
                  style={{ color: inkColor, fontFamily: headingFont }}
                  className="font-serif text-2xl font-bold sm:text-3xl"
                >
                  {content.title}
                </h3>
              )}
              {content.subtitle && (
                <p style={{ color: mutedColor }} className="mt-1 text-xs">
                  {content.subtitle}
                </p>
              )}
            </div>
          )}

          {tabs.length > 0 ? (
            <div
              style={
                tabStyle === 'underline' || content.tabContainerStyle === 'pill-box'
                  ? { borderColor }
                  : undefined
              }
              className={`flex flex-wrap items-center gap-1.5 ${
                tabStyle === 'underline'
                  ? 'border-b'
                  : content.tabContainerStyle === 'pill-box'
                  ? 'rounded-full border bg-white p-1'
                  : ''
              }`}
            >
              {tabs.map((tab, idx) => {
                const isActive = idx === safeTabIdx;
                const activeStyle =
                  tabStyle === 'underline'
                    ? isActive
                      ? { borderColor: accentColor, color: inkColor }
                      : { color: mutedColor }
                    : content.tabContainerStyle === 'pill-box'
                    ? isActive
                      ? { backgroundColor: primaryColor, color: '#FFFFFF' }
                      : { color: mutedColor }
                    : isActive
                    ? { backgroundColor: primaryColor, borderColor: primaryColor, color: '#FFFFFF' }
                    : { backgroundColor: '#FFFFFF', borderColor, color: inkColor };
                return (
                  <button
                    key={`${tab.label}-${idx}`}
                    type="button"
                    onClick={() => setActiveTabIdx(idx)}
                    style={activeStyle}
                    className={`min-h-[36px] px-4 text-xs font-bold transition hover:opacity-85 ${
                      tabStyle === 'underline'
                        ? isActive
                          ? '-mb-px border-b-2'
                          : ''
                        : content.tabContainerStyle === 'pill-box'
                        ? 'rounded-full'
                        : tabStyle === 'boxed'
                        ? 'rounded-lg border'
                        : 'rounded-full border'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          ) : (
            content.showViewAll !== false &&
            !isEditing && (
              <Link
                to={content.category ? `/category/${content.category}` : '/shop'}
                style={{ color: accentColor }}
                className="text-xs font-semibold hover:underline"
              >
                {content.viewAllLabel || 'View All Collection →'}
              </Link>
            )
          )}
        </div>
      )}

      {isLoading ? (
        <div className={`grid gap-3 sm:gap-4 ${gridColsClass}`}>
          {Array.from({ length: Math.min(limit, 4) }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-[#E6DCDF] bg-white p-3">
              <div className="aspect-[4/5] rounded-xl bg-[#F1EAE8]" />
              <div className="mt-3 h-3 w-3/4 rounded bg-[#E6DCDF]" />
              <div className="mt-2 h-2.5 w-1/3 rounded bg-[#E6DCDF]" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CDD0] bg-[#FAF7F5] px-6 py-10 text-center text-xs text-[#6B5B61]">
          No products matched this tab ({activeTab?.label || filter}).
        </div>
      ) : (
        <div className={`grid gap-3 sm:gap-4 ${gridColsClass} ${isEditing ? 'pointer-events-none' : ''}`}>
          {products.slice(0, limit).map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

// --- 2. Live Category Grid ---
export function CategoryGridWidget({ content = {}, style = {}, isEditing = false }) {
  const limit = Math.max(1, Math.min(16, Number(content.limit) || 4));
  const cols = Math.max(2, Math.min(6, Number(content.columns) || 4));
  const skin = content.skin || 'circle';
  const primaryColor = content.primaryColor || style.primaryColor || '#1F171A';
  const accentColor = content.accentColor || style.accentColor || '#C25972';
  const tintColor = content.tintColor || '#FAF7F5';
  const inkColor = content.inkColor || style.color || '#1F171A';
  const borderColor = content.borderColor || '#E6DCDF';
  const headingFont = content.headingFont || style.fontFamily || undefined;

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['cms-widget-categories'],
    queryFn: () => categoryApi.getCategories({ tree: false }),
    staleTime: 2 * 60 * 1000,
  });

  const gridColsClass =
    cols === 2
      ? 'grid-cols-2'
      : cols === 3
      ? 'grid-cols-2 sm:grid-cols-3'
      : cols === 5
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
      : cols === 6
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
      : 'grid-cols-2 sm:grid-cols-4';

  const visible = categories.slice(0, limit);

  return (
    <div className="space-y-4">
      {(content.title || content.eyebrow) && (
        <div className="flex items-end justify-between gap-4">
          <div>
            {content.eyebrow && (
              <p
                style={{
                  color: content.eyebrowColor || accentColor,
                  backgroundColor: content.eyebrowBg || undefined,
                  padding: content.eyebrowBg ? '3px 12px' : undefined,
                  borderRadius: content.eyebrowBg ? '9999px' : undefined,
                }}
                className={`${
                  content.eyebrowBg ? 'mb-1.5 inline-block text-[10px] font-extrabold' : 'text-[11px] font-bold'
                } uppercase tracking-[0.16em]`}
              >
                {content.eyebrow}
              </p>
            )}
            <div className="mt-0.5 flex items-center gap-2">
              {content.showIcon !== false && skin !== 'square' && (
                <LayoutGrid className="h-4 w-4" style={{ color: accentColor }} />
              )}
              <h3
                style={{ color: content.titleColor || primaryColor, fontFamily: headingFont }}
                className="font-serif text-2xl font-bold sm:text-3xl"
              >
                {content.title || 'Shop by Category'}
              </h3>
            </div>
          </div>
          {content.showViewAll && !isEditing && (
            <Link
              to="/shop"
              style={{ color: primaryColor }}
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
            >
              {content.viewAllLabel || 'View All'} <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}

      {isLoading ? (
        <div className={`grid gap-3 ${gridColsClass}`}>
          {Array.from({ length: Math.min(limit, 4) }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#F1EAE8]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CDD0] bg-[#FAF7F5] px-6 py-8 text-center text-xs text-[#6B5B61]">
          No categories available yet.
        </div>
      ) : (
        <div className={`grid gap-3 ${gridColsClass}`}>
          {visible.map((cat) => {
            const img = cat.image || cat.coverImage || DEFAULT_PRODUCT_IMAGE;
            const inner =
              skin === 'overlay' ? (
                <div
                  style={{ borderColor }}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border"
                >
                  <img
                    src={img}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <p className="absolute bottom-3 left-3.5 right-3.5 font-serif text-base font-bold text-white">
                    {cat.name}
                  </p>
                </div>
              ) : skin === 'square' ? (
                <div
                  style={{
                    borderColor,
                    borderWidth: content.borderWidth || '1px',
                    borderRadius: content.cardRadius || '16px',
                  }}
                  className="group flex flex-col items-center border bg-white p-3.5 text-center shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    style={{
                      backgroundColor: tintColor,
                      borderRadius: content.innerRadius || '12px',
                    }}
                    className="aspect-square w-full overflow-hidden"
                  >
                    {img ? (
                      <img
                        src={img}
                        alt={cat.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        style={{ color: primaryColor }}
                        className="flex h-full w-full items-center justify-center font-serif text-3xl font-bold"
                      >
                        {(cat.name || 'C').charAt(0)}
                      </div>
                    )}
                  </div>
                  <p
                    style={{ color: inkColor }}
                    className="mt-3 line-clamp-1 text-xs font-bold sm:text-sm"
                  >
                    {cat.name}
                  </p>
                </div>
              ) : (
                <div
                  style={{ borderColor }}
                  className="group flex flex-col items-center rounded-2xl border bg-white p-4 text-center transition hover:shadow-sm"
                >
                  <div
                    style={{ backgroundColor: tintColor }}
                    className="h-16 w-16 overflow-hidden rounded-full ring-2 ring-black/5"
                  >
                    <img
                      src={img}
                      alt={cat.name}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </div>
                  <p
                    style={{ color: inkColor }}
                    className="mt-2.5 line-clamp-1 text-xs font-bold"
                  >
                    {cat.name}
                  </p>
                </div>
              );
            return isEditing ? (
              <div key={cat._id}>{inner}</div>
            ) : (
              <Link key={cat._id} to={`/category/${cat.slug}`}>
                {inner}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

// --- 3. Single Product Spotlight ---
export function ProductSpotlightWidget({ content = {}, isEditing = false }) {
  const addItem = useCartStore((s) => s.addItem);
  const slug = String(content.productSlug || '').trim();

  const { data, isLoading } = useQuery({
    queryKey: ['cms-widget-spotlight', slug],
    queryFn: () => productApi.getProductBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60 * 1000,
  });

  const product = data?.product || data;

  if (!slug) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D8CDD0] bg-[#FAF7F5] p-6 text-center text-xs text-[#6B5B61]">
        Set a <strong>Product Slug</strong> in the Inspector to display a live product spotlight.
      </div>
    );
  }

  if (isLoading) {
    return <div className="h-48 animate-pulse rounded-2xl bg-[#F1EAE8]" />;
  }

  if (!product?._id) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D8CDD0] bg-[#FAF7F5] p-6 text-center text-xs text-[#6B5B61]">
        Product not found: <span className="font-mono">{slug}</span>
      </div>
    );
  }

  const price = product.discountPrice ?? product.basePrice;
  const img = product.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE;

  const handleAdd = async () => {
    if (isEditing) return;
    try {
      await addItem(product, 1);
      toast.success(`${product.name} added to cart`);
    } catch {
      toast.error('Could not add to cart');
    }
  };

  return (
    <div className="grid items-center gap-6 overflow-hidden rounded-3xl border border-[#E6DCDF] bg-white p-4 shadow-2xs sm:grid-cols-2 sm:p-7">
      <div className="overflow-hidden rounded-2xl bg-[#FAF7F5]">
        <img src={img} alt={product.name} className="aspect-[4/5] w-full object-cover" />
      </div>
      <div className="space-y-3">
        {content.badge && (
          <span className="inline-block rounded-full bg-[#F9EEF1] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#C25972]">
            {content.badge}
          </span>
        )}
        <h3 className="font-serif text-2xl font-bold text-[#1F171A] sm:text-3xl">{product.name}</h3>
        <div className="flex items-baseline gap-2.5">
          <span className="text-xl font-bold text-[#1F171A]">{formatPrice(price)}</span>
          {product.discountPrice && product.basePrice > product.discountPrice && (
            <span className="text-sm text-[#6B5B61] line-through">
              {formatPrice(product.basePrice)}
            </span>
          )}
        </div>
        {product.shortDescription && (
          <p className="line-clamp-3 text-xs leading-relaxed text-[#6B5B61]">
            {product.shortDescription}
          </p>
        )}
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C25972]"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {content.ctaLabel || 'Add to Cart'}
          </button>
          {!isEditing && (
            <Link
              to={`/product/${product.slug}`}
              className="inline-flex items-center rounded-full border border-[#E6DCDF] px-5 py-2.5 text-xs font-semibold text-[#1F171A] hover:border-[#1F171A]"
            >
              View Details
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// --- 4. Live Ticking Countdown ---
export function CountdownWidget({ content = {}, style = {} }) {
  const targetMs = content.targetDate ? new Date(content.targetDate).getTime() : 0;
  const [now, setNow] = useState(() => Date.now());
  const skin = content.skin || 'tiles';

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diff = Math.max(0, (Number.isFinite(targetMs) ? targetMs : 0) - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hrs = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);

  const units = [
    { val: String(days).padStart(2, '0'), label: 'Days' },
    { val: String(hrs).padStart(2, '0'), label: 'Hrs' },
    { val: String(mins).padStart(2, '0'), label: 'Min' },
    { val: String(secs).padStart(2, '0'), label: 'Sec' },
  ];

  const isLight = skin === 'light';
  const isInline = skin === 'inline';

  return (
    <div
      style={{
        backgroundColor:
          style.backgroundColor || (isLight ? '#F9EEF1' : isInline ? '#C25972' : '#1F171A'),
        color: style.color || (isLight ? '#1F171A' : '#FFFFFF'),
        borderRadius: style.borderRadius || '20px',
      }}
      className={`p-5 ${
        isInline
          ? 'flex flex-wrap items-center justify-between gap-4 px-6 py-4'
          : 'text-center'
      }`}
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-85">
        {content.title || 'Limited Offer Ends In'}
      </p>
      <div className={`flex justify-center gap-2.5 ${isInline ? '' : 'mt-3'}`}>
        {units.map((u) => (
          <div
            key={u.label}
            className={`min-w-[54px] rounded-xl px-2.5 py-2 text-center ${
              isLight ? 'border border-[#E8CBD3] bg-white' : 'bg-white/15'
            }`}
          >
            <p className="font-mono text-xl font-bold">{u.val}</p>
            <p className="text-[9px] uppercase tracking-wider opacity-70">{u.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- 5. Hero Slider / Carousel ---
export function HeroSliderWidget({ content = {}, isEditing = false }) {
  const slides = Array.isArray(content.slides) && content.slides.length
    ? content.slides
    : [
        {
          eyebrow: 'NEW EDITION',
          heading: 'New Season Collection',
          subtitle: 'Hand-picked pieces crafted for everyday elegance.',
          buttonLabel: 'Shop Now',
          buttonUrl: '/shop',
          image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400&q=80',
        },
      ];
  const [idx, setIdx] = useState(0);
  const safeIdx = idx >= slides.length ? 0 : idx;
  const isLeft = content.skin === 'left';
  const minHeight = content.height || '400px';

  useEffect(() => {
    if (isEditing || slides.length < 2) return undefined;
    const timer = setInterval(() => {
      setIdx((cur) => (cur + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isEditing, slides.length]);

  const slide = slides[safeIdx];

  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#1F171A] text-white">
      <div
        className={`relative flex flex-col justify-center bg-cover bg-center px-6 py-16 sm:px-12 ${
          isLeft ? 'items-start text-left' : 'items-center text-center'
        }`}
        style={{
          minHeight,
          backgroundImage: slide.image ? `url(${slide.image})` : undefined,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#1F171A]/85 via-[#1F171A]/45 to-[#1F171A]/25" />
        <div className="relative z-10 max-w-2xl space-y-3">
          {slide.eyebrow && (
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#F9EEF1]">
              {slide.eyebrow}
            </p>
          )}
          <h2 className="font-serif text-3xl font-bold leading-tight sm:text-5xl">
            {slide.heading || 'Slide Headline'}
          </h2>
          {slide.subtitle && (
            <p className="text-xs text-white/85 sm:text-sm">{slide.subtitle}</p>
          )}
          {slide.buttonLabel &&
            (isEditing ? (
              <span className="mt-2 inline-flex rounded-full bg-white px-7 py-3 text-xs font-bold text-[#1F171A]">
                {slide.buttonLabel}
              </span>
            ) : (
              <Link
                to={slide.buttonUrl || '/shop'}
                className="mt-2 inline-flex rounded-full bg-white px-7 py-3 text-xs font-bold text-[#1F171A] transition hover:bg-[#C25972] hover:text-white"
              >
                {slide.buttonLabel}
              </Link>
            ))}
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIdx((safeIdx - 1 + slides.length) % slides.length);
            }}
            className="absolute top-1/2 left-3 z-20 -translate-y-1/2 rounded-full bg-white/85 p-2 text-[#1F171A] hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIdx((safeIdx + 1) % slides.length);
            }}
            className="absolute top-1/2 right-3 z-20 -translate-y-1/2 rounded-full bg-white/85 p-2 text-[#1F171A] hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIdx(i);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIdx ? 'w-6 bg-white' : 'w-1.5 bg-white/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// --- 6. Interactive Tabs ---
export function TabsWidget({ content = {} }) {
  const tabs = Array.isArray(content.tabs) && content.tabs.length
    ? content.tabs
    : [
        { label: 'Details', content: 'Add product or story details here.' },
        { label: 'Shipping', content: 'Inside Dhaka 24–48h, Outside Dhaka 2–4 working days.' },
      ];
  const [active, setActive] = useState(0);
  const safeActive = active >= tabs.length ? 0 : active;
  const skin = content.skin || 'underline';

  if (skin === 'vertical') {
    return (
      <div className="grid gap-4 rounded-2xl border border-[#E6DCDF] bg-white p-4 sm:grid-cols-12">
        <div className="flex flex-col gap-1.5 sm:col-span-4">
          {tabs.map((tab, i) => (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActive(i);
              }}
              className={`rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                i === safeActive
                  ? 'bg-[#1F171A] text-white'
                  : 'bg-[#FAF7F5] text-[#6B5B61] hover:text-[#1F171A]'
              }`}
            >
              {tab.label || `Tab ${i + 1}`}
            </button>
          ))}
        </div>
        <div className="rounded-xl bg-[#FAF7F5] p-5 text-sm leading-relaxed text-[#4A3F43] sm:col-span-8">
          {tabs[safeActive]?.content || ''}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E6DCDF] bg-white">
      <div
        className={`flex overflow-x-auto ${
          skin === 'pills' ? 'gap-1.5 bg-[#FAF7F5] p-2' : 'border-b border-[#E6DCDF] bg-[#FAF7F5]'
        }`}
      >
        {tabs.map((tab, i) => (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActive(i);
            }}
            className={`shrink-0 px-4 py-2.5 text-xs font-semibold transition ${
              skin === 'pills'
                ? i === safeActive
                  ? 'rounded-full bg-[#1F171A] text-white'
                  : 'rounded-full text-[#6B5B61] hover:text-[#1F171A]'
                : i === safeActive
                ? 'border-b-2 border-[#C25972] bg-white text-[#1F171A]'
                : 'text-[#6B5B61] hover:text-[#1F171A]'
            }`}
          >
            {tab.label || `Tab ${i + 1}`}
          </button>
        ))}
      </div>
      <div className="p-5 text-sm leading-relaxed text-[#4A3F43]">
        {tabs[safeActive]?.content || ''}
      </div>
    </div>
  );
}

// --- 7. Animated Marquee Ticker ---
export function MarqueeWidget({ content = {}, style = {} }) {
  const text = content.text || 'FREE DELIVERY • CASH ON DELIVERY • 7-DAY EASY RETURNS';
  const radius =
    style.borderRadius !== undefined && style.borderRadius !== '' ? style.borderRadius : '12px';
  return (
    <div
      style={{
        backgroundColor: style.backgroundColor || '#1F171A',
        color: style.color || '#FAF7F5',
        borderRadius: radius,
      }}
      className="overflow-hidden py-3 text-[11px] font-extrabold tracking-[0.22em] uppercase"
    >
      <div className="flex w-max animate-[marquee_28s_linear_infinite] items-center whitespace-nowrap">
        <span className="mx-10">{text}</span>
        <span className="mx-10">{text}</span>
        <span className="mx-10">{text}</span>
      </div>
    </div>
  );
}

// --- 8. Accordion / FAQ ---
export function FaqWidget({ items = [], skin = 'divided', content = {}, style = {} }) {
  const [openIdx, setOpenIdx] = useState(0);

  if (skin === 'grid-2col') {
    const accent = content.accentColor || '#FFD3CE';
    const qColor = content.questionColor || style.color || '#363636';
    const aColor = content.answerColor || '#5A5A5A';
    return (
      <div className="grid grid-cols-1 gap-x-16 gap-y-10 md:grid-cols-2">
        {items.map((item, idx) => (
          <div key={idx}>
            <h3
              className="relative mb-4 pb-4 text-lg font-bold"
              style={{
                color: qColor,
                fontFamily: content.questionFont || style.fontFamily || undefined,
                fontSize: content.questionSize || undefined,
              }}
            >
              {item.q || 'Question'}
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-px w-[72px]"
                style={{ backgroundColor: accent }}
              />
            </h3>
            <p className="text-[14.5px] leading-relaxed" style={{ color: aColor }}>
              {item.a || ''}
            </p>
          </div>
        ))}
      </div>
    );
  }

  if (skin === 'cards') {
    const activeBorder = content.activeBorderColor || content.accentColor || '#C25972';
    const activeBg = content.activeBgColor || '#FAF7F5';
    const qColor = content.questionColor || style.color || '#1F171A';
    const aColor = content.answerColor || '#6B5B61';
    const iconColor = content.accentColor || activeBorder;
    return (
      <div className="space-y-2.5">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className={`overflow-hidden rounded-2xl border transition ${
                isOpen ? '' : 'border-[#E6DCDF] bg-white'
              }`}
              style={
                isOpen
                  ? { borderColor: activeBorder, backgroundColor: activeBg }
                  : undefined
              }
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenIdx(isOpen ? -1 : idx);
                }}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold"
                style={{
                  color: qColor,
                  fontFamily: content.questionFont || style.fontFamily || undefined,
                }}
              >
                <span>{item.q || 'Question'}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  style={{ color: iconColor }}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-sm leading-relaxed" style={{ color: aColor }}>
                  {item.a || ''}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`divide-y divide-[#E6DCDF] overflow-hidden ${
        skin === 'minimal' ? '' : 'rounded-2xl border border-[#E6DCDF] bg-white'
      }`}
    >
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={idx}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenIdx(isOpen ? -1 : idx);
              }}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#1F171A] hover:bg-[#FAF7F5]"
            >
              <span>{item.q || 'Question'}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#6B5B61] transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-4 pb-4 text-sm leading-relaxed text-[#6B5B61]">
                {item.a || ''}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
