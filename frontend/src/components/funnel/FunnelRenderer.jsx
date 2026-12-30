import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MessageCircle, Phone, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { DEFAULT_SECTIONS, getFunnelTemplate } from '../../utils/funnelTemplates';
import { formatPrice } from '../../utils/formatPrice';
import { getBdPhoneError, normalizeBdPhone } from '../../utils/bdPhone';
import { detectShippingZoneFromAddress } from '../../utils/bdAddressZone';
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
import {
  captureAbandonedCheckout,
  fetchRecoveryCheckout,
  saveRecoveryToken,
} from '../../utils/abandonedCartTracker';
import { getAttributionSnapshot } from '../../utils/tracker';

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
  const layoutEngine = template.layoutEngine || 'organic-apothecary';

  const palette = useMemo(() => {
    const style = funnel?.style || {};
    const def = template.defaultStyle || {};
    const bgColor = style.bgColor || def.bgColor || '#FAF7F2';
    const surfaceColor = style.surfaceColor || def.surfaceColor || '#FFFFFF';
    const textColor = style.textColor || def.textColor || '#1C1B18';
    const primaryColor = style.primaryColor || def.primaryColor || '#2C4231';
    const accentColor = style.accentColor || def.accentColor || '#A16227';
    const dark = isDarkHex(bgColor);

    const radiusClass =
      style.buttonRadius === 'pill'
        ? 'rounded-full'
        : style.buttonRadius === 'sharp'
          ? 'rounded-none'
          : 'rounded-lg';

    const headingFontClass =
      style.fontPairing === 'serif'
        ? 'font-serif font-medium tracking-[-0.015em]'
        : style.fontPairing === 'bold'
          ? 'font-bold tracking-[-0.025em]'
          : 'font-semibold tracking-[-0.02em]';

    const bodyFontFamily =
      style.fontPairing === 'bold'
        ? '"Space Grotesk", "Inter", system-ui, sans-serif'
        : '"Inter", "Plus Jakarta Sans", system-ui, sans-serif';

    const headingFontFamily =
      style.fontPairing === 'serif'
        ? layoutEngine === 'maison-editorial-magazine' || layoutEngine === 'royal-heritage-crest'
          ? '"Cormorant Garamond", "Playfair Display", Georgia, serif'
          : '"Playfair Display", Georgia, serif'
        : style.fontPairing === 'bold'
          ? '"Space Grotesk", "Inter", system-ui, sans-serif'
          : '"Inter", "Plus Jakarta Sans", system-ui, sans-serif';

    return {
      bgColor,
      surfaceColor,
      textColor,
      primaryColor,
      accentColor,
      dark,
      mutedText: dark ? 'rgba(244, 244, 245, 0.65)' : 'rgba(28, 27, 24, 0.65)',
      subtleText: dark ? 'rgba(244, 244, 245, 0.45)' : 'rgba(28, 27, 24, 0.45)',
      borderColor: dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(28, 27, 24, 0.09)',
      softTint: dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(28, 27, 24, 0.025)',
      radiusClass,
      headingFontClass,
      bodyFontFamily,
      headingFontFamily,
    };
  }, [funnel?.style, template.defaultStyle, layoutEngine]);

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

  const allowMultiSelect = checkoutCfg.allowMultiSelect !== false;
  const [selectedPkgMap, setSelectedPkgMap] = useState(() => {
    const defId = getDefaultSelectedPkgId(packages);
    return defId ? { [defId]: 1 } : {};
  });
  const [selectedBumpIds, setSelectedBumpIds] = useState(() => getDefaultBumpIds(enabledBumps));

  const selectedPackageEntries = useMemo(() => {
    const entries = [];
    packages.forEach((pkg) => {
      const qty = Number(selectedPkgMap[pkg.id] || 0);
      if (qty > 0) {
        const offer = Number(pkg.offerPrice || 0);
        const regular = Number(pkg.regularPrice || offer);
        entries.push({
          pkg,
          quantity: qty,
          lineTotal: offer * qty,
          regularTotal: regular * qty,
        });
      }
    });
    if (entries.length === 0 && packages[0]) {
      const offer = Number(packages[0].offerPrice || 0);
      const regular = Number(packages[0].regularPrice || offer);
      entries.push({ pkg: packages[0], quantity: 1, lineTotal: offer, regularTotal: regular });
    }
    return entries;
  }, [packages, selectedPkgMap]);

  const effectiveSelectedPkg = selectedPackageEntries[0]?.pkg || null;
  const packageQuantity = selectedPackageEntries[0]?.quantity || 1;

  const handleTogglePackage = (pkgId) => {
    setSelectedPkgMap((prev) => {
      if (!allowMultiSelect) {
        return { [pkgId]: 1 };
      }
      const next = { ...(prev || {}) };
      if (next[pkgId]) {
        if (Object.keys(next).length > 1) {
          delete next[pkgId];
        }
        return next;
      }
      next[pkgId] = 1;
      return next;
    });
    if (onFormInteract) onFormInteract();
  };

  const handleChangePackageQuantity = (pkgId, nextQty) => {
    const clamped = Math.max(1, Math.min(20, Number(nextQty) || 1));
    setSelectedPkgMap((prev) => ({
      ...(prev || {}),
      [pkgId]: clamped,
    }));
  };

  const activeBumpIds = useMemo(
    () => selectedBumpIds.filter((id) => enabledBumps.some((b) => b.id === id)),
    [selectedBumpIds, enabledBumps]
  );

  const [shippingZone, setShippingZone] = useState(() =>
    checkoutCfg.defaultShippingZone === 'DHAKA' || checkoutCfg.defaultShippingZone === 'OUTSIDE'
      ? checkoutCfg.defaultShippingZone
      : ''
  );
  useEffect(() => {
    const def = checkoutCfg.defaultShippingZone;
    if (def === 'DHAKA' || def === 'OUTSIDE') {
      setShippingZone(def);
    } else if (def === 'NONE') {
      setShippingZone('');
    }
  }, [checkoutCfg.defaultShippingZone]);
  const [paymentMethod, setPaymentMethod] = useState(() =>
    checkoutCfg.allowCod !== false ? 'COD' : 'SSLCOMMERZ'
  );
  const [formValues, setFormValues] = useState({
    fullName: '',
    phone: '',
    street: '',
    city: '',
    email: '',
    notes: '',
    couponCode: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [showVideoModal, setShowVideoModal] = useState(false);

  // Auto-detect Dhaka vs Outside Dhaka strictly from street address (never let stale auto-filled city poison re-detection)
  useEffect(() => {
    const detected = detectShippingZoneFromAddress(formValues.street, '');
    if (!detected) {
      setFormValues((prev) => (prev.city ? { ...prev, city: '' } : prev));
      return;
    }
    setShippingZone((prev) => (prev === detected.zone ? prev : detected.zone));
    setFormValues((prev) =>
      prev.city === detected.city ? prev : { ...prev, city: detected.city }
    );
    setFormErrors((prev) => (prev.shippingZone ? { ...prev, shippingZone: undefined } : prev));
  }, [formValues.street]);

  // Restore saved form & package selections when opening /lp/:slug?recover=<token>
  useEffect(() => {
    if (isPreview || typeof window === 'undefined') return undefined;
    const token = new URLSearchParams(window.location.search).get('recover');
    if (!token) return undefined;
    saveRecoveryToken(token);
    let cancelled = false;

    fetchRecoveryCheckout(token)
      .then((rec) => {
        if (cancelled || !rec) return;
        if (Array.isArray(rec.selectedPackages) && rec.selectedPackages.length > 0) {
          const restored = {};
          rec.selectedPackages.forEach((sp) => {
            if (sp?.packageId && packages.some((p) => p.id === sp.packageId)) {
              restored[sp.packageId] = Math.max(1, Math.min(20, Number(sp.quantity) || 1));
            }
          });
          if (Object.keys(restored).length > 0) setSelectedPkgMap(restored);
        } else if (rec.packageId && packages.some((p) => p.id === rec.packageId)) {
          setSelectedPkgMap({
            [rec.packageId]: Math.max(1, Math.min(20, Number(rec.packageQuantity) || 1)),
          });
        }
        if (Array.isArray(rec.bumpIds) && rec.bumpIds.length > 0) {
          setSelectedBumpIds(rec.bumpIds);
        }
        const c = rec.customer || {};
        setFormValues((prev) => ({
          ...prev,
          fullName: c.fullName || prev.fullName,
          phone: c.phone ? normalizeBdPhone(c.phone) : prev.phone,
          street: c.street || prev.street,
          city: c.city || prev.city,
          email: c.email || prev.email,
          couponCode: rec.couponCode || prev.couponCode,
        }));
        const detectedRec = detectShippingZoneFromAddress(c.street || '', c.city || '');
        if (detectedRec) {
          setShippingZone(detectedRec.zone);
        } else if (c.city && c.city.toLowerCase() !== 'dhaka') {
          setShippingZone('OUTSIDE');
        }
        toast.success('Your saved order details have been restored!');
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPreview, funnel?.slug]);

  const effectivePaymentMethod =
    paymentMethod === 'COD' && checkoutCfg.allowCod === false
      ? 'SSLCOMMERZ'
      : paymentMethod === 'SSLCOMMERZ' && checkoutCfg.allowSslcommerz === false
        ? 'COD'
        : paymentMethod;

  const pkgSubtotal = selectedPackageEntries.reduce((sum, e) => sum + e.lineTotal, 0);
  const pkgRegularTotal = selectedPackageEntries.reduce((sum, e) => sum + e.regularTotal, 0);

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
    selectedPackageEntries.some((e) => Boolean(e.pkg.freeShipping)) ||
    (freeAbove > 0 && orderSubtotal >= freeAbove);

  const shippingFee = freeShippingUnlocked || !shippingZone
    ? 0
    : shippingZone === 'DHAKA'
      ? Number(checkoutCfg.dhakaShippingFee ?? 70)
      : Number(checkoutCfg.outsideDhakaShippingFee ?? 120);

  const grandTotal = Math.max(0, orderSubtotal + shippingFee);

  // Debounced live drop-off capture on funnel checkout forms
  useEffect(() => {
    if (isPreview || !funnel?.slug) return undefined;
    const digits = String(formValues.phone || '').replace(/\D/g, '');
    const hasEmail = String(formValues.email || '').includes('@') && String(formValues.email || '').includes('.');
    if (digits.length < 10 && !hasEmail) return undefined;

    const timer = setTimeout(() => {
      const items = [];
      selectedPackageEntries.forEach((entry) => {
        items.push({
          productId: entry.pkg.items?.[0]?.productId?._id || entry.pkg.id || '',
          title: entry.pkg.name || entry.pkg.title || entry.pkg.label || funnel.title,
          image: getProductImageFromItem(entry.pkg.items?.[0]),
          unitPrice: Number(entry.pkg.offerPrice || 0),
          quantity: entry.quantity,
          lineTotal: entry.lineTotal,
        });
      });
      selectedBumpDocs.forEach((b) => {
        items.push({
          productId: b.productId?._id || b.id || '',
          title: b.title || b.label || 'Add-on',
          image: b.imageUrl || '',
          unitPrice: Number(b.offerPrice || 0),
          quantity: 1,
          lineTotal: Number(b.offerPrice || 0),
        });
      });

      captureAbandonedCheckout({
        source: 'FUNNEL',
        funnelSlug: funnel.slug,
        funnelTitle: funnel.title,
        packageId: effectiveSelectedPkg?.id || '',
        packageQuantity,
        bumpIds: activeBumpIds,
        customer: {
          fullName: formValues.fullName,
          phone: formValues.phone,
          email: formValues.email,
          street: formValues.street,
          city:
            formValues.city ||
            (shippingZone === 'DHAKA' ? 'Dhaka' : shippingZone === 'OUTSIDE' ? 'Outside Dhaka' : ''),
        },
        items,
        subtotal: orderSubtotal,
        discountAmount: 0,
        totalAmount: grandTotal,
        couponCode: formValues.couponCode || '',
        attribution: getAttributionSnapshot({ checkoutUrl: window.location.href }),
      });
    }, 1500);

    return () => clearTimeout(timer);
  }, [
    isPreview,
    funnel?.slug,
    funnel?.title,
    formValues.fullName,
    formValues.phone,
    formValues.email,
    formValues.street,
    formValues.city,
    formValues.couponCode,
    shippingZone,
    effectiveSelectedPkg,
    packageQuantity,
    pkgSubtotal,
    selectedBumpDocs,
    activeBumpIds,
    orderSubtotal,
    grandTotal,
  ]);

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
    const detectedOnSubmit = detectShippingZoneFromAddress(formValues.street, formValues.city);
    const resolvedZone = shippingZone || detectedOnSubmit?.zone || '';
    if (!resolvedZone) {
      errs.shippingZone = 'Please select your delivery area (Inside Dhaka or Outside Dhaka)';
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      toast.error('Please fix the highlighted checkout fields');
      return;
    }
    setFormErrors({});

    const resolvedCity =
      detectedOnSubmit?.city ||
      formValues.city.trim() ||
      (resolvedZone === 'DHAKA' ? 'Dhaka' : 'Outside Dhaka');

    await onSubmitOrder?.({
      packageId: selectedPackageEntries[0].pkg.id,
      packageQuantity: selectedPackageEntries[0].quantity,
      selectedPackages: selectedPackageEntries.map((e) => ({
        packageId: e.pkg.id,
        quantity: e.quantity,
      })),
      bumpIds: activeBumpIds,
      shippingZone: resolvedZone,
      paymentMethod: effectivePaymentMethod,
      couponCode: formValues.couponCode.trim() || null,
      notes: formValues.notes.trim(),
      shippingAddress: {
        fullName: formValues.fullName.trim(),
        phone: normalizedPhone,
        street: formValues.street.trim(),
        city: resolvedCity,
        email: checkoutCfg.showEmailField ? formValues.email.trim() : '',
      },
    });
  };

  if (completedOrder && checkoutCfg.thankYouMode === 'INLINE_THANK_YOU') {
    return (
      <div
        className="min-h-screen px-4 py-14 sm:py-24"
        style={{
          backgroundColor: palette.bgColor,
          color: palette.textColor,
          fontFamily: palette.bodyFontFamily,
        }}
      >
        <div
          className="mx-auto max-w-lg rounded-2xl border p-8 text-center shadow-sm"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: palette.primaryColor }}
          >
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: palette.primaryColor }}>
            Order #{completedOrder.orderNumber}
          </p>
          <h1
            className={`mt-2 text-2xl sm:text-3xl ${palette.headingFontClass}`}
            style={{ fontFamily: palette.headingFontFamily }}
          >
            {checkoutCfg.thankYouHeadline || 'Thank You! Your Order Is Confirmed'}
          </h1>
          <p className="mt-2 text-sm" style={{ color: palette.mutedText }}>
            {checkoutCfg.thankYouMessage || 'Our team will verify and dispatch your parcel shortly.'}
          </p>
          <div
            className="mt-6 space-y-2 rounded-xl border p-4 text-left text-sm"
            style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
          >
            <div className="flex justify-between">
              <span style={{ color: palette.mutedText }}>Customer</span>
              <span className="font-medium">{completedOrder.shippingAddress?.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: palette.mutedText }}>Phone</span>
              <span className="font-medium">{completedOrder.shippingAddress?.phone}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: palette.mutedText }}>Payment</span>
              <span className="font-medium">{completedOrder.paymentMethod}</span>
            </div>
            <div className="flex justify-between border-t pt-2" style={{ borderColor: palette.borderColor }}>
              <span className="font-medium">Total Payable</span>
              <span className="font-semibold" style={{ color: palette.primaryColor }}>
                {formatPrice(completedOrder.totalAmount)}
              </span>
            </div>
          </div>
          {checkoutCfg.whatsappNumber && (
            <a
              href={`https://wa.me/${String(checkoutCfg.whatsappNumber).replace(/\D/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className={`mt-6 inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white transition hover:opacity-90 ${palette.radiusClass}`}
              style={{ backgroundColor: '#15803D' }}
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
      className="relative min-h-screen pb-24 sm:pb-12 antialiased"
      style={{
        backgroundColor: palette.bgColor,
        color: palette.textColor,
        fontFamily: palette.bodyFontFamily,
      }}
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
                allowMultiSelect={allowMultiSelect}
                selectedPackagesMap={selectedPkgMap}
                selectedPackageEntries={selectedPackageEntries}
                onTogglePackage={handleTogglePackage}
                onChangePackageQuantity={handleChangePackageQuantity}
                effectiveSelectedPkg={effectiveSelectedPkg}
                packageQuantity={packageQuantity}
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
          className="border-t px-4 py-7 text-center text-xs"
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
              className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-700 text-white shadow-md transition hover:scale-105"
            >
              <MessageCircle className="h-5 w-5" />
            </a>
          )}
          {checkoutCfg.callNumber && (
            <a
              href={`tel:${checkoutCfg.callNumber}`}
              title="Call Order Hotline"
              className="flex h-11 w-11 items-center justify-center rounded-full text-white shadow-md transition hover:scale-105"
              style={{ backgroundColor: palette.primaryColor }}
            >
              <Phone className="h-5 w-5" />
            </a>
          )}
        </div>
      )}

      {checkoutCfg.showStickyMobileBar !== false && !isPreview && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t px-4 py-2.5 shadow-lg sm:hidden"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <div>
            <p className="text-[11px]" style={{ color: palette.mutedText }}>
              {effectiveSelectedPkg?.name || 'Special Offer'}
            </p>
            <p className="text-base font-bold" style={{ color: palette.primaryColor }}>
              {formatPrice(grandTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={scrollToCheckout}
            className={`px-5 py-2.5 text-xs font-semibold text-white ${palette.radiusClass}`}
            style={{ backgroundColor: palette.primaryColor }}
          >
            {content.hero.ctaText || 'Order Now'}
          </button>
        </div>
      )}

      {showVideoModal && embedVideoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative w-full max-w-3xl overflow-hidden rounded-xl bg-black shadow-2xl">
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
