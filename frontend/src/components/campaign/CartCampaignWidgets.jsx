import {
  AlertTriangle,
  CheckCircle2,
  Gift,
  Lock,
  Plus,
  Sparkles,
  Truck,
  Unlock,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';

export function CheckoutBlockersBanner({ blockers = [] }) {
  if (!blockers || blockers.length === 0) return null;
  return (
    <div className="space-y-2 rounded-2xl border border-rose-brand/40 bg-rose-tint p-3.5 text-xs text-ink">
      <div className="flex items-center gap-2 font-bold text-rose-deep">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>Checkout Condition Required</span>
      </div>
      <ul className="space-y-1.5">
        {blockers.map((b, idx) => (
          <li key={`${b.campaignId}-${idx}`} className="space-y-1">
            <p className="leading-relaxed text-ink">{b.message}</p>
            {b.minRequired > 0 && b.currentAmount !== undefined && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                <div
                  className="h-full rounded-full bg-rose-brand transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((b.currentAmount / b.minRequired) * 100))}%`,
                  }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OrderBumpsSection({
  orderBumps = [],
  nominalUnlocks = [],
  bogoNotices = [],
  progressNotices = [],
  context = 'cart', // 'cart' | 'checkout'
  onAddProduct,
  addingId = null,
}) {
  const visibleBumps = orderBumps.filter((b) =>
    context === 'checkout' ? b.showInCheckout !== false : b.showInCart !== false
  );
  const visibleNominal = nominalUnlocks.filter((n) => !n.inCart);
  const visibleBogo = bogoNotices.filter((b) => b.earnedRewardUnits > 0 && !b.rewardInCart);

  if (
    visibleBumps.length === 0 &&
    visibleNominal.length === 0 &&
    visibleBogo.length === 0 &&
    progressNotices.length === 0
  ) {
    return null;
  }

  return (
    <div className="space-y-3">
      {/* Progress Notices */}
      {progressNotices.map((notice) => (
        <div
          key={notice.campaignId}
          className="space-y-1.5 rounded-2xl border border-line bg-rose-tint/55 p-3 text-xs"
        >
          <div className="flex items-center justify-between gap-2 font-semibold text-ink">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-rose-brand shrink-0" />
              {notice.message}
            </span>
            <Link
              to={`/campaign/${notice.slug}`}
              className="shrink-0 font-bold text-rose-brand hover:underline"
            >
              View
            </Link>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-rose-brand transition-all"
              style={{ width: `${notice.progressPct}%` }}
            />
          </div>
        </div>
      ))}

      {/* BOGO Earned Reward Claim */}
      {visibleBogo.map((bogo) => (
        <div
          key={bogo.campaignId}
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-brand/35 bg-rose-tint/70 p-3.5 text-xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={bogo.rewardProduct?.image || DEFAULT_PRODUCT_IMAGE}
              alt={bogo.rewardProduct?.title}
              className="h-12 w-10 shrink-0 rounded-lg object-cover bg-white"
            />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-deep">
                <Gift className="h-3 w-3" /> BOGO Reward Unlocked
              </span>
              <p className="truncate font-semibold text-ink">{bogo.rewardProduct?.title}</p>
              <p className="text-[11px] text-ink-muted">
                Get {bogo.earnedRewardUnits} unit(s) at{' '}
                {bogo.getDiscountPercent === 100 ? 'FREE' : `${bogo.getDiscountPercent}% OFF`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={addingId === bogo.rewardProduct?._id}
            onClick={() => onAddProduct && onAddProduct(bogo.rewardProduct)}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-ink px-3.5 text-[11px] font-bold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
          >
            <Plus className="h-3.5 w-3.5" /> Claim
          </button>
        </div>
      ))}

      {/* Nominal Unlock Offers */}
      {visibleNominal.map((nom) => (
        <div
          key={nom.campaignId}
          className="rounded-2xl border border-dashed border-rose-brand/50 bg-white p-3.5 text-xs shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <img
              src={nom.product?.image || DEFAULT_PRODUCT_IMAGE}
              alt={nom.product?.title}
              className="h-14 w-12 shrink-0 rounded-xl object-cover bg-canvas"
            />
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-brand">
                {nom.unlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                {nom.unlocked ? 'Unlocked Nominal Offer' : 'Conditional Offer'}
              </span>
              <p className="truncate font-semibold text-ink">{nom.headline}</p>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="text-sm font-bold text-rose-brand">
                  {nom.specialPrice === 0 ? 'FREE' : formatPrice(nom.specialPrice)}
                </span>
                {nom.regularPrice > nom.specialPrice && (
                  <span className="text-[11px] text-ink-muted line-through">
                    {formatPrice(nom.regularPrice)}
                  </span>
                )}
              </div>
              {!nom.unlocked && nom.remainingToUnlock > 0 && (
                <p className="mt-1 text-[11px] text-ink-muted">
                  Add {formatPrice(nom.remainingToUnlock)} more in regular items to unlock.
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!nom.unlocked || addingId === nom.product?._id}
              onClick={() => onAddProduct && onAddProduct(nom.product)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-rose-brand px-3.5 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-rose-deep disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{nom.unlocked ? 'Add' : 'Locked'}</span>
            </button>
          </div>
        </div>
      ))}

      {/* Order Bumps */}
      {visibleBumps.map((bump) => (
        <div
          key={bump.campaignId}
          className="rounded-2xl border border-rose-brand/40 bg-gradient-to-r from-rose-tint/70 to-white p-3.5 text-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-rose-deep">
              <Sparkles className="h-3.5 w-3.5" /> Special Order Bump
            </span>
            {bump.savingsPercent > 0 && (
              <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-canvas">
                Save {bump.savingsPercent}%
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <img
              src={bump.product?.image || DEFAULT_PRODUCT_IMAGE}
              alt={bump.product?.title}
              className="h-14 w-12 shrink-0 rounded-xl border border-line bg-white object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-ink">{bump.headline}</p>
              <p className="line-clamp-1 text-[11px] text-ink-muted">{bump.description}</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-sm font-bold text-rose-brand">
                  {formatPrice(bump.specialPrice)}
                </span>
                {bump.regularPrice > bump.specialPrice && (
                  <span className="text-[11px] text-ink-muted line-through">
                    {formatPrice(bump.regularPrice)}
                  </span>
                )}
              </div>
            </div>

            {bump.inCart ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-700 border border-line">
                <CheckCircle2 className="h-3.5 w-3.5" /> Added
              </span>
            ) : (
              <button
                type="button"
                disabled={!bump.unlocked || addingId === bump.product?._id}
                onClick={() => onAddProduct && onAddProduct(bump.product)}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-ink px-4 text-[11px] font-bold uppercase tracking-wider text-canvas transition hover:bg-rose-brand disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{bump.unlocked ? 'Add Bump' : `Min ৳${bump.minSpend}`}</span>
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AppliedCampaignsSummaryRows({
  appliedCampaigns = [],
  freeShippingUnlocked = false,
}) {
  if ((!appliedCampaigns || appliedCampaigns.length === 0) && !freeShippingUnlocked) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      {appliedCampaigns.map((c) => (
        <div key={c.campaignId} className="flex justify-between text-xs font-medium text-rose-brand">
          <span className="flex items-center gap-1.5 truncate">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span className="truncate">{c.title}</span>
          </span>
          <span className="shrink-0 font-semibold">-{formatPrice(c.discountAmount)}</span>
        </div>
      ))}
      {freeShippingUnlocked && (
        <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
          <span className="flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5" /> Campaign Free Shipping
          </span>
          <span>UNLOCKED</span>
        </div>
      )}
    </div>
  );
}
