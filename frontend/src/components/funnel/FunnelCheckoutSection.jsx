import {
  Check,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { formatPrice } from '../../utils/formatPrice';
import { getBdPhoneError, isValidBdPhone, normalizeBdPhone } from '../../utils/bdPhone';

const getCheckoutVariant = (layoutEngine) => {
  if (layoutEngine === 'cartflows-vsl-longform' || layoutEngine === 'vsl-single-column') {
    return 'vsl-single-column';
  }
  if (layoutEngine === 'obsidian-cyber-tech' || layoutEngine === 'obsidian-vault') {
    return 'obsidian-vault';
  }
  if (
    layoutEngine === 'bento-modern-saas' ||
    layoutEngine === 'clinical-derma-lab' ||
    layoutEngine === 'bento-modular'
  ) {
    return 'bento-modular';
  }
  return 'clean-two-column';
};

export function FunnelCheckoutSection({
  layoutEngine,
  palette,
  checkoutCfg,
  packages,
  enabledBumps,
  allowMultiSelect = true,
  selectedPackagesMap = null,
  selectedPackageEntries = null,
  onTogglePackage,
  onChangePackageQuantity,
  effectiveSelectedPkg,
  setSelectedPkgId,
  packageQuantity,
  setPackageQuantity,
  activeBumpIds,
  toggleBump,
  selectedBumpDocs,
  shippingZone,
  setShippingZone,
  effectivePaymentMethod,
  setPaymentMethod,
  formValues,
  setFormValues,
  formErrors,
  orderSubtotal,
  pkgSubtotal,
  totalSavings,
  freeShippingUnlocked,
  shippingFee,
  grandTotal,
  submittingOrder,
  handleCheckoutSubmit,
  onFormInteract,
  getProductImageFromItem,
}) {
  const variant = getCheckoutVariant(layoutEngine);
  const isMultiMode = Boolean(allowMultiSelect && packages.length > 1);
  const activePkgMap =
    selectedPackagesMap && typeof selectedPackagesMap === 'object'
      ? selectedPackagesMap
      : effectiveSelectedPkg
        ? { [effectiveSelectedPkg.id]: packageQuantity || 1 }
        : {};
  const resolvedSummaryEntries = Array.isArray(selectedPackageEntries)
    ? selectedPackageEntries
    : effectiveSelectedPkg
      ? [
          {
            pkg: effectiveSelectedPkg,
            quantity: packageQuantity || 1,
            lineTotal: pkgSubtotal,
          },
        ]
      : [];

  const handleTogglePkg = (pkgId) => {
    if (onTogglePackage) {
      onTogglePackage(pkgId);
    } else if (setSelectedPkgId) {
      setSelectedPkgId(pkgId);
    }
    if (onFormInteract) onFormInteract();
  };

  const handleChangePkgQty = (pkgId, nextQty) => {
    const clamped = Math.max(1, Math.min(20, Number(nextQty) || 1));
    if (onChangePackageQuantity) {
      onChangePackageQuantity(pkgId, clamped);
    } else if (setPackageQuantity) {
      setPackageQuantity(clamped);
    }
  };

  const renderQtyControl = () =>
    effectiveSelectedPkg ? (
      <div
        className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs"
        style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
      >
        <span style={{ color: palette.mutedText }}>Qty:</span>
        <button
          type="button"
          onClick={() => setPackageQuantity((q) => Math.max(1, q - 1))}
          className="p-0.5 hover:opacity-70"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[18px] text-center font-semibold">{packageQuantity}</span>
        <button
          type="button"
          onClick={() => setPackageQuantity((q) => Math.min(20, q + 1))}
          className="p-0.5 hover:opacity-70"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    ) : null;

  const renderOrderBumps = () => {
    if (!enabledBumps.length) return null;
    return (
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: palette.mutedText }}>
          Optional Add-On Offer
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
              className="relative block cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed p-4 transition-all duration-200 hover:shadow-sm"
              style={{
                borderColor: checked ? palette.primaryColor : '#F59E0B',
                backgroundColor: checked ? palette.softTint : '#FFFBEB',
              }}
            >
              <span
                className="mb-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                style={{ backgroundColor: checked ? palette.primaryColor : '#D97706' }}
              >
                {bump.badgeText || 'One-Time Offer'}
              </span>
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition"
                  style={{
                    borderColor: checked ? palette.primaryColor : '#D97706',
                    backgroundColor: checked ? palette.primaryColor : '#FFFFFF',
                    color: '#FFFFFF',
                  }}
                >
                  {checked && <Check className="h-3.5 w-3.5" />}
                </span>
                {bumpImg && (
                  <img
                    src={bumpImg}
                    alt={bump.headline}
                    className="h-12 w-12 shrink-0 rounded-lg border object-cover"
                    style={{ borderColor: palette.borderColor }}
                  />
                )}
                <div className="min-w-0 flex-1 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {bump.headline || bump.productId?.title || 'Add This One-Time Offer'}
                    </span>
                    <span className="font-semibold" style={{ color: palette.primaryColor }}>
                      +{formatPrice(bumpOffer)}{' '}
                      {bumpRegular > bumpOffer && (
                        <span className="ml-1 text-xs font-normal line-through" style={{ color: palette.subtleText }}>
                          {formatPrice(bumpRegular)}
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-xs" style={{ color: palette.mutedText }}>
                    {bump.description ||
                      `Add ${bump.productId?.title || 'this item'} with zero extra shipping cost.`}
                  </p>
                </div>
              </div>
            </label>
          );
        })}
      </div>
    );
  };

  const renderShippingFields = () => {
    const fCfg = checkoutCfg.fields || {};
    const fLabel = (key, fallback) => fCfg[key]?.label || fallback;
    const fPh = (key, fallback) => (fCfg[key]?.placeholder !== undefined ? fCfg[key].placeholder : fallback);
    const fReq = (key) => Boolean(fCfg[key]?.required);
    return (
    <div className="space-y-4">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium" style={{ color: palette.mutedText }}>
            {fLabel('fullName', 'Full Name')} *
          </label>
          <input
            type="text"
            value={formValues.fullName}
            onChange={(e) => {
              setFormValues((v) => ({ ...v, fullName: e.target.value }));
              if (onFormInteract) onFormInteract();
            }}
            placeholder={fPh('fullName', 'e.g. Rahim Uddin')}
            className="h-11 w-full rounded-lg border px-3.5 text-sm outline-none transition focus:ring-1"
            style={{
              backgroundColor: palette.bgColor,
              borderColor: formErrors.fullName ? '#DC2626' : palette.borderColor,
            }}
          />
          {formErrors.fullName && <p className="mt-1 text-xs text-rose-500">{formErrors.fullName}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium" style={{ color: palette.mutedText }}>
            {fLabel('phone', 'Mobile Number (BD)')} *
          </label>
          {(() => {
            const phoneVal = formValues.phone || '';
            const liveErr = phoneVal ? getBdPhoneError(phoneVal) : '';
            const isPhoneValid = isValidBdPhone(phoneVal);
            return (
              <>
                <div
                  className="flex h-11 w-full overflow-hidden rounded-xl border transition focus-within:ring-1"
                  style={{
                    backgroundColor: palette.bgColor,
                    borderColor: formErrors.phone
                      ? '#DC2626'
                      : liveErr
                        ? '#D97706'
                        : isPhoneValid
                          ? '#16A34A'
                          : palette.borderColor,
                  }}
                >
                  <span
                    className="flex shrink-0 items-center border-r px-3 text-sm font-semibold"
                    style={{
                      borderColor: palette.borderColor,
                      backgroundColor: palette.surfaceColor,
                      color: palette.textColor,
                    }}
                  >
                    +88
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={18}
                    value={phoneVal}
                    onChange={(e) => {
                      const formatted = normalizeBdPhone(e.target.value);
                      setFormValues((v) => ({ ...v, phone: formatted }));
                      if (onFormInteract) onFormInteract();
                    }}
                    placeholder={fPh('phone', '017XXXXXXXX')}
                    className="w-full bg-transparent px-3.5 text-sm outline-none"
                  />
                </div>
                {formErrors.phone ? (
                  <p className="mt-1 text-xs text-rose-500">{formErrors.phone}</p>
                ) : liveErr ? (
                  <p className="mt-1 text-[11px] font-medium text-amber-700">{liveErr}</p>
                ) : isPhoneValid ? (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <Check className="h-3 w-3" /> Valid number (+88{phoneVal})
                  </p>
                ) : (
                  <p className="mt-1 text-[11px]" style={{ color: palette.subtleText }}>
                    11 digits starting with 012–019
                  </p>
                )}
              </>
            );
          })()}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium" style={{ color: palette.mutedText }}>
          {fLabel('street', 'Full Delivery Address')} *
        </label>
        <input
          type="text"
          value={formValues.street}
          onChange={(e) => setFormValues((v) => ({ ...v, street: e.target.value }))}
          placeholder={fPh('street', 'House, Road, Block, Thana & District')}
          className="h-11 w-full rounded-lg border px-3.5 text-sm outline-none transition focus:ring-1"
          style={{
            backgroundColor: palette.bgColor,
            borderColor: formErrors.street ? '#DC2626' : palette.borderColor,
          }}
        />
        {formErrors.street && <p className="mt-1 text-xs text-rose-500">{formErrors.street}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium" style={{ color: palette.mutedText }}>
          {fLabel('deliveryArea', 'Delivery Area')} *
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setShippingZone('DHAKA')}
            className="flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-3 text-left text-xs transition sm:text-sm"
            style={{
              borderColor: shippingZone === 'DHAKA' ? palette.primaryColor : palette.borderColor,
              backgroundColor: shippingZone === 'DHAKA' ? palette.softTint : palette.surfaceColor,
            }}
          >
            <span className="flex items-center gap-2">
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2"
                style={{ borderColor: shippingZone === 'DHAKA' ? palette.primaryColor : palette.borderColor }}
              >
                {shippingZone === 'DHAKA' && (
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.primaryColor }} />
                )}
              </span>
              <span className="font-semibold">{checkoutCfg.dhakaLabel || 'Dhaka City'}</span>
            </span>
            <span className="font-bold" style={{ color: palette.primaryColor }}>
              {freeShippingUnlocked ? 'Free' : formatPrice(checkoutCfg.dhakaShippingFee ?? 70)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShippingZone('OUTSIDE')}
            className="flex items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-3 text-left text-xs transition sm:text-sm"
            style={{
              borderColor: shippingZone === 'OUTSIDE' ? palette.primaryColor : palette.borderColor,
              backgroundColor: shippingZone === 'OUTSIDE' ? palette.softTint : palette.surfaceColor,
            }}
          >
            <span className="flex items-center gap-2">
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2"
                style={{ borderColor: shippingZone === 'OUTSIDE' ? palette.primaryColor : palette.borderColor }}
              >
                {shippingZone === 'OUTSIDE' && (
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.primaryColor }} />
                )}
              </span>
              <span className="font-semibold">{checkoutCfg.outsideDhakaLabel || 'Outside Dhaka'}</span>
            </span>
            <span className="font-bold" style={{ color: palette.primaryColor }}>
              {freeShippingUnlocked ? 'Free' : formatPrice(checkoutCfg.outsideDhakaShippingFee ?? 120)}
            </span>
          </button>
        </div>
        {formErrors.shippingZone && (
          <p className="mt-1.5 text-xs font-medium text-rose-500">{formErrors.shippingZone}</p>
        )}
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {checkoutCfg.showEmailField && (
          <div>
            <label className="mb-1.5 block text-xs font-medium" style={{ color: palette.mutedText }}>
              {fLabel('email', 'Email (Optional)')}{fReq('email') ? ' *' : ''}
            </label>
            <input
              type="email"
              required={fReq('email')}
              value={formValues.email}
              onChange={(e) => setFormValues((v) => ({ ...v, email: e.target.value }))}
              placeholder={fPh('email', 'you@example.com')}
              className="h-11 w-full rounded-lg border px-3.5 text-sm outline-none"
              style={{ backgroundColor: palette.bgColor, borderColor: palette.borderColor }}
            />
          </div>
        )}
        {checkoutCfg.allowCoupon !== false && (
          <div>
            <label className="mb-1.5 block text-xs font-medium" style={{ color: palette.mutedText }}>
              {fLabel('coupon', 'Coupon Code (Optional)')}{fReq('coupon') ? ' *' : ''}
            </label>
            <input
              type="text"
              required={fReq('coupon')}
              value={formValues.couponCode}
              onChange={(e) => setFormValues((v) => ({ ...v, couponCode: e.target.value.toUpperCase() }))}
              placeholder={fPh('coupon', 'SAVE10')}
              className="h-11 w-full rounded-lg border px-3.5 text-sm uppercase outline-none"
              style={{ backgroundColor: palette.bgColor, borderColor: palette.borderColor }}
            />
          </div>
        )}
        {checkoutCfg.showNotesField !== false && (
          <div className={!checkoutCfg.showEmailField && checkoutCfg.allowCoupon === false ? 'sm:col-span-2' : ''}>
            <label className="mb-1.5 block text-xs font-medium" style={{ color: palette.mutedText }}>
              {fLabel('notes', 'Order Notes / Size')}{fReq('notes') ? ' *' : ''}
            </label>
            <input
              type="text"
              required={fReq('notes')}
              value={formValues.notes}
              onChange={(e) => setFormValues((v) => ({ ...v, notes: e.target.value }))}
              placeholder={fPh('notes', 'Size, delivery note, etc.')}
              className="h-11 w-full rounded-lg border px-3.5 text-sm outline-none"
              style={{ backgroundColor: palette.bgColor, borderColor: palette.borderColor }}
            />
          </div>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium" style={{ color: palette.mutedText }}>
          Payment Method *
        </label>
        <div className={`grid gap-2.5 ${checkoutCfg.allowCod !== false && checkoutCfg.allowSslcommerz !== false ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
          {checkoutCfg.allowCod !== false && (
            <button
              type="button"
              onClick={() => setPaymentMethod('COD')}
              className="flex items-center gap-2.5 rounded-lg border px-3.5 py-3 text-left text-xs transition sm:text-sm"
              style={{
                borderColor: effectivePaymentMethod === 'COD' ? palette.primaryColor : palette.borderColor,
                backgroundColor: effectivePaymentMethod === 'COD' ? palette.softTint : 'transparent',
              }}
            >
              <Truck className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
              <div>
                <p className="font-medium">Cash on Delivery</p>
                <p className="text-[11px]" style={{ color: palette.subtleText }}>
                  Pay cash on arrival
                </p>
              </div>
            </button>
          )}
          {checkoutCfg.allowSslcommerz !== false && (
            <button
              type="button"
              onClick={() => setPaymentMethod('SSLCOMMERZ')}
              className="flex items-center gap-2.5 rounded-lg border px-3.5 py-3 text-left text-xs transition sm:text-sm"
              style={{
                borderColor:
                  effectivePaymentMethod === 'SSLCOMMERZ' ? palette.primaryColor : palette.borderColor,
                backgroundColor: effectivePaymentMethod === 'SSLCOMMERZ' ? palette.softTint : 'transparent',
              }}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
              <div>
                <p className="font-medium">bKash / Nagad / Card</p>
                <p className="text-[11px]" style={{ color: palette.subtleText }}>
                  Online payment
                </p>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
    );
  };

  const renderSummaryLines = () => (
    <>
      <div className="mt-4 space-y-2.5 text-sm">
        {resolvedSummaryEntries.map((entry) => (
          <div key={entry.pkg.id} className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-snug">
                {entry.pkg.name} {entry.quantity > 1 ? `× ${entry.quantity}` : ''}
              </p>
              {entry.pkg.subtitle && (
                <p className="text-xs" style={{ color: palette.mutedText }}>
                  {entry.pkg.subtitle}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="font-semibold tabular-nums">{formatPrice(entry.lineTotal)}</span>
              {isMultiMode && resolvedSummaryEntries.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleTogglePkg(entry.pkg.id)}
                  aria-label={`Remove ${entry.pkg.name}`}
                  className="rounded-full p-0.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}

        {selectedBumpDocs.map((b) => (
          <div key={b.id} className="flex items-start justify-between gap-2 text-xs sm:text-sm">
            <span style={{ color: palette.mutedText }}>
              + {b.headline || b.productId?.title}
            </span>
            <span className="font-medium">{formatPrice(b.offerPrice)}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-2 border-t pt-4 text-sm" style={{ borderColor: palette.borderColor }}>
        <div className="flex justify-between">
          <span style={{ color: palette.mutedText }}>Subtotal</span>
          <span className="font-medium">{formatPrice(orderSubtotal)}</span>
        </div>
        {totalSavings > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>Offer Savings</span>
            <span className="font-medium">−{formatPrice(totalSavings)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span style={{ color: palette.mutedText }}>Delivery</span>
          <span className="font-medium">
            {freeShippingUnlocked ? 'Free' : formatPrice(shippingFee)}
          </span>
        </div>
        <div
          className="flex items-center justify-between border-t pt-3 text-base font-bold sm:text-lg"
          style={{ borderColor: palette.borderColor }}
        >
          <span>Total</span>
          <span style={{ color: palette.primaryColor }}>{formatPrice(grandTotal)}</span>
        </div>
      </div>

      <button
        type="submit"
        disabled={submittingOrder}
        className={`mt-5 flex w-full items-center justify-center gap-2 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60 sm:text-base ${palette.radiusClass}`}
        style={{ backgroundColor: palette.primaryColor }}
      >
        <ShoppingBag className="h-4 w-4" />
        {submittingOrder
          ? 'Placing Order...'
          : `${checkoutCfg.ctaText || 'Confirm Order'} · ${formatPrice(grandTotal)}`}
      </button>

      <p
        className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px]"
        style={{ color: palette.subtleText }}
      >
        <Lock className="h-3 w-3 shrink-0" />
        <span>{checkoutCfg.guaranteeText || 'Authentic Product · Cash on Delivery'}</span>
      </p>
    </>
  );

  const renderPackageGrid = (columnsClass = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3') => {
    if (packages.length === 0) {
      return (
        <div
          className="mt-3 rounded-xl border border-dashed p-6 text-center text-sm"
          style={{ borderColor: palette.borderColor, color: palette.mutedText }}
        >
          No product packages configured yet. Add packages under “Packages & Bumps” in Admin.
        </div>
      );
    }

    const autoCols =
      packages.length === 1
        ? 'grid grid-cols-1 gap-3'
        : packages.length === 2
          ? 'grid grid-cols-1 gap-3 sm:grid-cols-2'
          : columnsClass;

    const selectedCount = resolvedSummaryEntries.length;

    return (
      <div className="mt-3">
        {isMultiMode && (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span style={{ color: palette.mutedText }}>
              You can select one or multiple items
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{
                backgroundColor: palette.softTint,
                color: palette.primaryColor,
                border: `1px solid ${palette.borderColor}`,
              }}
            >
              {selectedCount} selected
            </span>
          </div>
        )}

        <div className={`${autoCols} pt-2`}>
          {packages.map((pkg) => {
            const isSelected = Boolean(activePkgMap[pkg.id]);
            const qty = Number(activePkgMap[pkg.id] || 1);
            const pkgImg = pkg.imageUrl || getProductImageFromItem(pkg.items?.[0]);
            const regular = Number(pkg.regularPrice || 0);
            const offer = Number(pkg.offerPrice || 0);
            const saveAmt = regular > offer ? regular - offer : 0;

            return (
              <div
                key={pkg.id}
                role={isMultiMode ? 'checkbox' : 'radio'}
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => handleTogglePkg(pkg.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTogglePkg(pkg.id);
                  }
                }}
                className={`relative flex cursor-pointer flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 sm:p-4 ${
                  pkg.badgeText ? 'mt-1.5' : ''
                } ${isSelected ? 'ring-1' : ''}`}
                style={{
                  borderColor: isSelected ? palette.primaryColor : palette.borderColor,
                  '--tw-ring-color': isSelected ? palette.primaryColor : 'transparent',
                  backgroundColor: isSelected ? palette.softTint : palette.surfaceColor,
                  boxShadow: isSelected
                    ? `0 8px 22px -14px ${palette.primaryColor}`
                    : '0 1px 2px rgba(15,23,42,0.03)',
                }}
              >
                {pkg.badgeText && (
                  <span
                    className="absolute -top-2.5 right-3 z-10 rounded-full px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white shadow-xs"
                    style={{ backgroundColor: palette.accentColor }}
                  >
                    {pkg.badgeText}
                  </span>
                )}

                <div className="flex items-start gap-3">
                  {pkgImg ? (
                    <div className="relative shrink-0">
                      <img
                        src={pkgImg}
                        alt={pkg.name}
                        className="h-16 w-16 rounded-xl border bg-white object-cover sm:h-14 sm:w-14"
                        style={{ borderColor: palette.borderColor }}
                      />
                      <span
                        className={`absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center shadow-xs ring-2 ring-white transition ${
                          isMultiMode ? 'rounded-md border' : 'rounded-full border'
                        }`}
                        style={{
                          borderColor: isSelected ? palette.primaryColor : palette.borderColor,
                          backgroundColor: isSelected ? palette.primaryColor : '#FFFFFF',
                          color: '#FFFFFF',
                        }}
                      >
                        {isSelected && <Check className="h-3 w-3" strokeWidth={2.8} />}
                      </span>
                    </div>
                  ) : (
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center transition ${
                        isMultiMode ? 'rounded-md border-2' : 'rounded-full border'
                      }`}
                      style={{
                        borderColor: isSelected ? palette.primaryColor : palette.borderColor,
                        backgroundColor: isSelected ? palette.primaryColor : 'transparent',
                        color: '#FFFFFF',
                      }}
                    >
                      {isSelected && <Check className="h-3 w-3" strokeWidth={2.8} />}
                    </span>
                  )}

                  <div className="min-w-0 flex-1 pr-1">
                    <p
                      className={`text-[13px] font-semibold leading-snug sm:text-sm ${
                        pkg.badgeText ? 'pt-0.5' : ''
                      }`}
                      style={{ color: palette.textColor }}
                    >
                      {pkg.name}
                    </p>
                    {(pkg.subtitle || pkg.freeShipping || saveAmt > 0) && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {pkg.subtitle && (
                          <span className="text-[11px] leading-tight" style={{ color: palette.mutedText }}>
                            {pkg.subtitle}
                          </span>
                        )}
                        {pkg.freeShipping ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Free Delivery
                          </span>
                        ) : saveAmt > 0 ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Save {formatPrice(saveAmt)}
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5"
                  style={{ borderColor: palette.borderColor }}
                >
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                    <span className="text-base font-bold tabular-nums" style={{ color: palette.textColor }}>
                      {formatPrice(offer)}
                    </span>
                    {regular > offer && (
                      <span className="text-xs line-through tabular-nums" style={{ color: palette.subtleText }}>
                        {formatPrice(regular)}
                      </span>
                    )}
                  </div>

                  {isSelected && (
                    <span
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border bg-white px-1 text-xs font-bold shadow-2xs"
                      style={{ borderColor: palette.borderColor }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleChangePkgQty(pkg.id, qty - 1);
                        }}
                        aria-label={`Decrease quantity for ${pkg.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-100 active:scale-95"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[18px] text-center tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleChangePkgQty(pkg.id, qty + 1);
                        }}
                        aria-label={`Increase quantity for ${pkg.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-100 active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /* 1. Single-Column CartFlows VSL Checkout */
  if (variant === 'vsl-single-column') {
    return (
      <section id="funnel-checkout" className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
        <div
          className="overflow-hidden rounded-2xl border p-6 shadow-sm sm:p-9"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
        >
          <div className="border-b pb-5 text-center" style={{ borderColor: palette.borderColor }}>
            <h2
              className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              {checkoutCfg.heading || 'Complete Your Order'}
            </h2>
            {checkoutCfg.subheading?.trim() ? (
              <p className="mt-1.5 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
                {checkoutCfg.subheading}
              </p>
            ) : null}
          </div>

          <form onSubmit={handleCheckoutSubmit} className="mt-6 space-y-6">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: palette.mutedText }}>
                1. Select Package
              </h3>
              {renderPackageGrid('grid grid-cols-1 gap-3')}
            </div>

            {renderOrderBumps()}

            <div className="space-y-4 border-t pt-5" style={{ borderColor: palette.borderColor }}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: palette.mutedText }}>
                2. Delivery Information
              </h3>
              {renderShippingFields()}
            </div>

            <div
              className="rounded-xl border p-5"
              style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
            >
              <h3 className="text-sm font-semibold">Order Summary</h3>
              {renderSummaryLines()}
            </div>
          </form>
        </div>
      </section>
    );
  }

  /* 2. Bento Modular Separated Checkout */
  if (variant === 'bento-modular') {
    return (
      <section id="funnel-checkout" className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="space-y-4">
          <div
            className="rounded-2xl border p-6 sm:p-8"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
                  style={{ fontFamily: palette.headingFontFamily }}
                >
                  {checkoutCfg.heading || 'Select Your Package'}
                </h2>
                {checkoutCfg.subheading?.trim() ? (
                  <p className="mt-1 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
                    {checkoutCfg.subheading}
                  </p>
                ) : null}
              </div>
            </div>
            {renderPackageGrid('grid gap-3 sm:grid-cols-2 lg:grid-cols-3')}
          </div>

          <form onSubmit={handleCheckoutSubmit} className="grid gap-4 lg:grid-cols-12">
            <div
              className="space-y-6 rounded-2xl border p-6 sm:p-8 lg:col-span-7"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              {renderOrderBumps()}
              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: palette.mutedText }}>
                  Delivery Details
                </h3>
                {renderShippingFields()}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                className="sticky top-6 rounded-2xl border p-6"
                style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
              >
                <h3 className="text-base font-semibold">Order Summary</h3>
                {renderSummaryLines()}
              </div>
            </div>
          </form>
        </div>
      </section>
    );
  }

  /* 3. Clean Unified 2-Column Checkout (Obsidian / Editorial / Apothecary / Orchard / Gourmet / Book) */
  return (
    <section id="funnel-checkout" className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <div
        className="rounded-2xl border p-6 sm:p-10"
        style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-6" style={{ borderColor: palette.borderColor }}>
          <div>
            <h2
              className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}
              style={{ fontFamily: palette.headingFontFamily }}
            >
              {checkoutCfg.heading || 'Complete Your Order'}
            </h2>
            {checkoutCfg.subheading?.trim() ? (
              <p className="mt-1.5 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
                {checkoutCfg.subheading}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: palette.mutedText }}>
            1. Choose Your Package
          </h3>
          {renderPackageGrid('grid gap-3 sm:grid-cols-2 lg:grid-cols-3')}
        </div>

        <form onSubmit={handleCheckoutSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {renderOrderBumps()}
            <div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: palette.mutedText }}>
                2. Delivery & Payment
              </h3>
              {renderShippingFields()}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              className="sticky top-6 rounded-xl border p-6"
              style={{ borderColor: palette.borderColor, backgroundColor: palette.bgColor }}
            >
              <h3 className="text-base font-semibold">Order Summary</h3>
              {renderSummaryLines()}
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
