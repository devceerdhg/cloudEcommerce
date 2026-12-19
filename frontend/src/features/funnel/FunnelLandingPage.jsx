import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Eye,
  LayoutTemplate,
  MessageCircle,
  Phone,
  ShoppingBag,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { funnelApi } from '../../api/funnel.api';
import { paymentApi } from '../../api/payment.api';
import { FunnelRenderer } from '../../components/funnel/FunnelRenderer';
import { PageBuilderRenderer } from '../cms/builder/PageBuilderRenderer';
import { FunnelCheckoutWidget } from '../cms/builder/FunnelCheckoutWidget';
import { formatPrice } from '../../utils/formatPrice';
import {
  captureAttributionFromUrl,
  getAttributionSnapshot,
  trackEvent,
} from '../../utils/tracker';

export function FunnelLandingPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isPreviewParam = searchParams.get('preview') === '1';
  const previewParam = isPreviewParam ? { preview: '1' } : {};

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

  const defaultPkg = useMemo(
    () =>
      (funnel?.packages || []).find((p) => p.isDefault) ||
      (funnel?.packages || [])[0] ||
      null,
    [funnel?.packages]
  );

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

    const firstProd = defaultPkg?.items?.[0]?.productId;

    trackEvent('ViewContent', {
      content_type: 'product',
      content_name: funnel.title,
      content_ids: firstProd?._id ? [firstProd._id] : [funnel._id],
      value: Number(defaultPkg?.offerPrice || 0),
      currency: 'BDT',
    });
  }, [funnel, defaultPkg]);

  const handleFormInteract = () => {
    if (!funnel || checkoutTrackedRef.current) return;
    checkoutTrackedRef.current = true;
    trackEvent('InitiateCheckout', {
      content_name: funnel.title,
      value: Number(defaultPkg?.offerPrice || 0),
      currency: 'BDT',
    });
  };

  const scrollToCheckout = () => {
    handleFormInteract();
    const el = document.getElementById('funnel-checkout');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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
      <div className="min-h-screen bg-[#FAF7F5] px-4 py-14">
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F5] px-4 text-center text-[#1F171A]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F9EEF1] text-[#C25972]">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-serif text-3xl font-semibold">Offer Page Unavailable</h1>
        <p className="mt-2 max-w-md text-sm text-[#6B5B61]">
          This landing page may have expired or been paused. Explore our latest collections in the main store.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1F171A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#C25972]"
        >
          <ArrowLeft className="h-4 w-4" /> Visit Main Store
        </Link>
      </div>
    );
  }

  if (funnel.renderMode === 'raw_html' && funnel.rawHtml) {
    const attachLiveCheckout = funnel.content?.attachLiveCheckout !== false;
    const rawHtmlStr = String(funnel.rawHtml || '');

    const markerRegex =
      /<!--\s*FUNNEL_CHECKOUT\s*-->|\{\{\s*FUNNEL_CHECKOUT\s*\}\}|<div\b[^>]*data-funnel-checkout(?:\s*=\s*["'][^"']*["'])?[^>]*>[\s\S]*?<\/div>/i;

    let topHtml = rawHtmlStr;
    let bottomHtml = '';
    let hasInlineCheckout = false;

    if (attachLiveCheckout) {
      const match = rawHtmlStr.match(markerRegex);
      if (match && typeof match.index === 'number') {
        hasInlineCheckout = true;
        const headMatch = rawHtmlStr.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
        const headInner = headMatch ? headMatch[1] : '';
        const bodyOpenMatch = rawHtmlStr.match(/<body\b[^>]*>/i);
        const bodyTag = bodyOpenMatch ? bodyOpenMatch[0] : '<body>';
        const bodyStart = bodyOpenMatch ? bodyOpenMatch.index + bodyOpenMatch[0].length : 0;
        const bodyCloseIdx = rawHtmlStr.toLowerCase().lastIndexOf('</body>');
        const bodyEnd = bodyCloseIdx !== -1 ? bodyCloseIdx : rawHtmlStr.length;

        const markerStart = match.index;
        const markerEnd = match.index + match[0].length;
        const beforePart = rawHtmlStr.slice(bodyStart, Math.max(bodyStart, markerStart));
        const afterPart = rawHtmlStr.slice(Math.min(bodyEnd, markerEnd), bodyEnd);

        topHtml = `<!DOCTYPE html><html lang="en"><head>${headInner}</head>${bodyTag}${beforePart}</body></html>`;
        bottomHtml = afterPart.trim()
          ? `<!DOCTYPE html><html lang="en"><head>${headInner}</head>${bodyTag}${afterPart}</body></html>`
          : '';
      }
    }

    const bindIframeLoad = (e) => {
      try {
        const doc = e.currentTarget.contentDocument;
        if (doc?.documentElement) {
          e.currentTarget.style.height = `${Math.max(
            60,
            doc.documentElement.scrollHeight + 8
          )}px`;
          if (attachLiveCheckout) {
            doc.addEventListener('click', (ev) => {
              const anchor = ev.target?.closest?.('a[href="#funnel-checkout"]');
              if (anchor) {
                ev.preventDefault();
                document
                  .getElementById('live-funnel-checkout')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }
            });
          }
        }
      } catch {
        // ignore
      }
    };

    const checkoutEl = attachLiveCheckout ? (
      <section
        id="live-funnel-checkout"
        className="border-y border-[#E6DCDF] bg-[#FAF7F5] px-4 py-12 sm:px-6"
      >
        <div className="mx-auto max-w-5xl">
          <FunnelCheckoutWidget
            content={{
              heading: 'Complete Your Order',
              subheading: 'Select your package and confirm delivery details below.',
              ctaText: 'Confirm Order Now',
            }}
            funnel={funnel}
            isPreview={isPreviewParam && funnel.status !== 'ACTIVE'}
            submittingOrder={submitting}
            onSubmitOrder={handleSubmitOrder}
            onFormInteract={handleFormInteract}
          />
        </div>
      </section>
    ) : null;

    return (
      <div className="min-h-screen w-full bg-white">
        {(isPreviewParam || funnel.status !== 'ACTIVE') && (
          <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <Eye className="h-3.5 w-3.5 text-amber-700" />
              <span>
                Preview Mode — Status: <strong>{funnel.status}</strong>
              </span>
            </div>
            <Link
              to={`/admin/funnels/html-editor/${funnel._id}`}
              className="inline-flex items-center gap-1 rounded-full bg-[#1F171A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#C25972]"
            >
              <Code2 className="h-3 w-3" /> Edit in HTML Studio
            </Link>
          </div>
        )}

        <iframe
          title={funnel.title || 'Landing Page'}
          srcDoc={topHtml}
          sandbox="allow-same-origin allow-popups allow-forms"
          onLoad={bindIframeLoad}
          className="block w-full border-0 bg-white"
        />

        {checkoutEl}

        {hasInlineCheckout && bottomHtml && (
          <iframe
            title={`${funnel.title || 'Landing Page'} Bottom`}
            srcDoc={bottomHtml}
            sandbox="allow-same-origin allow-popups allow-forms"
            onLoad={bindIframeLoad}
            className="block w-full border-0 bg-white"
          />
        )}
      </div>
    );
  }

  const hasBuilderSections =
    Array.isArray(funnel.builderData?.sections) && funnel.builderData.sections.length > 0;

  if (hasBuilderSections) {
    if (completedOrder) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F5] px-4 py-16 text-center text-[#1F171A]">
          <div className="w-full max-w-lg rounded-3xl border border-[#E6DCDF] bg-white p-7 shadow-sm sm:p-9">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold">
              {funnel.checkout?.thankYouHeadline || 'Thank You! Your Order Is Confirmed'}
            </h1>
            <p className="mt-2 text-sm text-[#6B5B61]">
              {funnel.checkout?.thankYouMessage ||
                'Our team will verify and dispatch your parcel shortly.'}
            </p>

            <div className="mt-5 space-y-2 rounded-2xl border border-[#E6DCDF] bg-[#FAF7F5] p-4 text-left text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#6B5B61]">Order Number</span>
                <span className="font-mono font-bold text-[#1F171A]">
                  #{completedOrder.orderNumber}
                </span>
              </div>
              {completedOrder.totalAmount !== undefined && (
                <div className="flex items-center justify-between">
                  <span className="text-[#6B5B61]">Payable Total</span>
                  <span className="font-bold text-[#C25972]">
                    {formatPrice(completedOrder.totalAmount)}
                  </span>
                </div>
              )}
              {completedOrder.paymentMethod && (
                <div className="flex items-center justify-between">
                  <span className="text-[#6B5B61]">Payment Method</span>
                  <span className="font-semibold text-[#1F171A]">
                    {completedOrder.paymentMethod === 'COD'
                      ? 'Cash on Delivery'
                      : completedOrder.paymentMethod}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to={`/order-success/${completedOrder.orderNumber}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C25972]"
              >
                View Order Invoice
              </Link>
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E6DCDF] bg-white px-5 py-2.5 text-xs font-semibold text-[#1F171A] hover:border-[#C25972]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Visit Main Store
              </Link>
            </div>
          </div>
        </div>
      );
    }

    const rawWhatsapp = String(funnel.checkout?.whatsappNumber || '').replace(/\D/g, '');
    const whatsappHref = rawWhatsapp
      ? `https://wa.me/${rawWhatsapp.startsWith('88') ? rawWhatsapp : `88${rawWhatsapp.replace(/^0/, '0')}`}?text=${encodeURIComponent(
          `Hello! I want to order "${funnel.title}".`
        )}`
      : '';
    const callNumber = String(funnel.checkout?.callNumber || '').trim();
    const showStickyBar =
      funnel.checkout?.showStickyMobileBar !== false && (funnel.packages?.length || 0) > 0;
    const primaryBtnColor = funnel.style?.primaryColor || '#1F171A';

    return (
      <div
        className={`min-h-screen w-full ${showStickyBar ? 'pb-20 md:pb-0' : ''}`}
        style={{
          backgroundColor: funnel.builderData?.pageSettings?.background || '#FAF7F5',
        }}
      >
        {/* Admin Draft / Paused Preview Banner */}
        {(isPreviewParam || funnel.status !== 'ACTIVE') && (
          <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <Eye className="h-3.5 w-3.5 text-amber-700" />
              <span>
                <strong>Admin Preview Mode</strong> · Current status:{' '}
                <span className="rounded bg-amber-200/70 px-1.5 py-0.5 font-bold">
                  {funnel.status}
                </span>
                {funnel.status !== 'ACTIVE' && ' (Publish live to accept public customer orders)'}
              </span>
            </div>
            <Link
              to={`/admin/funnels/builder/${funnel._id}`}
              className="inline-flex items-center gap-1 rounded-full bg-[#1F171A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#C25972]"
            >
              <LayoutTemplate className="h-3 w-3" /> Edit in Visual Builder
            </Link>
          </div>
        )}

        <PageBuilderRenderer
          builderData={funnel.builderData}
          pageId={funnel._id}
          pageSlug={funnel.slug}
          previewMode="desktop"
          isEditing={false}
          funnelContext={{
            funnel,
            isPreview: isPreviewParam && funnel.status !== 'ACTIVE',
            submittingOrder: submitting,
            onSubmitOrder: handleSubmitOrder,
            onFormInteract: handleFormInteract,
          }}
        />

        {/* Floating Desktop/Mobile Quick Support Pills (WhatsApp & Call) */}
        {(whatsappHref || callNumber) && (
          <div
            className={`fixed right-4 z-30 flex flex-col items-end gap-2 ${
              showStickyBar ? 'bottom-24 md:bottom-6' : 'bottom-6'
            }`}
          >
            {callNumber && (
              <a
                href={`tel:${callNumber}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E6DCDF] bg-white px-4 py-2.5 text-xs font-bold text-[#1F171A] shadow-lg transition hover:border-[#C25972]"
                title={`Call ${callNumber}`}
              >
                <Phone className="h-4 w-4 text-[#C25972]" />
                <span className="hidden sm:inline">{callNumber}</span>
              </a>
            )}
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1F171A] px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#C25972]"
              >
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                <span>WhatsApp Order</span>
              </a>
            )}
          </div>
        )}

        {/* Sticky Mobile Bottom Conversion Bar */}
        {showStickyBar && (
          <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#E6DCDF] bg-white/95 px-4 py-2.5 shadow-[0_-6px_24px_rgba(31,23,26,0.08)] backdrop-blur-md md:hidden">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[#6B5B61]">
                {defaultPkg?.name || funnel.title}
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-bold text-[#1F171A]">
                  {formatPrice(defaultPkg?.offerPrice || 0)}
                </span>
                {Number(defaultPkg?.regularPrice || 0) > Number(defaultPkg?.offerPrice || 0) && (
                  <span className="text-xs text-[#8A7980] line-through">
                    {formatPrice(defaultPkg.regularPrice)}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={scrollToCheckout}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
              style={{ backgroundColor: primaryBtnColor }}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {funnel.checkout?.ctaText || 'Order Now'}
            </button>
          </div>
        )}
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
