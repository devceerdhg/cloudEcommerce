import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Truck,
  CreditCard,
  Banknote,
  ShieldCheck,
  ArrowRight,
  ShoppingBag,
  Zap,
  LogIn,
  UserPlus,
  Lock,
  ChevronDown,
  ChevronLeft,
  Check,
  MapPin,
  Pencil,
  Plus,
  Minus,
  Tag,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import {
  DEFAULT_CHECKOUT_CONFIG,
  DEFAULT_DELIVERY_METHODS,
  useAdminMockStore,
} from '../../store/adminMockStore';
import { couponApi } from '../../api/coupon.api';
import { orderApi } from '../../api/order.api';
import { paymentApi } from '../../api/payment.api';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { getBdPhoneError, isValidBdPhone, normalizeBdPhone } from '../../utils/bdPhone';
import { useCartCampaignEvaluation } from '../../hooks/useCartCampaignEvaluation';
import {
  AppliedCampaignsSummaryRows,
  CheckoutBlockersBanner,
  OrderBumpsSection,
} from '../../components/campaign/CartCampaignWidgets';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { getAttributionSnapshot, trackEvent } from '../../utils/tracker';
import { collectFraudSignals } from '../../utils/fraudSignals';
import {
  captureAbandonedCheckout,
  clearStoredRecoveryToken,
  fetchRecoveryCheckout,
  getCheckoutSessionId,
  getStoredRecoveryToken,
  saveRecoveryToken,
} from '../../utils/abandonedCartTracker';

const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  phone: z
    .string()
    .transform((val) => normalizeBdPhone(val))
    .refine((val) => isValidBdPhone(val), {
      message: 'Invalid phone number. Must be 11 digits starting with 012–019',
    }),
  email: z.string().trim().email('Valid email is required').optional().or(z.literal('')),
  street: z.string().min(4, 'Street address is required'),
  city: z.string().optional(),
  postalCode: z.string().optional(),
  notes: z.string().max(500).optional(),
});

const GATEWAY_CODE_MAP = {
  cod: 'COD',
  sslcommerz: 'SSLCOMMERZ',
  bkash: 'BKASH',
  nagad: 'NAGAD',
};

const initOnlinePayment = (method, orderNumber) => {
  if (method === 'BKASH') return paymentApi.initBkash(orderNumber);
  if (method === 'NAGAD') return paymentApi.initNagad(orderNumber);
  return paymentApi.initSSLCommerz(orderNumber);
};

export function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const checkoutStartedAtRef = useRef(Date.now());
  const [otpOrder, setOtpOrder] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpResending, setOtpResending] = useState(false);
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const {
    items: cartItems,
    subtotal: cartSubtotal,
    discountAmount: cartDiscount,
    couponDiscountAmount,
    appliedCoupon,
    addItem,
    applyCoupon,
    removeCoupon,
    resetLocalCart,
  } = useCartStore();

  const rawDeliveryMethods = useAdminMockStore((s) => s.deliveryMethods);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const roseCfg = useAdminMockStore((s) => s.siteThemeConfig?.default) || {};
  const meta = getThemePageMeta(activeTheme);
  const isDefaultTheme = activeTheme === 'default';
  const checkoutLayout = isDefaultTheme ? roseCfg.checkoutLayoutStyle || 'editorial' : 'editorial';
  const isSteppedLayout = checkoutLayout === 'stepped';
  const isExpressLayout = checkoutLayout === 'express';
  const showStepper = isDefaultTheme ? roseCfg.checkoutShowStepper !== false : true;
  const showGuestBanner = isDefaultTheme ? roseCfg.checkoutShowGuestBanner !== false : true;
  const collapseOptionals = isDefaultTheme
    ? roseCfg.checkoutCollapseOptionals !== undefined
      ? Boolean(roseCfg.checkoutCollapseOptionals)
      : isExpressLayout
    : false;
  const showCheckoutCoupon = isDefaultTheme ? roseCfg.checkoutShowCoupon !== false : true;
  const showStickyMobileCta = isDefaultTheme
    ? roseCfg.checkoutShowStickyMobileCta !== undefined
      ? Boolean(roseCfg.checkoutShowStickyMobileCta)
      : isExpressLayout
    : false;
  const showTrustNote = isDefaultTheme ? roseCfg.checkoutShowTrustNote !== false : true;
  const checkoutEyebrowText = isDefaultTheme
    ? roseCfg.checkoutEyebrow || `${meta.brandLabel} · Final Step`
    : `${meta.brandLabel} · Final Step`;
  const checkoutSubtitleText = isDefaultTheme ? roseCfg.checkoutSubtitle || '' : '';
  const checkoutSummaryTitleText = (isDefaultTheme && roseCfg.checkoutSummaryTitle) || 'Order Summary';
  const checkoutPlaceOrderLabel = (isDefaultTheme && roseCfg.checkoutPlaceOrderLabel) || 'Place Order';
  const checkoutTrustNoteText =
    (isDefaultTheme && roseCfg.checkoutTrustNoteText) ||
    'Encrypted checkout · Atomic stock reservation';
  const isFashion = activeTheme === 'fashion';
  const isMarketplace = activeTheme === 'marketplace';
  const isCitrus = activeTheme === 'citrus';
  const isMint = activeTheme === 'mint';
  const isHarvest = activeTheme === 'harvest';
  const isOrganic = activeTheme === 'organic';
  const isMegaBazaar = activeTheme === 'megabazaar';
  const isTechMall = activeTheme === 'techmall';
  const isCircuitPro = activeTheme === 'circuitpro';
  const isKasa = activeTheme === 'kasa';
  const isFolio = activeTheme === 'folio';
  const isVelvetMart = activeTheme === 'velvetmart';
  const stepDoneBg = isFashion
    ? 'bg-ink text-canvas'
    : isMegaBazaar
    ? 'bg-[#FDE047] text-slate-900 font-black'
    : isCircuitPro
    ? 'bg-[#FED700] text-[#333E48] font-extrabold'
    : isKasa
    ? 'bg-[#B85D3B] text-[#FFFDF9] font-semibold'
    : isFolio
    ? 'bg-[#9B2C2C] text-[#FBF9F4] font-bold'
    : isTechMall
    ? 'bg-cyan-400 text-slate-950 font-mono font-bold'
    : isVelvetMart
    ? 'bg-[#D97706] text-white font-bold'
    : isHarvest
    ? 'bg-gradient-to-r from-[#059669] to-[#F59E0B] text-white'
    : isCitrus
    ? 'bg-[#FFE134] text-[#1F3314]'
    : isOrganic
    ? 'bg-[#1B4332] text-white'
    : isMint
    ? 'bg-[#1C5B47] text-white'
    : 'bg-rose-brand text-white';
  const allDeliveryMethods = rawDeliveryMethods ?? DEFAULT_DELIVERY_METHODS;
  const deliveryMethods = allDeliveryMethods.filter((m) => m.enabled !== false);
  const fallbackStandardRule =
    allDeliveryMethods.find((m) => m.id === 'STANDARD') ||
    allDeliveryMethods[0] ||
    DEFAULT_DELIVERY_METHODS[0];

  const paymentGateways = useAdminMockStore((s) => s.paymentGateways);
  const enabledPayments = paymentGateways
    .filter((gw) => gw.enabled && GATEWAY_CODE_MAP[gw.id])
    .map((gw) => ({
      ...gw,
      code: GATEWAY_CODE_MAP[gw.id],
    }));

  const rawCheckoutConfig = useAdminMockStore((s) => s.checkoutConfig);
  const checkoutConfig = rawCheckoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
  const shippingFields = {
    ...DEFAULT_CHECKOUT_CONFIG.shippingFields,
    ...(checkoutConfig.shippingFields ?? {}),
  };
  const customShippingFields = Array.isArray(checkoutConfig.customShippingFields)
    ? checkoutConfig.customShippingFields.filter((f) => f.enabled !== false)
    : [];
  const showDeliverySection =
    checkoutConfig.showDeliveryMethodSelector !== false && deliveryMethods.length > 0;

  const isQuickMode = searchParams.get('mode') === 'quick';
  let storedQuickItem = null;
  if (isQuickMode) {
    try {
      storedQuickItem =
        location.state?.quickOrderItem ||
        JSON.parse(sessionStorage.getItem('maison-rose-quick-order') || 'null');
    } catch {
      storedQuickItem = null;
    }
  }

  const quickOrderItem = isQuickMode ? storedQuickItem : null;
  const checkoutTitleText = quickOrderItem
    ? 'Quick Order Checkout'
    : (isDefaultTheme && roseCfg.checkoutTitle) || 'Checkout';
  const items = quickOrderItem ? [quickOrderItem] : cartItems;
  const subtotal = quickOrderItem ? quickOrderItem.lineTotal : cartSubtotal;
  const couponDisc = quickOrderItem
    ? 0
    : isAuthenticated
      ? (couponDiscountAmount ?? 0)
      : cartDiscount;

  const [deliveryMethod, setDeliveryMethod] = useState(
    () => deliveryMethods[0]?.id || 'STANDARD'
  );
  const [deliveryArea, setDeliveryArea] = useState(
    () => (checkoutConfig?.defaultDeliveryArea === 'OUTSIDE_DHAKA' ? 'OUTSIDE_DHAKA' : 'DHAKA_CITY')
  );
  const deliveryAreaTouchedRef = useRef(false);
  useEffect(() => {
    if (deliveryAreaTouchedRef.current) return;
    if (
      checkoutConfig?.defaultDeliveryArea === 'OUTSIDE_DHAKA' ||
      checkoutConfig?.defaultDeliveryArea === 'DHAKA_CITY'
    ) {
      setDeliveryArea(checkoutConfig.defaultDeliveryArea);
    }
  }, [checkoutConfig?.defaultDeliveryArea]);
  const [paymentMethod, setPaymentMethod] = useState(
    () => enabledPayments[0]?.code || 'COD'
  );
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(1);
  const [optionalsOpen, setOptionalsOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [customValues, setCustomValues] = useState({});
  const [customErrors, setCustomErrors] = useState({});
  const [addingBumpId, setAddingBumpId] = useState(null);
  const [checkoutCouponInput, setCheckoutCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const { data: publicVouchers = [] } = useQuery({
    queryKey: ['coupons', 'public'],
    queryFn: couponApi.getPublicCoupons,
    enabled: items.length > 0 && !quickOrderItem,
    staleTime: 60000,
  });

  const { data: campaignEval } = useCartCampaignEvaluation(items, {
    paymentMethod,
    enabled: items.length > 0,
  });

  const campaignDisc = campaignEval?.campaignDiscountAmount ?? 0;
  const discountAmount = Math.min(subtotal, couponDisc + campaignDisc);
  const hasCampaignBlockers = (campaignEval?.checkoutBlockers?.length || 0) > 0;
  const trackedCheckoutRef = useRef(false);

  useEffect(() => {
    if (trackedCheckoutRef.current || items.length === 0) return;
    trackedCheckoutRef.current = true;
    trackEvent('InitiateCheckout', {
      value: Math.max(0, subtotal - discountAmount),
      coupon: appliedCoupon?.code || '',
      items: items.map((i) => ({
        id: i.productId || i._id,
        name: i.title,
        brand: i.brand || '',
        variant: i.variantLabel || '',
        price: i.unitPrice,
        quantity: i.quantity,
      })),
    });
  }, [items, subtotal, discountAmount, appliedCoupon?.code]);

  const handleAddBumpInCheckout = async (prod) => {
    if (!prod || quickOrderItem) return;
    setAddingBumpId(prod._id);
    try {
      const normalized = {
        ...prod,
        images: prod.image ? [{ url: prod.image, isPrimary: true }] : prod.images || [],
      };
      await addItem(
        { product: normalized, variant: normalized.variants?.[0] || null, quantity: 1 },
        isAuthenticated
      );
      queryClient.invalidateQueries({ queryKey: ['campaigns', 'evaluate'] });
      toast.success(`${prod.title} added to order`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add item');
    } finally {
      setAddingBumpId(null);
    }
  };

  useEffect(() => {
    if (deliveryMethods.length > 0 && !deliveryMethods.some((m) => m.id === deliveryMethod)) {
      setDeliveryMethod(deliveryMethods[0].id);
    }
  }, [deliveryMethods, deliveryMethod]);

  useEffect(() => {
    if (enabledPayments.length > 0 && !enabledPayments.some((p) => p.code === paymentMethod)) {
      setPaymentMethod(enabledPayments[0].code);
    }
  }, [enabledPayments, paymentMethod]);

  const defaultSavedAddress =
    user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0] || null;

  const {
    register,
    watch,
    setValue,
    setError,
    trigger,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: defaultSavedAddress?.fullName || user?.name || '',
      phone: normalizeBdPhone(defaultSavedAddress?.phone || user?.phone || ''),
      email: user?.email || '',
      street: defaultSavedAddress?.street || '',
      city: defaultSavedAddress?.city || '',
      postalCode: defaultSavedAddress?.postalCode || '',
      notes: '',
    },
  });

  const applySavedAddress = (addr) => {
    setValue('fullName', addr.fullName || user?.name || '', { shouldValidate: true });
    setValue('phone', normalizeBdPhone(addr.phone || user?.phone || ''), {
      shouldValidate: true,
    });
    setValue('street', addr.street || '', { shouldValidate: true });
    setValue('city', addr.city || '', { shouldValidate: true });
    setValue('postalCode', addr.postalCode || '', { shouldValidate: true });
    toast.success(`Loaded "${addr.label || 'Saved'}" address`);
  };

  const watchedCity = watch('city') || '';
  const watchedPhone = watch('phone') || '';
  const watchedEmail = watch('email') || '';
  const watchedFullName = watch('fullName') || '';
  const watchedStreet = watch('street') || '';
  const recoveryParam = searchParams.get('recover') || '';
  const hydratedRecoveryRef = useRef('');
  const [recoveredItems, setRecoveredItems] = useState(null);
  const [recoveringCart, setRecoveringCart] = useState(false);

  // Restore cart & form fields when visiting /checkout?recover=<token>
  useEffect(() => {
    if (!recoveryParam || hydratedRecoveryRef.current === recoveryParam) return undefined;
    hydratedRecoveryRef.current = recoveryParam;
    saveRecoveryToken(recoveryParam);
    let cancelled = false;
    setRecoveringCart(true);

    fetchRecoveryCheckout(recoveryParam)
      .then((rec) => {
        if (cancelled || !rec) return;
        const c = rec.customer || {};
        if (c.fullName) setValue('fullName', c.fullName, { shouldValidate: false });
        if (c.phone) setValue('phone', normalizeBdPhone(c.phone), { shouldValidate: false });
        if (c.email) setValue('email', c.email, { shouldValidate: false });
        if (c.street) setValue('street', c.street, { shouldValidate: false });
        if (c.city) setValue('city', c.city, { shouldValidate: false });

        if (items.length === 0 && Array.isArray(rec.items) && rec.items.length > 0) {
          const normalized = rec.items.map((it) => ({
            productId: it.productId,
            variantId: it.variantId || null,
            title: it.title || 'Product',
            variantLabel: it.variantLabel || '',
            image: it.image || '',
            unitPrice: Number(it.unitPrice || 0),
            quantity: Number(it.quantity || 1),
            lineTotal: Number(it.lineTotal || Number(it.unitPrice || 0) * Number(it.quantity || 1)),
          }));
          if (!isAuthenticated) {
            const sub = normalized.reduce((s, i) => s + i.lineTotal, 0);
            useCartStore.setState({
              items: normalized,
              itemCount: normalized.reduce((s, i) => s + i.quantity, 0),
              subtotal: sub,
              total: sub,
            });
          } else {
            setRecoveredItems(normalized);
          }
        }
        if (rec.couponCode) {
          setCheckoutCouponInput(rec.couponCode);
        }
        toast.success('Your saved checkout has been restored!');
      })
      .catch(() => {
        // Ignore expired/invalid recovery token
      })
      .finally(() => {
        if (!cancelled) setRecoveringCart(false);
      });

    return () => {
      cancelled = true;
    };
  }, [recoveryParam, isAuthenticated, items.length, setValue]);

  const effectiveItems = items.length > 0 ? items : recoveredItems || [];
  const effectiveItemsRef = useRef(effectiveItems);
  effectiveItemsRef.current = effectiveItems;
  const effectiveItemsKey = effectiveItems
    .map((i) => `${i.productId || i._id || ''}:${i.variantId || ''}:${i.quantity || 1}`)
    .join('|');
  const isEmailEnabled = shippingFields.email?.enabled !== false;
  const isEmailRequired = Boolean(shippingFields.email?.required);
  const isCityEnabled = shippingFields.city?.enabled !== false;
  const isCityRequired = shippingFields.city?.required !== false;
  const isPostalEnabled = shippingFields.postalCode?.enabled !== false;
  const isNotesEnabled = shippingFields.notes?.enabled !== false;

  const computeMethodFee = (method) => {
    if (!method) return 0;
    if (method.freeAbove && subtotal >= method.freeAbove) return 0;
    return deliveryArea === 'DHAKA_CITY'
      ? Number(method.feeDhaka ?? 70)
      : Number(method.feeOutside ?? 120);
  };

  const activeDelivery = showDeliverySection
    ? deliveryMethods.find((m) => m.id === deliveryMethod) || deliveryMethods[0]
    : fallbackStandardRule;
  const couponFreeShipping = Boolean(!quickOrderItem && appliedCoupon?.freeShippingUnlocked);
  const shippingFee =
    campaignEval?.freeShippingUnlocked || couponFreeShipping
      ? 0
      : computeMethodFee(activeDelivery);
  const grandTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  // Debounced live drop-off capture once customer provides phone or email
  useEffect(() => {
    if (!effectiveItemsKey) return undefined;
    const digits = String(watchedPhone || '').replace(/\D/g, '');
    const hasEmail = watchedEmail.includes('@') && watchedEmail.includes('.');
    if (digits.length < 10 && !hasEmail) return undefined;

    const timer = setTimeout(() => {
      const currentItems = effectiveItemsRef.current || [];
      if (currentItems.length === 0) return;
      const attr = getAttributionSnapshot({ checkoutUrl: window.location.href });
      captureAbandonedCheckout({
        source: 'CHECKOUT',
        customer: {
          fullName: watchedFullName,
          phone: watchedPhone,
          email: watchedEmail,
          street: watchedStreet,
          city: watchedCity,
        },
        items: currentItems.map((i) => ({
          productId: i.productId || i._id || '',
          variantId: i.variantId || '',
          title: i.title || 'Product',
          variantLabel: i.variantLabel || '',
          image: i.image || '',
          unitPrice: Number(i.unitPrice || 0),
          quantity: Number(i.quantity || 1),
          lineTotal: Number(i.lineTotal || Number(i.unitPrice || 0) * Number(i.quantity || 1)),
        })),
        subtotal,
        discountAmount,
        totalAmount: grandTotal,
        couponCode: appliedCoupon?.code || '',
        attribution: attr,
      });
    }, 1500);

    return () => clearTimeout(timer);
  }, [
    effectiveItemsKey,
    watchedFullName,
    watchedPhone,
    watchedEmail,
    watchedStreet,
    watchedCity,
    subtotal,
    discountAmount,
    grandTotal,
    appliedCoupon?.code,
  ]);

  const handleApplyCheckoutCoupon = async (rawCode) => {
    const clean = String(rawCode || checkoutCouponInput).trim();
    if (!clean) return;
    setApplyingCoupon(true);
    try {
      await applyCoupon(clean, isAuthenticated, {
        paymentMethod,
        deliveryMethod,
        city: isCityEnabled ? watchedCity : 'Dhaka',
        phone: watchedPhone,
        email: watchedEmail,
        campaignDiscountAmount: campaignDisc,
        stage: 'CHECKOUT',
      });
      toast.success(`Coupon ${clean.toUpperCase()} applied`);
      setCheckoutCouponInput('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Coupon conditions not met');
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (recoveringCart && effectiveItems.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-12 text-center">
        <p className="text-sm font-medium text-ink-muted">Restoring your saved order...</p>
      </div>
    );
  }

  if (effectiveItems.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-ink">Your bag is empty</h1>
        <p className="mt-2 text-sm text-ink-muted">Add items to your bag before checking out.</p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand"
        >
          Return to Shop <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  if (checkoutConfig.requireLogin && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-10 text-center sm:p-12">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
          <Lock className="h-7 w-7" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
          Account Required
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">
          Sign in to complete checkout
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Please sign in to your account or create a new one to place your order.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/login"
            state={{ from: '/checkout' }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-7 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand"
          >
            <LogIn className="h-4 w-4" /> Sign In
          </Link>
          <Link
            to="/register"
            state={{ from: '/checkout' }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-canvas px-7 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition hover:border-rose-brand hover:text-rose-brand"
          >
            <UserPlus className="h-4 w-4" /> Sign Up
          </Link>
        </div>
      </div>
    );
  }

  const onSubmit = async (values) => {
    if (isEmailEnabled && isEmailRequired && (!values.email || !values.email.trim())) {
      setError('email', { type: 'manual', message: `${shippingFields.email?.label || 'Email'} is required` });
      return;
    }

    if (isCityEnabled && isCityRequired && (!values.city || values.city.trim().length < 2)) {
      setError('city', { type: 'manual', message: 'City is required' });
      return;
    }

    const nextCustomErrors = {};
    const customPayload = {};
    customShippingFields.forEach((cf) => {
      const val = String(customValues[cf.key] || '').trim();
      if (cf.required && !val) {
        nextCustomErrors[cf.key] = `${cf.label} is required`;
      } else if (val) {
        customPayload[cf.label] = val;
      }
    });
    if (Object.keys(nextCustomErrors).length > 0) {
      setCustomErrors(nextCustomErrors);
      return;
    }
    setCustomErrors({});

    if (hasCampaignBlockers) {
      toast.error(campaignEval.checkoutBlockers[0].message);
      return;
    }

    if (enabledPayments.length === 0) {
      toast.error('No payment method is currently available');
      return;
    }

    try {
      const attribution = getAttributionSnapshot({ checkoutUrl: window.location.href });
      trackEvent('AddPaymentInfo', {
        value: Math.max(0, subtotal - discountAmount),
        paymentMethod,
        coupon: appliedCoupon?.code || '',
        userHint: {
          fullName: values.fullName,
          phone: values.phone,
          email: isEmailEnabled ? values.email || '' : '',
          city: isCityEnabled ? values.city : 'Dhaka',
        },
        items: items.map((i) => ({
          id: i.productId || i._id,
          name: i.title,
          brand: i.brand || '',
          variant: i.variantLabel || '',
          price: i.unitPrice,
          quantity: i.quantity,
        })),
      });

      const { order, orderToken, requiresPayment, otpRequired } = await orderApi.createOrder({
        attribution,
        fraudSignals: collectFraudSignals(checkoutStartedAtRef.current),
        checkoutSessionId: getCheckoutSessionId(),
        recoveryToken: recoveryParam || getStoredRecoveryToken(),
        ...(attribution.utmCampaign ? { campaignSlug: attribution.utmCampaign } : {}),
        shippingAddress: {
          fullName: values.fullName,
          phone: values.phone,
          email: isEmailEnabled ? values.email || '' : '',
          street: values.street,
          city: isCityEnabled ? values.city : 'Dhaka',
          postalCode: isPostalEnabled ? values.postalCode : '',
          country: 'Bangladesh',
          customFields: customPayload,
        },
        deliveryMethod: showDeliverySection ? activeDelivery?.id || 'STANDARD' : 'STANDARD',
        deliveryArea,
        paymentMethod,
        notes: isNotesEnabled ? values.notes : '',
        ...(quickOrderItem
          ? {
              directItem: {
                productId: quickOrderItem.productId,
                variantId: quickOrderItem.variantId || null,
                quantity: quickOrderItem.quantity || 1,
              },
            }
          : !isAuthenticated
            ? {
                guestItems: cartItems.map((item) => ({
                  productId: item.productId,
                  variantId: item.variantId || null,
                  quantity: item.quantity,
                })),
                couponCode: appliedCoupon?.code || null,
              }
            : {}),
      });

      if (orderToken && order?.orderNumber) {
        try {
          sessionStorage.setItem(`order_token_${order.orderNumber}`, orderToken);
        } catch {
          // ignore storage errors
        }
      }

      if (otpRequired) {
        setOtpCode('');
        setOtpOrder({
          orderNumber: order.orderNumber,
          phone: values.phone,
          paymentMethod,
          deliveryStatus: order.fraudCheck?.otpDeliveryStatus || '',
          token: orderToken || '',
        });
        toast('Please verify the OTP sent to your mobile number to confirm your order.');
        return;
      }

      clearStoredRecoveryToken();
      if (quickOrderItem) {
        sessionStorage.removeItem('maison-rose-quick-order');
      } else {
        resetLocalCart();
      }

      if (requiresPayment) {
        const paymentInit = await initOnlinePayment(paymentMethod, order.orderNumber);
        window.location.href = paymentInit.gatewayUrl;
        return;
      }

      toast.success('Order placed successfully!');
      const qTok = orderToken ? `?token=${encodeURIComponent(orderToken)}` : '';
      navigate(`/order-success/${order.orderNumber}${qTok}`, { replace: true });
    } catch (err) {
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Order request timed out. Please try again.'
          : err.response?.data?.message || err.message || 'Unable to place order';
      toast.error(msg);
    }
  };

  const hasAnyOptionalField = isEmailEnabled || isPostalEnabled || isNotesEnabled;
  const showInlineOptionals = !collapseOptionals || optionalsOpen;
  const isSingleCodOnly =
    isDefaultTheme && enabledPayments.length === 1 && enabledPayments[0]?.code === 'COD';

  const handleAdvanceFromShipping = async () => {
    const fieldsToCheck = ['fullName', 'phone', 'street'];
    if (isEmailEnabled) fieldsToCheck.push('email');
    if (isCityEnabled) fieldsToCheck.push('city');
    const ok = await trigger(fieldsToCheck);
    if (!ok) return;

    if (isEmailEnabled && isEmailRequired && (!watchedEmail || !watchedEmail.trim())) {
      setError('email', {
        type: 'manual',
        message: `${shippingFields.email?.label || 'Email'} is required`,
      });
      return;
    }
    if (isCityEnabled && isCityRequired && (!watchedCity || watchedCity.trim().length < 2)) {
      setError('city', { type: 'manual', message: 'District is required' });
      return;
    }

    const nextCustomErrors = {};
    customShippingFields.forEach((cf) => {
      const val = String(customValues[cf.key] || '').trim();
      if (cf.required && !val) {
        nextCustomErrors[cf.key] = `${cf.label} is required`;
      }
    });
    if (Object.keys(nextCustomErrors).length > 0) {
      setCustomErrors(nextCustomErrors);
      return;
    }
    setCustomErrors({});
    setActiveStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitBtnText = isSubmitting
    ? 'Processing...'
    : paymentMethod === 'SSLCOMMERZ'
      ? `Pay ${formatPrice(grandTotal)} via SSLCommerz`
      : paymentMethod === 'BKASH'
        ? `Pay ${formatPrice(grandTotal)} via bKash`
        : paymentMethod === 'NAGAD'
          ? `Pay ${formatPrice(grandTotal)} via Nagad`
          : `${checkoutPlaceOrderLabel} (${formatPrice(grandTotal)})`;

  return (
    <div
      className={`min-w-0 space-y-5 sm:space-y-7 ${
        showStickyMobileCta ? 'pb-24 md:pb-6' : 'pb-4 md:pb-6'
      }`}
    >
      {/* ==================== PAGE HEADER ==================== */}
      {isSteppedLayout ? (
        <div className="space-y-5 text-center">
          <div>
            <p className={meta.eyebrowClass}>{checkoutEyebrowText}</p>
            <h1 className={`mt-1.5 text-3xl sm:text-4xl ${meta.headingClass}`}>
              {checkoutTitleText}
            </h1>
            {checkoutSubtitleText && (
              <p className="mx-auto mt-1.5 max-w-lg text-xs text-ink-muted sm:text-sm">
                {checkoutSubtitleText}
              </p>
            )}
          </div>
          {showStepper && (
            <div className="mx-auto flex max-w-xl items-center justify-between gap-2 px-1">
              {[
                { num: 1, label: 'Shipping' },
                { num: 2, label: 'Payment' },
                { num: 3, label: 'Confirm' },
              ].map((st, idx) => {
                const done = activeStep > st.num;
                const current = activeStep === st.num;
                return (
                  <div key={st.num} className="flex flex-1 items-center gap-2 last:flex-none">
                    <button
                      type="button"
                      onClick={() => {
                        if (st.num < activeStep) setActiveStep(st.num);
                      }}
                      disabled={st.num > activeStep}
                      className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition sm:px-4 ${
                        current
                          ? 'border-rose-brand bg-rose-brand text-white shadow-sm'
                          : done
                            ? 'cursor-pointer border-ink bg-ink text-canvas hover:bg-rose-brand hover:border-rose-brand'
                            : 'cursor-not-allowed border-line bg-white text-ink-muted'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                          current
                            ? 'bg-white/25 text-white'
                            : done
                              ? 'bg-white/20 text-white'
                              : 'bg-rose-tint text-ink-muted'
                        }`}
                      >
                        {done ? <Check className="h-3 w-3" /> : st.num}
                      </span>
                      <span className="hidden sm:inline">{st.label}</span>
                    </button>
                    {idx < 2 && (
                      <div
                        className={`h-[2px] flex-1 rounded-full transition-colors ${
                          activeStep > st.num ? 'bg-ink' : 'bg-line'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : isExpressLayout ? (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-ink via-ink to-rose-deep px-5 py-5 text-white shadow-sm sm:px-8 sm:py-6">
          <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/75">
                {checkoutEyebrowText}
              </p>
              <h1 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">
                {checkoutTitleText}
              </h1>
              {checkoutSubtitleText ? (
                <p className="mt-1 text-xs text-white/80">{checkoutSubtitleText}</p>
              ) : (
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/80">
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 text-rose-tint" /> Fast 1-Page Checkout
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-rose-tint" /> Secure Order
                  </span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-xs">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  {items.reduce((sum, i) => sum + i.quantity, 0)} Items · Payable
                </p>
                <p className="text-xl font-bold tracking-tight text-white">
                  {formatPrice(grandTotal)}
                </p>
              </div>
              {quickOrderItem && (
                <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-ink">
                  Quick
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`flex flex-wrap items-end justify-between gap-4 ${
            isDefaultTheme || isFashion ? 'border-b border-line pb-4 sm:pb-5' : meta.heroHeaderClass
          }`}
        >
          <div>
            <p className={isDefaultTheme || isFashion ? meta.eyebrowClass : meta.heroEyebrowClass}>
              {checkoutEyebrowText}
            </p>
            <h1
              className={`mt-1 ${
                isDefaultTheme || isFashion
                  ? `text-2xl sm:text-3xl ${meta.headingClass}`
                  : meta.heroTitleClass
              }`}
            >
              {checkoutTitleText}
            </h1>
            {checkoutSubtitleText && (
              <p className={`mt-1 text-xs ${isDefaultTheme || isFashion ? 'text-ink-muted' : 'text-white/80'}`}>
                {checkoutSubtitleText}
              </p>
            )}
            {showStepper && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em]">
                <span className={`px-2.5 py-1 ${isFashion ? 'rounded-none' : 'rounded-full'} ${stepDoneBg}`}>
                  1. Shipping
                </span>
                <span className={`opacity-60 ${isDefaultTheme || isFashion ? 'text-ink-muted' : 'text-white'}`}>→</span>
                <span className={`px-2.5 py-1 ${isFashion ? 'rounded-none' : 'rounded-full'} ${isDefaultTheme || isFashion ? 'bg-rose-tint text-ink' : 'bg-white/20 text-white'}`}>
                  2. Payment
                </span>
                <span className={`opacity-60 ${isDefaultTheme || isFashion ? 'text-ink-muted' : 'text-white'}`}>→</span>
                <span className={`px-2.5 py-1 ${isFashion ? 'rounded-none' : 'rounded-full'} ${isDefaultTheme || isFashion ? 'bg-rose-tint text-ink-muted' : 'bg-white/15 text-white/90'}`}>
                  3. Confirm
                </span>
              </div>
            )}
          </div>
          {quickOrderItem && (
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold ${
                isDefaultTheme || isFashion ? meta.badgeClass : 'rounded-full bg-white text-ink shadow-xs'
              }`}
            >
              <Zap className="h-3.5 w-3.5 shrink-0 text-rose-brand" /> Direct Single-Item Order
            </span>
          )}
        </div>
      )}

      {/* Mobile Collapsible Order Summary */}
      <div className={`overflow-hidden lg:hidden ${meta.panelClass}`}>
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((o) => !o)}
          className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
        >
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink">
            <ShoppingBag className="h-4 w-4 text-rose-brand" />
            <span>
              Order Summary ({items.reduce((sum, i) => sum + i.quantity, 0)})
            </span>
            <ChevronDown
              className={`h-4 w-4 text-ink-muted transition-transform ${
                mobileSummaryOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
          <span className="text-base font-bold text-rose-brand">{formatPrice(grandTotal)}</span>
        </button>

        {mobileSummaryOpen && (
          <div className="space-y-3 border-t border-line bg-canvas/50 px-4 py-3.5 text-xs">
            {items.map((item) => (
              <div key={item._id} className="flex items-center gap-3">
                <img loading="lazy" decoding="async"
                  src={item.image || DEFAULT_PRODUCT_IMAGE}
                  alt={item.title}
                  className="h-12 w-10 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{item.title}</p>
                  <p className="text-[11px] text-ink-muted">Qty {item.quantity}</p>
                </div>
                <span className="font-semibold text-ink">{formatPrice(item.lineTotal)}</span>
              </div>
            ))}
            <div className="space-y-1.5 border-t border-line pt-2.5">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-rose-brand">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-muted">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Guest Auth Option Banner (Sign In / Sign Up links) */}
      {!isAuthenticated && showGuestBanner && (
        <div className={`flex flex-col justify-between gap-3 p-4 text-xs sm:flex-row sm:items-center sm:px-5 sm:py-3.5 ${meta.softCardClass}`}>
          <div>
            <p className="font-semibold text-ink">Checking out as a Guest</p>
            <p className="mt-0.5 text-ink-muted">
              Order right away, or sign in / create an account to save order history.
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <Link
              to="/login"
              state={{ from: '/checkout' }}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 px-4 font-semibold transition sm:min-h-[36px] ${meta.buttonSecondary}`}
            >
              <LogIn className="h-3.5 w-3.5" /> Sign In
            </Link>
            <Link
              to="/register"
              state={{ from: '/checkout' }}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 px-4 font-semibold transition sm:min-h-[36px] ${meta.buttonPrimary}`}
            >
              <UserPlus className="h-3.5 w-3.5" /> Sign Up
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className={`grid gap-6 lg:grid-cols-12 ${isExpressLayout ? 'lg:gap-6' : 'lg:gap-8'}`}>
        {/* Left Form */}
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-7">
          {/* Stepped Mode: Compact Review Chips for Completed Steps */}
          {isSteppedLayout && activeStep >= 2 && (
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-xs">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
                  <MapPin className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-ink">
                    {watchedFullName || 'Recipient'} · +88{watchedPhone}
                  </p>
                  <p className="mt-0.5 truncate text-ink-muted">
                    {watchedStreet}
                    {watchedCity ? `, ${watchedCity}` : ''} ·{' '}
                    {deliveryArea === 'DHAKA_CITY' ? 'Dhaka City' : 'Outside Dhaka City'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStep(1)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:border-rose-brand hover:text-rose-brand"
              >
                <Pencil className="h-3 w-3" /> Edit
              </button>
            </div>
          )}

          {isSteppedLayout && activeStep === 3 && (
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-xs">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
                  {paymentMethod === 'COD' ? <Banknote className="h-3.5 w-3.5" /> : <CreditCard className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-ink">
                    {enabledPayments.find((p) => p.code === paymentMethod)?.name || paymentMethod}
                  </p>
                  <p className="mt-0.5 text-ink-muted">
                    {activeDelivery?.title || 'Standard Delivery'} ·{' '}
                    {shippingFee === 0 ? 'Free Shipping' : formatPrice(shippingFee)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:border-rose-brand hover:text-rose-brand"
              >
                <Pencil className="h-3 w-3" /> Edit
              </button>
            </div>
          )}

          {/* Shipping Address */}
          {(!isSteppedLayout || activeStep === 1) && (
          <section className={`${isExpressLayout ? 'p-4 sm:p-6' : 'p-4 sm:p-8'} ${meta.cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className={`text-lg sm:text-xl ${meta.headingClass}`}>
                Shipping Details
              </h2>
              {isAuthenticated && (
                <Link
                  to="/account?tab=addresses"
                  className="text-xs font-semibold text-rose-brand hover:underline"
                >
                  Manage Addresses
                </Link>
              )}
            </div>

            {user?.addresses?.length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {user.addresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-rose-brand hover:bg-rose-tint"
                  >
                    <span className="font-semibold text-rose-brand">{addr.label || 'Saved'}</span>
                    <span className="max-w-[160px] truncate text-ink-muted">· {addr.street}</span>
                    {addr.isDefault && (
                      <span className="rounded-full bg-rose-tint px-1.5 py-0.5 text-[10px] font-bold text-rose-deep">
                        Default
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-3.5 sm:mt-5 sm:grid-cols-2 sm:gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  {shippingFields.fullName?.label || 'Full Name'}
                </label>
                <input
                  type="text"
                  {...register('fullName')}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  {shippingFields.phone?.label || 'Phone Number'}
                </label>
                {(() => {
                  const phoneVal = watch('phone') || '';
                  const liveErr = phoneVal ? getBdPhoneError(phoneVal) : '';
                  const isPhoneValid = isValidBdPhone(phoneVal);

                  return (
                    <>
                      <div className="flex min-h-[44px] w-full overflow-hidden rounded-xl border border-line bg-canvas focus-within:border-rose-brand">
                        <span className="flex shrink-0 items-center border-r border-line bg-white px-3 text-sm font-semibold text-ink">
                          +88
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={18}
                          value={phoneVal}
                          onChange={(e) => {
                            const formatted = normalizeBdPhone(e.target.value);
                            setValue('phone', formatted, { shouldValidate: true, shouldDirty: true });
                          }}
                          placeholder="017XXXXXXXX"
                          className="w-full bg-transparent px-3.5 py-2.5 text-base text-ink outline-none sm:text-sm"
                        />
                      </div>
                      {errors.phone ? (
                        <p className="mt-1 text-xs text-rose-brand">{errors.phone.message}</p>
                      ) : liveErr ? (
                        <p className="mt-1 text-[11px] font-medium text-amber-700">{liveErr}</p>
                      ) : isPhoneValid ? (
                        <p className="mt-1 text-[11px] font-medium text-emerald-700">
                          Valid number (+88{phoneVal})
                        </p>
                      ) : (
                        <p className="mt-1 text-[11px] text-ink-muted">
                          11 digits starting with 012–019
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>

              {collapseOptionals && hasAnyOptionalField && (
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => setOptionalsOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line bg-canvas px-3.5 py-1.5 text-[11px] font-semibold text-ink-muted transition hover:border-rose-brand hover:text-rose-brand"
                  >
                    {optionalsOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {optionalsOpen
                      ? 'Hide optional fields'
                      : 'Add email, postal code or order note (optional)'}
                  </button>
                </div>
              )}

              {isEmailEnabled && showInlineOptionals && (
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                    {shippingFields.email?.label || 'Email Address'}{' '}
                    {!isEmailRequired && '(Optional)'}
                  </label>
                  <input
                    type="email"
                    {...register('email')}
                    placeholder="you@example.com"
                    className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-rose-brand">{errors.email.message}</p>
                  )}
                </div>
              )}

              {isDefaultTheme ? (
                <div
                  className={`sm:col-span-2 grid grid-cols-1 gap-3.5 sm:gap-4 ${
                    isCityEnabled ? 'sm:grid-cols-[7fr_3fr]' : ''
                  }`}
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                      {shippingFields.street?.label || 'Street Address'}
                    </label>
                    <input
                      type="text"
                      {...register('street')}
                      placeholder="House, Road, Block / Area"
                      className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                    />
                    {errors.street && (
                      <p className="mt-1 text-xs text-rose-brand">{errors.street.message}</p>
                    )}
                  </div>

                  {isCityEnabled && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                        {!shippingFields.city?.label || shippingFields.city.label === 'City / District'
                          ? 'District'
                          : shippingFields.city.label}
                      </label>
                      <input
                        type="text"
                        {...register('city')}
                        placeholder="e.g. Dhaka"
                        className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs text-rose-brand">{errors.city.message}</p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                      {shippingFields.street?.label || 'Street Address'}
                    </label>
                    <input
                      type="text"
                      {...register('street')}
                      placeholder="House, Road, Block / Area"
                      className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                    />
                    {errors.street && (
                      <p className="mt-1 text-xs text-rose-brand">{errors.street.message}</p>
                    )}
                  </div>

                  {isCityEnabled && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                        {!shippingFields.city?.label || shippingFields.city.label === 'City / District'
                          ? 'District'
                          : shippingFields.city.label}
                      </label>
                      <input
                        type="text"
                        {...register('city')}
                        placeholder="e.g. Dhaka, Chattogram, Rajshahi"
                        className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs text-rose-brand">{errors.city.message}</p>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Explicit Delivery Area Selector */}
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Delivery Area
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      id: 'DHAKA_CITY',
                      label: 'Dhaka City',
                      fee:
                        campaignEval?.freeShippingUnlocked ||
                        couponFreeShipping ||
                        (activeDelivery?.freeAbove && subtotal >= activeDelivery.freeAbove)
                          ? 0
                          : Number(activeDelivery?.feeDhaka ?? 70),
                    },
                    {
                      id: 'OUTSIDE_DHAKA',
                      label: 'Outside Dhaka City',
                      fee:
                        campaignEval?.freeShippingUnlocked ||
                        couponFreeShipping ||
                        (activeDelivery?.freeAbove && subtotal >= activeDelivery.freeAbove)
                          ? 0
                          : Number(activeDelivery?.feeOutside ?? 120),
                    },
                  ].map((opt) => {
                    const selected = deliveryArea === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          deliveryAreaTouchedRef.current = true;
                          setDeliveryArea(opt.id);
                        }}
                        className={`flex min-h-[46px] items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition ${
                          selected
                            ? 'border-rose-brand bg-rose-tint/70 text-ink ring-1 ring-rose-brand/30'
                            : 'border-line bg-canvas text-ink-muted hover:border-ink/40 hover:text-ink'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                              selected ? 'border-rose-brand' : 'border-line'
                            }`}
                          >
                            {selected && <span className="h-2 w-2 rounded-full bg-rose-brand" />}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                        <span className="text-xs font-bold text-rose-brand">
                          {opt.fee === 0 ? 'Free' : formatPrice(opt.fee)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isPostalEnabled && showInlineOptionals && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                    {shippingFields.postalCode?.label || 'Postal Code'} (Optional)
                  </label>
                  <input
                    type="text"
                    {...register('postalCode')}
                    placeholder="1205"
                    className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                  />
                </div>
              )}

              {customShippingFields.map((cf) => (
                <div key={cf.id} className={cf.type === 'textarea' ? 'sm:col-span-2' : ''}>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                    {cf.label} {!cf.required && '(Optional)'}
                  </label>
                  {cf.type === 'textarea' ? (
                    <textarea
                      rows={2}
                      value={customValues[cf.key] || ''}
                      onChange={(e) => {
                        setCustomValues((prev) => ({ ...prev, [cf.key]: e.target.value }));
                        setCustomErrors((prev) => ({ ...prev, [cf.key]: '' }));
                      }}
                      placeholder={cf.placeholder || ''}
                      className="w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                    />
                  ) : (
                    <input
                      type={cf.type || 'text'}
                      value={customValues[cf.key] || ''}
                      onChange={(e) => {
                        setCustomValues((prev) => ({ ...prev, [cf.key]: e.target.value }));
                        setCustomErrors((prev) => ({ ...prev, [cf.key]: '' }));
                      }}
                      placeholder={cf.placeholder || ''}
                      className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                    />
                  )}
                  {customErrors[cf.key] && (
                    <p className="mt-1 text-xs text-rose-brand">{customErrors[cf.key]}</p>
                  )}
                </div>
              ))}

              {isNotesEnabled && showInlineOptionals && (
                <div className="sm:col-span-2">
                  {isDefaultTheme ? (
                    notesOpen ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
                            {shippingFields.notes?.label || 'Order Notes'} (Optional)
                          </label>
                          <button
                            type="button"
                            onClick={() => setNotesOpen(false)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted transition hover:text-rose-brand"
                          >
                            <Minus className="h-3 w-3" /> Hide
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          autoFocus
                          {...register('notes')}
                          placeholder="Any delivery instructions (e.g. call before delivery, landmark)..."
                          className="w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setNotesOpen(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-brand transition hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add {shippingFields.notes?.label || 'order note'} / delivery instructions (optional)
                      </button>
                    )
                  ) : (
                    <>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                        {shippingFields.notes?.label || 'Order Notes'} (Optional)
                      </label>
                      <textarea
                        rows={2}
                        {...register('notes')}
                        placeholder="Any delivery instructions..."
                        className="w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-base text-ink outline-none focus:border-rose-brand sm:text-sm"
                      />
                    </>
                  )}
                </div>
              )}

              {isSingleCodOnly && (
                <div className="sm:col-span-2 pt-1">
                  <div className="flex items-center gap-2.5 rounded-xl border border-rose-brand/20 bg-rose-tint/55 px-4 py-2.5 text-xs font-semibold text-ink">
                    <Banknote className="h-4 w-4 shrink-0 text-rose-brand" />
                    <span>100% Cash On Delivery.</span>
                  </div>
                </div>
              )}
            </div>

            {isSteppedLayout && (
              <div className="mt-6 flex justify-end border-t border-line pt-4">
                <button
                  type="button"
                  onClick={handleAdvanceFromShipping}
                  className={`inline-flex h-11 items-center justify-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
                >
                  Continue to Payment <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>
          )}

          {/* Delivery Method (Optional UI — Shipping Fee still applies when hidden) */}
          {showDeliverySection && (!isSteppedLayout || activeStep === 2) && (
            <section className={`${isExpressLayout ? 'p-4 sm:p-6' : 'p-4 sm:p-8'} ${meta.cardClass}`}>
              <h2 className={`text-lg sm:text-xl ${meta.headingClass}`}>
                Delivery Method
              </h2>
              <div className="mt-3.5 grid gap-3 sm:mt-4 sm:grid-cols-2">
                {deliveryMethods.map((method) => {
                  const fee = computeMethodFee(method);
                  const isSelected = deliveryMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setDeliveryMethod(method.id)}
                      className={`flex items-start gap-3 border p-4 text-left transition ${
                        isFashion ? 'rounded-none' : isMarketplace ? 'rounded-lg' : 'rounded-2xl'
                      } ${
                        isSelected
                          ? 'border-rose-brand bg-rose-tint/50'
                          : 'border-line bg-canvas hover:border-ink'
                      }`}
                    >
                      <Truck className="mt-0.5 h-5 w-5 shrink-0 text-rose-brand" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink">{method.title}</span>
                          <span className="text-xs font-bold text-ink">
                            {fee === 0 ? 'FREE' : formatPrice(fee)}
                          </span>
                        </div>
                        {method.subtitle && (
                          <p className="mt-1 text-xs text-ink-muted">{method.subtitle}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Payment Method (hidden as separate card in Rose when only COD is active) */}
          {(!isSingleCodOnly || isSteppedLayout) && (!isSteppedLayout || activeStep === 2) && (
          <section className={`${isExpressLayout ? 'p-4 sm:p-6' : 'p-4 sm:p-8'} ${meta.cardClass}`}>
            <h2 className={`text-lg sm:text-xl ${meta.headingClass}`}>Payment Method</h2>
            {enabledPayments.length > 0 ? (
              <div className="mt-3.5 grid gap-3 sm:mt-4 sm:grid-cols-2">
                {enabledPayments.map((gw) => {
                  const Icon = gw.code === 'COD' ? Banknote : CreditCard;
                  const isSelected = paymentMethod === gw.code;
                  return (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => setPaymentMethod(gw.code)}
                      className={`flex items-start gap-3 border p-4 text-left transition ${
                        isFashion ? 'rounded-none' : isMarketplace ? 'rounded-lg' : 'rounded-2xl'
                      } ${
                        isSelected
                          ? 'border-rose-brand bg-rose-tint/50'
                          : 'border-line bg-canvas hover:border-ink'
                      }`}
                    >
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-rose-brand" />
                      <div className="min-w-0">
                        <span className="block text-sm font-semibold text-ink">{gw.name}</span>
                        {gw.description && (
                          <p className="mt-1 text-xs text-ink-muted">{gw.description}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 rounded-xl border border-line bg-canvas p-4 text-xs text-ink-muted">
                No payment method is currently active. Please contact support.
              </p>
            )}

            {isSteppedLayout && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line px-5 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-ink"
                >
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveStep(3);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`inline-flex h-11 items-center justify-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
                >
                  Review Order <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>
          )}

          {/* Stepped Mode Step 3: Dedicated Confirm Card on Left */}
          {isSteppedLayout && activeStep === 3 && (
            <section className={`p-4 sm:p-8 ${meta.cardClass}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className={`text-lg sm:text-xl ${meta.headingClass}`}>Review &amp; Confirm</h2>
                <span className="rounded-full bg-rose-tint px-3 py-1 text-[11px] font-bold text-rose-deep">
                  Final Step
                </span>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Double-check your items, delivery area, and total payable amount before confirming your order.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line px-5 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-ink"
                >
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || enabledPayments.length === 0 || hasCampaignBlockers}
                  className={`inline-flex h-12 flex-1 items-center justify-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.14em] transition disabled:opacity-60 sm:flex-none ${meta.buttonPrimary}`}
                >
                  {submitBtnText}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right Summary */}
        <div className="min-w-0 lg:col-span-5">
          <div className={`space-y-5 lg:sticky lg:top-24 ${isExpressLayout ? 'p-4 sm:p-6 ring-1 ring-rose-brand/15' : 'p-4 sm:p-8'} ${meta.cardClass}`}>
            <h2 className={`text-lg sm:text-xl ${meta.headingClass}`}>{checkoutSummaryTitleText}</h2>

            <CheckoutBlockersBanner blockers={campaignEval?.checkoutBlockers} />

            {!quickOrderItem && (
              <OrderBumpsSection
                orderBumps={campaignEval?.orderBumps}
                nominalUnlocks={campaignEval?.nominalUnlocks}
                bogoNotices={campaignEval?.bogoNotices}
                progressNotices={campaignEval?.progressNotices}
                context="checkout"
                onAddProduct={handleAddBumpInCheckout}
                addingId={addingBumpId}
              />
            )}

            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item._id} className="flex items-center gap-3">
                  <img loading="lazy" decoding="async"
                    src={item.image || DEFAULT_PRODUCT_IMAGE}
                    alt={item.title}
                    className="h-14 w-12 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                    <p className="text-xs text-ink-muted">
                      Qty {item.quantity}
                      {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-ink">
                    {formatPrice(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            {!quickOrderItem && showCheckoutCoupon && (
              <div className="space-y-2 border-t border-line pt-3">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-xl border border-rose-brand/30 bg-rose-tint px-3 py-2 text-xs">
                    <span className="flex flex-wrap items-center gap-1.5 font-semibold text-rose-deep">
                      <Tag className="h-3.5 w-3.5" />
                      <span>{appliedCoupon.code}</span>
                      {couponDisc > 0 && <span>(-{formatPrice(couponDisc)})</span>}
                      {couponFreeShipping && (
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-ink">
                          Free Ship
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCoupon(isAuthenticated)}
                      className="rounded p-0.5 text-ink hover:text-rose-brand"
                      title="Remove coupon"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={checkoutCouponInput}
                        onChange={(e) => setCheckoutCouponInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyCheckoutCoupon(checkoutCouponInput);
                          }
                        }}
                        placeholder="Promo / Voucher code"
                        className="min-h-[38px] min-w-0 flex-1 rounded-full border border-line bg-canvas px-3.5 text-xs uppercase text-ink outline-none focus:border-rose-brand"
                      />
                      <button
                        type="button"
                        disabled={applyingCoupon}
                        onClick={() => handleApplyCheckoutCoupon(checkoutCouponInput)}
                        className="rounded-full border border-ink px-3.5 text-xs font-semibold text-ink transition hover:bg-ink hover:text-canvas disabled:opacity-50"
                      >
                        {applyingCoupon ? '...' : 'Apply'}
                      </button>
                    </div>
                    {publicVouchers.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {publicVouchers.slice(0, 3).map((v) => (
                          <button
                            key={v._id || v.code}
                            type="button"
                            disabled={applyingCoupon}
                            onClick={() => handleApplyCheckoutCoupon(v.code)}
                            title={v.description || v.title || v.code}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-brand/30 bg-rose-tint/60 px-2 py-0.5 text-[10px] font-semibold text-rose-deep hover:bg-rose-tint"
                          >
                            <Tag className="h-2.5 w-2.5" /> {v.code}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {couponDisc > 0 && (
                <div className="flex justify-between text-rose-brand">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatPrice(couponDisc)}</span>
                </div>
              )}
              <AppliedCampaignsSummaryRows
                appliedCampaigns={campaignEval?.appliedCampaigns}
                freeShippingUnlocked={Boolean(campaignEval?.freeShippingUnlocked || couponFreeShipping)}
              />
              <div className="flex justify-between text-ink-muted">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</span>
              </div>
              <div
                className={`flex items-center justify-between pt-3 text-lg font-bold text-ink ${
                  isExpressLayout
                    ? 'rounded-2xl bg-rose-tint/60 px-4 py-3 text-rose-deep'
                    : 'border-t border-line'
                }`}
              >
                <span>Total Payable</span>
                <span>{formatPrice(grandTotal)}</span>
              </div>
            </div>

            {(!isSteppedLayout || activeStep === 3) ? (
              <button
                type="submit"
                disabled={isSubmitting || enabledPayments.length === 0 || hasCampaignBlockers}
                className={`flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] transition disabled:opacity-60 ${meta.buttonPrimary}`}
              >
                {submitBtnText}
              </button>
            ) : (
              <button
                type="button"
                onClick={activeStep === 1 ? handleAdvanceFromShipping : () => { setActiveStep(3); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className={`flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
              >
                {activeStep === 1 ? 'Continue to Payment' : 'Review Order'}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {showTrustNote && (
              <div className="flex items-center justify-center gap-2 text-xs text-ink-muted">
                <ShieldCheck className="h-4 w-4 text-rose-brand" />
                <span>{checkoutTrustNoteText}</span>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Mobile CTA Bar */}
        {showStickyMobileCta && (
          <div className="fixed inset-x-0 bottom-[62px] z-30 flex items-center justify-between gap-3 border-t border-line bg-white/95 px-4 py-2.5 shadow-[0_-6px_24px_rgba(31,23,26,0.08)] backdrop-blur-md md:hidden">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                Total Payable
              </p>
              <p className="truncate text-lg font-bold leading-tight text-ink">
                {formatPrice(grandTotal)}
              </p>
            </div>
            {(!isSteppedLayout || activeStep === 3) ? (
              <button
                type="submit"
                disabled={isSubmitting || enabledPayments.length === 0 || hasCampaignBlockers}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 px-5 text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-60 ${meta.buttonPrimary}`}
              >
                {isSubmitting ? 'Processing...' : checkoutPlaceOrderLabel}
              </button>
            ) : (
              <button
                type="button"
                onClick={activeStep === 1 ? handleAdvanceFromShipping : () => { setActiveStep(3); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 px-5 text-[11px] font-bold uppercase tracking-wider transition ${meta.buttonPrimary}`}
              >
                {activeStep === 1 ? 'Next Step' : 'Review'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </form>

      {otpOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink">Mobile Verification Required</h3>
                  <p className="text-xs text-ink-muted">Order {otpOrder.orderNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOtpOrder(null)}
                className="rounded-full p-1 text-ink-muted hover:bg-canvas hover:text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-ink-muted">
              To protect against fraudulent orders, please enter the 6-digit OTP sent to{' '}
              <span className="font-semibold text-ink">{otpOrder.phone}</span>. Your order will only be confirmed after
              verification.
            </p>

            {otpOrder.deliveryStatus && otpOrder.deliveryStatus !== 'SENT' && (
              <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                SMS delivery status: {otpOrder.deliveryStatus}. If you did not receive the code, click Resend OTP or
                contact support.
              </p>
            )}

            <div className="mt-5 space-y-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                className="h-12 w-full rounded-2xl border border-line bg-canvas px-4 text-center font-mono text-lg font-bold tracking-[0.35em] text-ink outline-none focus:border-rose-brand"
              />

              <button
                type="button"
                disabled={otpVerifying || otpCode.length !== 6}
                onClick={async () => {
                  try {
                    setOtpVerifying(true);
                    const res = await orderApi.verifyFraudOtp(otpOrder.orderNumber, otpCode, otpOrder.token);
                    if (quickOrderItem) {
                      sessionStorage.removeItem('maison-rose-quick-order');
                    } else {
                      resetLocalCart();
                    }
                    if (res.requiresPayment) {
                      const paymentInit = await initOnlinePayment(paymentMethod, otpOrder.orderNumber);
                      window.location.href = paymentInit.gatewayUrl;
                      return;
                    }
                    toast.success('OTP verified! Order confirmed.');
                    let storedTok = '';
                    try {
                      storedTok = sessionStorage.getItem(`order_token_${otpOrder.orderNumber}`) || '';
                    } catch {
                      storedTok = '';
                    }
                    const qTok = storedTok ? `?token=${encodeURIComponent(storedTok)}` : '';
                    navigate(`/order-success/${otpOrder.orderNumber}${qTok}`, { replace: true });
                  } catch (err) {
                    toast.error(err.response?.data?.message || err.message || 'Invalid OTP');
                  } finally {
                    setOtpVerifying(false);
                  }
                }}
                className="flex h-11 w-full items-center justify-center rounded-full bg-ink text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand disabled:opacity-50"
              >
                {otpVerifying ? 'Verifying...' : 'Verify & Confirm Order'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  disabled={otpResending}
                  onClick={async () => {
                    try {
                      setOtpResending(true);
                      const res = await orderApi.resendFraudOtp(otpOrder.orderNumber, otpOrder.token);
                      setOtpOrder((prev) =>
                        prev ? { ...prev, deliveryStatus: res.otpDeliveryStatus || '' } : prev
                      );
                      if (res.sent) {
                        toast.success('New OTP sent to your mobile');
                      } else {
                        toast.error('SMS gateway could not send OTP');
                      }
                    } catch (err) {
                      toast.error(err.response?.data?.message || 'Please wait before resending');
                    } finally {
                      setOtpResending(false);
                    }
                  }}
                  className="font-semibold text-rose-brand hover:underline disabled:opacity-50"
                >
                  {otpResending ? 'Sending...' : 'Resend OTP'}
                </button>
                <span className="text-[11px] text-ink-muted">6-digit SMS code</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
