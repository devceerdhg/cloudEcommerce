import { getFunnelTemplate } from '../../../utils/funnelTemplates';
import { createSection, createWidget } from './builderSchema';

const ICON_MAP = {
  shield: 'ShieldCheck',
  leaf: 'Sparkles',
  truck: 'Truck',
  sparkles: 'Sparkles',
  flame: 'Flame',
  heart: 'Heart',
  package: 'Package',
  zap: 'Zap',
  check: 'Check',
  award: 'Award',
  sun: 'Sun',
  clock: 'Clock',
  gift: 'Gift',
  crown: 'Crown',
};

function mapCheckoutVariant(layoutEngine) {
  if (layoutEngine === 'cartflows-vsl-longform') return 'cartflows-vsl-longform';
  if (layoutEngine === 'obsidian-cyber-tech') return 'obsidian-cyber-tech';
  if (layoutEngine === 'bento-modern-saas' || layoutEngine === 'clinical-derma-lab') {
    return 'bento-modular';
  }
  return 'clean-two-column';
}

/**
 * Builds a complete, multi-section Visual Page Builder tree (`builderData`)
 * from either a starter `templateId` or an existing `funnel` document.
 */
export function buildFunnelBuilderData(funnelOrTemplateId) {
  const isObj = funnelOrTemplateId && typeof funnelOrTemplateId === 'object';
  const tpl = getFunnelTemplate(isObj ? funnelOrTemplateId.templateId : funnelOrTemplateId);

  const style = {
    ...(tpl?.defaultStyle || {}),
    ...(isObj && funnelOrTemplateId.style ? funnelOrTemplateId.style : {}),
  };
  const content = {
    ...(tpl?.starterContent || {}),
    ...(isObj && funnelOrTemplateId.content ? funnelOrTemplateId.content : {}),
  };

  const primaryColor = style.primaryColor || '#1F171A';
  const accentColor = style.accentColor || '#C25972';
  const bgColor = style.bgColor || '#FAF7F5';
  const surfaceColor = style.surfaceColor || '#FFFFFF';
  const textColor = style.textColor || '#1F171A';
  const isDark = tpl?.layoutEngine === 'obsidian-cyber-tech';

  const enabledTypes = new Set(
    isObj && Array.isArray(funnelOrTemplateId.sections) && funnelOrTemplateId.sections.length > 0
      ? funnelOrTemplateId.sections.filter((s) => s.enabled !== false).map((s) => s.type)
      : ['announcement', 'hero', 'benefits', 'problemSolution', 'gallery', 'comparison', 'reviews', 'faq', 'checkout']
  );

  const sections = [];

  // 1. Top Announcement / Urgency Strip
  if (enabledTypes.has('announcement') && content.announcement?.text) {
    const annSec = createSection('100');
    annSec.settings.boxed = false;
    annSec.settings.borderRadius = '0px';
    annSec.settings.padding = { desktop: '0px', tablet: '0px', mobile: '0px' };
    annSec.settings.background = { type: 'color', color: primaryColor, image: '', overlay: '' };
    const marquee = createWidget('MARQUEE');
    marquee.content.text = `${content.announcement.text}   •   CASH ON DELIVERY NATIONWIDE   •   ${content.announcement.text}`;
    marquee.style = {
      ...marquee.style,
      backgroundColor: primaryColor,
      color: '#FFFFFF',
    };
    marquee.advanced.margin = '0';
    annSec.columns[0].widgets = [marquee];
    sections.push(annSec);
  }

  // 2. Hero Showcase Section (2 Columns: Copy + Media)
  const hero = content.hero || {};
  const heroSec = createSection('50-50');
  heroSec.settings.background = {
    type: 'color',
    color: isDark ? '#111827' : surfaceColor,
    image: '',
    overlay: '',
  };
  heroSec.settings.padding = {
    desktop: '56px 32px',
    tablet: '40px 24px',
    mobile: '28px 18px',
  };
  heroSec.settings.gap = '36px';

  const heroHeading = createWidget('HEADING');
  heroHeading.content = {
    tag: 'h1',
    eyebrow: hero.badge || 'LIMITED BATCH OFFER',
    text: hero.headline || (isObj ? funnelOrTemplateId.title : tpl?.name) || 'Exclusive Offer',
    skin: 'editorial',
  };
  heroHeading.style = {
    ...heroHeading.style,
    color: isDark ? '#F9FAFB' : textColor,
    fontSize: { desktop: '40px', tablet: '34px', mobile: '28px' },
    fontWeight: '700',
  };

  const priceLine = hero.priceLabel
    ? `<p style="margin-top:10px;font-size:18px;font-weight:700;color:${accentColor};">Offer Price: ${hero.priceLabel}${
        hero.originalPriceLabel
          ? ` <span style="font-size:14px;font-weight:400;text-decoration:line-through;opacity:0.65;margin-left:6px;">${hero.originalPriceLabel}</span>`
          : ''
      }</p>`
    : '';

  const heroDesc = createWidget('RICH_TEXT');
  heroDesc.content = {
    html: `<p>${hero.subheadline || 'Order today with fast nationwide Cash on Delivery.'}</p>${priceLine}`,
  };
  heroDesc.style = {
    ...heroDesc.style,
    color: isDark ? '#D1D5DB' : '#4A3F43',
    fontSize: { desktop: '16px', mobile: '14px' },
  };

  const heroCta = createWidget('BUTTON');
  heroCta.content = {
    label: hero.ctaText || 'Order Now — Cash on Delivery',
    url: '#funnel-checkout',
    variant: 'SOLID',
    size: 'LG',
    icon: 'ShoppingBag',
  };
  heroCta.style = {
    align: { desktop: 'left', mobile: 'left' },
    backgroundColor: primaryColor,
    color: '#FFFFFF',
    borderRadius: style.buttonRadius === 'pill' ? '9999px' : style.buttonRadius === 'sharp' ? '4px' : '14px',
  };

  const leftHeroWidgets = [heroHeading, heroDesc];

  if (Array.isArray(hero.trustPills) && hero.trustPills.length > 0) {
    const trustList = createWidget('ICON_LIST');
    trustList.content = {
      icon: 'ShieldCheck',
      skin: 'classic',
      items: hero.trustPills,
    };
    trustList.style = { ...trustList.style, color: isDark ? '#E5E7EB' : textColor };
    leftHeroWidgets.push(trustList);
  }
  leftHeroWidgets.push(heroCta);
  heroSec.columns[0].widgets = leftHeroWidgets;

  if (hero.videoUrl) {
    const vid = createWidget('VIDEO');
    vid.content = {
      url: hero.videoUrl,
      title: hero.headline || 'Product Video',
      aspectRatio: '16/9',
    };
    heroSec.columns[1].widgets = [vid];
  } else {
    const heroImg = createWidget('IMAGE');
    heroImg.content = {
      src:
        hero.heroImageUrl ||
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
      alt: hero.headline || 'Featured Product',
      caption: '',
      link: '#funnel-checkout',
      aspectRatio: '4/3',
      objectFit: 'cover',
    };
    heroImg.style = {
      ...heroImg.style,
      borderRadius: '24px',
    };
    heroSec.columns[1].widgets = [heroImg];
  }
  sections.push(heroSec);

  // 3. Key Benefits Grid
  const benefitItems = Array.isArray(content.benefits?.items) ? content.benefits.items : [];
  if (enabledTypes.has('benefits') && benefitItems.length > 0) {
    const benHeaderSec = createSection('100');
    benHeaderSec.settings.background = { type: 'color', color: bgColor, image: '', overlay: '' };
    benHeaderSec.settings.padding = { desktop: '36px 24px 12px 24px', tablet: '28px 20px 8px 20px', mobile: '24px 16px 8px 16px' };
    const benTitle = createWidget('HEADING');
    benTitle.content = {
      tag: 'h2',
      eyebrow: 'KEY HIGHLIGHTS',
      text: content.benefits.heading || 'Why Customers Choose Us',
      skin: 'accent-bar',
    };
    benTitle.style = {
      align: { desktop: 'center', mobile: 'center' },
      color: isDark ? '#F9FAFB' : textColor,
      fontSize: { desktop: '32px', mobile: '24px' },
      fontWeight: '700',
    };
    benHeaderSec.columns[0].widgets = [benTitle];
    sections.push(benHeaderSec);

    const slice = benefitItems.slice(0, 4);
    const preset = slice.length >= 4 ? '25-25-25-25' : slice.length === 3 ? '33-33-33' : '50-50';
    const benGridSec = createSection(preset);
    benGridSec.settings.background = { type: 'color', color: bgColor, image: '', overlay: '' };
    benGridSec.settings.padding = { desktop: '12px 24px 40px 24px', tablet: '12px 20px 32px 20px', mobile: '8px 16px 24px 16px' };
    slice.forEach((b, idx) => {
      const box = createWidget('ICON_BOX');
      box.content = {
        icon: ICON_MAP[b.icon] || 'Sparkles',
        skin: 'top',
        title: b.title || 'Feature',
        description: b.description || '',
      };
      box.style = {
        backgroundColor: isDark ? '#111827' : surfaceColor,
        color: isDark ? '#F9FAFB' : textColor,
        borderRadius: '20px',
      };
      if (benGridSec.columns[idx]) {
        benGridSec.columns[idx].widgets = [box];
      }
    });
    sections.push(benGridSec);
  }

  // 4. Problem vs Solution Contrast
  const problems = content.problemSolution?.problems || [];
  const solutions = content.problemSolution?.solutions || [];
  if (enabledTypes.has('problemSolution') && (problems.length > 0 || solutions.length > 0)) {
    const psSec = createSection('50-50');
    psSec.settings.background = {
      type: 'color',
      color: isDark ? '#111827' : surfaceColor,
      image: '',
      overlay: '',
    };

    const probHeading = createWidget('HEADING');
    probHeading.content = {
      tag: 'h3',
      eyebrow: 'REGULAR MARKET ALTERNATIVES',
      text: content.problemSolution?.heading || 'Common Market Issues',
    };
    probHeading.style = {
      ...probHeading.style,
      color: isDark ? '#FCA5A5' : '#9F1239',
      fontSize: { desktop: '22px', mobile: '19px' },
      fontWeight: '700',
    };
    const probList = createWidget('ICON_LIST');
    probList.content = { icon: 'AlertTriangle', skin: 'cards', items: problems };
    psSec.columns[0].widgets = [probHeading, probList];

    const solHeading = createWidget('HEADING');
    solHeading.content = {
      tag: 'h3',
      eyebrow: 'OUR OFFICIAL STANDARD',
      text: 'How We Guarantee Quality',
    };
    solHeading.style = {
      ...solHeading.style,
      color: isDark ? '#6EE7B7' : primaryColor,
      fontSize: { desktop: '22px', mobile: '19px' },
      fontWeight: '700',
    };
    const solList = createWidget('ICON_LIST');
    solList.content = { icon: 'Check', skin: 'cards', items: solutions };
    psSec.columns[1].widgets = [solHeading, solList];

    sections.push(psSec);
  }

  // 5. Photo Proof Gallery
  const galleryImgs = (content.gallery?.images || [])
    .map((img) => (typeof img === 'string' ? img : img?.url))
    .filter(Boolean);
  if (enabledTypes.has('gallery') && galleryImgs.length > 0) {
    const galSec = createSection('100');
    galSec.settings.background = {
      type: 'color',
      color: isDark ? '#0F172A' : surfaceColor,
      image: '',
      overlay: '',
    };
    const galTitle = createWidget('HEADING');
    galTitle.content = {
      tag: 'h2',
      eyebrow: 'REAL BATCH PHOTOS',
      text: content.gallery?.heading || 'Closer Look & Packaging',
    };
    galTitle.style = {
      align: { desktop: 'center', mobile: 'center' },
      color: isDark ? '#F9FAFB' : textColor,
      fontSize: { desktop: '30px', mobile: '23px' },
      fontWeight: '700',
    };
    const galWidget = createWidget('IMAGE_GALLERY');
    galWidget.content = {
      columns: Math.min(4, Math.max(2, galleryImgs.length)),
      aspectRatio: '4/3',
      images: galleryImgs,
    };
    galSec.columns[0].widgets = [galTitle, galWidget];
    sections.push(galSec);
  }

  // 6. Comparison Matrix
  const compRows = content.comparison?.rows || [];
  if (enabledTypes.has('comparison') && compRows.length > 0) {
    const compSec = createSection('100');
    compSec.settings.background = {
      type: 'color',
      color: isDark ? '#111827' : surfaceColor,
      image: '',
      overlay: '',
    };
    const compTitle = createWidget('HEADING');
    compTitle.content = {
      tag: 'h2',
      eyebrow: 'SIDE-BY-SIDE COMPARISON',
      text: content.comparison?.heading || 'See Why Smart Buyers Switch',
    };
    compTitle.style = {
      align: { desktop: 'center', mobile: 'center' },
      color: isDark ? '#F9FAFB' : textColor,
      fontSize: { desktop: '30px', mobile: '23px' },
      fontWeight: '700',
    };
    const compWidget = createWidget('COMPARISON_TABLE');
    compWidget.content = {
      colA: content.comparison?.ourLabel || 'Our Official Product',
      colB: content.comparison?.otherLabel || 'Regular Market Option',
      rows: compRows.map((r) => ({
        feature: r.feature,
        a: r.ours,
        b: r.others,
      })),
    };
    compSec.columns[0].widgets = [compTitle, compWidget];
    sections.push(compSec);
  }

  // 7. Verified Customer Reviews
  const reviewItems = content.reviews?.items || [];
  if (enabledTypes.has('reviews') && reviewItems.length > 0) {
    const revHeaderSec = createSection('100');
    revHeaderSec.settings.background = { type: 'color', color: bgColor, image: '', overlay: '' };
    revHeaderSec.settings.padding = { desktop: '32px 24px 8px 24px', tablet: '24px 20px 8px 20px', mobile: '20px 16px 8px 16px' };
    const revHeading = createWidget('HEADING');
    revHeading.content = {
      tag: 'h2',
      eyebrow: content.reviews?.ratingSummary || '4.9 ★ VERIFIED REVIEWS',
      text: content.reviews?.heading || 'What Verified Buyers Are Saying',
    };
    revHeading.style = {
      align: { desktop: 'center', mobile: 'center' },
      color: isDark ? '#F9FAFB' : textColor,
      fontSize: { desktop: '30px', mobile: '23px' },
      fontWeight: '700',
    };
    revHeaderSec.columns[0].widgets = [revHeading];
    sections.push(revHeaderSec);

    const topReviews = reviewItems.slice(0, 3);
    const revPreset = topReviews.length === 3 ? '33-33-33' : topReviews.length === 2 ? '50-50' : '100';
    const revSec = createSection(revPreset);
    revSec.settings.background = { type: 'color', color: bgColor, image: '', overlay: '' };
    revSec.settings.padding = { desktop: '8px 24px 36px 24px', tablet: '8px 20px 28px 20px', mobile: '8px 16px 24px 16px' };
    topReviews.forEach((rev, idx) => {
      const tWidget = createWidget('TESTIMONIAL');
      tWidget.content = {
        quote: rev.comment || '',
        author: rev.name || 'Verified Buyer',
        role: rev.city ? `${rev.city} · Verified Order` : 'Verified Order',
        rating: Number(rev.rating) || 5,
      };
      if (revSec.columns[idx]) {
        revSec.columns[idx].widgets = [tWidget];
      }
    });
    sections.push(revSec);
  }

  // 8. FAQ Accordion
  const faqItems = content.faq?.items || [];
  if (enabledTypes.has('faq') && faqItems.length > 0) {
    const faqSec = createSection('100');
    faqSec.settings.background = {
      type: 'color',
      color: isDark ? '#111827' : surfaceColor,
      image: '',
      overlay: '',
    };
    const faqTitle = createWidget('HEADING');
    faqTitle.content = {
      tag: 'h2',
      eyebrow: 'QUESTIONS & ANSWERS',
      text: content.faq?.heading || 'Frequently Asked Questions',
    };
    faqTitle.style = {
      align: { desktop: 'center', mobile: 'center' },
      color: isDark ? '#F9FAFB' : textColor,
      fontSize: { desktop: '28px', mobile: '22px' },
      fontWeight: '700',
    };
    const faqWidget = createWidget('FAQ');
    faqWidget.content = {
      items: faqItems.map((f) => ({
        q: f.question || f.q || '',
        a: f.answer || f.a || '',
      })),
    };
    faqSec.columns[0].widgets = [faqTitle, faqWidget];
    sections.push(faqSec);
  }

  // 9. Dedicated Funnel Checkout Section (#funnel-checkout)
  const checkoutSec = createSection('100');
  checkoutSec.settings.background = {
    type: 'color',
    color: isDark ? '#0B0F17' : surfaceColor,
    image: '',
    overlay: '',
  };
  checkoutSec.settings.padding = {
    desktop: '36px 24px',
    tablet: '28px 20px',
    mobile: '20px 12px',
  };
  const checkoutWidget = createWidget('FUNNEL_CHECKOUT');
  checkoutWidget.content = {
    layoutVariant: mapCheckoutVariant(tpl?.layoutEngine),
    heading: isObj ? funnelOrTemplateId.checkout?.heading || '' : '',
    subheading: isObj ? funnelOrTemplateId.checkout?.subheading || '' : '',
    ctaText: isObj ? funnelOrTemplateId.checkout?.ctaText || '' : '',
    guaranteeText: isObj ? funnelOrTemplateId.checkout?.guaranteeText || '' : '',
  };
  checkoutWidget.style = {
    ...checkoutWidget.style,
    backgroundColor: primaryColor,
    color: isDark ? '#F9FAFB' : textColor,
  };
  checkoutSec.columns[0].widgets = [checkoutWidget];
  sections.push(checkoutSec);

  return {
    version: 2,
    pageSettings: {
      layoutMode: 'CANVAS',
      maxWidth: '1280px',
      background: bgColor,
      customCss: '',
    },
    sections,
  };
}
