export const INVOICE_TEMPLATES = [
  {
    id: 'classic-clean',
    name: 'Classic Editorial',
    description: 'Clean structured divider header with crisp item ledger for A4 printing.',
    paperHint: 'A4 / A5 Standard',
    swatches: ['#0F172A', '#475569', '#F8FAFC'],
    defaults: {
      accentColor: '#0F172A',
      secondaryColor: '#F8FAFC',
      textColor: '#0F172A',
      paperSize: 'A4',
      tableStriped: false,
      roundedCorners: true,
    },
  },
  {
    id: 'modern-band',
    name: 'Modern Accent Banner',
    description: 'Bold colored header band, pill badges, and shaded totals summary box.',
    paperHint: 'A4 Recommended',
    swatches: ['#4F46E5', '#EEF2FF', '#0F172A'],
    defaults: {
      accentColor: '#4F46E5',
      secondaryColor: '#EEF2FF',
      textColor: '#0F172A',
      paperSize: 'A4',
      tableStriped: true,
      roundedCorners: true,
    },
  },
  {
    id: 'minimal-boutique',
    name: 'Minimal Boutique',
    description: 'Airy editorial typography with dusty rosewood accents and hairline borders.',
    paperHint: 'A4 / A5 Boutique',
    swatches: ['#C25972', '#F9EEF1', '#1F171A'],
    defaults: {
      accentColor: '#C25972',
      secondaryColor: '#F9EEF1',
      textColor: '#1F171A',
      paperSize: 'A4',
      tableStriped: false,
      roundedCorners: true,
    },
  },
  {
    id: 'corporate-ledger',
    name: 'Corporate Ledger',
    description: 'Formal bordered table cells, BIN/VAT header block, and signature footer.',
    paperHint: 'A4 Business',
    swatches: ['#0F766E', '#F0FDFA', '#0F172A'],
    defaults: {
      accentColor: '#0F766E',
      secondaryColor: '#F0FDFA',
      textColor: '#0F172A',
      paperSize: 'A4',
      tableStriped: true,
      roundedCorners: false,
    },
  },
  {
    id: 'thermal-compact',
    name: 'Compact / Thermal POS',
    description: '80mm narrow receipt layout built for fast thermal or counter printing.',
    paperHint: '80mm Thermal Roll',
    swatches: ['#111827', '#F3F4F6', '#111827'],
    defaults: {
      accentColor: '#111827',
      secondaryColor: '#F3F4F6',
      textColor: '#111827',
      paperSize: 'THERMAL_80',
      tableStriped: false,
      roundedCorners: false,
    },
  },
];

export const INVOICE_FONT_OPTIONS = [
  { value: 'noto-bengali', label: 'Noto Sans Bengali (Best for Bangla + English)' },
  { value: 'hind-siliguri', label: 'Hind Siliguri (Modern Geometric Bangla)' },
  { value: 'tiro-bangla', label: 'Tiro Bangla (Classic Editorial Serif)' },
  { value: 'jakarta', label: 'Plus Jakarta Sans + Bengali Fallback' },
];

export const PAPER_SIZE_OPTIONS = [
  { value: 'A4', label: 'A4 Full Page (210 × 297 mm)' },
  { value: 'A5', label: 'A5 Compact (148 × 210 mm)' },
  { value: 'THERMAL_80', label: '80mm Thermal POS Receipt' },
];

export const FONT_SIZE_OPTIONS = [
  { value: 'compact', label: 'Compact (11px)' },
  { value: 'normal', label: 'Standard (13px)' },
  { value: 'large', label: 'Large (14.5px)' },
];

export const COURIER_SLIP_LAYOUT_OPTIONS = [
  { value: 'LABEL_4X6', label: '4×6 Inch Thermal Label (100×150mm)' },
  { value: 'A5', label: 'A5 Half-Page Courier Slip' },
  { value: 'A4_TWO_UP', label: 'A4 Paper (2 Slips Per Page)' },
];

export const HEADER_LAYOUT_OPTIONS = [
  { value: 'split', label: 'Split (Logo Left · Invoice Meta Right)' },
  { value: 'centered', label: 'Centered (Boutique / Thermal Style)' },
  { value: 'reversed', label: 'Reversed (Invoice Meta Left · Logo Right)' },
];

export const PAGE_MARGIN_OPTIONS = [
  { value: 'compact', label: 'Compact Margins (6mm)' },
  { value: 'normal', label: 'Standard Margins (12mm)' },
  { value: 'spacious', label: 'Spacious Margins (18mm)' },
];

export const BORDER_STYLE_OPTIONS = [
  { value: 'solid', label: 'Solid Borders' },
  { value: 'dashed', label: 'Dashed / Receipt Borders' },
  { value: 'bold', label: 'Bold High-Contrast Borders' },
];

export const FOOTER_ALIGN_OPTIONS = [
  { value: 'left', label: 'Left Aligned' },
  { value: 'center', label: 'Centered' },
  { value: 'right', label: 'Right Aligned' },
];

export const INVOICE_LABEL_PRESETS = {
  en: {
    documentTitle: 'INVOICE',
    orderNumberLabel: 'Order #',
    dateLabel: 'Date',
    paymentLabel: 'Payment',
    statusLabel: 'Status',
    billToLabel: 'Bill & Ship To',
    courierLabel: 'Courier & Dispatch',
    itemColumnLabel: 'Item',
    qtyColumnLabel: 'Qty',
    priceColumnLabel: 'Unit Price',
    totalColumnLabel: 'Total',
    subtotalLabel: 'Subtotal',
    shippingLabel: 'Shipping Fee',
    discountLabel: 'Discount',
    grandTotalLabel: 'Grand Total',
    paidLabel: 'Paid',
    dueLabel: 'Amount Due',
    thankYouNote: 'Thank you for shopping with us!',
    returnPolicyNote:
      '7-day easy exchange/return applies with intact packaging and original invoice.',
    signatureLabel: 'Authorized Signature',
  },
  bn: {
    documentTitle: 'ইনভয়েস / চালান',
    orderNumberLabel: 'অর্ডার নং',
    dateLabel: 'তারিখ',
    paymentLabel: 'পেমেন্ট',
    statusLabel: 'স্ট্যাটাস',
    billToLabel: 'ক্রেতা ও ডেলিভারি ঠিকানা',
    courierLabel: 'কুরিয়ার তথ্য',
    itemColumnLabel: 'পণ্যের বিবরণ',
    qtyColumnLabel: 'পরিমাণ',
    priceColumnLabel: 'একক মূল্য',
    totalColumnLabel: 'মোট',
    subtotalLabel: 'সাবটোটাল',
    shippingLabel: 'ডেলিভারি চার্জ',
    discountLabel: 'ডিসকাউন্ট',
    grandTotalLabel: 'সর্বমোট',
    paidLabel: 'পরিশোধিত',
    dueLabel: 'বকেয়া (COD)',
    thankYouNote: 'আমাদের সাথে কেনাকাটার জন্য ধন্যবাদ!',
    returnPolicyNote:
      'অক্ষত প্যাকেজিং ও মূল ইনভয়েসসহ ৭ দিনের মধ্যে এক্সচেঞ্জ/রিটার্ন সুবিধা প্রযোজ্য।',
    signatureLabel: 'কর্তৃপক্ষের স্বাক্ষর',
  },
};

export const LEGACY_PLACEHOLDERS = {
  companyName: 'Maison Rose',
  tagline: 'Quality Essentials · Dhaka, Bangladesh',
  address: 'House 24, Road 11, Banani, Dhaka 1213',
  phone: '+880 1700-000000',
  email: 'support@maisonrose.bd',
  website: 'new.nakfulhouse.com',
};

export const DEFAULT_INVOICE_CONFIG = {
  templateId: 'classic-clean',
  accentColor: '#0F172A',
  secondaryColor: '#F8FAFC',
  textColor: '#0F172A',
  fontFamily: 'noto-bengali',
  fontSize: 'normal',
  paperSize: 'A4',
  headerLayout: 'split',
  pageMargin: 'normal',
  currencySymbol: '',
  footerAlign: 'left',
  tableStriped: false,
  roundedCorners: true,

  content: {
    logoUrl: '',
    logoHeight: 44,
    companyName: '',
    tagline: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    taxId: '',
    documentTitle: 'INVOICE',
    headerBadgeText: '',
    watermarkText: '',
    orderNumberLabel: 'Order #',
    dateLabel: 'Date',
    paymentLabel: 'Payment',
    statusLabel: 'Status',
    billToLabel: 'Bill & Ship To',
    courierLabel: 'Courier & Dispatch',
    itemColumnLabel: 'Item',
    qtyColumnLabel: 'Qty',
    priceColumnLabel: 'Unit Price',
    totalColumnLabel: 'Total',
    subtotalLabel: 'Subtotal',
    shippingLabel: 'Shipping Fee',
    discountLabel: 'Discount',
    grandTotalLabel: 'Grand Total',
    paidLabel: 'Paid',
    dueLabel: 'Amount Due',
    thankYouNote: 'Thank you for shopping with us!',
    returnPolicyNote:
      '7-day easy exchange/return applies with intact packaging and original invoice.',
    signatureLabel: 'Authorized Signature',
    extraFooterText: '',
  },

  visibility: {
    showLogo: true,
    showTagline: true,
    showCompanyAddress: true,
    showPhone: true,
    showEmail: true,
    showWebsite: true,
    showTaxId: false,
    showItemIndex: false,
    showProductImage: false,
    showSku: true,
    showVariant: true,
    showUnitPrice: true,
    showPaymentInfo: true,
    showPaymentSummary: true,
    showOrderStatus: true,
    showCourierTracking: true,
    showCustomerNote: true,
    showCustomFields: true,
    showBarcode: true,
    showWatermark: false,
    showSignature: false,
    showReturnPolicy: true,
    showThankYou: true,
  },

  picklist: {
    title: 'WAREHOUSE PICKLIST & PACKING CHECKLIST',
    summaryHeading: '1. Aggregated Pick List (Warehouse Picking)',
    checklistHeading: '2. Per-Order Packing Checklist',
    showLogo: false,
    showAggregatedSummary: true,
    showPerOrderChecklist: true,
    showProductImage: true,
    showSku: true,
    showCustomerPhone: true,
    showOrderTotal: true,
    showOrderNotes: true,
    showSignoffBox: true,
  },

  courierSlip: {
    layout: 'LABEL_4X6',
    title: '',
    fontScale: 'normal',
    borderStyle: 'solid',
    accentColor: '',
    senderHeading: 'FROM (RETURN ADDRESS)',
    recipientHeading: 'DELIVER TO',
    codHeading: 'COD COLLECTION',
    prepaidBadgeText: 'PAID / PREPAID (0 TO COLLECT)',
    contentsHeading: 'Contents',
    handlingNote: 'Handle with care · Call customer before delivery',
    useCustomSender: false,
    senderName: '',
    senderPhone: '',
    senderAddress: '',
    showLogo: true,
    logoHeight: 30,
    showSenderAddress: true,
    showCourierBadge: true,
    showOrderNumber: true,
    showOrderDate: true,
    showBarcode: true,
    barcodeHeight: 34,
    showCodBox: true,
    showItemList: true,
    showItemVariant: true,
    showItemSku: false,
    showItemPrices: false,
    showCustomerNote: true,
    showFragileBadge: false,
    showWeightBox: true,
  },
};

export function extractCurrencySymbol(currencyStr = '') {
  const match = String(currencyStr || '').match(/\(([^)]+)\)/);
  if (match && match[1]) return match[1].trim();
  const trimmed = String(currencyStr || '').trim();
  if (trimmed && trimmed.length <= 3) return trimmed;
  return '৳';
}

export function extractStoreBrandDefaults(generalSettings, siteThemeConfig) {
  const gs = generalSettings && typeof generalSettings === 'object' ? generalSettings : {};
  const theme = siteThemeConfig && typeof siteThemeConfig === 'object' ? siteThemeConfig : {};

  const rawCanonical = String(gs.canonicalUrl || '').trim();
  const cleanCanonical = rawCanonical.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const fallbackHost = typeof window !== 'undefined' ? window.location.host : '';

  const address = String(
    gs.storeAddress ||
      gs.address ||
      theme.roseConfig?.footerAddress ||
      theme.footer?.address ||
      ''
  ).trim();

  return {
    companyName: String(gs.storeName || '').trim(),
    tagline: String(gs.tagline || '').trim(),
    logoUrl: String(gs.logoUrl || '').trim(),
    phone: String(gs.supportPhone || '').trim(),
    email: String(gs.supportEmail || '').trim(),
    website: cleanCanonical || fallbackHost,
    address,
    currencySymbol: extractCurrencySymbol(gs.currency),
    orderPrefix: String(gs.orderPrefix || 'ORD-').trim() || 'ORD-',
  };
}

export function mergeInvoiceConfig(remote) {
  if (!remote || typeof remote !== 'object') return DEFAULT_INVOICE_CONFIG;
  return {
    ...DEFAULT_INVOICE_CONFIG,
    ...remote,
    content: {
      ...DEFAULT_INVOICE_CONFIG.content,
      ...(remote.content || {}),
    },
    visibility: {
      ...DEFAULT_INVOICE_CONFIG.visibility,
      ...(remote.visibility || {}),
    },
    picklist: {
      ...DEFAULT_INVOICE_CONFIG.picklist,
      ...(remote.picklist || {}),
    },
    courierSlip: {
      ...DEFAULT_INVOICE_CONFIG.courierSlip,
      ...(remote.courierSlip || {}),
    },
  };
}

export function resolveInvoiceConfig(remote, generalSettings, siteThemeConfig) {
  const merged = mergeInvoiceConfig(remote);
  const storeDefaults = extractStoreBrandDefaults(generalSettings, siteThemeConfig);
  const resolvedContent = { ...merged.content };

  for (const key of ['companyName', 'tagline', 'logoUrl', 'phone', 'email', 'website', 'address']) {
    const rawVal = String(resolvedContent[key] ?? '').trim();
    const isLegacy =
      key in LEGACY_PLACEHOLDERS &&
      rawVal.toLowerCase() === LEGACY_PLACEHOLDERS[key].toLowerCase();
    if (!rawVal || isLegacy) {
      resolvedContent[key] = storeDefaults[key] || '';
    }
  }

  return {
    ...merged,
    currencySymbol: String(merged.currencySymbol || '').trim() || storeDefaults.currencySymbol || '৳',
    content: resolvedContent,
    courierSlip: {
      ...merged.courierSlip,
      accentColor: String(merged.courierSlip?.accentColor || '').trim() || '',
    },
  };
}

export function buildSamplePreviewOrders(generalSettings) {
  const prefix = String(generalSettings?.orderPrefix || 'ORD-').trim() || 'ORD-';
  return [
    {
      _id: 'sample-1',
      orderNumber: `${prefix}10421`,
      createdAt: '2026-12-15T10:30:00.000Z',
      paymentMethod: 'COD',
      paymentStatus: 'PENDING',
      orderStatus: 'CONFIRMED',
      subtotal: 3450,
      shippingFee: 70,
      discountAmount: 200,
      totalAmount: 3320,
      notes: 'Please call before delivery.',
      tracking: {
        courierName: 'Steadfast',
        trackingNumber: 'SF-9928410',
      },
      shippingAddress: {
        fullName: 'Tasnim Tabassum',
        phone: '+8801712345678',
        email: 'tasnim@example.com',
        street: 'House 12, Road 4, Dhanmondi',
        city: 'Dhaka',
        postalCode: '1205',
        customFields: { 'Alternative Phone': '01811-223344' },
      },
      items: [
        {
          product: 'prod-1',
          titleSnapshot: 'Jamdani Cotton Three-Piece (Pastel Rose)',
          variantLabel: 'Color: Pastel Rose · Size: M',
          skuSnapshot: 'SKU-JMD-01',
          imageSnapshot:
            'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=200&q=70',
          unitPrice: 2250,
          quantity: 1,
          lineTotal: 2250,
        },
        {
          product: 'prod-2',
          titleSnapshot: 'Minimalist Ceramic Diffuser',
          variantLabel: 'Ivory · 180ml',
          skuSnapshot: 'SKU-DIF-04',
          imageSnapshot:
            'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=200&q=70',
          unitPrice: 1200,
          quantity: 1,
          lineTotal: 1200,
        },
      ],
    },
    {
      _id: 'sample-2',
      orderNumber: `${prefix}10422`,
      createdAt: '2026-12-15T11:45:00.000Z',
      paymentMethod: 'PREPAID',
      paymentStatus: 'PAID',
      orderStatus: 'PROCESSING',
      subtotal: 2400,
      shippingFee: 120,
      discountAmount: 0,
      totalAmount: 2520,
      notes: '',
      tracking: {
        courierName: 'Pathao',
        trackingNumber: 'PTH-441029',
      },
      shippingAddress: {
        fullName: 'Nadia Rahman',
        phone: '+8801911223344',
        street: '18 Nasirabad Housing Society',
        city: 'Chattogram',
        postalCode: '4000',
        customFields: {},
      },
      items: [
        {
          product: 'prod-2',
          titleSnapshot: 'Minimalist Ceramic Diffuser',
          variantLabel: 'Ivory · 180ml',
          skuSnapshot: 'SKU-DIF-04',
          imageSnapshot:
            'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=200&q=70',
          unitPrice: 1200,
          quantity: 2,
          lineTotal: 2400,
        },
      ],
    },
  ];
}

export const SAMPLE_PREVIEW_ORDERS = buildSamplePreviewOrders();
