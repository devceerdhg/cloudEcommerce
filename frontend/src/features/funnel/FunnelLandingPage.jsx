import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import { funnelApi } from '../../api/funnel.api';
import { paymentApi } from '../../api/payment.api';
import { FunnelRenderer } from '../../components/funnel/FunnelRenderer';
import { PageBuilderRenderer } from '../cms/builder/PageBuilderRenderer';
import { captureAttributionFromUrl, getAttributionSnapshot, trackEvent } from '../../utils/tracker';

export function FunnelLandingPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const previewParam = searchParams.get('preview') === '1' ? { preview: '1' } : {};

  const { data, isLoading, isError } = useQuery({
    queryKey: ['funnel', 'public', slug, searchParams.get('preview') || ''],
    queryFn: () => funnelApi.getFunnelBySlug(slug, previewParam),
    enabled: Boolean(slug),
    retry: 1,
  });

  const funnel = data?.funnel || null;
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const viewTrackedRef = useRef(false);
  const checkoutTrackedRef = useRef(false);

  // SEO Meta & Page Title management
  useEffect(() => {
    if (!funnel) return undefined;
    const prevTitle = document.title;
    const nextTitle = funnel.seo?.metaTitle || funnel.title || 'Special Offer';
    document.title = nextTitle;

    let metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') || '';
    if (funnel.seo?.metaDescription) {
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        document.head.appendChild(metaDesc);
      }
      metaDesc.setAttribute('content', funnel.seo.metaDescription);
    }

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
    };
  }, [funnel]);

  // Capture attribution & fire ViewContent once per funnel load
  useEffect(() => {
    if (!funnel || viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    captureAttributionFromUrl(funnel.slug);

    const defaultPkg =
      (funnel.packages || []).find((p) => p.isDefault) ||
      (funnel.packages || [])[0] ||
      null;
    const firstProd = defaultPkg?.items?.[0]?.productId;

    trackEvent('ViewContent', {
      content_type: 'product',
      content_name: funnel.title,
      content_ids: firstProd?._id ? [firstProd._id] : [funnel._id],
      value: Number(defaultPkg?.offerPrice || 0),
      currency: 'BDT',
    });
  }, [funnel]);

  const handleFormInteract = () => {
    if (!funnel || checkoutTrackedRef.current) return;
    checkoutTrackedRef.current = true;
    const defaultPkg =
      (funnel.packages || []).find((p) => p.isDefault) ||
      (funnel.packages || [])[0] ||
      null;
    trackEvent('InitiateCheckout', {
      content_name: funnel.title,
      value: Number(defaultPkg?.offerPrice || 0),
      currency: 'BDT',
    });
  };

  const handleSubmitOrder = async (payload) => {
    if (!funnel) return;
    setSubmitting(true);
    try {
      const attribution = getAttributionSnapshot({ checkoutUrl: window.location.href });
      const selectedPkg = (funnel.packages || []).find((p) => p.id === payload.packageId);
      trackEvent('AddPaymentInfo', {
        value: Number(selectedPkg?.offerPrice || 0) * Number(payload.packageQuantity || 1),
        paymentMethod: payload.paymentMethod,
        userHint: {
          fullName: payload.shippingAddress.fullName,
          phone: payload.shippingAddress.phone,
          email: payload.shippingAddress.email || '',
          city: payload.shippingAddress.city || 'Dhaka',
        },
      });

      const res = await funnelApi.placeFunnelOrder(funnel.slug, {
        ...payload,
        attribution,
      });

      if (res.requiresPayment) {
        const paymentInit = await paymentApi.initSSLCommerz(res.order.orderNumber);
        window.location.href = paymentInit.gatewayUrl;
        return;
      }

      toast.success('Order confirmed successfully!');
      if (funnel.checkout?.thankYouMode === 'INLINE_THANK_YOU') {
        setCompletedOrder(res.order);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate(`/order-success/${res.order.orderNumber}`, { replace: true });
      }
    } catch (err) {
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Order request timed out. Please try again.'
          : err.response?.data?.message || err.message || 'Unable to place order';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] px-4 py-14">
        <div className="mx-auto max-w-5xl animate-pulse space-y-6">
          <div className="h-8 w-3/4 rounded-xl bg-stone-200" />
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="h-12 rounded-xl bg-stone-200" />
              <div className="h-24 rounded-xl bg-stone-200" />
              <div className="h-12 w-48 rounded-full bg-stone-200" />
            </div>
            <div className="h-80 rounded-3xl bg-stone-200" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !funnel) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FDFBF7] px-4 text-center text-[#261D1E]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-serif text-3xl font-semibold">Offer Page Unavailable</h1>
        <p className="mt-2 max-w-md text-sm text-stone-600">
          This landing page may have expired or been paused. Explore our latest collections in the main store.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#8E4C52] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#733B40]"
        >
          <ArrowLeft className="h-4 w-4" /> Visit Main Store
        </Link>
      </div>
    );
  }

  const hasBuilderSections =
    Array.isArray(funnel.builderData?.sections) && funnel.builderData.sections.length > 0;

  if (hasBuilderSections) {
    if (completedOrder) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F5] px-4 py-16 text-center text-[#1F171A]">
          <div className="max-w-lg rounded-3xl border border-[#E6DCDF] bg-white p-8 shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold">
              {funnel.checkout?.thankYouHeadline || 'Thank You! Your Order Is Confirmed'}
            </h1>
            <p className="mt-2 text-sm text-[#6B5B61]">
              {funnel.checkout?.thankYouMessage ||
                'Our team will verify and dispatch your parcel shortly.'}
            </p>
            <p className="mt-4 rounded-xl bg-[#FAF7F5] px-4 py-2 font-mono text-xs font-semibold text-[#1F171A]">
              Order #{completedOrder.orderNumber}
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C25972]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Visit Main Store
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen w-full" style={{ backgroundColor: funnel.builderData?.pageSettings?.background || '#FAF7F5' }}>
        <PageBuilderRenderer
          builderData={funnel.builderData}
          pageId={funnel._id}
          pageSlug={funnel.slug}
          previewMode="desktop"
          isEditing={false}
          funnelContext={{
            funnel,
            submittingOrder: submitting,
            onSubmitOrder: handleSubmitOrder,
            onFormInteract: handleFormInteract,
          }}
        />
      </div>
    );
  }

  return (
    <FunnelRenderer
      funnel={funnel}
      submittingOrder={submitting}
      completedOrder={completedOrder}
      onSubmitOrder={handleSubmitOrder}
      onFormInteract={handleFormInteract}
    />
  );
}
