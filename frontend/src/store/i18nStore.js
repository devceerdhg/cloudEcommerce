import { create } from 'zustand';

const STORAGE_KEY = 'maison_lang';

const readLang = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'bn' ? 'bn' : 'en';
  } catch {
    return 'en';
  }
};

export const TRANSLATIONS = {
  en: {
    'nav.home': 'Home',
    'nav.shop': 'Shop',
    'nav.campaigns': 'Offers',
    'nav.trackOrder': 'Track Order',
    'nav.search': 'Search products...',
    'nav.cart': 'Cart',
    'nav.wishlist': 'Wishlist',
    'nav.account': 'Account',
    'nav.signIn': 'Sign In',
    'nav.signOut': 'Sign Out',
    'common.addToCart': 'Add to Cart',
    'common.buyNow': 'Order Now',
    'common.outOfStock': 'Out of Stock',
    'common.inStock': 'In Stock',
    'common.loading': 'Loading...',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.apply': 'Apply',
    'checkout.title': 'Checkout',
    'checkout.placeOrder': 'Place Order',
    'checkout.subtotal': 'Subtotal',
    'checkout.discount': 'Discount',
    'checkout.shipping': 'Shipping',
    'checkout.total': 'Total',
    'checkout.cod': 'Cash on Delivery',
    'track.title': 'Track Your Order',
    'track.subtitle': 'Enter your order number and the phone number used at checkout. No login required.',
    'track.button': 'Track',
    'loyalty.title': 'Rewards & Store Credit',
    'loyalty.points': 'Loyalty Points',
    'loyalty.credit': 'Store Credit',
    'loyalty.redeemCard': 'Redeem Gift Card',
  },
  bn: {
    'nav.home': 'হোম',
    'nav.shop': 'শপ',
    'nav.campaigns': 'অফার',
    'nav.trackOrder': 'অর্ডার ট্র্যাক',
    'nav.search': 'পণ্য খুঁজুন...',
    'nav.cart': 'কার্ট',
    'nav.wishlist': 'পছন্দ',
    'nav.account': 'অ্যাকাউন্ট',
    'nav.signIn': 'লগইন',
    'nav.signOut': 'লগআউট',
    'common.addToCart': 'কার্টে যোগ করুন',
    'common.buyNow': 'এখনই অর্ডার করুন',
    'common.outOfStock': 'স্টক শেষ',
    'common.inStock': 'স্টকে আছে',
    'common.loading': 'লোড হচ্ছে...',
    'common.save': 'সংরক্ষণ',
    'common.cancel': 'বাতিল',
    'common.apply': 'প্রয়োগ',
    'checkout.title': 'চেকআউট',
    'checkout.placeOrder': 'অর্ডার কনফার্ম করুন',
    'checkout.subtotal': 'সাবটোটাল',
    'checkout.discount': 'ডিসকাউন্ট',
    'checkout.shipping': 'ডেলিভারি চার্জ',
    'checkout.total': 'সর্বমোট',
    'checkout.cod': 'ক্যাশ অন ডেলিভারি',
    'track.title': 'অর্ডার ট্র্যাক করুন',
    'track.subtitle': 'অর্ডার নম্বর এবং চেকআউটে ব্যবহৃত মোবাইল নম্বর দিন। লগইন করার প্রয়োজন নেই।',
    'track.button': 'ট্র্যাক',
    'loyalty.title': 'রিওয়ার্ড ও স্টোর ক্রেডিট',
    'loyalty.points': 'লয়্যালটি পয়েন্ট',
    'loyalty.credit': 'স্টোর ক্রেডিট',
    'loyalty.redeemCard': 'গিফট কার্ড রিডিম',
  },
};

export const useI18nStore = create((set, get) => ({
  lang: readLang(),
  setLang: (next) => {
    const lang = next === 'bn' ? 'bn' : 'en';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
    set({ lang });
  },
  toggleLang: () => get().setLang(get().lang === 'en' ? 'bn' : 'en'),
}));

export function useTranslation() {
  const lang = useI18nStore((s) => s.lang);
  const setLang = useI18nStore((s) => s.setLang);
  const toggleLang = useI18nStore((s) => s.toggleLang);
  const t = (key, fallback = '') => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallback || key;
  return { lang, setLang, toggleLang, t };
}
