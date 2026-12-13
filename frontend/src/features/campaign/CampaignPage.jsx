import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { campaignApi } from '../../api/campaign.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useCartCampaignEvaluation } from '../../hooks/useCartCampaignEvaluation';
import { CampaignLandingView } from '../../components/campaign/CampaignLandingView';
import { CheckoutBlockersBanner } from '../../components/campaign/CartCampaignWidgets';
import { captureAttributionFromUrl, trackEvent } from '../../utils/tracker';

export function CampaignPage() {
  const { slug } = useParams();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { items, subtotal, addItem, openDrawer } = useCartStore();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['campaign', 'slug', slug],
    queryFn: () => campaignApi.getCampaignBySlug(slug),
    enabled: Boolean(slug),
  });

  const { data: cartEval } = useCartCampaignEvaluation(items, {
    campaignSlug: slug,
    enabled: true,
  });

  const campaign = data?.campaign;
  const products = data?.products || [];
  const isCurrentlyActive = data?.isCurrentlyActive;

  useEffect(() => {
    if (!campaign?._id) return;
    captureAttributionFromUrl(campaign.slug);
    trackEvent('ViewCampaign', {
      campaignSlug: campaign.slug,
      campaignTitle: campaign.title,
      items: products.slice(0, 10).map((p) => ({
        id: p._id,
        sku: p.sku || p._id,
        name: p.title,
        brand: p.brand || '',
        price: p.discountPrice ?? p.basePrice ?? 0,
        quantity: 1,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign?._id]);

  const normalizeProductForCart = (prod) => ({
    ...prod,
    images:
      prod.images && prod.images.length > 0
        ? prod.images
        : prod.image
          ? [{ url: prod.image, isPrimary: true }]
          : [],
  });

  const handleAddProduct = async (prod) => {
    try {
      const normalized = normalizeProductForCart(prod);
      const firstVariant = normalized.variants?.[0] || null;
      await addItem({ product: normalized, variant: firstVariant, quantity: 1 }, isAuthenticated);
      queryClient.invalidateQueries({ queryKey: ['campaigns', 'evaluate'] });
      toast.success(`${prod.title} added to bag`);
      openDrawer();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add item');
    }
  };

  const handleAddBundle = async (bundleProducts) => {
    try {
      for (const prod of bundleProducts) {
        const normalized = normalizeProductForCart(prod);
        const firstVariant = normalized.variants?.[0] || null;
        await addItem({ product: normalized, variant: firstVariant, quantity: 1 }, isAuthenticated);
      }
      queryClient.invalidateQueries({ queryKey: ['campaigns', 'evaluate'] });
      toast.success('Bundle items added to bag!');
      openDrawer();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add bundle');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 py-4">
        <div className="h-72 animate-pulse rounded-3xl bg-line/60" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-line/50" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !campaign) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-12 text-center">
        <Sparkles className="mx-auto h-10 w-10 text-rose-brand" />
        <h1 className="mt-3 font-serif text-3xl font-semibold text-ink">Campaign Not Found</h1>
        <p className="mt-2 text-sm text-ink-muted">
          This campaign may have ended or been moved. Explore our other curated deals!
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/campaigns"
            className="rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas hover:bg-rose-brand"
          >
            All Campaigns
          </Link>
          <Link
            to="/shop"
            className="rounded-full border border-line px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink hover:border-ink"
          >
            Shop All
          </Link>
        </div>
      </div>
    );
  }

  if (!isCurrentlyActive && campaign.design?.expiredAction === 'HIDE_OFFER') {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-12 text-center">
        <h1 className="font-serif text-3xl font-semibold text-ink">This Offer Has Ended</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Check back soon or browse our active campaigns and latest arrivals.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-wider text-canvas hover:bg-rose-brand"
        >
          <ArrowLeft className="h-4 w-4" /> Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <Link to="/campaigns" className="inline-flex items-center gap-1.5 font-semibold hover:text-rose-brand">
          <ArrowLeft className="h-3.5 w-3.5" /> All Campaigns
        </Link>
        {!isCurrentlyActive && (
          <span className="rounded-full bg-rose-tint px-3 py-1 font-bold text-rose-deep">
            Campaign Preview / Inactive
          </span>
        )}
      </div>

      {cartEval?.checkoutBlockers?.length > 0 && (
        <CheckoutBlockersBanner blockers={cartEval.checkoutBlockers} />
      )}

      <CampaignLandingView
        campaign={campaign}
        products={products}
        cartEvaluation={cartEval}
        cartSubtotal={subtotal}
        onAddProduct={handleAddProduct}
        onClaimSpecial={handleAddProduct}
        onAddBundle={handleAddBundle}
      />
    </div>
  );
}
