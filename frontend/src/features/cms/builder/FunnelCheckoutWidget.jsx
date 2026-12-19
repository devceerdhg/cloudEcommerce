import { useMemo, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { FunnelCheckoutSection } from '../../../components/funnel/FunnelCheckoutSection';

function getProductImageFromItem(item) {
  const prod = item?.productId;
  if (prod && typeof prod === 'object') {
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
  submittingOrder = false,
  onSubmitOrder,
  onFormInteract,
}) {
  const packages = useMemo(() => (Array.isArray(funnel?.packages) ? funnel.packages : []), [funnel]);
  const enabledBumps = useMemo(
    () => (Array.isArray(funnel?.orderBumps) ? funnel.orderBumps.filter((b) => b.enabled !== false) : []),
    [funnel]
  );

  const defaultPkg = packages.find((p) => p.isDefault) || packages[0] || null;
  const [selectedPkgId, setSelectedPkgId] = useState(defaultPkg?.id || '');
  const [packageQuantity, setPackageQuantity] = useState(1);
  const [activeBumpIds, setActiveBumpIds] = useState(() =>
    enabledBumps.filter((b) => b.preChecked).map((b) => b.id)
  );
  const [shippingZone, setShippingZone] = useState('INSIDE_DHAKA');
  const [paymentMethod, setPaymentMethod] = useState(
    funnel?.checkout?.allowCod === false ? 'SSLCOMMERZ' : 'COD'
  );
  const [formValues, setFormValues] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: 'Dhaka',
    notes: '',
    couponCode: '',
  });
  const [formErrors, setFormErrors] = useState({});

  const effectiveSelectedPkg =
    packages.find((p) => p.id === selectedPkgId) || defaultPkg || null;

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
    return {
      heading: content.heading || base.heading || 'Complete Your Order',
      subheading:
        content.subheading ||
        base.subheading ||
        'Select your package below and confirm delivery details in 30 seconds.',
      ctaText: content.ctaText || base.ctaText || 'Confirm Order Now',
      guaranteeText:
        content.guaranteeText ||
        base.guaranteeText ||
        '100% Authentic Product · Cash on Delivery Available · Easy Return',
      dhakaShippingFee: Number(base.dhakaShippingFee ?? 70),
      outsideDhakaShippingFee: Number(base.outsideDhakaShippingFee ?? 120),
      freeShippingAbove: Number(base.freeShippingAbove ?? 0),
      allowCod: base.allowCod !== false,
      allowSslcommerz: base.allowSslcommerz !== false,
      allowCoupon: base.allowCoupon !== false,
      showEmailField: Boolean(base.showEmailField),
      showNotesField: base.showNotesField !== false,
    };
  }, [funnel?.checkout, content]);

  const pkgOffer = Number(effectiveSelectedPkg?.offerPrice || 0);
  const pkgRegular = Number(effectiveSelectedPkg?.regularPrice || pkgOffer);
  const pkgSubtotal = pkgOffer * packageQuantity;
  const bumpsSubtotal = selectedBumpDocs.reduce((sum, b) => sum + Number(b.offerPrice || 0), 0);
  const orderSubtotal = pkgSubtotal + bumpsSubtotal;
  const totalSavings = Math.max(
    0,
    (pkgRegular - pkgOffer) * packageQuantity +
      selectedBumpDocs.reduce(
        (sum, b) => sum + Math.max(0, Number(b.regularPrice || 0) - Number(b.offerPrice || 0)),
        0
      )
  );

  const freeShippingUnlocked =
    Boolean(effectiveSelectedPkg?.freeShipping) ||
    (checkoutCfg.freeShippingAbove > 0 && orderSubtotal >= checkoutCfg.freeShippingAbove);

  const shippingFee = freeShippingUnlocked
    ? 0
    : shippingZone === 'INSIDE_DHAKA'
    ? checkoutCfg.dhakaShippingFee
    : checkoutCfg.outsideDhakaShippingFee;

  const grandTotal = orderSubtotal + shippingFee;

  const palette = useMemo(
    () => ({
      primaryColor: style.backgroundColor || funnel?.style?.primaryColor || '#1F171A',
      accentColor: funnel?.style?.accentColor || '#C25972',
      bgColor: funnel?.style?.bgColor || '#FAF7F5',
      surfaceColor: '#FFFFFF',
      textColor: style.color || '#1F171A',
      mutedText: '#6B5B61',
      borderColor: '#E6DCDF',
      softTint: '#F9EEF1',
    }),
    [style.backgroundColor, style.color, funnel?.style]
  );

  const handleCheckoutSubmit = (e) => {
    e?.preventDefault?.();
    if (isEditing) return;
    if (!effectiveSelectedPkg) {
      setFormErrors({ package: 'Please select a package.' });
      return;
    }
    const nextErrors = {};
    if (!formValues.fullName.trim()) nextErrors.fullName = 'Full name is required';
    const digits = formValues.phone.replace(/\D/g, '');
    if (digits.length < 10) nextErrors.phone = 'Enter a valid mobile number';
    if (!formValues.address.trim()) nextErrors.address = 'Delivery address is required';
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmitOrder?.({
      packageId: effectiveSelectedPkg.id,
      packageQuantity,
      orderBumpIds: activeBumpIds,
      shippingZone,
      paymentMethod,
      couponCode: formValues.couponCode?.trim() || undefined,
      shippingAddress: {
        fullName: formValues.fullName.trim(),
        phone: formValues.phone.trim(),
        email: formValues.email?.trim() || '',
        address: formValues.address.trim(),
        city: shippingZone === 'INSIDE_DHAKA' ? 'Dhaka' : formValues.city || 'Outside Dhaka',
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
    <div id="funnel-checkout" className={isEditing ? 'pointer-events-none' : ''}>
      <FunnelCheckoutSection
        layoutEngine={content.layoutVariant || 'clean-two-column'}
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
        effectivePaymentMethod={paymentMethod}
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
  );
}
