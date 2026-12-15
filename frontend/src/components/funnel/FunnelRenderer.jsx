import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MessageCircle, Phone, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { DEFAULT_SECTIONS, getFunnelTemplate } from '../../utils/funnelTemplates';
import { formatPrice } from '../../utils/formatPrice';
import { getBdPhoneError, normalizeBdPhone } from '../../utils/bdPhone';
import {
  FunnelAnnouncement,
  FunnelBenefits,
  FunnelComparison,
  FunnelFaq,
  FunnelGallery,
  FunnelHero,
  FunnelProblemSolution,
  FunnelReviews,
  FunnelTimeline,
} from './FunnelSections';
import { FunnelCheckoutSection } from './FunnelCheckoutSection';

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

const getCanvasTextureStyle = (engine, palette) => {
  if (engine === 'clinical-derma-lab') {
    return {
      backgroundColor: palette.bgColor,
      color: palette.textColor,
      backgroundImage:
        'linear-gradient(to right, rgba(15, 118, 110, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 118, 110, 0.04) 1px, transparent 1px)',
      backgroundSize: '32px 32px',
    };
  }
  if (engine === 'organic-apothecary') {
    return {
      backgroundColor: palette.bgColor,
      color: palette.textColor,
      backgroundImage: 'radial-gradient(rgba(154, 91, 19, 0.08) 1px, transparent 1px)',
      backgroundSize: '20px 20px',
    };
  }
  return {
    backgroundColor: palette.bgColor,
    color: palette.textColor,
  };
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
  const layoutEngine = template.layoutEngine || 'organic-apothecary';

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
    const raw =
      Array.isArray(funnel?.sections) && funnel.sections.length > 0 ? funnel.sections : DEFAULT_SECTIONS;
    return raw.filter((s) => s.enabled !== false);
  }, [funnel?.sections]);

  const packages = useMemo(() => funnel?.packages || [], [funnel?.packages]);
  const enabledBumps = useMemo(
    () => (funnel?.orderBumps || []).filter((b) => b.enabled !== false),
    [funnel?.orderBumps]
  );
  const checkoutCfg = useMemo(() => funnel?.checkout || {}, [funnel?.checkout]);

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

  const [selectedPkgId, setSelectedPkgId] = useState(() => getDefaultSelectedPkgId(packages));
  const [packageQuantity, setPackageQuantity] = useState(1);
  const [selectedBumpIds, setSelectedBumpIds] = useState(() => getDefaultBumpIds(enabledBumps));

  const effectiveSelectedPkg = useMemo(
    () => packages.find((p) => p.id === selectedPkgId) || packages[0] || null,
    [packages, selectedPkgId]
  );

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

  const scrollToReviews = () => {
    const revEl = document.getElementById('funnel-reviews');
    if (revEl) revEl.scrollIntoView({ behavior: 'smooth' });
    else scrollToCheckout();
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

  /* Inline Thank-You Screen */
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

  const selectedPkgImg = getProductImageFromItem(effectiveSelectedPkg?.items?.[0]);

  return (
    <div
      className="relative min-h-screen pb-24 sm:pb-14"
      style={getCanvasTextureStyle(layoutEngine, palette)}
    >
      {sections.map((sec) => {
        switch (sec.type) {
          case 'announcement':
            return (
              <FunnelAnnouncement
                key={sec.id || 'announcement'}
                engine={layoutEngine}
                palette={palette}
                announcement={content.announcement}
                countdown={countdown}
              />
            );
          case 'hero':
            return (
              <FunnelHero
                key={sec.id || 'hero'}
                engine={layoutEngine}
                palette={palette}
                hero={content.hero}
                benefits={content.benefits}
                selectedPkgImg={selectedPkgImg}
                embedVideoUrl={embedVideoUrl}
                onOrderClick={scrollToCheckout}
                onSecondaryClick={scrollToReviews}
                onOpenVideo={() => setShowVideoModal(true)}
              />
            );
          case 'problemSolution':
            return (
              <FunnelProblemSolution
                key={sec.id || 'problemSolution'}
                engine={layoutEngine}
                palette={palette}
                problemSolution={content.problemSolution}
              />
            );
          case 'benefits':
            return (
              <FunnelBenefits
                key={sec.id || 'benefits'}
                engine={layoutEngine}
                palette={palette}
                benefits={content.benefits}
              />
            );
          case 'gallery':
            return (
              <FunnelGallery
                key={sec.id || 'gallery'}
                engine={layoutEngine}
                palette={palette}
                gallery={content.gallery}
              />
            );
          case 'comparison':
            return (
              <FunnelComparison
                key={sec.id || 'comparison'}
                engine={layoutEngine}
                palette={palette}
                comparison={content.comparison}
              />
            );
          case 'timeline':
            return (
              <FunnelTimeline
                key={sec.id || 'timeline'}
                engine={layoutEngine}
                palette={palette}
                timeline={content.timeline}
              />
            );
          case 'reviews':
            return (
              <FunnelReviews
                key={sec.id || 'reviews'}
                engine={layoutEngine}
                palette={palette}
                reviews={content.reviews}
              />
            );
          case 'faq':
            return (
              <FunnelFaq
                key={sec.id || 'faq'}
                engine={layoutEngine}
                palette={palette}
                faq={content.faq}
                openFaqIndex={openFaqIndex}
                setOpenFaqIndex={setOpenFaqIndex}
              />
            );
          case 'checkout':
            return (
              <FunnelCheckoutSection
                key={sec.id || 'checkout'}
                layoutEngine={layoutEngine}
                palette={palette}
                checkoutCfg={checkoutCfg}
                packages={packages}
                enabledBumps={enabledBumps}
                effectiveSelectedPkg={effectiveSelectedPkg}
                setSelectedPkgId={setSelectedPkgId}
                packageQuantity={packageQuantity}
                setPackageQuantity={setPackageQuantity}
                activeBumpIds={activeBumpIds}
                toggleBump={toggleBump}
                selectedBumpDocs={selectedBumpDocs}
                shippingZone={shippingZone}
                setShippingZone={setShippingZone}
                effectivePaymentMethod={effectivePaymentMethod}
                setPaymentMethod={setPaymentMethod}
                formValues={formValues}
                setFormValues={setFormValues}
                formErrors={formErrors}
                orderSubtotal={orderSubtotal}
                pkgSubtotal={pkgSubtotal}
                totalSavings={totalSavings}
                freeShippingUnlocked={freeShippingUnlocked}
                shippingFee={shippingFee}
                grandTotal={grandTotal}
                submittingOrder={submittingOrder}
                handleCheckoutSubmit={handleCheckoutSubmit}
                onFormInteract={onFormInteract}
                getProductImageFromItem={getProductImageFromItem}
              />
            );
          default:
            return null;
        }
      })}

      {content.footerNote && (
        <footer
          className="border-t px-4 py-6 text-center text-xs"
          style={{ borderColor: palette.borderColor, color: palette.mutedText }}
        >
          {content.footerNote}
        </footer>
      )}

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
