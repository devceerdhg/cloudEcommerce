// Visual Page & Theme Builder — Schema, Widget Catalog & Tree Helpers

export const LAYOUT_MODES = [
  { value: 'DEFAULT', label: 'Default (Header + Footer)', short: 'Default' },
  { value: 'CANVAS', label: 'Canvas (No Header / Footer)', short: 'Canvas' },
  { value: 'HEADER_ONLY', label: 'Header Only', short: 'Header Only' },
  { value: 'FOOTER_ONLY', label: 'Footer Only', short: 'Footer Only' },
];

export const COLUMN_PRESETS = [
  { id: '100', label: '1 Col (100%)', widths: [100] },
  { id: '50-50', label: '2 Col (50 / 50)', widths: [50, 50] },
  { id: '33-33-33', label: '3 Col (33 / 33 / 33)', widths: [33.33, 33.33, 33.34] },
  { id: '25-75', label: '2 Col (25 / 75)', widths: [25, 75] },
  { id: '75-25', label: '2 Col (75 / 25)', widths: [75, 25] },
  { id: '25-25-25-25', label: '4 Col (25 × 4)', widths: [25, 25, 25, 25] },
  { id: '20-20-20-20-20', label: '5 Col (20 × 5)', widths: [20, 20, 20, 20, 20] },
];

export const WIDGET_GROUPS = [
  { id: 'BASIC', label: 'Basic & Editorial' },
  { id: 'LAYOUT', label: 'Layout & Structure' },
  { id: 'MARKETING', label: 'Pro Marketing' },
  { id: 'ECOMMERCE', label: 'eCommerce' },
  { id: 'THEME', label: 'Forms & Theme' },
];

export const WIDGET_CATALOG = [
  // Basic & Editorial
  { type: 'HEADING', group: 'BASIC', label: 'Heading', desc: 'H1–H6 title with link & style' },
  { type: 'ANIMATED_HEADLINE', group: 'BASIC', label: 'Animated Title', desc: 'Headline with rotating words' },
  { type: 'RICH_TEXT', group: 'BASIC', label: 'Rich Text', desc: 'Formatted paragraph / HTML block' },
  { type: 'IMAGE', group: 'BASIC', label: 'Image / Banner', desc: 'Responsive photo with caption' },
  { type: 'IMAGE_GALLERY', group: 'BASIC', label: 'Image Gallery', desc: 'Grid gallery with lightbox' },
  { type: 'BUTTON', group: 'BASIC', label: 'Button', desc: 'CTA button with link & style' },
  { type: 'ICON', group: 'BASIC', label: 'Icon', desc: 'Standalone stylized icon' },
  { type: 'ICON_BOX', group: 'BASIC', label: 'Icon Box', desc: 'Feature highlight card' },
  { type: 'ICON_LIST', group: 'BASIC', label: 'Icon List', desc: 'Checkmark feature list' },
  { type: 'VIDEO', group: 'BASIC', label: 'Video Embed', desc: 'YouTube / Vimeo / MP4 embed' },
  { type: 'HTML', group: 'BASIC', label: 'Custom HTML', desc: 'Custom HTML / embed code' },

  // Layout & Structure
  { type: 'SPACER', group: 'LAYOUT', label: 'Spacer', desc: 'Adjustable vertical spacing' },
  { type: 'DIVIDER', group: 'LAYOUT', label: 'Divider', desc: 'Horizontal rule / line' },
  { type: 'INNER_ROW', group: 'LAYOUT', label: 'Inner Row', desc: 'Nested multi-column row inside a section' },
  { type: 'SIDEBAR', group: 'LAYOUT', label: 'Sidebar', desc: 'Sticky navigation sidebar' },
  { type: 'OFF_CANVAS', group: 'LAYOUT', label: 'Off-Canvas', desc: 'Slide-over drawer trigger' },
  { type: 'BREADCRUMB', group: 'LAYOUT', label: 'Breadcrumb', desc: 'SEO breadcrumb trail' },
  { type: 'TOC', group: 'LAYOUT', label: 'Table of Contents', desc: 'Structured outline card' },

  // Pro Marketing & Social
  { type: 'HERO_SLIDER', group: 'MARKETING', label: 'Hero Slider', desc: 'Multi-slide carousel banner' },
  { type: 'CTA', group: 'MARKETING', label: 'Call to Action', desc: 'Conversion banner with buttons' },
  { type: 'COUNTDOWN', group: 'MARKETING', label: 'Countdown', desc: 'Offer deadline countdown' },
  { type: 'COUNTER', group: 'MARKETING', label: 'Counter', desc: 'Animated stat number card' },
  { type: 'PROGRESS_BAR', group: 'MARKETING', label: 'Progress Bar', desc: 'Stock / goal progress bar' },
  { type: 'FAQ', group: 'MARKETING', label: 'Accordion / FAQ', desc: 'Collapsible Q&A list' },
  { type: 'TABS', group: 'MARKETING', label: 'Content Tabs', desc: 'Interactive tabbed content' },
  { type: 'TESTIMONIAL', group: 'MARKETING', label: 'Testimonial', desc: 'Customer quote & rating' },
  { type: 'TESTIMONIAL_CAROUSEL', group: 'MARKETING', label: 'Quote Slider', desc: 'Sliding customer reviews' },
  { type: 'REVIEWS_DISPLAY', group: 'MARKETING', label: 'Reviews Box', desc: 'Star breakdown & rating' },
  { type: 'PRICING', group: 'MARKETING', label: 'Pricing Card', desc: 'Plan, price & features' },
  { type: 'COMPARISON_TABLE', group: 'MARKETING', label: 'Comparison', desc: 'Side-by-side compare table' },
  { type: 'BEFORE_AFTER', group: 'MARKETING', label: 'Before / After', desc: 'Interactive image slider' },
  { type: 'HOTSPOT_IMAGE', group: 'MARKETING', label: 'Hotspot Image', desc: 'Shop-the-look image pins' },
  { type: 'MARQUEE', group: 'MARKETING', label: 'Marquee Ticker', desc: 'Scrolling promo strip' },
  { type: 'COUPON_BOX', group: 'MARKETING', label: 'Coupon Box', desc: 'Click-to-copy promo code' },
  { type: 'ALERT_NOTICE', group: 'MARKETING', label: 'Alert Notice', desc: 'Delivery or offer notice bar' },
  { type: 'CHARTS', group: 'MARKETING', label: 'Charts', desc: 'Visual bar analytics chart' },
  { type: 'SOCIAL_ICONS', group: 'MARKETING', label: 'Social Icons', desc: 'Social profile links strip' },
  { type: 'SHARE_BUTTONS', group: 'MARKETING', label: 'Share Buttons', desc: 'FB, WhatsApp & Copy Link' },
  { type: 'FACEBOOK_EMBED', group: 'MARKETING', label: 'FB Page Embed', desc: 'Facebook Page timeline' },
  { type: 'MAP', group: 'MARKETING', label: 'Google Map', desc: 'Embedded location map' },
  { type: 'WHATSAPP_CHAT', group: 'MARKETING', label: 'WhatsApp CTA', desc: 'Direct WhatsApp chat button' },
  { type: 'STICKY_MOBILE_BAR', group: 'MARKETING', label: 'Sticky Bar', desc: 'Mobile price + order bar' },

  // eCommerce
  { type: 'FUNNEL_CHECKOUT', group: 'ECOMMERCE', label: 'Funnel Checkout', desc: 'Funnel packages, bumps & checkout', onlyContext: 'FUNNEL' },
  { type: 'PRODUCT_GRID', group: 'ECOMMERCE', label: 'Product Grid', desc: 'Live store products block' },
  { type: 'PRODUCT_CAROUSEL', group: 'ECOMMERCE', label: 'Prod. Carousel', desc: 'Scrollable product row' },
  { type: 'CATEGORY_GRID', group: 'ECOMMERCE', label: 'Category Grid', desc: 'Shop categories showcase' },
  { type: 'PRODUCT_SPOTLIGHT', group: 'ECOMMERCE', label: 'Prod. Spotlight', desc: 'Single product quick-buy' },
  { type: 'PRODUCT_GALLERY', group: 'ECOMMERCE', label: 'Prod. Gallery', desc: 'Live product photos gallery' },
  { type: 'ADD_TO_CART', group: 'ECOMMERCE', label: 'Add to Cart', desc: 'Quantity + cart button' },
  { type: 'CART_ICON', group: 'ECOMMERCE', label: 'Cart / Actions', desc: 'Live basket, wishlist & account buttons' },
  { type: 'SITE_LOGO', group: 'THEME', label: 'Site Logo', desc: 'Live uploaded store logo & brand name' },
  { type: 'QUICK_ORDER', group: 'ECOMMERCE', label: 'Quick Order', desc: '1-page COD order box' },
  { type: 'ORDER_TRACKING', group: 'ECOMMERCE', label: 'Order Track', desc: 'Track order by ID' },

  // Dynamic, Forms & Theme
  { type: 'POSTS_GRID', group: 'THEME', label: 'Posts / Blog', desc: 'Latest CMS posts grid' },
  { type: 'SEARCH_BAR', group: 'THEME', label: 'Search Bar', desc: 'Live storefront product search' },
  { type: 'NAV_MENU', group: 'THEME', label: 'Nav Menu', desc: 'Dynamic CMS navigation menu' },
  { type: 'LOGIN_BOX', group: 'THEME', label: 'Login / Account', desc: 'Sign in or member status' },
  { type: 'FORM', group: 'THEME', label: 'Form Builder', desc: 'Lead / contact capture form' },
  { type: 'TRUST_STRIP', group: 'THEME', label: 'Trust Badges', desc: 'Delivery, COD & warranty strip' },
];

export function createId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function cloneDeep(val) {
  return val === undefined ? undefined : JSON.parse(JSON.stringify(val));
}

export function createEmptyBuilderData(layoutMode = 'DEFAULT') {
  return {
    version: 2,
    pageSettings: {
      layoutMode,
      maxWidth: '1280px',
      background: '#FAF7F5',
      customCss: '',
      googleFonts: [],
      customFonts: [],
      customIcons: [],
    },
    sections: [],
  };
}

export function normalizeBuilderData(raw, fallbackLayoutMode = 'DEFAULT') {
  if (!raw || typeof raw !== 'object') {
    return createEmptyBuilderData(fallbackLayoutMode);
  }
  return {
    version: 2,
    pageSettings: {
      ...(raw.pageSettings && typeof raw.pageSettings === 'object' ? cloneDeep(raw.pageSettings) : {}),
      layoutMode: raw.pageSettings?.layoutMode || fallbackLayoutMode,
      maxWidth: raw.pageSettings?.maxWidth || '1280px',
      background: raw.pageSettings?.background || '#FAF7F5',
      customCss: raw.pageSettings?.customCss || '',
      googleFonts: Array.isArray(raw.pageSettings?.googleFonts) ? cloneDeep(raw.pageSettings.googleFonts) : [],
      customFonts: Array.isArray(raw.pageSettings?.customFonts) ? cloneDeep(raw.pageSettings.customFonts) : [],
      customIcons: Array.isArray(raw.pageSettings?.customIcons) ? cloneDeep(raw.pageSettings.customIcons) : [],
    },
    sections: Array.isArray(raw.sections) ? cloneDeep(raw.sections) : [],
  };
}

export function createSection(presetId = '100') {
  const preset = COLUMN_PRESETS.find((p) => p.id === presetId) || COLUMN_PRESETS[0];
  return {
    id: createId('sec'),
    type: 'SECTION',
    settings: {
      boxed: true,
      maxWidth: '1280px',
      gap: '24px',
      columnsLayout: preset.id,
      background: { type: 'color', color: '#FFFFFF', image: '', overlay: '' },
      padding: { desktop: '48px 24px', tablet: '36px 20px', mobile: '28px 16px' },
      borderRadius: '20px',
      visibility: { desktop: true, tablet: true, mobile: true, auth: 'ALL' },
      animation: { entrance: 'fade-up', durationMs: 450, delayMs: 0 },
    },
    columns: preset.widths.map((w) => ({
      id: createId('col'),
      widthPct: w,
      widgets: [],
    })),
  };
}

export function createWidget(widgetType) {
  const base = {
    id: createId('w'),
    widgetType,
    content: {},
    style: {
      align: { desktop: 'left', mobile: 'left' },
      color: '#1F171A',
    },
    advanced: { margin: '0 0 12px 0', cssClass: '', customCss: '' },
  };

  switch (widgetType) {
    case 'HEADING':
      return {
        ...base,
        content: { text: 'New Heading Title', tag: 'h2', link: '' },
        style: {
          align: { desktop: 'left', mobile: 'left' },
          color: '#1F171A',
          fontSize: { desktop: '32px', mobile: '24px' },
          fontWeight: '700',
        },
      };
    case 'RICH_TEXT':
      return {
        ...base,
        content: {
          html: '<p>Write your compelling story, offer details, or product information right here.</p>',
        },
        style: {
          align: { desktop: 'left', mobile: 'left' },
          color: '#4A3F43',
          fontSize: { desktop: '15px', mobile: '14px' },
        },
      };
    case 'IMAGE':
      return {
        ...base,
        content: {
          src: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&q=80',
          alt: 'Featured Banner',
          caption: '',
          link: '',
        },
        style: {
          borderRadius: '16px',
          aspectRatio: '16/9',
          objectFit: 'cover',
        },
      };
    case 'BUTTON':
      return {
        ...base,
        content: { label: 'Shop Collection', url: '/shop', variant: 'SOLID', size: 'MD' },
        style: {
          align: { desktop: 'left', mobile: 'left' },
          backgroundColor: '#1F171A',
          color: '#FFFFFF',
          borderRadius: '9999px',
        },
      };
    case 'ICON_BOX':
      return {
        ...base,
        content: {
          icon: 'Sparkles',
          title: 'Premium Quality',
          description: 'Hand-picked essentials inspected before nationwide dispatch.',
        },
        style: { backgroundColor: '#FAF7F5', color: '#1F171A', borderRadius: '16px' },
      };
    case 'VIDEO':
      return {
        ...base,
        content: {
          url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          title: 'Product Video',
          aspectRatio: '16/9',
        },
        style: { borderRadius: '16px' },
      };
    case 'SPACER':
      return { ...base, content: { height: 32 } };
    case 'DIVIDER':
      return {
        ...base,
        content: { style: 'solid', thickness: 1, color: '#EAE2E4', widthPct: 100 },
      };
    case 'INNER_ROW': {
      const preset = COLUMN_PRESETS.find((p) => p.id === '50-50') || COLUMN_PRESETS[1];
      return {
        ...base,
        content: {
          columnsLayout: preset.id,
          gap: '24px',
          verticalAlign: 'center',
          maxWidth: '100%',
          columns: preset.widths.map((w) => ({
            id: createId('icol'),
            widthPct: w,
            widgets: [createWidget('HEADING')],
          })),
        },
        advanced: { margin: '0 0 16px 0', cssClass: '', customCss: '' },
      };
    }
    case 'HERO_SLIDER':
      return {
        ...base,
        content: {
          slides: [
            {
              heading: 'New Season Collection',
              subtitle: 'Hand-picked pieces crafted for everyday elegance.',
              buttonLabel: 'Shop Collection',
              buttonUrl: '/shop',
              image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400&q=80',
            },
            {
              heading: 'Festive Offers Live Now',
              subtitle: 'Up to 30% off across selected categories with Cash on Delivery.',
              buttonLabel: 'Explore Deals',
              buttonUrl: '/campaigns',
              image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1400&q=80',
            },
          ],
        },
      };
    case 'TABS':
      return {
        ...base,
        content: {
          tabs: [
            { label: 'Overview', content: 'Share key highlights and quality standards for your customers.' },
            { label: 'Delivery', content: 'Inside Dhaka 24–48 hours. Outside Dhaka 2–4 working days.' },
            { label: 'Returns', content: 'Easy 7-day return & replacement guarantee on unused items.' },
          ],
        },
      };
    case 'PRODUCT_SPOTLIGHT':
      return {
        ...base,
        content: {
          productSlug: '',
          badge: 'Best Seller',
          ctaLabel: 'Add to Cart',
        },
      };
    case 'COUNTDOWN':
      return {
        ...base,
        content: {
          title: 'Flash Offer Ends In',
          targetDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
        },
        style: { backgroundColor: '#1F171A', color: '#FFFFFF', borderRadius: '16px' },
      };
    case 'FAQ':
      return {
        ...base,
        content: {
          items: [
            { q: 'How fast is delivery inside Dhaka?', a: 'Orders inside Dhaka arrive within 24–48 hours.' },
            { q: 'Do you offer Cash on Delivery?', a: 'Yes, Cash on Delivery is available nationwide.' },
          ],
        },
      };
    case 'TESTIMONIAL':
      return {
        ...base,
        content: {
          quote: 'Amazing quality and super fast delivery! Will definitely order again.',
          author: 'Nusrat Jahan',
          role: 'Verified Customer',
          rating: 5,
        },
      };
    case 'PRICING':
      return {
        ...base,
        content: {
          title: 'Combo Pack',
          price: '৳1,490',
          period: 'Limited Deal',
          features: ['Free delivery inside Dhaka', '7-day easy exchange', 'Premium gift packaging'],
          buttonLabel: 'Order Now',
          buttonUrl: '/shop',
          featured: true,
        },
      };
    case 'MARQUEE':
      return {
        ...base,
        content: {
          text: 'FREE DELIVERY ON ORDERS OVER ৳2,000  •  CASH ON DELIVERY NATIONWIDE  •  7-DAY EASY RETURNS',
        },
        style: { backgroundColor: '#B76E79', color: '#FFFFFF' },
      };
    case 'PRODUCT_GRID':
      return {
        ...base,
        content: { title: 'Featured Products', filter: 'FEATURED', limit: 4, columns: 4 },
      };
    case 'CATEGORY_GRID':
      return {
        ...base,
        content: { title: 'Shop by Category', limit: 4, columns: 4 },
      };
    case 'FORM':
      return {
        ...base,
        content: {
          formId: createId('form'),
          formName: 'Contact Form',
          submitLabel: 'Send Message',
          fields: [
            { name: 'name', label: 'Full Name', type: 'text', required: true },
            { name: 'phone', label: 'Phone Number', type: 'tel', required: true },
            { name: 'message', label: 'Message', type: 'textarea', required: false },
          ],
        },
      };
    case 'TRUST_STRIP':
      return {
        ...base,
        content: {
          skin: 'bar',
          items: [
            { title: 'Fast Delivery', desc: '24–48h in Dhaka' },
            { title: 'Cash on Delivery', desc: 'Pay at your doorstep' },
            { title: '7-Day Returns', desc: 'Hassle-free exchange' },
            { title: '24/7 Support', desc: 'Dedicated care team' },
          ],
        },
      };
    case 'CTA':
      return {
        ...base,
        content: {
          skin: 'centered',
          eyebrow: 'SIGNATURE COLLECTION',
          title: 'Crafted For Everyday Elegance',
          subtitle: 'Order today with Cash on Delivery and 24–48h dispatch across Dhaka.',
          primaryLabel: 'Explore Collection',
          primaryUrl: '/shop',
          secondaryLabel: 'View Offers',
          secondaryUrl: '/campaigns',
        },
        style: { backgroundColor: '#1F171A', color: '#FAF7F5' },
      };
    case 'COUNTER':
      return {
        ...base,
        content: {
          skin: 'card',
          icon: 'Heart',
          target: 15000,
          prefix: '',
          suffix: '+',
          label: 'Happy Customers',
          subtitle: 'Delivered nationwide',
        },
        style: { color: '#C25972' },
      };
    case 'PROGRESS_BAR':
      return {
        ...base,
        content: {
          label: 'Festive Edition Claimed',
          percent: 82,
          barHeight: 12,
          note: 'Only a few pieces left at this price.',
        },
        style: { backgroundColor: '#C25972' },
      };
    case 'ANIMATED_HEADLINE':
      return {
        ...base,
        content: {
          skin: 'underline',
          prefix: 'Pieces That Feel',
          words: ['Timeless', 'Refined', 'Unforgettable'],
          suffix: '',
        },
        style: { align: { desktop: 'center', mobile: 'center' }, color: '#1F171A' },
      };
    case 'ICON':
      return {
        ...base,
        content: { icon: 'Gem', skin: 'rounded', size: 36, caption: '', link: '' },
        style: { align: { desktop: 'center', mobile: 'center' }, color: '#C25972', backgroundColor: '#F9EEF1' },
      };
    case 'ICON_LIST':
      return {
        ...base,
        content: {
          icon: 'Check',
          skin: 'classic',
          items: [
            '100% authentic curated pieces',
            'Inside Dhaka 24–48 hours delivery',
            'Cash on Delivery across Bangladesh',
            '7-day easy exchange policy',
          ],
        },
      };
    case 'COUPON_BOX':
      return {
        ...base,
        content: {
          skin: 'dashed',
          label: 'Exclusive Voucher',
          title: 'Enjoy 10% Off Your Order',
          code: 'WELCOME10',
          expiry: 'Tap to copy & apply at checkout',
        },
      };
    case 'ALERT_NOTICE':
      return {
        ...base,
        content: {
          tone: 'INFO',
          title: 'Complimentary Shipping',
          message: 'Enjoy free nationwide delivery on orders above ৳2,000.',
          actionLabel: 'Shop Now',
          actionUrl: '/shop',
        },
      };
    case 'MAP':
      return {
        ...base,
        content: { address: 'Banani, Dhaka, Bangladesh', height: 300, embedUrl: '' },
      };
    case 'HTML':
      return {
        ...base,
        content: {
          html: '<div style="padding:20px;border:1px solid #E6DCDF;border-radius:16px;background:#FAF7F5;text-align:center;font-size:13px;color:#1F171A;">Custom HTML / Embed Block</div>',
        },
      };
    case 'FACEBOOK_EMBED':
      return { ...base, content: { pageUrl: 'https://www.facebook.com/facebook' } };
    case 'SOCIAL_ICONS':
      return {
        ...base,
        content: {
          skin: 'circle',
          links: {
            facebook: 'https://facebook.com',
            instagram: 'https://instagram.com',
            youtube: 'https://youtube.com',
            whatsapp: 'https://wa.me/',
            email: 'mailto:support@example.com',
          },
        },
      };
    case 'SHARE_BUTTONS':
      return { ...base, content: { label: 'Share this page:' } };
    case 'POSTS_GRID':
      return { ...base, content: { title: 'From Our Journal', limit: 3 } };
    case 'PRODUCT_CAROUSEL':
      return { ...base, content: { title: 'Trending Right Now', category: '', limit: 8 } };
    case 'ADD_TO_CART':
      return { ...base, content: { productSlug: '', label: 'Add to Cart' } };
    case 'PRODUCT_GALLERY':
      return { ...base, content: { productSlug: '' } };
    case 'CART_ICON':
      return { ...base, content: {} };
    case 'SEARCH_BAR':
      return { ...base, content: { placeholder: 'Search jewelry, collections, gifts...' } };
    case 'NAV_MENU':
      return { ...base, content: { location: 'HEADER' } };
    case 'LOGIN_BOX':
      return { ...base, content: {} };
    case 'TESTIMONIAL_CAROUSEL':
      return {
        ...base,
        content: {
          items: [
            { quote: 'Loved the packaging and super fast delivery!', author: 'Farhana Akter', role: 'Dhaka' },
            { quote: 'Elegant craftsmanship at honest prices.', author: 'Sadia Islam', role: 'Chattogram' },
            { quote: 'My third order already — always reliable.', author: 'Nusrat Jahan', role: 'Sylhet' },
          ],
        },
      };
    case 'REVIEWS_DISPLAY':
      return { ...base, content: { rating: 4.9, totalReviews: 328 } };
    case 'CHARTS':
      return {
        ...base,
        content: {
          title: 'Customer Satisfaction (%)',
          data: [
            { label: 'Quality', value: 98 },
            { label: 'Packaging', value: 96 },
            { label: 'Delivery', value: 94 },
            { label: 'Support', value: 97 },
          ],
        },
      };
    case 'ORDER_TRACKING':
      return { ...base, content: { title: 'Track Your Order' } };
    case 'BEFORE_AFTER':
      return {
        ...base,
        content: {
          beforeImage: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=1000&q=80',
          afterImage: 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=1000&q=80',
          beforeLabel: 'Day Look',
          afterLabel: 'Evening Glow',
          aspectRatio: '16/10',
        },
      };
    case 'HOTSPOT_IMAGE':
      return {
        ...base,
        content: {
          image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&q=80',
          pins: [
            { x: 35, y: 42, title: 'Rose Gold Pin', price: '৳490', url: '/shop' },
            { x: 64, y: 60, title: 'Pearl Drop Earrings', price: '৳890', url: '/shop' },
          ],
        },
      };
    case 'COMPARISON_TABLE':
      return {
        ...base,
        content: {
          colA: 'Signature Edition',
          colB: 'Standard',
          rows: [
            { feature: 'Delivery Inside Dhaka', a: '24 Hours', b: '48 Hours' },
            { feature: 'Velvet Gift Box', a: 'Included Free', b: 'Optional' },
            { feature: 'Exchange Guarantee', a: '7 Days', b: '3 Days' },
          ],
        },
      };
    case 'OFF_CANVAS':
      return {
        ...base,
        content: {
          buttonLabel: 'Open Size & Care Guide',
          title: 'Jewelry Care & Sizing',
          body: 'Keep away from direct perfume sprays and store inside the complimentary pouch after wear.',
        },
      };
    case 'WHATSAPP_CHAT':
      return {
        ...base,
        content: {
          phone: '8801700000000',
          label: 'Order / Ask on WhatsApp',
          message: 'Hello! I would like to know more about your collection.',
        },
      };
    case 'IMAGE_GALLERY':
      return {
        ...base,
        content: {
          columns: 4,
          aspectRatio: '1/1',
          clickAction: 'lightbox',
          openLinksInNewTab: false,
          imageLinks: {},
          images: [
            'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600&q=80',
            'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&q=80',
            'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&q=80',
            'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&q=80',
          ],
        },
      };
    case 'BREADCRUMB':
      return {
        ...base,
        content: {
          items: [
            { label: 'Home', url: '/' },
            { label: 'Shop', url: '/shop' },
            { label: 'Featured', url: '' },
          ],
        },
      };
    case 'SIDEBAR':
      return {
        ...base,
        content: {
          title: 'Quick Links',
          links: [
            { label: 'Shop All', url: '/shop' },
            { label: 'Festive Offers', url: '/campaigns' },
            { label: 'Shipping Policy', url: '/page/shipping-policy' },
            { label: '7-Day Returns', url: '/page/returns' },
          ],
        },
      };
    case 'TOC':
      return {
        ...base,
        content: {
          title: 'On This Page',
          items: ['1. Our Craft', '2. Material & Care', '3. Nationwide Delivery', '4. Easy Exchange'],
        },
      };
    case 'QUICK_ORDER':
      return {
        ...base,
        content: {
          eyebrow: 'Cash on Delivery',
          title: 'Place Your Quick Order',
          priceTag: 'Fast 24–48h Dispatch',
          offerSummary: 'Pay in cash when your parcel arrives at your doorstep.',
          buttonLabel: 'Confirm Cash on Delivery Order',
        },
      };
    case 'FUNNEL_CHECKOUT':
      return {
        ...base,
        content: {
          heading: 'Complete Your Order',
          subheading: 'Select your package below and confirm delivery details in 30 seconds.',
          ctaText: 'Confirm Order Now',
          guaranteeText: '100% Authentic Product · Cash on Delivery Available · Easy Return',
          layoutVariant: 'clean-two-column',
        },
        style: { backgroundColor: '#1F171A', color: '#1F171A' },
      };
    case 'STICKY_MOBILE_BAR':
      return {
        ...base,
        content: {
          label: 'Limited Offer',
          price: '৳1,290',
          buttonLabel: 'Order Now',
          url: '/shop',
        },
      };
    default:
      return { ...base, content: {} };
  }
}

export const SECTION_STARTERS = [
  { id: 'hero-editorial', label: 'Editorial Hero Slider', desc: 'Full hero carousel + marquee strip' },
  { id: 'feature-trio', label: '3 Feature Highlights', desc: '3-column luxury icon boxes' },
  { id: 'product-showcase', label: 'Featured Products', desc: 'Curated live product grid' },
  { id: 'promo-cta', label: 'Countdown + Offer CTA', desc: 'Urgency timer + voucher + CTA' },
  { id: 'faq-quick-order', label: 'FAQ + Quick COD Order', desc: '2-column FAQ & 1-page order form' },
  { id: 'social-proof', label: 'Reviews & Testimonials', desc: 'Rating breakdown + quote slider' },
];

export function createStarterSection(starterId) {
  switch (starterId) {
    case 'hero-editorial': {
      const sec = createSection('100');
      sec.settings.padding = { desktop: '24px 20px', tablet: '20px 16px', mobile: '16px 12px' };
      sec.settings.background = { type: 'color', color: '#FAF7F5' };
      sec.columns[0].widgets = [createWidget('MARQUEE'), createWidget('HERO_SLIDER'), createWidget('TRUST_STRIP')];
      return sec;
    }
    case 'feature-trio': {
      const sec = createSection('33-33-33');
      sec.settings.background = { type: 'color', color: '#FFFFFF' };
      sec.settings.boxShadow = 'sm';
      const items = [
        { icon: 'Gem', title: 'Artisan Quality', description: 'Every piece is hand-inspected for finish and comfort.' },
        { icon: 'Truck', title: 'Express Dispatch', description: '24–48h inside Dhaka & 2–4 days nationwide.' },
        { icon: 'ShieldCheck', title: '7-Day Exchange', description: 'Easy replacement guarantee on unused items.' },
      ];
      items.forEach((it, idx) => {
        const w = createWidget('ICON_BOX');
        w.content = { ...w.content, ...it, skin: 'center' };
        w.style = { ...w.style, backgroundColor: '#F9EEF1', borderRadius: '22px' };
        sec.columns[idx].widgets.push(w);
      });
      return sec;
    }
    case 'product-showcase': {
      const sec = createSection('100');
      const pg = createWidget('PRODUCT_GRID');
      pg.content = {
        eyebrow: 'CURATED PICKS',
        title: 'Most Loved Pieces',
        subtitle: 'Explore customer favorites available for immediate dispatch.',
        filter: 'FEATURED',
        limit: 4,
        columns: 4,
        showViewAll: true,
      };
      sec.columns[0].widgets.push(pg);
      return sec;
    }
    case 'promo-cta': {
      const sec = createSection('100');
      sec.settings.background = { type: 'color', color: '#F9EEF1' };
      sec.settings.borderStyle = 'solid';
      sec.settings.borderWidth = '1px';
      sec.settings.borderColor = '#E8CBD3';
      sec.columns[0].widgets = [createWidget('COUNTDOWN'), createWidget('COUPON_BOX'), createWidget('CTA')];
      return sec;
    }
    case 'faq-quick-order': {
      const sec = createSection('50-50');
      const h = createWidget('HEADING');
      h.content = { text: 'Frequently Asked Questions', tag: 'h2', skin: 'accent-bar' };
      sec.columns[0].widgets = [h, createWidget('FAQ')];
      sec.columns[1].widgets = [createWidget('QUICK_ORDER')];
      return sec;
    }
    case 'social-proof': {
      const sec = createSection('50-50');
      sec.settings.background = { type: 'color', color: '#FAF7F5' };
      sec.columns[0].widgets = [createWidget('REVIEWS_DISPLAY')];
      sec.columns[1].widgets = [createWidget('TESTIMONIAL_CAROUSEL')];
      return sec;
    }
    default:
      return createSection('100');
  }
}

export function findElementBySelection(builderData, selection) {
  if (!selection || !builderData?.sections) return null;
  for (const sec of builderData.sections) {
    if (selection.kind === 'SECTION' && sec.id === selection.id) {
      return { kind: 'SECTION', section: sec };
    }
    for (const col of sec.columns || []) {
      if (selection.kind === 'COLUMN' && col.id === selection.id) {
        return { kind: 'COLUMN', section: sec, column: col };
      }
      for (const w of col.widgets || []) {
        if (selection.kind === 'WIDGET' && w.id === selection.id) {
          return { kind: 'WIDGET', section: sec, column: col, widget: w };
        }
      }
    }
  }
  return null;
}

export function moveArrayItem(arr, fromIdx, toIdx) {
  if (toIdx < 0 || toIdx >= arr.length || fromIdx === toIdx) return arr;
  const next = [...arr];
  const [item] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, item);
  return next;
}

export function duplicateWithNewIds(node) {
  const copy = cloneDeep(node);
  if (copy.type === 'SECTION') {
    copy.id = createId('sec');
    copy.columns = (copy.columns || []).map((col) => ({
      ...col,
      id: createId('col'),
      widgets: (col.widgets || []).map((w) => ({ ...w, id: createId('w') })),
    }));
  } else {
    copy.id = createId('w');
  }
  return copy;
}

export function applySectionColumnPreset(section, presetId) {
  const preset = COLUMN_PRESETS.find((p) => p.id === presetId);
  if (!preset) return section;
  const existingCols = section.columns || [];
  const newCols = preset.widths.map((widthPct, idx) => ({
    id: existingCols[idx]?.id || createId('col'),
    widthPct,
    widgets: existingCols[idx]?.widgets ? cloneDeep(existingCols[idx].widgets) : [],
  }));
  // Move leftover widgets from removed columns into the last remaining column
  if (existingCols.length > newCols.length) {
    const leftovers = existingCols.slice(newCols.length).flatMap((c) => c.widgets || []);
    if (leftovers.length) {
      newCols[newCols.length - 1].widgets.push(...cloneDeep(leftovers));
    }
  }
  return {
    ...section,
    settings: { ...section.settings, columnsLayout: preset.id },
    columns: newCols,
  };
}
