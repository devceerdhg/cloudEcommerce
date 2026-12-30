import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Package, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import { FunnelCheckoutSection } from '../../../components/funnel/FunnelCheckoutSection';
import { getBdPhoneError, normalizeBdPhone } from '../../../utils/bdPhone';
import { detectShippingZoneFromAddress } from '../../../utils/bdAddressZone';
import { useAdminMockStore } from '../../../store/adminMockStore';
import {
  captureAbandonedCheckout,
  fetchRecoveryCheckout,
  saveRecoveryToken,
} from '../../../utils/abandonedCartTracker';
import { getAttributionSnapshot } from '../../../utils/tracker';

function getProductImageFromItem(item) {
  const prod = item?.productId;
  if (prod && typeof prod === 'object') {
    if (item?.variantId && Array.isArray(prod.variants)) {
      const matchedVar = prod.variants.find((v) => String(v._id) === String(item.variantId));
      if (matchedVar?.imageUrl) return matchedVar.imageUrl;
    }
    const primary = Array.isArray(prod.images)
      ? prod.images.find((img) => img && typeof img === 'object' && img.isPrimary)
      : null;
    if (primary?.url) return primary.url;
    const first = prod.images?.[0];
    return typeof first === 'string' ? first : first?.url || '';
  }
  return '';
}

export function FunnelCheckoutWidget({
  content = {},
  style = {},
  funnel = null,
  isEditing = false,
  isPreview = false,
  submittingOrder = false,
  onSubmitOrder,
  onFormInteract,
  onOpenFunnelSetup,
}) {
  const packages = useMemo(
    () => (Array.isArray(funnel?.packages) ? funnel.packages : []),
    [funnel]
  );
  const enabledBumps = useMemo(
    () =>
      Array.isArray(funnel?.orderBumps)
        ? funnel.orderBumps.filter((b) => b.enabled !== false)
        : [],
    [funnel]
  );

  const defaultPkg = packages.find((p) => p.isDefault) || packages[0] || null;
  const allowMultiSelect = funnel?.checkout?.allowMultiSelect !== false;
  const [selectedPkgMap, setSelectedPkgMap] = useState(() =>
    defaultPkg ? { [defaultPkg.id]: 1 } : {}
  );
  const [activeBumpIds, setActiveBumpIds] = useState(() =>
    enabledBumps.filter((b) => b.preChecked).map((b) => b.id)
  );
  const paymentGateways = useAdminMockStore((s) => s.paymentGateways || []);
  const deliveryMethods = useAdminMockStore((s) => s.deliveryMethods || []);
  const standardMethod = useMemo(
    () => deliveryMethods.find((m) => m.id === 'STANDARD') || null,
    [deliveryMethods]
  );
  const storeCodEnabled =
    paymentGateways.length === 0 ||
    paymentGateways.some((g) => String(g.id || '').toLowerCase() === 'cod' && g.enabled !== false);
  const storeOnlineEnabled = paymentGateways.some(
    (g) => ['sslcommerz', 'bkash', 'nagad'].includes(String(g.id || '').toLowerCase()) && g.enabled !== false
  );
  const [shippingZone, setShippingZone] = useState(() => {
    const def = funnel?.checkout?.defaultShippingZone;
    return def === 'OUTSIDE' || def === 'DHAKA' ? def : '';
  });
  useEffect(() => {
    const def = funnel?.checkout?.defaultShippingZone;
    if (def === 'OUTSIDE' || def === 'DHAKA') {
      setShippingZone(def);
    } else if (def === 'NONE') {
      setShippingZone('');
    }
  }, [funnel?.checkout?.defaultShippingZone]);
  const [paymentMethod, setPaymentMethod] = useState(
    funnel?.checkout?.allowCod === false ? 'SSLCOMMERZ' : 'COD'
  );
  const [formValues, setFormValues] = useState({
    fullName: '',
    phone: '',
    email: '',
    street: '',
    city: '',
    notes: '',
    couponCode: '',
  });
  const [formErrors, setFormErrors] = useState({});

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

  // Sync selected packages & pre-checked bumps when funnel data loads or updates inside builder
  useEffect(() => {
    if (!packages.length) {
      setSelectedPkgMap({});
      return;
    }
    const validIds = new Set(packages.map((p) => p.id));
    setSelectedPkgMap((prev) => {
      const next = {};
      Object.entries(prev || {}).forEach(([id, qty]) => {
        if (validIds.has(id)) next[id] = Math.max(1, Math.min(20, Number(qty) || 1));
      });
      const keys = Object.keys(next);
      if (keys.length === 0) {
        const fallbackId = defaultPkg?.id || packages[0].id;
        return { [fallbackId]: 1 };
      }
      if (!allowMultiSelect && keys.length > 1) {
        return { [keys[0]]: next[keys[0]] };
      }
      return next;
    });
  }, [packages, defaultPkg?.id, allowMultiSelect]);

  useEffect(() => {
    const validIds = new Set(enabledBumps.map((b) => b.id));
    setActiveBumpIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id));
      if (kept.length > 0) return kept;
      return enabledBumps.filter((b) => b.preChecked).map((b) => b.id);
    });
  }, [enabledBumps]);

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
    if (entries.length === 0 && defaultPkg) {
      const offer = Number(defaultPkg.offerPrice || 0);
      const regular = Number(defaultPkg.regularPrice || offer);
      entries.push({ pkg: defaultPkg, quantity: 1, lineTotal: offer, regularTotal: regular });
    }
    return entries;
  }, [packages, selectedPkgMap, defaultPkg]);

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
  };

  const handleChangePackageQuantity = (pkgId, nextQty) => {
    const clamped = Math.max(1, Math.min(20, Number(nextQty) || 1));
    setSelectedPkgMap((prev) => ({
      ...(prev || {}),
      [pkgId]: clamped,
    }));
  };

  const toggleBump = (id) => {
    setActiveBumpIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedBumpDocs = useMemo(
    () => enabledBumps.filter((b) => activeBumpIds.includes(b.id)),
    [enabledBumps, activeBumpIds]
  );

  const checkoutCfg = useMemo(() => {
    const base = funnel?.checkout || {};
    const resolvedSubheading =
      content.subheading !== undefined
        ? content.subheading
        : base.subheading !== undefined
          ? base.subheading
          : '';
    return {
      heading: content.heading || base.heading || 'Complete Your Order',
      subheading: resolvedSubheading,
      ctaText: content.ctaText || base.ctaText || 'Confirm Order Now',
      guaranteeText:
        content.guaranteeText ||
        base.guaranteeText ||
        '100% Authentic Product · Cash on Delivery Available · Easy Return',
      dhakaShippingFee: Number(base.dhakaShippingFee ?? standardMethod?.feeDhaka ?? 70),
      outsideDhakaShippingFee: Number(
        base.outsideDhakaShippingFee ?? standardMethod?.feeOutside ?? 120
      ),
      freeShippingAbove: Number(base.freeShippingAbove ?? standardMethod?.freeAbove ?? 0),
      defaultShippingZone:
        base.defaultShippingZone === 'OUTSIDE' || base.defaultShippingZone === 'DHAKA'
          ? base.defaultShippingZone
          : 'NONE',
      dhakaLabel: base.dhakaLabel || 'Dhaka City',
      outsideDhakaLabel: base.outsideDhakaLabel || 'Outside Dhaka',
      fields: base.fields || {},
      allowCod: base.allowCod !== false && storeCodEnabled,
      allowSslcommerz: base.allowSslcommerz !== false && storeOnlineEnabled,
      allowCoupon: base.allowCoupon !== false,
      allowMultiSelect: base.allowMultiSelect !== false,
      showEmailField: Boolean(base.showEmailField),
      showNotesField: base.showNotesField !== false,
    };
  }, [funnel?.checkout, content, standardMethod, storeCodEnabled, storeOnlineEnabled]);

  const effectivePaymentMethod = useMemo(() => {
    if (paymentMethod === 'COD' && !checkoutCfg.allowCod && checkoutCfg.allowSslcommerz) {
      return 'SSLCOMMERZ';
    }
    if (paymentMethod === 'SSLCOMMERZ' && !checkoutCfg.allowSslcommerz && checkoutCfg.allowCod) {
      return 'COD';
    }
    return paymentMethod;
  }, [paymentMethod, checkoutCfg.allowCod, checkoutCfg.allowSslcommerz]);

  const pkgSubtotal = selectedPackageEntries.reduce((sum, e) => sum + e.lineTotal, 0);
  const pkgRegularTotal = selectedPackageEntries.reduce((sum, e) => sum + e.regularTotal, 0);
  const bumpsSubtotal = selectedBumpDocs.reduce((sum, b) => sum + Number(b.offerPrice || 0), 0);
  const orderSubtotal = pkgSubtotal + bumpsSubtotal;
  const totalSavings = Math.max(
    0,
    (pkgRegularTotal - pkgSubtotal) +
      selectedBumpDocs.reduce(
        (sum, b) => sum + Math.max(0, Number(b.regularPrice || 0) - Number(b.offerPrice || 0)),
        0
      )
  );

  const freeShippingUnlocked =
    selectedPackageEntries.some((e) => Boolean(e.pkg.freeShipping)) ||
    (checkoutCfg.freeShippingAbove > 0 && orderSubtotal >= checkoutCfg.freeShippingAbove);

  const shippingFee = freeShippingUnlocked || !shippingZone
    ? 0
    : shippingZone === 'DHAKA'
    ? checkoutCfg.dhakaShippingFee
    : checkoutCfg.outsideDhakaShippingFee;

  const grandTotal = orderSubtotal + shippingFee;

  // Restore saved form & package selections on /lp/:slug?recover=<token>
  useEffect(() => {
    if (isEditing || isPreview || typeof window === 'undefined') return undefined;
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
          setActiveBumpIds(rec.bumpIds);
        }
        const c = rec.customer || {};
        setFormValues((prev) => ({
          ...prev,
          fullName: c.fullName || prev.fullName,
          phone: c.phone ? normalizeBdPhone(c.phone) : prev.phone,
          email: c.email || prev.email,
          street: c.street || prev.street,
          city: c.city || prev.city,
          couponCode: rec.couponCode || prev.couponCode,
        }));
        const detectedRec = detectShippingZoneFromAddress(c.street || '', c.city || '');
        if (detectedRec) {
          setShippingZone(detectedRec.zone);
        } else if (c.city && c.city.toLowerCase() !== 'dhaka') {
          setShippingZone('OUTSIDE');
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, isPreview, funnel?.slug]);

  // Debounced live drop-off capture on builder/raw_html funnel checkout forms
  useEffect(() => {
    if (isEditing || isPreview || !funnel?.slug) return undefined;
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
    isEditing,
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

  const isDarkVault =
    content.layoutVariant === 'obsidian-cyber-tech' ||
    content.layoutVariant === 'obsidian-vault';

  const radiusClass = useMemo(() => {
    const r = content.buttonRadius || funnel?.style?.buttonRadius || 'rounded';
    if (r === 'pill') return 'rounded-full';
    if (r === 'sharp') return 'rounded-none';
    return 'rounded-xl';
  }, [content.buttonRadius, funnel?.style?.buttonRadius]);

  const palette = useMemo(
    () => ({
      primaryColor:
        style.backgroundColor ||
        content.primaryColor ||
        funnel?.style?.primaryColor ||
        '#1F171A',
      accentColor: content.accentColor || funnel?.style?.accentColor || '#C25972',
      bgColor: isDarkVault ? '#0B0F17' : funnel?.style?.bgColor || '#FAF7F5',
      surfaceColor: isDarkVault ? '#111827' : funnel?.style?.surfaceColor || '#FFFFFF',
      textColor: style.color || (isDarkVault ? '#F9FAFB' : '#1F171A'),
      mutedText: isDarkVault ? '#9CA3AF' : '#6B5B61',
      subtleText: isDarkVault ? '#6B7280' : '#8A7980',
      borderColor: isDarkVault ? '#1F2937' : '#E6DCDF',
      softTint: isDarkVault ? 'rgba(194, 89, 114, 0.16)' : '#F9EEF1',
      radiusClass,
      headingFontClass: 'font-serif',
    }),
    [
      style.backgroundColor,
      style.color,
      content.primaryColor,
      content.accentColor,
      funnel?.style,
      isDarkVault,
      radiusClass,
    ]
  );

  const handleCheckoutSubmit = (e) => {
    e?.preventDefault?.();
    if (isEditing || submittingOrder) return;

    if (!effectiveSelectedPkg) {
      setFormErrors({ package: 'Please select a package.' });
      toast.error('Please select a product package first');
      return;
    }

    const nextErrors = {};
    if (!formValues.fullName || formValues.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name';
    }
    const phoneErr = getBdPhoneError(formValues.phone);
    if (phoneErr) {
      nextErrors.phone = phoneErr;
    }
    if (!formValues.street || formValues.street.trim().length < 4) {
      nextErrors.street = 'Please enter your full delivery address';
    }
    const detectedOnSubmit = detectShippingZoneFromAddress(formValues.street, formValues.city);
    const resolvedZone = shippingZone || detectedOnSubmit?.zone || '';
    if (!resolvedZone) {
      nextErrors.shippingZone = 'Please select your delivery area (Inside Dhaka or Outside Dhaka)';
    }
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (isPreview && funnel?.status !== 'ACTIVE') {
      toast('Preview mode: Publish funnel to ACTIVE to accept live orders.', {
        icon: '👁️',
      });
      return;
    }

    const normalizedPhone = normalizeBdPhone(formValues.phone);
    const resolvedCity =
      detectedOnSubmit?.city ||
      formValues.city?.trim() ||
      (resolvedZone === 'DHAKA' ? 'Dhaka' : 'Outside Dhaka');

    onSubmitOrder?.({
      packageId: selectedPackageEntries[0].pkg.id,
      packageQuantity: selectedPackageEntries[0].quantity,
      selectedPackages: selectedPackageEntries.map((e) => ({
        packageId: e.pkg.id,
        quantity: e.quantity,
      })),
      bumpIds: activeBumpIds,
      shippingZone: resolvedZone,
      paymentMethod: effectivePaymentMethod,
      couponCode: formValues.couponCode?.trim() || null,
      shippingAddress: {
        fullName: formValues.fullName.trim(),
        phone: normalizedPhone,
        email: formValues.email?.trim() || '',
        street: formValues.street.trim(),
        city: resolvedCity,
      },
      notes: formValues.notes?.trim() || '',
    });
  };

  if (!funnel) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-[#C25972]/50 bg-[#F9EEF1] p-8 text-center">
        <ShoppingBag className="mx-auto h-7 w-7 text-[#C25972]" />
        <p className="mt-2 font-serif text-lg font-bold text-[#1F171A]">
          Funnel Checkout Widget
        </p>
        <p className="mt-1 text-xs text-[#6B5B61]">
          This widget works exclusively inside Funnel Pages and connects directly to your funnel packages, order bumps, and checkout rules.
        </p>
      </div>
    );
  }

  return (
    <div id="funnel-checkout">
      {isEditing && packages.length === 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>No product packages linked yet.</strong> Add store products, bundle tiers &amp; shipping fees so customers can place orders.
            </span>
          </div>
          {onOpenFunnelSetup && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenFunnelSetup();
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#1F171A] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#C25972]"
            >
              <Package className="h-3.5 w-3.5" /> Configure Packages &amp; Checkout
            </button>
          )}
        </div>
      )}

      <div className={isEditing ? 'pointer-events-none select-none' : ''}>
        <FunnelCheckoutSection
          layoutEngine={content.layoutVariant || 'clean-two-column'}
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
      </div>
    </div>
  );
}
