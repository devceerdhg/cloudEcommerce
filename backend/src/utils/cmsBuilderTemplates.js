// Starter Template Library & Section Blocks for Visual Page & Theme Builder

export const DEFAULT_GLOBAL_KIT = {
  colors: {
    primary: '#B76E79',
    secondary: '#1F171A',
    accent: '#D4A5A5',
    surface: '#FFFFFF',
    canvas: '#FAF7F5',
    text: '#1F171A',
    muted: '#6B5E62',
    border: '#EAE2E4',
  },
  typography: {
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    h1Size: '44px',
    h2Size: '32px',
    h3Size: '24px',
    bodySize: '15px',
  },
  layout: {
    containerMaxWidth: '1280px',
    sectionGap: '24px',
    buttonRadius: '9999px',
  },
  customCss: '',
};

export function createEmptyBuilderData(layoutMode = 'DEFAULT') {
  return {
    version: 2,
    pageSettings: {
      layoutMode,
      maxWidth: '1280px',
      background: '#FAF7F5',
      customCss: '',
    },
    sections: [],
  };
}

export function createLegacyPageBuilderData(title = 'Page', content = '', template = 'DEFAULT') {
  const safeText = String(content || '').trim();
  const paragraphs = safeText
    ? safeText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
        .join('\n')
    : '<p>Start building this page using drag-and-drop sections and widgets.</p>';

  return {
    version: 2,
    pageSettings: {
      layoutMode: 'DEFAULT',
      maxWidth: template === 'FULL_WIDTH' ? '1440px' : '960px',
      background: '#FAF7F5',
      customCss: '',
    },
    sections: [
      {
        id: 'sec_legacy_1',
        type: 'SECTION',
        settings: {
          boxed: true,
          maxWidth: template === 'FULL_WIDTH' ? '1440px' : '960px',
          gap: '20px',
          columnsLayout: '100',
          background: { type: 'color', color: '#FFFFFF', image: '', overlay: '' },
          padding: { desktop: '48px 36px', tablet: '36px 24px', mobile: '28px 18px' },
          borderRadius: '20px',
          visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
          animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
        },
        columns: [
          {
            id: 'col_legacy_1',
            widthPct: 100,
            widgets: [
              {
                id: 'w_legacy_h1',
                widgetType: 'HEADING',
                content: { text: title, tag: 'h1', link: '' },
                style: {
                  align: { desktop: 'left', mobile: 'left' },
                  color: '#1F171A',
                  fontSize: { desktop: '36px', mobile: '28px' },
                  fontWeight: '700',
                },
                advanced: { margin: '0 0 12px 0', cssClass: '', customCss: '' },
              },
              {
                id: 'w_legacy_rt',
                widgetType: 'RICH_TEXT',
                content: { html: paragraphs },
                style: {
                  color: '#4A3F43',
                  fontSize: { desktop: '15px', mobile: '14px' },
                  lineHeight: '1.75',
                },
                advanced: { margin: '0', cssClass: '', customCss: '' },
              },
            ],
          },
        ],
      },
    ],
  };
}

// Reusable Section Builders
const secHeroSplit = (id = 'sec_hero_split') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '1280px',
    gap: '32px',
    columnsLayout: '50-50',
    background: { type: 'color', color: '#FAF7F5', image: '', overlay: '' },
    padding: { desktop: '72px 24px', tablet: '52px 20px', mobile: '36px 16px' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'fade-up', durationMs: 500, delayMs: 0 },
  },
  columns: [
    {
      id: `${id}_c1`,
      widthPct: 50,
      widgets: [
        {
          id: `${id}_w_badge`,
          widgetType: 'HEADING',
          content: { text: 'NEW SEASON 2026', tag: 'h6', link: '' },
          style: { color: '#B76E79', fontSize: { desktop: '12px', mobile: '11px' }, fontWeight: '700', letterSpacing: '0.18em' },
          advanced: { margin: '0 0 8px 0' },
        },
        {
          id: `${id}_w_h1`,
          widgetType: 'HEADING',
          content: { text: 'Timeless Style for Everyday Living', tag: 'h1', link: '' },
          style: { color: '#1F171A', fontSize: { desktop: '48px', mobile: '32px' }, fontWeight: '700' },
          advanced: { margin: '0 0 16px 0' },
        },
        {
          id: `${id}_w_txt`,
          widgetType: 'RICH_TEXT',
          content: { html: '<p>Discover curated essentials crafted with care, delivered nationwide with Cash on Delivery and easy 7-day returns.</p>' },
          style: { color: '#6B5E62', fontSize: { desktop: '16px', mobile: '14px' }, lineHeight: '1.65' },
          advanced: { margin: '0 0 24px 0' },
        },
        {
          id: `${id}_w_btn`,
          widgetType: 'BUTTON',
          content: { text: 'Shop Collection', url: '/shop', icon: 'ArrowRight', variant: 'solid', openInNewTab: false },
          style: { background: '#1F171A', color: '#FFFFFF', borderRadius: '9999px', padding: '14px 28px', align: { desktop: 'left', mobile: 'left' } },
          advanced: { margin: '0' },
        },
      ],
    },
    {
      id: `${id}_c2`,
      widthPct: 50,
      widgets: [
        {
          id: `${id}_w_img`,
          widgetType: 'IMAGE',
          content: {
            src: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=80',
            alt: 'Featured Collection',
            caption: '',
            link: '/shop',
          },
          style: { borderRadius: '24px', aspectRatio: '4/3', objectFit: 'cover' },
          advanced: { margin: '0' },
        },
      ],
    },
  ],
});

const secTrustBadges = (id = 'sec_trust') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '1280px',
    gap: '20px',
    columnsLayout: '25-25-25-25',
    background: { type: 'color', color: '#FFFFFF', image: '', overlay: '' },
    padding: { desktop: '40px 24px', tablet: '32px 20px', mobile: '28px 16px' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'fade-in', durationMs: 450, delayMs: 0 },
  },
  columns: [
    { icon: 'Truck', title: 'Fast Delivery', desc: '24–48 hrs inside Dhaka' },
    { icon: 'ShieldCheck', title: '100% Authentic', desc: 'Verified quality guaranteed' },
    { icon: 'RotateCcw', title: '7-Day Returns', desc: 'Hassle-free exchange policy' },
    { icon: 'Headphones', title: 'Live Support', desc: 'Call, WhatsApp & Messenger' },
  ].map((b, idx) => ({
    id: `${id}_c${idx + 1}`,
    widthPct: 25,
    widgets: [
      {
        id: `${id}_w${idx + 1}`,
        widgetType: 'ICON_BOX',
        content: { icon: b.icon, title: b.title, description: b.desc, layout: 'left' },
        style: { iconColor: '#B76E79', titleColor: '#1F171A', textColor: '#6B5E62', background: '#FAF7F5', borderRadius: '16px', padding: '16px' },
        advanced: { margin: '0' },
      },
    ],
  })),
});

const secProductGrid = (id = 'sec_products', title = 'Featured Products') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '1280px',
    gap: '20px',
    columnsLayout: '100',
    background: { type: 'color', color: '#FAF7F5', image: '', overlay: '' },
    padding: { desktop: '56px 24px', tablet: '44px 20px', mobile: '32px 16px' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'fade-up', durationMs: 500, delayMs: 0 },
  },
  columns: [
    {
      id: `${id}_c1`,
      widthPct: 100,
      widgets: [
        {
          id: `${id}_w_h2`,
          widgetType: 'HEADING',
          content: { text: title, tag: 'h2', link: '' },
          style: { align: { desktop: 'center', mobile: 'center' }, color: '#1F171A', fontSize: { desktop: '32px', mobile: '24px' }, fontWeight: '700' },
          advanced: { margin: '0 0 24px 0' },
        },
        {
          id: `${id}_w_grid`,
          widgetType: 'PRODUCT_GRID',
          content: { source: 'ALL', categorySlug: '', limit: 8, columnsDesktop: 4, columnsMobile: 2, showQuickOrder: true },
          style: { gap: '16px' },
          advanced: { margin: '0' },
        },
      ],
    },
  ],
});

const secCountdownPromo = (id = 'sec_countdown') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '1120px',
    gap: '20px',
    columnsLayout: '100',
    background: { type: 'color', color: '#1F171A', image: '', overlay: '' },
    padding: { desktop: '48px 24px', tablet: '36px 20px', mobile: '32px 16px' },
    borderRadius: '24px',
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'zoom-in', durationMs: 500, delayMs: 0 },
  },
  columns: [
    {
      id: `${id}_c1`,
      widthPct: 100,
      widgets: [
        {
          id: `${id}_w_h2`,
          widgetType: 'HEADING',
          content: { text: 'Limited Time Flash Sale — Up to 40% Off', tag: 'h2', link: '' },
          style: { align: { desktop: 'center', mobile: 'center' }, color: '#FFFFFF', fontSize: { desktop: '34px', mobile: '24px' }, fontWeight: '700' },
          advanced: { margin: '0 0 16px 0' },
        },
        {
          id: `${id}_w_cd`,
          widgetType: 'COUNTDOWN',
          content: {
            targetDate: new Date(Date.now() + 72 * 3600 * 1000).toISOString().slice(0, 16),
            label: 'Offer ends in',
          },
          style: { color: '#FFFFFF', accentColor: '#B76E79', align: { desktop: 'center', mobile: 'center' } },
          advanced: { margin: '0 0 20px 0' },
        },
        {
          id: `${id}_w_btn`,
          widgetType: 'BUTTON',
          content: { text: 'Grab the Deal', url: '/campaigns', icon: 'Zap', variant: 'solid' },
          style: { background: '#B76E79', color: '#FFFFFF', borderRadius: '9999px', padding: '14px 32px', align: { desktop: 'center', mobile: 'center' } },
          advanced: { margin: '0' },
        },
      ],
    },
  ],
});

const secFaq = (id = 'sec_faq') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '880px',
    gap: '16px',
    columnsLayout: '100',
    background: { type: 'color', color: '#FFFFFF', image: '', overlay: '' },
    padding: { desktop: '56px 24px', tablet: '40px 20px', mobile: '32px 16px' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
  },
  columns: [
    {
      id: `${id}_c1`,
      widthPct: 100,
      widgets: [
        {
          id: `${id}_w_h2`,
          widgetType: 'HEADING',
          content: { text: 'Frequently Asked Questions', tag: 'h2', link: '' },
          style: { align: { desktop: 'center', mobile: 'center' }, color: '#1F171A', fontSize: { desktop: '30px', mobile: '24px' }, fontWeight: '700' },
          advanced: { margin: '0 0 20px 0' },
        },
        {
          id: `${id}_w_acc`,
          widgetType: 'ACCORDION',
          content: {
            items: [
              { id: 'q1', title: 'How fast is delivery?', content: 'Inside Dhaka 24–48 hours, outside Dhaka 2–4 working days via Steadfast/Pathao.' },
              { id: 'q2', title: 'Is Cash on Delivery available?', content: 'Yes! Cash on Delivery is available nationwide across Bangladesh.' },
              { id: 'q3', title: 'What is your return policy?', content: 'You can request an exchange or refund within 7 days of receiving your order.' },
            ],
          },
          style: { borderColor: '#EAE2E4', titleColor: '#1F171A', textColor: '#6B5E62' },
          advanced: { margin: '0' },
        },
      ],
    },
  ],
});

const secTestimonials = (id = 'sec_testimonials') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '1200px',
    gap: '20px',
    columnsLayout: '100',
    background: { type: 'color', color: '#FAF7F5', image: '', overlay: '' },
    padding: { desktop: '56px 24px', tablet: '40px 20px', mobile: '32px 16px' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
  },
  columns: [
    {
      id: `${id}_c1`,
      widthPct: 100,
      widgets: [
        {
          id: `${id}_w_h2`,
          widgetType: 'HEADING',
          content: { text: 'Loved by Thousands of Customers', tag: 'h2', link: '' },
          style: { align: { desktop: 'center', mobile: 'center' }, color: '#1F171A', fontSize: { desktop: '30px', mobile: '24px' }, fontWeight: '700' },
          advanced: { margin: '0 0 24px 0' },
        },
        {
          id: `${id}_w_test`,
          widgetType: 'TESTIMONIALS',
          content: {
            items: [
              { id: 't1', name: 'Nadia Rahman', role: 'Dhaka', rating: 5, quote: 'Quality exceeded my expectations and delivery arrived the very next day!' },
              { id: 't2', name: 'Tanvir Hasan', role: 'Chattogram', rating: 5, quote: 'Super smooth checkout and authentic packaging. Highly recommended!' },
              { id: 't3', name: 'Sadia Afrin', role: 'Sylhet', rating: 5, quote: 'Responsive support on WhatsApp and effortless exchange.' },
            ],
          },
          style: { cardBg: '#FFFFFF', accentColor: '#B76E79' },
          advanced: { margin: '0' },
        },
      ],
    },
  ],
});

const secContactForm = (id = 'sec_contact') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '1040px',
    gap: '32px',
    columnsLayout: '50-50',
    background: { type: 'color', color: '#FFFFFF', image: '', overlay: '' },
    padding: { desktop: '56px 24px', tablet: '40px 20px', mobile: '32px 16px' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
  },
  columns: [
    {
      id: `${id}_c1`,
      widthPct: 50,
      widgets: [
        {
          id: `${id}_w_h2`,
          widgetType: 'HEADING',
          content: { text: 'Get in Touch With Us', tag: 'h2', link: '' },
          style: { color: '#1F171A', fontSize: { desktop: '32px', mobile: '24px' }, fontWeight: '700' },
          advanced: { margin: '0 0 12px 0' },
        },
        {
          id: `${id}_w_rt`,
          widgetType: 'RICH_TEXT',
          content: { html: '<p>Have a question about sizing, delivery, or bulk wholesale orders? Send us a message and our team will reply promptly.</p>' },
          style: { color: '#6B5E62', fontSize: { desktop: '15px', mobile: '14px' }, lineHeight: '1.7' },
          advanced: { margin: '0 0 18px 0' },
        },
        {
          id: `${id}_w_ib`,
          widgetType: 'ICON_BOX',
          content: { icon: 'Phone', title: 'Support Hotline', description: '+880 1700-000000 (10 AM – 10 PM)', layout: 'left' },
          style: { iconColor: '#B76E79', titleColor: '#1F171A', textColor: '#6B5E62', background: '#FAF7F5', borderRadius: '14px', padding: '14px' },
          advanced: { margin: '0' },
        },
      ],
    },
    {
      id: `${id}_c2`,
      widthPct: 50,
      widgets: [
        {
          id: `${id}_w_form`,
          widgetType: 'FORM_BUILDER',
          content: {
            formId: 'contact-form',
            formName: 'Contact Inquiry',
            submitText: 'Send Message',
            successMessage: 'Thank you! We received your message and will contact you shortly.',
            fields: [
              { id: 'name', label: 'Full Name', type: 'text', placeholder: 'Your name', required: true },
              { id: 'phone', label: 'Phone Number', type: 'tel', placeholder: '017XXXXXXXX', required: true },
              { id: 'email', label: 'Email (Optional)', type: 'email', placeholder: 'you@example.com', required: false },
              { id: 'message', label: 'Message', type: 'textarea', placeholder: 'How can we help?', required: true },
            ],
          },
          style: { buttonBg: '#1F171A', buttonColor: '#FFFFFF' },
          advanced: { margin: '0' },
        },
      ],
    },
  ],
});

const secCategoryShowcase = (id = 'sec_cats') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '1280px',
    gap: '20px',
    columnsLayout: '100',
    background: { type: 'color', color: '#FFFFFF', image: '', overlay: '' },
    padding: { desktop: '48px 24px', tablet: '36px 20px', mobile: '28px 16px' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
  },
  columns: [
    {
      id: `${id}_c1`,
      widthPct: 100,
      widgets: [
        {
          id: `${id}_w_h2`,
          widgetType: 'HEADING',
          content: { text: 'Shop by Category', tag: 'h2', link: '' },
          style: { align: { desktop: 'center', mobile: 'center' }, color: '#1F171A', fontSize: { desktop: '30px', mobile: '24px' }, fontWeight: '700' },
          advanced: { margin: '0 0 24px 0' },
        },
        {
          id: `${id}_w_cats`,
          widgetType: 'CATEGORY_GRID',
          content: { limit: 6, columnsDesktop: 6, columnsMobile: 3 },
          style: { gap: '14px' },
          advanced: { margin: '0' },
        },
      ],
    },
  ],
});

const secMarquee = (id = 'sec_marquee') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: false,
    maxWidth: '100%',
    gap: '0px',
    columnsLayout: '100',
    background: { type: 'color', color: '#1F171A', image: '', overlay: '' },
    padding: { desktop: '12px 0', tablet: '10px 0', mobile: '10px 0' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'none', durationMs: 0, delayMs: 0 },
  },
  columns: [
    {
      id: `${id}_c1`,
      widthPct: 100,
      widgets: [
        {
          id: `${id}_w_m`,
          widgetType: 'MARQUEE',
          content: {
            items: ['FREE DELIVERY OVER ৳2,000', 'CASH ON DELIVERY NATIONWIDE', '7-DAY EASY RETURNS', '100% AUTHENTIC PRODUCTS'],
            speedSec: 22,
          },
          style: { color: '#FAF7F5', fontSize: { desktop: '12px', mobile: '11px' } },
          advanced: { margin: '0' },
        },
      ],
    },
  ],
});

const secPricing = (id = 'sec_pricing') => ({
  id,
  type: 'SECTION',
  settings: {
    boxed: true,
    maxWidth: '1100px',
    gap: '24px',
    columnsLayout: '33-33-33',
    background: { type: 'color', color: '#FAF7F5', image: '', overlay: '' },
    padding: { desktop: '56px 24px', tablet: '40px 20px', mobile: '32px 16px' },
    visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
    animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
  },
  columns: [
    { name: 'Starter Bundle', price: '৳990', badge: '', features: ['1 Best-Selling Item', 'Standard Packaging', 'COD Available'], cta: 'Order Starter' },
    { name: 'Signature Combo', price: '৳1,890', badge: 'Most Popular', features: ['3 Curated Essentials', 'Gift Box Included', 'Free Delivery'], cta: 'Order Combo' },
    { name: 'VIP Mega Pack', price: '৳2,990', badge: 'Best Value', features: ['5 Premium Products', 'Priority Express Shipping', 'Extra 10% Voucher'], cta: 'Order VIP Pack' },
  ].map((tier, idx) => ({
    id: `${id}_c${idx + 1}`,
    widthPct: 33.33,
    widgets: [
      {
        id: `${id}_w${idx + 1}`,
        widgetType: 'PRICING_TABLE',
        content: {
          title: tier.name,
          price: tier.price,
          period: 'one-time',
          ribbon: tier.badge,
          features: tier.features,
          buttonText: tier.cta,
          buttonUrl: '/shop',
          highlighted: idx === 1,
        },
        style: { accentColor: '#B76E79' },
        advanced: { margin: '0' },
      },
    ],
  })),
});

export const STARTER_BUILDER_TEMPLATES = [
  // --- FULL PAGE TEMPLATES ---
  {
    name: 'Boutique Fashion Storefront',
    slug: 'tpl-boutique-fashion-home',
    description: 'Editorial split hero, promo marquee, trust strip, categories, product grid, testimonials & FAQ.',
    category: 'Fashion',
    type: 'PAGE_TEMPLATE',
    layoutMode: 'DEFAULT',
    thumbnailUrl: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=600&q=70',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: {
      version: 2,
      pageSettings: { layoutMode: 'DEFAULT', maxWidth: '1280px', background: '#FAF7F5', customCss: '' },
      sections: [
        secMarquee('bf_mq'),
        secHeroSplit('bf_hero'),
        secTrustBadges('bf_trust'),
        secCategoryShowcase('bf_cats'),
        secProductGrid('bf_prod', 'Trending This Week'),
        secTestimonials('bf_test'),
        secFaq('bf_faq'),
      ],
    },
  },
  {
    name: 'Flash Sale Promo Landing (Canvas)',
    slug: 'tpl-flash-sale-canvas',
    description: 'Headerless & footerless high-converting promo funnel with countdown timer, bundles & direct products.',
    category: 'Promo',
    type: 'PAGE_TEMPLATE',
    layoutMode: 'CANVAS',
    thumbnailUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=600&q=70',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: {
      version: 2,
      pageSettings: { layoutMode: 'CANVAS', maxWidth: '1200px', background: '#FAF7F5', customCss: '' },
      sections: [
        secMarquee('fs_mq'),
        secCountdownPromo('fs_cd'),
        secPricing('fs_pr'),
        secProductGrid('fs_prod', 'Eligible Sale Items'),
        secTestimonials('fs_test'),
        secFaq('fs_faq'),
      ],
    },
  },
  {
    name: 'Electronics & Gadget Showcase',
    slug: 'tpl-electronics-showcase',
    description: 'Clean storefront page designed for tech & gadgets with category highlights and featured grid.',
    category: 'Electronics',
    type: 'PAGE_TEMPLATE',
    layoutMode: 'DEFAULT',
    thumbnailUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=70',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: {
      version: 2,
      pageSettings: { layoutMode: 'DEFAULT', maxWidth: '1320px', background: '#F8FAFC', customCss: '' },
      sections: [
        secHeroSplit('el_hero'),
        secTrustBadges('el_trust'),
        secCategoryShowcase('el_cats'),
        secProductGrid('el_prod', 'Top-Rated Gadgets'),
      ],
    },
  },
  {
    name: 'Contact & Wholesale Inquiry',
    slug: 'tpl-contact-wholesale',
    description: 'Built-in lead capture form connected to CRM submissions plus FAQ section.',
    category: 'Minimal',
    type: 'PAGE_TEMPLATE',
    layoutMode: 'DEFAULT',
    thumbnailUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=70',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: {
      version: 2,
      pageSettings: { layoutMode: 'DEFAULT', maxWidth: '1120px', background: '#FFFFFF', customCss: '' },
      sections: [secContactForm('ct_form'), secFaq('ct_faq')],
    },
  },
  {
    name: 'Coming Soon / Launch Page (Canvas)',
    slug: 'tpl-coming-soon-canvas',
    description: 'Full-screen headerless & footerless launch page with countdown timer and early-access form.',
    category: 'Promo',
    type: 'PAGE_TEMPLATE',
    layoutMode: 'CANVAS',
    thumbnailUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=600&q=70',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: {
      version: 2,
      pageSettings: { layoutMode: 'CANVAS', maxWidth: '960px', background: '#FAF7F5', customCss: '' },
      sections: [secCountdownPromo('cs_cd'), secContactForm('cs_form')],
    },
  },

  // --- REUSABLE SECTION BLOCKS ---
  {
    name: 'Hero Split Banner',
    slug: 'blk-hero-split',
    description: 'Two-column editorial hero with headline, text, CTA button, and lifestyle image.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secHeroSplit('blk_hero')] },
  },
  {
    name: 'Trust Badges (4 Columns)',
    slug: 'blk-trust-badges',
    description: 'Delivery, authenticity, returns, and live support highlights.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secTrustBadges('blk_trust')] },
  },
  {
    name: 'Promo Countdown Box',
    slug: 'blk-countdown-promo',
    description: 'High-contrast dark promo box with live countdown timer and CTA.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secCountdownPromo('blk_cd')] },
  },
  {
    name: 'Featured Product Grid',
    slug: 'blk-product-grid',
    description: 'Dynamic live product grid pulling from your catalog.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secProductGrid('blk_prod')] },
  },
  {
    name: 'Category Showcase Grid',
    slug: 'blk-category-grid',
    description: 'Visual category links pulled dynamically from the catalog.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secCategoryShowcase('blk_cats')] },
  },
  {
    name: 'Customer Testimonials',
    slug: 'blk-testimonials',
    description: '3-column social proof reviews with star ratings.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secTestimonials('blk_test')] },
  },
  {
    name: 'FAQ Accordion',
    slug: 'blk-faq-accordion',
    description: 'Expandable question-and-answer block for objections & policies.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secFaq('blk_faq')] },
  },
  {
    name: 'Pricing / Bundle Tiers',
    slug: 'blk-pricing-bundles',
    description: '3-column bundle offer table with highlighted best-seller card.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secPricing('blk_pricing')] },
  },
  {
    name: 'Promo Marquee Ticker',
    slug: 'blk-marquee-ticker',
    description: 'Scrolling announcement bar for shipping & sale highlights.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secMarquee('blk_mq')] },
  },
  {
    name: 'Contact Form & Info',
    slug: 'blk-contact-form',
    description: 'Two-column contact details + built-in lead form saving to CMS submissions.',
    category: 'Blocks',
    type: 'SECTION_BLOCK',
    layoutMode: 'DEFAULT',
    isSystemPreset: true,
    status: 'ACTIVE',
    builderData: { version: 2, sections: [secContactForm('blk_contact')] },
  },
];
