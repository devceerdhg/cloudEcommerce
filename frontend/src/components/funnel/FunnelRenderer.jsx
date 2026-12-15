import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BatteryCharging,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coffee,
  Crown,
  Droplets,
  Flame,
  Gift,
  Heart,
  Layers,
  Leaf,
  Lock,
  MessageCircle,
  Mic,
  Minus,
  Moon,
  Package,
  Phone,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Smile,
  Sparkles,
  Star,
  Sun,
  Tag,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { DEFAULT_SECTIONS, getFunnelTemplate } from '../../utils/funnelTemplates';
import { formatPrice } from '../../utils/formatPrice';
import { getBdPhoneError, normalizeBdPhone } from '../../utils/bdPhone';

const ICON_MAP = {
  shield: ShieldCheck,
  leaf: Leaf,
  truck: Truck,
  sparkles: Sparkles,
  flame: Flame,
  heart: Heart,
  package: Package,
  zap: Zap,
  check: CheckCircle2,
  award: Award,
  sun: Sun,
  clock: Clock,
  gift: Gift,
  crown: Crown,
  coffee: Coffee,
  battery: BatteryCharging,
  mic: Mic,
  phone: Phone,
  refresh: RefreshCw,
  layers: Layers,
  droplet: Droplets,
  moon: Moon,
  book: BookOpen,
  smile: Smile,
  tag: Tag,
};

const isDarkHex = (hex = '') => {
  const clean = String(hex).replace('#', '').trim();
  if (![3, 6].includes(clean.length)) return false;
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return (r * 299 + g * 587 + b * 114) / 1000 < 125;
};

const parseVideoEmbedUrl = (rawUrl = '') => {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}?rel=0`;
      if (parsed.pathname.includes('/embed/')) return url;
      if (parsed.pathname.includes('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        if (id) return `https://www.youtube.com/embed/${id}?rel=0`;
      }
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').split('/')[0];
      if (id) return `https://www.youtube.com/embed/${id}?rel=0`;
    }
    if (parsed.hostname.includes('vimeo.com')) {
      const id = parsed.pathname.replace('/', '').split('/')[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return '';
  }
  return '';
};

const getProductImageFromItem = (item) => {
  const prod = item?.productId;
  if (!prod || typeof prod !== 'object') return '';
  if (item.variantId && Array.isArray(prod.variants)) {
    const variant = prod.variants.find((v) => String(v._id) === String(item.variantId));
    if (variant?.imageUrl) return variant.imageUrl;
  }
  return prod.images?.find((img) => img.isPrimary)?.url || prod.images?.[0]?.url || '';
};

const getDefaultSelectedPkgId = (packages = []) => {
  if (!Array.isArray(packages) || packages.length === 0) return '';
  return (packages.find((p) => p.isDefault) || packages.find((p) => p.isPopular) || packages[0]).id;
};

const getDefaultBumpIds = (orderBumps = []) => {
  if (!Array.isArray(orderBumps)) return [];
  return orderBumps.filter((b) => b.enabled !== false && b.preChecked).map((b) => b.id);
};

export const FunnelRenderer = ({
  funnel,
  isPreview = false,
  onSubmitOrder,
  submittingOrder = false,
  completedOrder = null,
  onFormInteract,
}) => {
  const template = useMemo(() => getFunnelTemplate(funnel?.templateId), [funnel?.templateId]);
  const layoutEngine = template.layoutEngine || 'hero-split-trust';

  const palette = useMemo(() => {
    const style = funnel?.style || {};
    const def = template.defaultStyle || {};
    const bgColor = style.bgColor || def.bgColor || '#FDFBF7';
    const surfaceColor = style.surfaceColor || def.surfaceColor || '#FFFFFF';
    const textColor = style.textColor || def.textColor || '#261D1E';
    const primaryColor = style.primaryColor || def.primaryColor || '#8E4C52';
    const accentColor = style.accentColor || def.accentColor || '#C59B27';
    const dark = isDarkHex(bgColor);
    const radiusClass =
      style.buttonRadius === 'pill'
        ? 'rounded-full'
        : style.buttonRadius === 'sharp'
          ? 'rounded-sm'
          : 'rounded-xl';
    const headingFontClass =
      style.fontPairing === 'serif'
        ? 'font-serif'
        : style.fontPairing === 'bold'
          ? 'font-sans tracking-tight font-extrabold'
          : 'font-sans font-bold';

    return {
      bgColor,
      surfaceColor,
      textColor,
      primaryColor,
      accentColor,
      dark,
      mutedText: dark ? 'rgba(248, 250, 252, 0.72)' : 'rgba(38, 29, 30, 0.72)',
      borderColor: dark ? 'rgba(255,255,255,0.12)' : 'rgba(38, 29, 30, 0.12)',
      softTint: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
      radiusClass,
      headingFontClass,
    };
  }, [funnel?.style, template.defaultStyle]);

  const content = useMemo(() => {
    const base = template.starterContent || {};
    const custom = funnel?.content || {};
    return {
      announcement: { ...base.announcement, ...(custom.announcement || {}) },
      hero: { ...base.hero, ...(custom.hero || {}) },
      problemSolution: { ...base.problemSolution, ...(custom.problemSolution || {}) },
      benefits: { ...base.benefits, ...(custom.benefits || {}) },
      gallery: { ...base.gallery, ...(custom.gallery || {}) },
      comparison: { ...base.comparison, ...(custom.comparison || {}) },
      timeline: { ...base.timeline, ...(custom.timeline || {}) },
      reviews: { ...base.reviews, ...(custom.reviews || {}) },
      faq: { ...base.faq, ...(custom.faq || {}) },
      footerNote: custom.footerNote ?? base.footerNote ?? '',
    };
  }, [funnel?.content, template.starterContent]);

  const sections = useMemo(() => {
    const raw = Array.isArray(funnel?.sections) && funnel.sections.length > 0 ? funnel.sections : DEFAULT_SECTIONS;
    return raw.filter((s) => s.enabled !== false);
  }, [funnel?.sections]);

  const packages = useMemo(() => funnel?.packages || [], [funnel?.packages]);
  const enabledBumps = useMemo(
    () => (funnel?.orderBumps || []).filter((b) => b.enabled !== false),
    [funnel?.orderBumps]
  );
  const checkoutCfg = useMemo(() => funnel?.checkout || {}, [funnel?.checkout]);

  // Countdown state updated strictly inside interval / timeout (avoids synchronous setState & impure render)
  const [countdown, setCountdown] = useState(null);
  const endsAt = content.announcement?.endsAt || '';
  const showCountdown = Boolean(content.announcement?.showCountdown);

  useEffect(() => {
    if (!showCountdown) return undefined;
    const calc = () => {
      const targetMs = endsAt ? new Date(endsAt).getTime() : Date.now() + 5 * 3600 * 1000 + 42 * 60 * 1000;
      if (Number.isNaN(targetMs)) return null;
      const diff = Math.max(0, targetMs - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      return { days, hours, mins, secs };
    };
    const initTimer = setTimeout(() => setCountdown(calc()), 0);
    const interval = setInterval(() => setCountdown(calc()), 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [showCountdown, endsAt]);

  // Package & Bump selections
  const [selectedPkgId, setSelectedPkgId] = useState(() => getDefaultSelectedPkgId(packages));
  const [packageQuantity, setPackageQuantity] = useState(1);
  const [selectedBumpIds, setSelectedBumpIds] = useState(() => getDefaultBumpIds(enabledBumps));

  const effectiveSelectedPkg = useMemo(
    () => packages.find((p) => p.id === selectedPkgId) || packages[0] || null,
    [packages, selectedPkgId]
  );

  // Sync valid bump IDs cleanly when admin toggles preChecked/removed bumps
  const activeBumpIds = useMemo(
    () => selectedBumpIds.filter((id) => enabledBumps.some((b) => b.id === id)),
    [selectedBumpIds, enabledBumps]
  );

  const [shippingZone, setShippingZone] = useState('DHAKA');
  const [paymentMethod, setPaymentMethod] = useState(() =>
    checkoutCfg.allowCod !== false ? 'COD' : 'SSLCOMMERZ'
  );
  const [formValues, setFormValues] = useState({
    fullName: '',
    phone: '',
    street: '',
    city: 'Dhaka',
    email: '',
    notes: '',
    couponCode: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [showVideoModal, setShowVideoModal] = useState(false);

  const effectivePaymentMethod =
    paymentMethod === 'COD' && checkoutCfg.allowCod === false
      ? 'SSLCOMMERZ'
      : paymentMethod === 'SSLCOMMERZ' && checkoutCfg.allowSslcommerz === false
        ? 'COD'
        : paymentMethod;

  const pkgOfferUnit = Number(effectiveSelectedPkg?.offerPrice || 0);
  const pkgRegularUnit = Number(effectiveSelectedPkg?.regularPrice || pkgOfferUnit);
  const pkgSubtotal = pkgOfferUnit * packageQuantity;
  const pkgRegularTotal = pkgRegularUnit * packageQuantity;

  const selectedBumpDocs = useMemo(
    () => enabledBumps.filter((b) => activeBumpIds.includes(b.id)),
    [enabledBumps, activeBumpIds]
  );

  const bumpsSubtotal = selectedBumpDocs.reduce((sum, b) => sum + Number(b.offerPrice || 0), 0);
  const bumpsRegularTotal = selectedBumpDocs.reduce(
    (sum, b) => sum + Number(b.regularPrice || b.offerPrice || 0),
    0
  );

  const orderSubtotal = pkgSubtotal + bumpsSubtotal;
  const totalSavings = Math.max(0, pkgRegularTotal + bumpsRegularTotal - orderSubtotal);

  const freeAbove = Number(checkoutCfg.freeShippingAbove || 0);
  const freeShippingUnlocked =
    Boolean(effectiveSelectedPkg?.freeShipping) || (freeAbove > 0 && orderSubtotal >= freeAbove);

  const shippingFee = freeShippingUnlocked
    ? 0
    : shippingZone === 'DHAKA'
      ? Number(checkoutCfg.dhakaShippingFee ?? 70)
      : Number(checkoutCfg.outsideDhakaShippingFee ?? 120);

  const grandTotal = Math.max(0, orderSubtotal + shippingFee);

  const embedVideoUrl = useMemo(
    () => parseVideoEmbedUrl(content.hero?.videoUrl),
    [content.hero?.videoUrl]
  );

  const scrollToCheckout = () => {
    const el = document.getElementById('funnel-checkout');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (onFormInteract) onFormInteract();
  };

  const toggleBump = (bumpId) => {
    setSelectedBumpIds((prev) =>
      prev.includes(bumpId) ? prev.filter((id) => id !== bumpId) : [...prev, bumpId]
    );
    if (onFormInteract) onFormInteract();
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (isPreview) {
      toast.success('Preview mode — publish funnel to receive live orders!');
      return;
    }
    if (!effectiveSelectedPkg) {
      toast.error('Please add at least one product package in Admin before accepting orders');
      return;
    }

    const errs = {};
    if (!formValues.fullName.trim() || formValues.fullName.trim().length < 2) {
      errs.fullName = 'Please enter your full name';
    }
    const normalizedPhone = normalizeBdPhone(formValues.phone);
    const phoneErr = getBdPhoneError(normalizedPhone);
    if (phoneErr) errs.phone = phoneErr;
    if (!formValues.street.trim() || formValues.street.trim().length < 4) {
      errs.street = 'Please enter your full delivery address (House/Road/Area)';
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      toast.error('Please fix the highlighted checkout fields');
      return;
    }
    setFormErrors({});

    await onSubmitOrder?.({
      packageId: effectiveSelectedPkg.id,
      packageQuantity,
      bumpIds: activeBumpIds,
      shippingZone,
      paymentMethod: effectivePaymentMethod,
      couponCode: formValues.couponCode.trim() || null,
      notes: formValues.notes.trim(),
      shippingAddress: {
        fullName: formValues.fullName.trim(),
        phone: normalizedPhone,
        street: formValues.street.trim(),
        city: shippingZone === 'DHAKA' ? 'Dhaka' : formValues.city.trim() || 'Outside Dhaka',
        email: checkoutCfg.showEmailField ? formValues.email.trim() : '',
      },
    });
  };

  /* ──────────────────────── INLINE THANK YOU VIEW ──────────────────────── */
  if (completedOrder && checkoutCfg.thankYouMode === 'INLINE_THANK_YOU') {
    return (
      <div
        className="min-h-screen px-4 py-12 sm:py-20"
        style={{ backgroundColor: palette.bgColor, color: palette.textColor }}
      >
        <div
          className="mx-auto max-w-xl rounded-3xl border p-8 text-center shadow-xl"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: palette.primaryColor }}
          >
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em]" style={{ color: palette.primaryColor }}>
            Order #{completedOrder.orderNumber}
          </p>
          <h1 className={`mt-2 text-2xl sm:text-3xl ${palette.headingFontClass}`}>
            {checkoutCfg.thankYouHeadline || 'Thank You! Your Order Is Confirmed'}
          </h1>
          <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
            {checkoutCfg.thankYouMessage || 'Our team will verify and dispatch your parcel shortly.'}
          </p>

          <div
            className="mt-6 space-y-2 rounded-2xl border p-4 text-left text-sm"
            style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
          >
            <div className="flex justify-between">
              <span style={{ color: palette.mutedText }}>Customer</span>
              <span className="font-semibold">{completedOrder.shippingAddress?.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: palette.mutedText }}>Phone</span>
              <span className="font-semibold">{completedOrder.shippingAddress?.phone}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: palette.mutedText }}>Payment</span>
              <span className="font-semibold">{completedOrder.paymentMethod}</span>
            </div>
            <div className="flex justify-between border-t pt-2" style={{ borderColor: palette.borderColor }}>
              <span className="font-semibold">Total Payable</span>
              <span className="text-base font-bold" style={{ color: palette.primaryColor }}>
                {formatPrice(completedOrder.totalAmount)}
              </span>
            </div>
          </div>

          {checkoutCfg.whatsappNumber && (
            <a
              href={`https://wa.me/${String(checkoutCfg.whatsappNumber).replace(/\D/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className={`mt-6 inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 ${palette.radiusClass}`}
              style={{ backgroundColor: '#16A34A' }}
            >
              <MessageCircle className="h-4 w-4" /> Message Us on WhatsApp
            </a>
          )}
        </div>
      </div>
    );
  }

  /* ──────────────────────── SECTION RENDERERS ──────────────────────── */

  const renderAnnouncement = () => (
    <div
      key="announcement"
      className="px-4 py-2.5 text-center text-xs font-semibold text-white sm:text-sm"
      style={{ backgroundColor: palette.primaryColor }}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span>{content.announcement.text}</span>
        {showCountdown && countdown && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-0.5 text-[11px] font-bold tracking-wide">
            <Clock className="h-3 w-3" />
            <span>{content.announcement.countdownLabel || 'Ends In'}:</span>
            <span className="font-mono">
              {countdown.days > 0 ? `${countdown.days}d ` : ''}
              {String(countdown.hours).padStart(2, '0')}h:{String(countdown.mins).padStart(2, '0')}m:
              {String(countdown.secs).padStart(2, '0')}s
            </span>
          </div>
        )}
      </div>
    </div>
  );

  const renderHeroMedia = (extraClass = '') => {
    const heroImg =
      content.hero.heroImageUrl || getProductImageFromItem(effectiveSelectedPkg?.items?.[0]);
    if (embedVideoUrl && layoutEngine === 'direct-response-vsl') {
      return (
        <div
          className={`relative aspect-video w-full overflow-hidden rounded-2xl border shadow-2xl ${extraClass}`}
          style={{ borderColor: palette.borderColor }}
        >
          <iframe
            src={embedVideoUrl}
            title="Funnel Product Video"
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }
    return (
      <div
        className={`group relative overflow-hidden rounded-3xl border shadow-xl ${extraClass}`}
        style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
      >
        <img
          src={heroImg}
          alt={content.hero.headline}
          className="h-full max-h-[500px] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
        />
        {embedVideoUrl && (
          <button
            type="button"
            onClick={() => setShowVideoModal(true)}
            className="absolute inset-0 flex items-center justify-center bg-black/30 text-white transition hover:bg-black/45"
          >
            <span className="flex items-center gap-2 rounded-full bg-black/75 px-5 py-2.5 text-sm font-bold backdrop-blur-sm">
              <PlayCircle className="h-5 w-5" /> Watch Product Demo
            </span>
          </button>
        )}
      </div>
    );
  };

  const renderHeroCtas = (centered = false) => (
    <div className={`mt-6 flex flex-wrap items-center gap-3 ${centered ? 'justify-center' : ''}`}>
      <button
        type="button"
        onClick={scrollToCheckout}
        className={`inline-flex items-center gap-2 px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] sm:text-base ${palette.radiusClass}`}
        style={{ backgroundColor: palette.primaryColor }}
      >
        <ShoppingBag className="h-4 w-4" />
        {content.hero.ctaText || 'Order Now'}
      </button>
      {content.hero.secondaryCtaText && (
        <button
          type="button"
          onClick={() => {
            const revEl = document.getElementById('funnel-reviews');
            if (revEl) revEl.scrollIntoView({ behavior: 'smooth' });
            else scrollToCheckout();
          }}
          className={`inline-flex items-center gap-2 border px-5 py-3.5 text-sm font-semibold transition hover:opacity-80 ${palette.radiusClass}`}
          style={{ borderColor: palette.borderColor, color: palette.textColor }}
        >
          {content.hero.secondaryCtaText}
        </button>
      )}
    </div>
  );

  const renderTrustPills = (centered = false) => {
    const pills = content.hero.trustPills || [];
    if (pills.length === 0) return null;
    return (
      <div className={`mt-5 flex flex-wrap gap-2 ${centered ? 'justify-center' : ''}`}>
        {pills.map((pill, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
            style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: palette.primaryColor }} />
            {pill}
          </span>
        ))}
      </div>
    );
  };

  const renderPriceStrip = (centered = false) => {
    if (!content.hero.priceLabel) return null;
    return (
      <div className={`mt-4 flex flex-wrap items-baseline gap-3 ${centered ? 'justify-center' : ''}`}>
        <span className="text-2xl font-extrabold sm:text-3xl" style={{ color: palette.primaryColor }}>
          {content.hero.priceLabel}
        </span>
        {content.hero.originalPriceLabel && (
          <span className="text-base line-through" style={{ color: palette.mutedText }}>
            {content.hero.originalPriceLabel}
          </span>
        )}
      </div>
    );
  };

  const renderHero = () => {
    /* Layout 1: CartFlows Direct-Response VSL */
    if (layoutEngine === 'direct-response-vsl') {
      return (
        <section key="hero" className="mx-auto max-w-4xl px-4 py-10 text-center sm:py-14">
          {content.hero.badge && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-white"
              style={{ backgroundColor: palette.accentColor }}
            >
              <Zap className="h-3.5 w-3.5" /> {content.hero.badge}
            </span>
          )}
          <h1 className={`mt-4 text-3xl leading-tight sm:text-5xl ${palette.headingFontClass}`}>
            {content.hero.headline}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-lg" style={{ color: palette.mutedText }}>
            {content.hero.subheadline}
          </p>
          <div className="mx-auto mt-7 max-w-3xl">{renderHeroMedia()}</div>
          {renderPriceStrip(true)}
          {renderHeroCtas(true)}
          {renderTrustPills(true)}
        </section>
      );
    }

    /* Layout 2: Orchard Harvest Full-Bleed Story */
    if (layoutEngine === 'orchard-fresh-story') {
      const heroImg =
        content.hero.heroImageUrl || getProductImageFromItem(effectiveSelectedPkg?.items?.[0]);
      return (
        <section key="hero" className="relative overflow-hidden">
          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:py-12">
            <div className="relative overflow-hidden rounded-3xl border shadow-2xl" style={{ borderColor: palette.borderColor }}>
              <img
                src={heroImg}
                alt={content.hero.headline}
                className="h-[360px] w-full object-cover sm:h-[460px]"
              />
              <div
                className="absolute inset-0 flex items-end p-6 sm:p-10"
                style={{
                  background: 'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(16,14,10,0.84) 100%)',
                }}
              >
                <div className="max-w-2xl text-white">
                  {content.hero.badge && (
                    <span
                      className="inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-white"
                      style={{ backgroundColor: palette.accentColor }}
                    >
                      {content.hero.badge}
                    </span>
                  )}
                  <h1 className={`mt-3 text-2xl leading-tight sm:text-4xl ${palette.headingFontClass}`}>
                    {content.hero.headline}
                  </h1>
                  <p className="mt-2 text-sm text-white/85 sm:text-base">{content.hero.subheadline}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={scrollToCheckout}
                      className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-110 ${palette.radiusClass}`}
                      style={{ backgroundColor: palette.primaryColor }}
                    >
                      <ShoppingBag className="h-4 w-4" />
                      {content.hero.ctaText || 'Book Fresh Batch'}
                    </button>
                    {content.hero.priceLabel && (
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-amber-300">{content.hero.priceLabel}</span>
                        {content.hero.originalPriceLabel && (
                          <span className="text-sm text-white/60 line-through">{content.hero.originalPriceLabel}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {(content.hero.trustPills || []).map((pill, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-sm"
                  style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" style={{ color: palette.primaryColor }} />
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </section>
      );
    }

    /* Layout 3: Obsidian Dark Tech Spotlight */
    if (layoutEngine === 'dark-tech-showcase') {
      return (
        <section key="hero" className="relative overflow-hidden py-10 sm:py-16">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full opacity-25 blur-3xl"
            style={{ backgroundColor: palette.accentColor }}
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              {content.hero.badge && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em]"
                  style={{ borderColor: palette.accentColor, color: palette.accentColor }}
                >
                  {content.hero.badge}
                </span>
              )}
              <h1 className={`mt-4 text-3xl leading-tight sm:text-5xl ${palette.headingFontClass}`}>
                {content.hero.headline}
              </h1>
              <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
                {content.hero.subheadline}
              </p>
              {renderPriceStrip(false)}
              {renderHeroCtas(false)}
              {renderTrustPills(false)}
            </div>
            <div className="lg:col-span-6">{renderHeroMedia()}</div>
          </div>
        </section>
      );
    }

    /* Layout 4: Heritage Luxury Framed */
    if (layoutEngine === 'heritage-luxury-framed') {
      return (
        <section key="hero" className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <div
            className="rounded-[28px] border-2 p-5 sm:p-10"
            style={{ borderColor: palette.accentColor, backgroundColor: palette.surfaceColor }}
          >
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                {content.hero.badge && (
                  <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em]" style={{ color: palette.accentColor }}>
                    <Crown className="h-4 w-4" /> {content.hero.badge}
                  </p>
                )}
                <h1 className={`mt-3 text-3xl leading-snug sm:text-5xl ${palette.headingFontClass}`}>
                  {content.hero.headline}
                </h1>
                <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
                  {content.hero.subheadline}
                </p>
                {renderPriceStrip(false)}
                {renderHeroCtas(false)}
                {renderTrustPills(false)}
              </div>
              <div className="lg:col-span-5">{renderHeroMedia()}</div>
            </div>
          </div>
        </section>
      );
    }

    /* Layout 5: Modern Bento Spec Grid */
    if (layoutEngine === 'bento-spec-grid') {
      const miniSpecs = (content.benefits?.items || []).slice(0, 2);
      return (
        <section key="hero" className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <div className="grid gap-4 lg:grid-cols-12">
            <div
              className="flex flex-col justify-between rounded-3xl border p-6 sm:p-9 lg:col-span-7"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <div>
                {content.hero.badge && (
                  <span
                    className="inline-block rounded-lg px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                    style={{ backgroundColor: palette.primaryColor }}
                  >
                    {content.hero.badge}
                  </span>
                )}
                <h1 className={`mt-4 text-3xl leading-tight sm:text-4xl ${palette.headingFontClass}`}>
                  {content.hero.headline}
                </h1>
                <p className="mt-3 text-sm sm:text-base" style={{ color: palette.mutedText }}>
                  {content.hero.subheadline}
                </p>
              </div>
              <div>
                {renderPriceStrip(false)}
                {renderHeroCtas(false)}
                {renderTrustPills(false)}
              </div>
            </div>
            <div className="flex flex-col gap-4 lg:col-span-5">
              {renderHeroMedia('h-[290px] sm:h-[320px]')}
              <div className="grid grid-cols-2 gap-3">
                {miniSpecs.map((sp, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border p-3.5"
                    style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
                  >
                    <p className="text-xs font-bold" style={{ color: palette.primaryColor }}>
                      {sp.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px]" style={{ color: palette.mutedText }}>
                      {sp.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      );
    }

    /* Default + Editorial Lookbook + Clinical Results + Trust Split */
    const isLookbook = layoutEngine === 'editorial-lookbook';
    const isClinical = layoutEngine === 'clinical-results-timeline';
    return (
      <section key="hero" className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className={isLookbook ? 'lg:col-span-6 lg:order-2' : 'lg:col-span-6'}>
            {content.hero.badge && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest"
                style={{
                  backgroundColor: isClinical ? palette.softTint : palette.primaryColor,
                  color: isClinical ? palette.primaryColor : '#FFFFFF',
                  border: isClinical ? `1px solid ${palette.primaryColor}` : 'none',
                }}
              >
                {content.hero.badge}
              </span>
            )}
            <h1 className={`mt-4 text-3xl leading-tight sm:text-5xl ${palette.headingFontClass}`}>
              {content.hero.headline}
            </h1>
            <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: palette.mutedText }}>
              {content.hero.subheadline}
            </p>
            {renderPriceStrip(false)}
            {renderHeroCtas(false)}
            {renderTrustPills(false)}
          </div>
          <div className={isLookbook ? 'lg:col-span-6 lg:order-1' : 'lg:col-span-6'}>
            {renderHeroMedia()}
          </div>
        </div>
      </section>
    );
  };

  const renderProblemSolution = () => (
    <section key="problemSolution" className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{content.problemSolution.heading}</h2>
        <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
          {content.problemSolution.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-5 md:grid-cols-2">
        <div
          className="rounded-2xl border p-6"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">Common Market Problems</p>
          <ul className="mt-4 space-y-3 text-sm">
            {(content.problemSolution.problems || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-600">
                  <X className="h-3.5 w-3.5" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          className="rounded-2xl border-2 p-6"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.primaryColor }}
        >
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: palette.primaryColor }}>
            Why Ours Delivers Better
          </p>
          <ul className="mt-4 space-y-3 text-sm font-medium">
            {(content.problemSolution.solutions || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );

  const renderBenefits = () => (
    <section key="benefits" className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{content.benefits.heading}</h2>
        <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
          {content.benefits.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(content.benefits.items || []).map((item, idx) => {
          const IconComp = ICON_MAP[item.icon] || Sparkles;
          return (
            <div
              key={idx}
              className="rounded-2xl border p-5 transition hover:-translate-y-0.5"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: palette.primaryColor }}
              >
                <IconComp className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderGallery = () => {
    const imgs = (content.gallery?.images || []).filter((g) => g.url);
    if (imgs.length === 0) return null;
    return (
      <section key="gallery" className="mx-auto max-w-6xl px-4 py-10">
        <div className="text-center">
          <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{content.gallery.heading}</h2>
          <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
            {content.gallery.subheading}
          </p>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          {imgs.map((img, i) => (
            <figure
              key={i}
              className="overflow-hidden rounded-2xl border"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <img src={img.url} alt={img.caption || 'Gallery'} className="aspect-[4/3] w-full object-cover" />
              {img.caption && (
                <figcaption className="px-4 py-3 text-xs font-medium sm:text-sm" style={{ color: palette.mutedText }}>
                  {img.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      </section>
    );
  };

  const renderComparison = () => (
    <section key="comparison" className="mx-auto max-w-4xl px-4 py-10">
      <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{content.comparison.heading}</h2>
      <div
        className="mt-7 overflow-hidden rounded-2xl border shadow-sm"
        style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
      >
        <div
          className="grid grid-cols-12 border-b px-4 py-3.5 text-xs font-bold uppercase tracking-wider sm:px-6"
          style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
        >
          <div className="col-span-5">Feature</div>
          <div className="col-span-4 text-center" style={{ color: palette.primaryColor }}>
            {content.comparison.ourLabel || 'Our Batch'}
          </div>
          <div className="col-span-3 text-center" style={{ color: palette.mutedText }}>
            {content.comparison.otherLabel || 'Others'}
          </div>
        </div>
        {(content.comparison.rows || []).map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-12 items-center border-b px-4 py-3.5 text-xs last:border-none sm:px-6 sm:text-sm"
            style={{ borderColor: palette.borderColor }}
          >
            <div className="col-span-5 font-semibold">{row.feature}</div>
            <div className="col-span-4 flex items-center justify-center gap-1.5 text-center font-bold text-emerald-600">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{row.ours}</span>
            </div>
            <div className="col-span-3 text-center text-xs" style={{ color: palette.mutedText }}>
              {row.others}
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const renderTimeline = () => (
    <section key="timeline" className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{content.timeline.heading}</h2>
        <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
          {content.timeline.subheading}
        </p>
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {(content.timeline.steps || []).map((step, idx) => (
          <div
            key={idx}
            className="relative rounded-2xl border p-6"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <span
              className="inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: palette.primaryColor }}
            >
              {step.stepLabel}
            </span>
            <h3 className="mt-3 text-lg font-bold">{step.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: palette.mutedText }}>
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );

  const renderReviews = () => (
    <section id="funnel-reviews" key="reviews" className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>{content.reviews.heading}</h2>
        {content.reviews.ratingSummary && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: palette.accentColor }}>
            <Star className="h-4 w-4 fill-current" />
            {content.reviews.ratingSummary}
          </p>
        )}
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {(content.reviews.items || []).map((rev, idx) => (
          <div
            key={idx}
            className="flex flex-col justify-between rounded-2xl border p-5"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <div>
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: Number(rev.rating || 5) }).map((_, s) => (
                  <Star key={s} className="h-3.5 w-3.5 fill-current" />
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed">“{rev.comment}”</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs" style={{ borderColor: palette.borderColor }}>
              <div>
                <p className="font-bold">{rev.name}</p>
                {rev.city && <p style={{ color: palette.mutedText }}>{rev.city}</p>}
              </div>
              {rev.verified !== false && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                  <CheckCircle2 className="h-3 w-3" /> Verified Buyer
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  const renderFaq = () => (
    <section key="faq" className="mx-auto max-w-3xl px-4 py-10">
      <h2 className={`text-center text-2xl sm:text-3xl ${palette.headingFontClass}`}>{content.faq.heading}</h2>
      <div className="mt-6 space-y-3">
        {(content.faq.items || []).map((item, idx) => {
          const isOpen = openFaqIndex === idx;
          return (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              <button
                type="button"
                onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-bold sm:text-base"
              >
                <span>{item.question}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="border-t px-5 py-3.5 text-xs leading-relaxed sm:text-sm" style={{ borderColor: palette.borderColor, color: palette.mutedText }}>
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderCheckout = () => (
    <section id="funnel-checkout" key="checkout" className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <div
        className="rounded-3xl border-2 p-5 shadow-xl sm:p-8 lg:p-10"
        style={{ backgroundColor: palette.surfaceColor, borderColor: palette.primaryColor }}
      >
        <div className="mx-auto max-w-2xl text-center">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-white"
            style={{ backgroundColor: palette.primaryColor }}
          >
            <Lock className="h-3 w-3" /> Fast 1-Step Order Form
          </span>
          <h2 className={`mt-3 text-2xl sm:text-4xl ${palette.headingFontClass}`}>
            {checkoutCfg.heading || 'Complete Your Order Below'}
          </h2>
          <p className="mt-2 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
            {checkoutCfg.subheading || 'Pick your package, add optional one-time offers, and confirm delivery.'}
          </p>
        </div>

        {/* STEP 1: PACKAGE SELECTOR */}
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider sm:text-base">
              1. Choose Your Package / Bundle
            </h3>
            {effectiveSelectedPkg && (
              <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs" style={{ borderColor: palette.borderColor }}>
                <span>Pack Qty:</span>
                <button
                  type="button"
                  onClick={() => setPackageQuantity((q) => Math.max(1, q - 1))}
                  className="p-0.5 hover:opacity-70"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[18px] text-center font-bold">{packageQuantity}</span>
                <button
                  type="button"
                  onClick={() => setPackageQuantity((q) => Math.min(20, q + 1))}
                  className="p-0.5 hover:opacity-70"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {packages.length === 0 ? (
            <div
              className="mt-3 rounded-2xl border border-dashed p-6 text-center text-sm"
              style={{ borderColor: palette.borderColor, color: palette.mutedText }}
            >
              No product packages configured yet. Add packages under the “Products, Packages & Bumps” tab in Admin.
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => {
                const isSelected = effectiveSelectedPkg?.id === pkg.id;
                const pkgImg = pkg.imageUrl || getProductImageFromItem(pkg.items?.[0]);
                const regular = Number(pkg.regularPrice || 0);
                const offer = Number(pkg.offerPrice || 0);
                const savePct =
                  regular > offer && regular > 0 ? Math.round(((regular - offer) / regular) * 100) : 0;

                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      setSelectedPkgId(pkg.id);
                      if (onFormInteract) onFormInteract();
                    }}
                    className="relative flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition"
                    style={{
                      borderColor: isSelected ? palette.primaryColor : palette.borderColor,
                      backgroundColor: isSelected ? palette.softTint : 'transparent',
                    }}
                  >
                    {pkg.badgeText && (
                      <span
                        className="absolute -top-2.5 right-4 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow"
                        style={{ backgroundColor: pkg.isPopular ? palette.accentColor : palette.primaryColor }}
                      >
                        {pkg.badgeText}
                      </span>
                    )}

                    <div className="flex items-start gap-3">
                      <span
                        className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
                        style={{
                          borderColor: isSelected ? palette.primaryColor : palette.borderColor,
                          backgroundColor: isSelected ? palette.primaryColor : 'transparent',
                          color: '#FFFFFF',
                        }}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                      {pkgImg && (
                        <img
                          src={pkgImg}
                          alt={pkg.name}
                          className="h-14 w-14 shrink-0 rounded-xl border object-cover"
                          style={{ borderColor: palette.borderColor }}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold leading-snug">{pkg.name}</p>
                        {pkg.subtitle && (
                          <p className="mt-0.5 text-xs" style={{ color: palette.mutedText }}>
                            {pkg.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5" style={{ borderColor: palette.borderColor }}>
                      <div className="flex flex-wrap gap-1.5">
                        {savePct > 0 && (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-600">
                            Save {savePct}%
                          </span>
                        )}
                        {pkg.freeShipping && (
                          <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-600">
                            Free Shipping
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        {regular > offer && (
                          <span className="mr-1.5 text-xs line-through" style={{ color: palette.mutedText }}>
                            {formatPrice(regular)}
                          </span>
                        )}
                        <span className="text-base font-extrabold" style={{ color: palette.primaryColor }}>
                          {formatPrice(offer)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* STEP 2 & STEP 3 GRID */}
        <form onSubmit={handleCheckoutSubmit} className="mt-8 grid gap-7 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {/* CartFlows Order Bumps */}
            {enabledBumps.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider sm:text-base">
                  2. Special One-Time Add-On Offers (Optional)
                </h3>
                {enabledBumps.map((bump) => {
                  const checked = activeBumpIds.includes(bump.id);
                  const bumpImg = bump.imageUrl || getProductImageFromItem(bump);
                  const bumpRegular = Number(bump.regularPrice || 0);
                  const bumpOffer = Number(bump.offerPrice || 0);
                  return (
                    <label
                      key={bump.id}
                      onClick={() => toggleBump(bump.id)}
                      className="block cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition"
                      style={{
                        borderColor: checked ? palette.accentColor : palette.borderColor,
                        backgroundColor: checked ? 'rgba(245, 158, 11, 0.08)' : palette.softTint,
                      }}
                    >
                      <div
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-bold"
                        style={{
                          backgroundColor: checked ? palette.accentColor : 'rgba(245, 158, 11, 0.16)',
                          color: checked ? '#FFFFFF' : palette.textColor,
                        }}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border ${
                              checked ? 'border-white bg-white text-amber-600' : 'border-current'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <span>YES! {bump.headline || bump.productId?.title || 'Add This One-Time Offer'}</span>
                        </span>
                        {bump.badgeText && (
                          <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px] uppercase">
                            {bump.badgeText}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3.5 p-4">
                        {bumpImg && (
                          <img
                            src={bumpImg}
                            alt={bump.headline}
                            className="h-14 w-14 shrink-0 rounded-xl border object-cover"
                            style={{ borderColor: palette.borderColor }}
                          />
                        )}
                        <div className="min-w-0 flex-1 text-xs sm:text-sm">
                          <p style={{ color: palette.mutedText }}>
                            {bump.description || `Add ${bump.productId?.title || 'this companion item'} to your order at exclusive funnel discount.`}
                          </p>
                          <div className="mt-1.5 flex items-baseline gap-2">
                            <span className="font-extrabold" style={{ color: palette.primaryColor }}>
                              +{formatPrice(bumpOffer)}
                            </span>
                            {bumpRegular > bumpOffer && (
                              <span className="text-xs line-through" style={{ color: palette.mutedText }}>
                                {formatPrice(bumpRegular)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Shipping Details Form */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider sm:text-base">
                {enabledBumps.length > 0 ? '3. Delivery & Payment Information' : '2. Delivery & Payment Information'}
              </h3>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Full Name *</label>
                  <input
                    type="text"
                    value={formValues.fullName}
                    onChange={(e) => {
                      setFormValues((v) => ({ ...v, fullName: e.target.value }));
                      if (onFormInteract) onFormInteract();
                    }}
                    placeholder="e.g. Rahim Uddin"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2"
                    style={{
                      backgroundColor: palette.bgColor,
                      borderColor: formErrors.fullName ? '#DC2626' : palette.borderColor,
                    }}
                  />
                  {formErrors.fullName && <p className="mt-1 text-xs text-rose-500">{formErrors.fullName}</p>}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Mobile Number (11-digit BD) *</label>
                  <input
                    type="tel"
                    value={formValues.phone}
                    onChange={(e) => setFormValues((v) => ({ ...v, phone: e.target.value }))}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2"
                    style={{
                      backgroundColor: palette.bgColor,
                      borderColor: formErrors.phone ? '#DC2626' : palette.borderColor,
                    }}
                  />
                  {formErrors.phone && <p className="mt-1 text-xs text-rose-500">{formErrors.phone}</p>}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Full Delivery Address *</label>
                <input
                  type="text"
                  value={formValues.street}
                  onChange={(e) => setFormValues((v) => ({ ...v, street: e.target.value }))}
                  placeholder="House, Road, Block, Thana & District"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2"
                  style={{
                    backgroundColor: palette.bgColor,
                    borderColor: formErrors.street ? '#DC2626' : palette.borderColor,
                  }}
                />
                {formErrors.street && <p className="mt-1 text-xs text-rose-500">{formErrors.street}</p>}
              </div>

              {/* Shipping Zone Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Delivery Area *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setShippingZone('DHAKA')}
                    className="rounded-xl border-2 p-3 text-left text-xs font-semibold transition sm:text-sm"
                    style={{
                      borderColor: shippingZone === 'DHAKA' ? palette.primaryColor : palette.borderColor,
                      backgroundColor: shippingZone === 'DHAKA' ? palette.softTint : 'transparent',
                    }}
                  >
                    <p>Inside Dhaka</p>
                    <p className="mt-0.5 font-bold" style={{ color: palette.primaryColor }}>
                      {freeShippingUnlocked ? 'FREE' : formatPrice(checkoutCfg.dhakaShippingFee ?? 70)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShippingZone('OUTSIDE')}
                    className="rounded-xl border-2 p-3 text-left text-xs font-semibold transition sm:text-sm"
                    style={{
                      borderColor: shippingZone === 'OUTSIDE' ? palette.primaryColor : palette.borderColor,
                      backgroundColor: shippingZone === 'OUTSIDE' ? palette.softTint : 'transparent',
                    }}
                  >
                    <p>Outside Dhaka</p>
                    <p className="mt-0.5 font-bold" style={{ color: palette.primaryColor }}>
                      {freeShippingUnlocked ? 'FREE' : formatPrice(checkoutCfg.outsideDhakaShippingFee ?? 120)}
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {checkoutCfg.showEmailField && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Email (Optional)</label>
                    <input
                      type="email"
                      value={formValues.email}
                      onChange={(e) => setFormValues((v) => ({ ...v, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                      style={{ backgroundColor: palette.bgColor, borderColor: palette.borderColor }}
                    />
                  </div>
                )}
                {checkoutCfg.allowCoupon !== false && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Coupon Code (Optional)</label>
                    <input
                      type="text"
                      value={formValues.couponCode}
                      onChange={(e) => setFormValues((v) => ({ ...v, couponCode: e.target.value.toUpperCase() }))}
                      placeholder="SAVE10"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm uppercase outline-none"
                      style={{ backgroundColor: palette.bgColor, borderColor: palette.borderColor }}
                    />
                  </div>
                )}
                {checkoutCfg.showNotesField !== false && (
                  <div className={!checkoutCfg.showEmailField && checkoutCfg.allowCoupon === false ? 'sm:col-span-2' : ''}>
                    <label className="mb-1 block text-xs font-semibold">Order Notes / Size / Variant Note</label>
                    <input
                      type="text"
                      value={formValues.notes}
                      onChange={(e) => setFormValues((v) => ({ ...v, notes: e.target.value }))}
                      placeholder="Size, preferred delivery time, etc."
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                      style={{ backgroundColor: palette.bgColor, borderColor: palette.borderColor }}
                    />
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Payment Method *</label>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {checkoutCfg.allowCod !== false && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('COD')}
                      className="flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left text-xs font-semibold transition sm:text-sm"
                      style={{
                        borderColor: effectivePaymentMethod === 'COD' ? palette.primaryColor : palette.borderColor,
                        backgroundColor: effectivePaymentMethod === 'COD' ? palette.softTint : 'transparent',
                      }}
                    >
                      <Truck className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                      <div>
                        <p>Cash on Delivery</p>
                        <p className="text-[11px]" style={{ color: palette.mutedText }}>Pay cash when parcel arrives</p>
                      </div>
                    </button>
                  )}
                  {checkoutCfg.allowSslcommerz !== false && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('SSLCOMMERZ')}
                      className="flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left text-xs font-semibold transition sm:text-sm"
                      style={{
                        borderColor: effectivePaymentMethod === 'SSLCOMMERZ' ? palette.primaryColor : palette.borderColor,
                        backgroundColor: effectivePaymentMethod === 'SSLCOMMERZ' ? palette.softTint : 'transparent',
                      }}
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
                      <div>
                        <p>bKash / Nagad / Card</p>
                        <p className="text-[11px]" style={{ color: palette.mutedText }}>Secure SSLCommerz checkout</p>
                      </div>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT SUMMARY CARD */}
          <div className="lg:col-span-5">
            <div
              className="sticky top-6 rounded-2xl border p-5 sm:p-6"
              style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
            >
              <h3 className="text-base font-bold">Your Order Summary</h3>
              <div className="mt-4 space-y-2.5 text-sm">
                {effectiveSelectedPkg && (
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {effectiveSelectedPkg.name} {packageQuantity > 1 ? `× ${packageQuantity}` : ''}
                      </p>
                      {effectiveSelectedPkg.subtitle && (
                        <p className="text-xs" style={{ color: palette.mutedText }}>
                          {effectiveSelectedPkg.subtitle}
                        </p>
                      )}
                    </div>
                    <span className="font-bold">{formatPrice(pkgSubtotal)}</span>
                  </div>
                )}

                {selectedBumpDocs.map((b) => (
                  <div key={b.id} className="flex items-start justify-between gap-2 text-xs sm:text-sm">
                    <span className="flex items-center gap-1.5">
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                        ADD-ON
                      </span>
                      {b.headline || b.productId?.title}
                    </span>
                    <span className="font-semibold">{formatPrice(b.offerPrice)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2 border-t pt-4 text-sm" style={{ borderColor: palette.borderColor }}>
                <div className="flex justify-between">
                  <span style={{ color: palette.mutedText }}>Subtotal</span>
                  <span className="font-semibold">{formatPrice(orderSubtotal)}</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Bundle & Offer Savings</span>
                    <span className="font-bold">−{formatPrice(totalSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span style={{ color: palette.mutedText }}>Delivery Fee</span>
                  <span className="font-semibold">
                    {freeShippingUnlocked ? (
                      <span className="font-bold text-emerald-600">FREE</span>
                    ) : (
                      formatPrice(shippingFee)
                    )}
                  </span>
                </div>
                <div
                  className="flex items-center justify-between border-t pt-3 text-lg font-extrabold"
                  style={{ borderColor: palette.borderColor }}
                >
                  <span>Total Payable</span>
                  <span style={{ color: palette.primaryColor }}>{formatPrice(grandTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingOrder}
                className={`mt-5 flex w-full items-center justify-center gap-2 py-4 text-base font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60 ${palette.radiusClass}`}
                style={{ backgroundColor: palette.primaryColor }}
              >
                <ShoppingBag className="h-5 w-5" />
                {submittingOrder
                  ? 'Placing Order...'
                  : `${checkoutCfg.ctaText || 'Confirm Order Now'} · ${formatPrice(grandTotal)}`}
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px]" style={{ color: palette.mutedText }}>
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{checkoutCfg.guaranteeText || '100% Authentic Guaranteed · Easy Replacement'}</span>
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );

  const sectionRenderers = {
    announcement: renderAnnouncement,
    hero: renderHero,
    problemSolution: renderProblemSolution,
    benefits: renderBenefits,
    gallery: renderGallery,
    comparison: renderComparison,
    timeline: renderTimeline,
    reviews: renderReviews,
    faq: renderFaq,
    checkout: renderCheckout,
  };

  return (
    <div
      className="relative min-h-screen pb-24 sm:pb-14"
      style={{ backgroundColor: palette.bgColor, color: palette.textColor }}
    >
      {sections.map((sec) => (sectionRenderers[sec.type] ? sectionRenderers[sec.type]() : null))}

      {content.footerNote && (
        <footer
          className="border-t px-4 py-6 text-center text-xs"
          style={{ borderColor: palette.borderColor, color: palette.mutedText }}
        >
          {content.footerNote}
        </footer>
      )}

      {/* Floating WhatsApp / Call Buttons */}
      {(checkoutCfg.whatsappNumber || checkoutCfg.callNumber) && (
        <div className="fixed bottom-20 right-4 z-30 flex flex-col gap-2 sm:bottom-6">
          {checkoutCfg.whatsappNumber && (
            <a
              href={`https://wa.me/${String(checkoutCfg.whatsappNumber).replace(/\D/g, '')}`}
              target="_blank"
              rel="noreferrer"
              title="Chat on WhatsApp"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:scale-105"
            >
              <MessageCircle className="h-5 w-5" />
            </a>
          )}
          {checkoutCfg.callNumber && (
            <a
              href={`tel:${checkoutCfg.callNumber}`}
              title="Call Order Hotline"
              className="flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105"
              style={{ backgroundColor: palette.primaryColor }}
            >
              <Phone className="h-5 w-5" />
            </a>
          )}
        </div>
      )}

      {/* Sticky Mobile Conversion Bar */}
      {checkoutCfg.showStickyMobileBar !== false && !isPreview && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t px-4 py-2.5 shadow-2xl sm:hidden"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <div>
            <p className="text-[11px]" style={{ color: palette.mutedText }}>
              {effectiveSelectedPkg?.name || 'Special Funnel Offer'}
            </p>
            <p className="text-base font-extrabold" style={{ color: palette.primaryColor }}>
              {formatPrice(grandTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={scrollToCheckout}
            className={`px-5 py-2.5 text-xs font-extrabold text-white shadow ${palette.radiusClass}`}
            style={{ backgroundColor: palette.primaryColor }}
          >
            {content.hero.ctaText || 'Order Now'}
          </button>
        </div>
      )}

      {/* Video Modal */}
      {showVideoModal && embedVideoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-black shadow-2xl">
            <button
              type="button"
              onClick={() => setShowVideoModal(false)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/70 p-2 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="aspect-video w-full">
              <iframe
                src={embedVideoUrl}
                title="Product Demo Video"
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
