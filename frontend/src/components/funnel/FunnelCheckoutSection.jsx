import {
  Check,
  Crown,
  Lock,
  Minus,
  Plus,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import { formatPrice } from '../../utils/formatPrice';

const getCheckoutVariant = (layoutEngine) => {
  if (layoutEngine === 'cartflows-vsl-longform') return 'vsl-single-column';
  if (layoutEngine === 'obsidian-cyber-tech') return 'obsidian-vault';
  if (layoutEngine === 'royal-heritage-crest' || layoutEngine === 'maison-editorial-magazine') {
    return 'royal-concierge';
  }
  if (layoutEngine === 'bento-modern-saas' || layoutEngine === 'clinical-derma-lab') {
    return 'bento-modular';
  }
  return 'receipt-ticket';
};

export function FunnelCheckoutSection({
  layoutEngine,
  palette,
  checkoutCfg,
  packages,
  enabledBumps,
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
  const isOrchard = layoutEngine === 'orchard-harvest-poster';
  const isGourmet = layoutEngine === 'gourmet-kitchen-zine';
  const isBook = layoutEngine === 'editorial-book-academy';
  const isClinical = layoutEngine === 'clinical-derma-lab';

  const renderQtyControl = () =>
    effectiveSelectedPkg ? (
      <div
        className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
        style={{ borderColor: palette.borderColor, backgroundColor: palette.surfaceColor }}
      >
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
    ) : null;

  const renderOrderBumps = () => {
    if (!enabledBumps.length) return null;
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider sm:text-base">
          {variant === 'vsl-single-column'
            ? 'Wait! Add Exclusive One-Time Offer(s)'
            : '2. Special One-Time Add-On Offers (Optional)'}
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
                borderColor: checked ? palette.accentColor : '#F59E0B',
                backgroundColor: checked ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.05)',
              }}
            >
              <div
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-extrabold"
                style={{
                  backgroundColor: checked ? palette.accentColor : 'rgba(245, 158, 11, 0.2)',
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
                  <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] uppercase text-white">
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
                    {bump.description ||
                      `Add ${bump.productId?.title || 'this companion item'} at exclusive funnel savings.`}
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
    );
  };

  const renderShippingFields = () => (
    <div className="space-y-4">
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
            <label className="mb-1 block text-xs font-semibold">Order Notes / Size / Variant</label>
            <input
              type="text"
              value={formValues.notes}
              onChange={(e) => setFormValues((v) => ({ ...v, notes: e.target.value }))}
              placeholder="Size, preferred delivery window, etc."
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
              style={{ backgroundColor: palette.bgColor, borderColor: palette.borderColor }}
            />
          </div>
        )}
      </div>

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
                <p className="text-[11px]" style={{ color: palette.mutedText }}>
                  Pay cash at your doorstep
                </p>
              </div>
            </button>
          )}
          {checkoutCfg.allowSslcommerz !== false && (
            <button
              type="button"
              onClick={() => setPaymentMethod('SSLCOMMERZ')}
              className="flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left text-xs font-semibold transition sm:text-sm"
              style={{
                borderColor:
                  effectivePaymentMethod === 'SSLCOMMERZ' ? palette.primaryColor : palette.borderColor,
                backgroundColor: effectivePaymentMethod === 'SSLCOMMERZ' ? palette.softTint : 'transparent',
              }}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: palette.primaryColor }} />
              <div>
                <p>bKash / Nagad / Card</p>
                <p className="text-[11px]" style={{ color: palette.mutedText }}>
                  Secure online gateway
                </p>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const renderSummaryLines = () => (
    <>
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
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-600">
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
          <div className="flex justify-between text-emerald-500">
            <span>Bundle & Offer Savings</span>
            <span className="font-bold">−{formatPrice(totalSavings)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span style={{ color: palette.mutedText }}>Delivery Fee</span>
          <span className="font-semibold">
            {freeShippingUnlocked ? (
              <span className="font-bold text-emerald-500">FREE</span>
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

      <p
        className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px]"
        style={{ color: palette.mutedText }}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        <span>{checkoutCfg.guaranteeText || '100% Authentic Guaranteed · Easy Replacement'}</span>
      </p>
    </>
  );

  const renderPackageGrid = (columnsClass = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3') => {
    if (packages.length === 0) {
      return (
        <div
          className="mt-3 rounded-2xl border border-dashed p-6 text-center text-sm"
          style={{ borderColor: palette.borderColor, color: palette.mutedText }}
        >
          No product packages configured yet. Add packages under the “Packages & Bumps” tab in Admin.
        </div>
      );
    }

    return (
      <div className={`mt-4 ${columnsClass}`}>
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
                backgroundColor: isSelected ? palette.softTint : palette.surfaceColor,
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

              <div
                className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
                style={{ borderColor: palette.borderColor }}
              >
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
    );
  };

  /* ── ARCHITECTURE A: VSL SINGLE-COLUMN CARTFLOWS PRO FUNNEL ── */
  if (variant === 'vsl-single-column') {
    return (
      <section id="funnel-checkout" className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <div
          className="overflow-hidden rounded-3xl border-4 shadow-2xl"
          style={{ backgroundColor: palette.surfaceColor, borderColor: palette.primaryColor }}
        >
          <div className="px-6 py-5 text-center text-white" style={{ backgroundColor: palette.primaryColor }}>
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest">
              <Zap className="h-4 w-4" /> Step 1 Of 1 — Instant Priority Order Form
            </p>
            <h2 className={`mt-1 text-2xl sm:text-3xl ${palette.headingFontClass}`}>
              {checkoutCfg.heading || 'Claim Your Offer Below'}
            </h2>
          </div>

          <form onSubmit={handleCheckoutSubmit} className="space-y-6 p-5 sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold uppercase tracking-wider">1. Select Your Package</h3>
                {renderQtyControl()}
              </div>
              {renderPackageGrid('grid grid-cols-1 gap-3')}
            </div>

            {renderOrderBumps()}

            <div className="space-y-4 border-t pt-5" style={{ borderColor: palette.borderColor }}>
              <h3 className="text-sm font-extrabold uppercase tracking-wider">2. Where Should We Deliver?</h3>
              {renderShippingFields()}
            </div>

            <div
              className="rounded-2xl border p-5"
              style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
            >
              <h3 className="text-sm font-extrabold uppercase tracking-wider">Order Summary</h3>
              {renderSummaryLines()}
            </div>
          </form>
        </div>
      </section>
    );
  }

  /* ── ARCHITECTURE B: OBSIDIAN CYBER TECH VAULT CONFIGURATOR ── */
  if (variant === 'obsidian-vault') {
    return (
      <section id="funnel-checkout" className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div
          className="relative overflow-hidden rounded-3xl border p-5 shadow-2xl sm:p-9"
          style={{
            backgroundColor: palette.surfaceColor,
            borderColor: palette.accentColor,
            boxShadow: `0 0 60px -20px ${palette.accentColor}`,
          }}
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: palette.borderColor }}>
            <div>
              <span
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest"
                style={{ borderColor: palette.accentColor, color: palette.accentColor }}
              >
                <Zap className="h-3.5 w-3.5" /> Hardware Drop Configurator
              </span>
              <h2 className={`mt-2 text-2xl sm:text-4xl ${palette.headingFontClass}`}>
                {checkoutCfg.heading || 'Configure Your Edition'}
              </h2>
            </div>
            {renderQtyControl()}
          </div>

          {renderPackageGrid('grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3')}

          <form onSubmit={handleCheckoutSubmit} className="mt-8 grid gap-7 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              {renderOrderBumps()}
              <div className="space-y-4">
                <h3 className="font-mono text-xs font-bold uppercase tracking-widest" style={{ color: palette.accentColor }}>
                  {'// Dispatch Coordinates'}
                </h3>
                {renderShippingFields()}
              </div>
            </div>
            <div className="lg:col-span-5">
              <div
                className="sticky top-6 rounded-2xl border p-6"
                style={{ borderColor: palette.accentColor, backgroundColor: palette.bgColor }}
              >
                <h3 className="font-mono text-sm font-bold uppercase tracking-wider" style={{ color: palette.accentColor }}>
                  Order Manifest
                </h3>
                {renderSummaryLines()}
              </div>
            </div>
          </form>
        </div>
      </section>
    );
  }

  /* ── ARCHITECTURE C: ROYAL CONCIERGE & MAISON EDITORIAL DOUBLE-FRAME ── */
  if (variant === 'royal-concierge') {
    return (
      <section id="funnel-checkout" className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div
          className="rounded-[28px] border-2 p-2 shadow-xl"
          style={{ borderColor: palette.accentColor, backgroundColor: palette.surfaceColor }}
        >
          <div className="rounded-[22px] border p-5 sm:p-9" style={{ borderColor: palette.borderColor }}>
            <div className="text-center">
              <p
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em]"
                style={{ color: palette.accentColor }}
              >
                <Crown className="h-4 w-4" /> Private Concierge Checkout
              </p>
              <h2 className={`mt-2 text-2xl sm:text-4xl ${palette.headingFontClass}`}>
                {checkoutCfg.heading || 'Reserve Your Collection'}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
                {checkoutCfg.subheading}
              </p>
            </div>

            <div className="mt-7 flex items-center justify-between">
              <h3 className="font-serif text-base font-bold sm:text-lg">I. Select Your Edition</h3>
              {renderQtyControl()}
            </div>
            {renderPackageGrid('grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3')}

            <form onSubmit={handleCheckoutSubmit} className="mt-8 grid gap-7 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                {renderOrderBumps()}
                <div>
                  <h3 className="mb-3 font-serif text-base font-bold sm:text-lg">
                    II. Guest Delivery Details
                  </h3>
                  {renderShippingFields()}
                </div>
              </div>
              <div className="lg:col-span-5">
                <div
                  className="sticky top-6 rounded-2xl border-2 p-6"
                  style={{ borderColor: palette.accentColor, backgroundColor: palette.bgColor }}
                >
                  <h3 className="font-serif text-lg font-bold">Order Portfolio</h3>
                  {renderSummaryLines()}
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>
    );
  }

  /* ── ARCHITECTURE D: MODULAR DETACHED BENTO CHECKOUT ── */
  if (variant === 'bento-modular') {
    return (
      <section id="funnel-checkout" className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="space-y-4">
          {/* Card 1: Top Package Tray */}
          <div
            className="rounded-3xl border p-5 shadow-sm sm:p-7"
            style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-white"
                  style={{ backgroundColor: palette.primaryColor }}
                >
                  <Sparkles className="h-3 w-3" /> {isClinical ? 'Clinical Supply Step 1' : 'Step 01 · Choose Tier'}
                </span>
                <h2 className={`mt-2 text-2xl sm:text-3xl ${palette.headingFontClass}`}>
                  {checkoutCfg.heading || 'Select Your Package'}
                </h2>
              </div>
              {renderQtyControl()}
            </div>
            {renderPackageGrid('grid gap-3 sm:grid-cols-2 lg:grid-cols-3')}
          </div>

          {/* Card 2 + Card 3 Detached Split */}
          <form onSubmit={handleCheckoutSubmit} className="grid gap-4 lg:grid-cols-12">
            <div
              className="space-y-6 rounded-3xl border p-5 shadow-sm sm:p-7 lg:col-span-7"
              style={{ backgroundColor: palette.surfaceColor, borderColor: palette.borderColor }}
            >
              {renderOrderBumps()}
              <div>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wider sm:text-base">
                  Step 02 · Express Shipping Form
                </h3>
                {renderShippingFields()}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                className="sticky top-6 rounded-3xl border-2 p-6 shadow-md"
                style={{ backgroundColor: palette.surfaceColor, borderColor: palette.primaryColor }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold">Live Order Total</h3>
                  <Lock className="h-4 w-4" style={{ color: palette.primaryColor }} />
                </div>
                {renderSummaryLines()}
              </div>
            </div>
          </form>
        </div>
      </section>
    );
  }

  /* ── ARCHITECTURE E: ARTISANAL RECEIPT / KITCHEN / BOOK TICKET CHECKOUT ── */
  return (
    <section id="funnel-checkout" className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <div
        className="overflow-hidden rounded-3xl border-2 shadow-xl"
        style={{ backgroundColor: palette.surfaceColor, borderColor: palette.primaryColor }}
      >
        {(isOrchard || isGourmet || isBook) && (
          <div
            className="grid grid-cols-3 border-b text-center text-[11px] font-bold uppercase tracking-wider sm:text-xs"
            style={{ borderColor: palette.borderColor, backgroundColor: palette.softTint }}
          >
            <div className="border-r py-3" style={{ borderColor: palette.borderColor, color: palette.primaryColor }}>
              1. Pick {isOrchard ? 'Crate' : isGourmet ? 'Jar Set' : isBook ? 'Edition' : 'Pack'}
            </div>
            <div className="border-r py-3" style={{ borderColor: palette.borderColor }}>
              2. Add Extras
            </div>
            <div className="py-3">3. Cash on Delivery</div>
          </div>
        )}

        <div className="p-5 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className={`text-2xl sm:text-3xl ${palette.headingFontClass}`}>
                {checkoutCfg.heading || 'Complete Your Order Below'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: palette.mutedText }}>
                {checkoutCfg.subheading}
              </p>
            </div>
            {renderQtyControl()}
          </div>

          {renderPackageGrid('grid gap-3 sm:grid-cols-2 lg:grid-cols-3')}

          <form onSubmit={handleCheckoutSubmit} className="mt-8 grid gap-7 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              {renderOrderBumps()}
              <div>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wider sm:text-base">
                  Delivery Address & Payment
                </h3>
                {renderShippingFields()}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                className="sticky top-6 rounded-2xl border-2 border-dashed p-5 sm:p-6"
                style={{ borderColor: palette.primaryColor, backgroundColor: palette.bgColor }}
              >
                <div className="flex items-center justify-between border-b border-dashed pb-3" style={{ borderColor: palette.borderColor }}>
                  <h3 className="flex items-center gap-2 text-base font-extrabold">
                    <ReceiptText className="h-4 w-4" style={{ color: palette.primaryColor }} />
                    Order Receipt
                  </h3>
                  <span className="font-mono text-[11px]" style={{ color: palette.mutedText }}>
                    BDT (৳)
                  </span>
                </div>
                {renderSummaryLines()}
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
