import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, ShieldCheck, Truck, CreditCard, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi } from '../../api/product.api';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getDiscountPercent } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { ProductSeo } from './components/ProductSeo';
import { BackInStockAlertForm } from './components/BackInStockAlertForm';
import { getVariantLabel, recordRecentlyViewed } from '../../utils/productHelpers';
import { trackEvent } from '../../utils/tracker';
import { DefaultProductLayout } from './layouts/DefaultProductLayout';
import { TrustShowcaseLayout } from './layouts/TrustShowcaseLayout';
import { MinimalBoutiqueLayout } from './layouts/MinimalBoutiqueLayout';
import { MegaBazaarProductLayout } from './layouts/MegaBazaarProductLayout';
import { TechMallProductLayout } from './layouts/TechMallProductLayout';
import { VelvetMartProductLayout } from './layouts/VelvetMartProductLayout';
import { CircuitProProductLayout } from './layouts/CircuitProProductLayout';
import { KasaProductLayout } from './layouts/KasaProductLayout';
import { FolioProductLayout } from './layouts/FolioProductLayout';
import { SizeGuideButton } from './SizeGuideButton';
import { useActiveThemeParts, hasCustomBuilderSections } from '../../hooks/useActiveThemeParts';
import { PageBuilderRenderer } from '../cms/builder/PageBuilderRenderer';
import { DEFAULT_CITRUS_CONFIG } from '../../utils/siteThemeDefaults';

export function ProductDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const mainImageRef = useRef(null);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addItem = useCartStore((s) => s.addItem);
  const triggerFly = useCartStore((s) => s.triggerFly);
  const isWishlisted = useWishlistStore((s) => s.isWishlisted);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const productPageStyle = useAdminMockStore((s) => s.storefrontCms?.productPageStyle || 'default');
  const activeSiteTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;
  const { getSlotVariant, getSlotTemplate } = useActiveThemeParts();
  const tbSingleTpl = getSlotTemplate('SINGLE_PRODUCT', `/product/${slug}`);
  const tbSingleVariant = getSlotVariant('SINGLE_PRODUCT', `/product/${slug}`);
  const isCitrusProduct = tbSingleVariant === 'citrus-meadow' || (!tbSingleVariant && activeSiteTheme === 'citrus');
  const lowStockThreshold = useAdminMockStore((s) => s.generalSettings?.lowStockThreshold ?? 8);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => productApi.getProductBySlug(slug),
  });

  const product = data?.product;
  const relatedProducts = data?.relatedProducts || [];

  const images = useMemo(() => {
    if (!product) return [{ url: DEFAULT_PRODUCT_IMAGE }];
    const baseImages = product.images?.length
      ? product.images
      : [{ url: DEFAULT_PRODUCT_IMAGE }];
    const variantImages = (product.variants || [])
      .map((v) => v.imageUrl)
      .filter((url) => url && !baseImages.some((img) => img.url === url))
      .map((url) => ({ url }));
    return [...baseImages, ...variantImages];
  }, [product]);

  // Initialize variant from URL ?variant= or first in-stock variant & record recently viewed
  useEffect(() => {
    setQuantity(1);
    if (!product) return;

    recordRecentlyViewed(product);
    const viewPrice = product.discountPrice ?? product.basePrice ?? 0;
    trackEvent('ViewContent', {
      value: viewPrice,
      items: [
        {
          id: product._id,
          sku: product.sku || product._id,
          name: product.title,
          brand: product.brand || '',
          category: product.category?.name || '',
          price: viewPrice,
          quantity: 1,
        },
      ],
    });

    if (product.variants?.length > 0) {
      const requestedParam = searchParams.get('variant');
      const fromUrl = requestedParam
        ? product.variants.find(
            (v) => String(v._id) === requestedParam || v.sku === requestedParam
          )
        : null;
      const initial =
        fromUrl || product.variants.find((v) => v.stock > 0) || product.variants[0];

      setSelectedVariant(initial);
      if (initial?.imageUrl) {
        const idx = images.findIndex((img) => img.url === initial.imageUrl);
        setSelectedImageIdx(idx !== -1 ? idx : 0);
      } else {
        setSelectedImageIdx(0);
      }
    } else {
      setSelectedVariant(null);
      setSelectedImageIdx(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  if (isLoading) {
    return (
      <div className="space-y-10">
        <div className="h-4 w-56 animate-pulse rounded bg-line/60" />
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-3 lg:col-span-6">
            <div className="aspect-[4/5] animate-pulse rounded-3xl border border-line bg-white" />
            <div className="flex gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-20 w-16 animate-pulse rounded-xl bg-line/50" />
              ))}
            </div>
          </div>
          <div className="space-y-5 rounded-3xl border border-line bg-white p-6 lg:col-span-6">
            <div className="h-4 w-1/3 animate-pulse rounded bg-rose-tint" />
            <div className="h-9 w-4/5 animate-pulse rounded-xl bg-line/60" />
            <div className="h-16 w-full animate-pulse rounded-2xl bg-rose-tint/50" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-line/40" />
            <div className="flex gap-3">
              <div className="h-12 w-32 animate-pulse rounded-full bg-line/50" />
              <div className="h-12 flex-1 animate-pulse rounded-full bg-ink/15" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isNotFound = error?.response?.status === 404 || (!isError && !product);

  if (isError || !product) {
    return (
      <div className="rounded-3xl border border-line bg-white p-12 text-center">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          {isNotFound ? 'Product not found' : 'Unable to load product'}
        </h2>
        <p className="mt-2 text-xs text-ink-muted">
          {isNotFound
            ? 'This item may have been removed or the link is incorrect.'
            : error?.response?.data?.message || 'Please check your connection and try again.'}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {!isNotFound && (
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-rose-brand"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </button>
          )}
          <Link
            to="/shop"
            className="inline-block rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
          >
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const handleSelectVariant = (variant) => {
    setSelectedVariant(variant);
    setQuantity(1);
    if (variant?._id) {
      const next = new URLSearchParams(searchParams);
      next.set('variant', String(variant._id));
      setSearchParams(next, { replace: true });
    }
    if (variant?.imageUrl) {
      const idx = images.findIndex((img) => img.url === variant.imageUrl);
      if (idx !== -1) {
        setSelectedImageIdx(idx);
      }
    }
  };

  const currentStock = selectedVariant ? selectedVariant.stock : product.totalStock;
  const hasVariantOverride =
    selectedVariant?.priceOverride !== null && selectedVariant?.priceOverride !== undefined;

  const displayPrice = hasVariantOverride
    ? selectedVariant.priceOverride
    : (product.discountPrice ?? product.basePrice);

  const compareAtPrice = hasVariantOverride
    ? (product.basePrice > displayPrice ? product.basePrice : null)
    : (getDiscountPercent(product.basePrice, product.discountPrice) > 0 ? product.basePrice : null);

  const discountPct = compareAtPrice ? getDiscountPercent(compareAtPrice, displayPrice) : 0;

  const saved = isWishlisted(product._id);

  const handleAddToCart = async (e) => {
    if (currentStock <= 0) return;
    const sourceEl = mainImageRef.current || e?.currentTarget;
    const sourceRect = sourceEl?.getBoundingClientRect();
    try {
      await addItem({ product, variant: selectedVariant, quantity }, isAuthenticated);
      triggerFly({ image: images[selectedImageIdx]?.url, sourceRect });
      toast.success('Added to your bag');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add item');
    }
  };

  const handleQuickOrder = () => {
    if (currentStock <= 0) return;
    const safeQty = Math.min(Math.max(1, quantity), currentStock);
    const quickOrderItem = {
      productId: product._id,
      slug: product.slug,
      title: product.title,
      brand: product.brand,
      image: images[selectedImageIdx]?.url || images[0]?.url || DEFAULT_PRODUCT_IMAGE,
      variantId: selectedVariant?._id || null,
      variantLabel: getVariantLabel(selectedVariant),
      unitPrice: displayPrice,
      stock: currentStock,
      quantity: safeQty,
      lineTotal: displayPrice * safeQty,
    };
    sessionStorage.setItem('maison-rose-quick-order', JSON.stringify(quickOrderItem));
    navigate('/checkout?mode=quick', { state: { quickOrderItem } });
  };

  const handleWishlist = async () => {
    try {
      const added = await toggleWishlist(product, isAuthenticated);
      toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch {
      toast.error('Unable to update wishlist');
    }
  };

  const layoutProps = {
    product,
    relatedProducts,
    images,
    selectedImageIdx,
    setSelectedImageIdx,
    selectedVariant,
    setSelectedVariant: handleSelectVariant,
    quantity,
    setQuantity,
    currentStock,
    lowStockThreshold,
    displayPrice,
    compareAtPrice,
    discountPct,
    saved,
    mainImageRef,
    onAddToCart: handleAddToCart,
    onQuickOrder: handleQuickOrder,
    onToggleWishlist: handleWishlist,
  };

  const LayoutComponent =
    tbSingleVariant === '3col-market'
      ? MegaBazaarProductLayout
      : tbSingleVariant === 'dark-stage'
        ? TechMallProductLayout
        : tbSingleVariant === 'mosaic-prime'
          ? VelvetMartProductLayout
          : tbSingleVariant === 'story-funnel'
            ? TrustShowcaseLayout
            : tbSingleVariant === 'citrus-meadow'
              ? DefaultProductLayout
              : tbSingleVariant === 'split-classic'
              ? DefaultProductLayout
              : activeSiteTheme === 'circuitpro'
                ? CircuitProProductLayout
                : activeSiteTheme === 'kasa'
                  ? KasaProductLayout
                  : activeSiteTheme === 'folio'
                    ? FolioProductLayout
                : activeSiteTheme === 'megabazaar'
                ? MegaBazaarProductLayout
                : activeSiteTheme === 'techmall'
                  ? TechMallProductLayout
                  : activeSiteTheme === 'velvetmart'
                    ? VelvetMartProductLayout
                    : productPageStyle === 'trust-showcase'
                      ? TrustShowcaseLayout
                      : productPageStyle === 'minimal-boutique'
                        ? MinimalBoutiqueLayout
                        : DefaultProductLayout;

  return (
    <>
      <ProductSeo
        product={product}
        displayPrice={displayPrice}
        currentStock={currentStock}
        selectedVariant={selectedVariant}
        primaryImage={images[selectedImageIdx]?.url || images[0]?.url}
      />
      {isCitrusProduct && ctr.productBannerNote && (
        <div
          style={{
            backgroundColor: ctr.tintColor || '#EFF5E8',
            borderColor: ctr.lineColor || '#D6E4C9',
            color: ctr.inkColor || '#1F3314',
          }}
          className="mb-5 flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold"
        >
          <Sparkles className="h-4 w-4 shrink-0" style={{ color: ctr.primaryColor || '#5F9C3F' }} />
          <span>{ctr.productBannerNote}</span>
        </div>
      )}
      <LayoutComponent {...layoutProps} />
      {hasCustomBuilderSections(tbSingleTpl) && (
        <div className="mt-6">
          <PageBuilderRenderer builderData={tbSingleTpl.builderData} />
        </div>
      )}
      {isCitrusProduct && ctr.productShowTrustStrip !== false && !hasCustomBuilderSections(tbSingleTpl) && (
        <div
          style={{
            backgroundColor: ctr.tintColor || '#EFF5E8',
            borderColor: ctr.lineColor || '#D6E4C9',
            color: ctr.inkColor || '#1F3314',
          }}
          className="mt-6 grid gap-3 rounded-2xl border p-4 sm:grid-cols-3"
        >
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <span
              style={{ backgroundColor: ctr.primaryColor || '#5F9C3F' }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
            >
              <Truck className="h-4 w-4" />
            </span>
            <span>{ctr.productDeliveryBadge || 'Fast nationwide home delivery'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <span
              style={{ backgroundColor: ctr.accentColor || '#F5BD1E', color: ctr.inkColor || '#1F3314' }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
            >
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span>{ctr.productPurityBadge || '100% authentic & quality checked'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <span
              style={{ backgroundColor: ctr.secondaryColor || '#7BB662' }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
            >
              <CreditCard className="h-4 w-4" />
            </span>
            <span>{ctr.productCodBadge || 'COD · bKash · Nagad · Card accepted'}</span>
          </div>
        </div>
      )}
      {currentStock <= 0 && (
        <BackInStockAlertForm
          productId={product._id}
          variantId={selectedVariant?._id || ''}
          productName={product.name}
        />
      )}
      <SizeGuideButton
        productId={product._id}
        categoryId={product.category?._id || product.category}
      />
    </>
  );
}
