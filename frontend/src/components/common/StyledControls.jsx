import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlarmClock,
  AlertCircle,
  Anchor,
  Apple,
  Archive,
  ArrowRight,
  Award,
  BadgeCheck,
  BadgePercent,
  Banknote,
  Bell,
  Bookmark,
  Box,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Clock,
  Cloud,
  Coffee,
  Compass,
  Cookie,
  Copy,
  CreditCard,
  Crown,
  CupSoda,
  Diamond,
  DollarSign,
  Download,
  Droplets,
  ExternalLink,
  Eye,
  Feather,
  FileCheck,
  FileText,
  Filter,
  Flame,
  Flower2,
  Gem,
  Gift,
  Globe,
  Grape,
  HandHeart,
  Handshake,
  Headphones,
  Heart,
  Home,
  Hourglass,
  Info,
  Key,
  Landmark,
  Layers,
  Leaf,
  LifeBuoy,
  Lightbulb,
  Link2,
  Lock,
  Mail,
  Map as MapIcon,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Mic,
  Milk,
  Moon,
  Navigation,
  Package,
  PackageCheck,
  Palette,
  Percent,
  Phone,
  PhoneCall,
  Pin,
  Plane,
  Play,
  PlusCircle,
  QrCode,
  Receipt,
  RefreshCw,
  Repeat,
  Rocket,
  RotateCcw,
  Salad,
  Scale,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Smile,
  Snowflake,
  Sparkles,
  Sprout,
  Star,
  Store,
  Sun,
  Tag,
  Target,
  ThumbsUp,
  Ticket,
  Timer,
  Trees,
  TrendingUp,
  Trophy,
  Truck,
  Umbrella,
  Users,
  Utensils,
  Wallet,
  Wheat,
  Wifi,
  Wind,
  X,
  Zap,
} from 'lucide-react';

// 120+ curated icons organized by category — zero brand-missing risk
export const ICON_CATALOG = [
  // Trust & Quality
  { key: 'sun', label: 'Sun', category: 'Nature', icon: Sun },
  { key: 'sparkles', label: 'Sparkles', category: 'Promo', icon: Sparkles },
  { key: 'truck', label: 'Delivery Truck', category: 'Delivery', icon: Truck },
  { key: 'flame', label: 'Flame / Hot', category: 'Promo', icon: Flame },
  { key: 'tag', label: 'Price Tag', category: 'Shop', icon: Tag },
  { key: 'leaf', label: 'Leaf / Organic', category: 'Nature', icon: Leaf },
  { key: 'gift', label: 'Gift', category: 'Promo', icon: Gift },
  { key: 'shield', label: 'Shield Check', category: 'Trust', icon: ShieldCheck },
  { key: 'shield-plain', label: 'Shield', category: 'Trust', icon: Shield },
  { key: 'badge-check', label: 'Verified Badge', category: 'Trust', icon: BadgeCheck },
  { key: 'check-circle', label: 'Check Circle', category: 'Trust', icon: CheckCircle2 },
  { key: 'award', label: 'Award', category: 'Trust', icon: Award },
  { key: 'trophy', label: 'Trophy', category: 'Trust', icon: Trophy },
  { key: 'crown', label: 'Crown', category: 'Trust', icon: Crown },
  { key: 'gem', label: 'Gem', category: 'Trust', icon: Gem },
  { key: 'diamond', label: 'Diamond', category: 'Trust', icon: Diamond },
  { key: 'star', label: 'Star', category: 'Trust', icon: Star },
  { key: 'thumbs-up', label: 'Thumbs Up', category: 'Trust', icon: ThumbsUp },
  { key: 'heart', label: 'Heart', category: 'Trust', icon: Heart },
  { key: 'hand-heart', label: 'Hand Heart', category: 'Trust', icon: HandHeart },
  { key: 'handshake', label: 'Handshake', category: 'Trust', icon: Handshake },
  { key: 'lock', label: 'Secure Lock', category: 'Trust', icon: Lock },
  { key: 'key', label: 'Key', category: 'Trust', icon: Key },
  { key: 'file-check', label: 'Certified Doc', category: 'Trust', icon: FileCheck },
  { key: 'smile', label: 'Happy Smile', category: 'Trust', icon: Smile },

  // Delivery & Logistics
  { key: 'package', label: 'Package', category: 'Delivery', icon: Package },
  { key: 'package-check', label: 'Package Check', category: 'Delivery', icon: PackageCheck },
  { key: 'box', label: 'Box', category: 'Delivery', icon: Box },
  { key: 'clock', label: 'Clock', category: 'Delivery', icon: Clock },
  { key: 'alarm-clock', label: 'Alarm Clock', category: 'Delivery', icon: AlarmClock },
  { key: 'timer', label: 'Timer', category: 'Delivery', icon: Timer },
  { key: 'hourglass', label: 'Hourglass', category: 'Delivery', icon: Hourglass },
  { key: 'plane', label: 'Air Delivery', category: 'Delivery', icon: Plane },
  { key: 'rocket', label: 'Express Rocket', category: 'Delivery', icon: Rocket },
  { key: 'car', label: 'Car / Van', category: 'Delivery', icon: Car },
  { key: 'navigation', label: 'Navigation', category: 'Delivery', icon: Navigation },
  { key: 'compass', label: 'Compass', category: 'Delivery', icon: Compass },
  { key: 'map', label: 'Map', category: 'Delivery', icon: MapIcon },
  { key: 'map-pin', label: 'Location Pin', category: 'Delivery', icon: MapPin },
  { key: 'pin', label: 'Push Pin', category: 'Delivery', icon: Pin },
  { key: 'globe', label: 'Globe', category: 'Delivery', icon: Globe },
  { key: 'rotate-ccw', label: 'Easy Return', category: 'Delivery', icon: RotateCcw },
  { key: 'refresh', label: 'Exchange', category: 'Delivery', icon: RefreshCw },
  { key: 'repeat', label: 'Repeat Order', category: 'Delivery', icon: Repeat },
  { key: 'anchor', label: 'Anchor', category: 'Delivery', icon: Anchor },

  // Shop & Payment
  { key: 'shopping-bag', label: 'Shopping Bag', category: 'Shop', icon: ShoppingBag },
  { key: 'shopping-basket', label: 'Basket', category: 'Shop', icon: ShoppingBasket },
  { key: 'shopping-cart', label: 'Shopping Cart', category: 'Shop', icon: ShoppingCart },
  { key: 'store', label: 'Storefront', category: 'Shop', icon: Store },
  { key: 'credit-card', label: 'Credit Card', category: 'Shop', icon: CreditCard },
  { key: 'banknote', label: 'Cash / COD', category: 'Shop', icon: Banknote },
  { key: 'wallet', label: 'Wallet', category: 'Shop', icon: Wallet },
  { key: 'dollar', label: 'Dollar', category: 'Shop', icon: DollarSign },
  { key: 'circle-dollar', label: 'Money Coin', category: 'Shop', icon: CircleDollarSign },
  { key: 'receipt', label: 'Receipt', category: 'Shop', icon: Receipt },
  { key: 'qr-code', label: 'QR Pay', category: 'Shop', icon: QrCode },
  { key: 'percent', label: 'Percent Off', category: 'Promo', icon: Percent },
  { key: 'badge-percent', label: 'Discount Badge', category: 'Promo', icon: BadgePercent },
  { key: 'ticket', label: 'Coupon Ticket', category: 'Promo', icon: Ticket },
  { key: 'zap', label: 'Flash Zap', category: 'Promo', icon: Zap },
  { key: 'megaphone', label: 'Announcement', category: 'Promo', icon: Megaphone },
  { key: 'bell', label: 'Bell Alert', category: 'Promo', icon: Bell },
  { key: 'target', label: 'Target', category: 'Promo', icon: Target },
  { key: 'trending-up', label: 'Trending Up', category: 'Promo', icon: TrendingUp },
  { key: 'lightbulb', label: 'Idea / Tip', category: 'Promo', icon: Lightbulb },
  { key: 'bookmark', label: 'Bookmark', category: 'Shop', icon: Bookmark },
  { key: 'scale', label: 'Fair Weight', category: 'Shop', icon: Scale },

  // Nature & Organic Food
  { key: 'sprout', label: 'Sprout', category: 'Nature', icon: Sprout },
  { key: 'flower', label: 'Flower', category: 'Nature', icon: Flower2 },
  { key: 'trees', label: 'Trees / Farm', category: 'Nature', icon: Trees },
  { key: 'wheat', label: 'Wheat / Grain', category: 'Nature', icon: Wheat },
  { key: 'apple', label: 'Apple / Fruit', category: 'Nature', icon: Apple },
  { key: 'grape', label: 'Grape', category: 'Nature', icon: Grape },
  { key: 'salad', label: 'Fresh Salad', category: 'Nature', icon: Salad },
  { key: 'coffee', label: 'Coffee / Tea', category: 'Nature', icon: Coffee },
  { key: 'milk', label: 'Dairy / Milk', category: 'Nature', icon: Milk },
  { key: 'cookie', label: 'Bakery / Snack', category: 'Nature', icon: Cookie },
  { key: 'cup-soda', label: 'Juice / Drink', category: 'Nature', icon: CupSoda },
  { key: 'utensils', label: 'Kitchen / Food', category: 'Nature', icon: Utensils },
  { key: 'droplets', label: 'Pure Drops / Oil', category: 'Nature', icon: Droplets },
  { key: 'wind', label: 'Fresh Air', category: 'Nature', icon: Wind },
  { key: 'cloud', label: 'Cloud', category: 'Nature', icon: Cloud },
  { key: 'moon', label: 'Moon / Night', category: 'Nature', icon: Moon },
  { key: 'snowflake', label: 'Chilled / Cold', category: 'Nature', icon: Snowflake },
  { key: 'umbrella', label: 'Umbrella', category: 'Nature', icon: Umbrella },
  { key: 'feather', label: 'Feather / Soft', category: 'Nature', icon: Feather },

  // Communication & Support
  { key: 'phone', label: 'Phone', category: 'Contact', icon: Phone },
  { key: 'phone-call', label: 'Hotline Call', category: 'Contact', icon: PhoneCall },
  { key: 'mail', label: 'Email', category: 'Contact', icon: Mail },
  { key: 'message-circle', label: 'Chat Bubble', category: 'Contact', icon: MessageCircle },
  { key: 'message-square', label: 'Support Msg', category: 'Contact', icon: MessageSquare },
  { key: 'send', label: 'Send', category: 'Contact', icon: Send },
  { key: 'headphones', label: 'Support Agent', category: 'Contact', icon: Headphones },
  { key: 'life-buoy', label: 'Help Center', category: 'Contact', icon: LifeBuoy },
  { key: 'users', label: 'Customers', category: 'Contact', icon: Users },
  { key: 'mic', label: 'Voice / Mic', category: 'Contact', icon: Mic },
  { key: 'share', label: 'Share', category: 'Contact', icon: Share2 },
  { key: 'wifi', label: 'Online', category: 'Contact', icon: Wifi },

  // General & Info
  { key: 'home', label: 'Home', category: 'General', icon: Home },
  { key: 'building', label: 'Office / HQ', category: 'General', icon: Building2 },
  { key: 'landmark', label: 'Bank / Branch', category: 'General', icon: Landmark },
  { key: 'briefcase', label: 'Business', category: 'General', icon: Briefcase },
  { key: 'calendar', label: 'Calendar', category: 'General', icon: Calendar },
  { key: 'camera', label: 'Camera', category: 'General', icon: Camera },
  { key: 'info', label: 'Info', category: 'General', icon: Info },
  { key: 'alert-circle', label: 'Notice', category: 'General', icon: AlertCircle },
  { key: 'file-text', label: 'Document', category: 'General', icon: FileText },
  { key: 'archive', label: 'Archive', category: 'General', icon: Archive },
  { key: 'layers', label: 'Layers', category: 'General', icon: Layers },
  { key: 'palette', label: 'Palette', category: 'General', icon: Palette },
  { key: 'settings', label: 'Settings', category: 'General', icon: Settings },
  { key: 'search', label: 'Search', category: 'General', icon: Search },
  { key: 'filter', label: 'Filter', category: 'General', icon: Filter },
  { key: 'eye', label: 'View / Eye', category: 'General', icon: Eye },
  { key: 'link', label: 'Link', category: 'General', icon: Link2 },
  { key: 'external-link', label: 'External Link', category: 'General', icon: ExternalLink },
  { key: 'download', label: 'Download', category: 'General', icon: Download },
  { key: 'copy', label: 'Copy', category: 'General', icon: Copy },
  { key: 'play', label: 'Play Video', category: 'General', icon: Play },
  { key: 'plus-circle', label: 'Add / New', category: 'General', icon: PlusCircle },
  { key: 'arrow-right', label: 'Arrow Right', category: 'General', icon: ArrowRight },
  { key: 'activity', label: 'Activity', category: 'General', icon: Activity },
];

const ICON_MAP = new Map(ICON_CATALOG.map((entry) => [entry.key, entry.icon]));
const ICON_META_MAP = new Map(ICON_CATALOG.map((entry) => [entry.key, entry]));

export function getThemeIcon(key, Fallback = ShieldCheck) {
  if (!key || key === 'none') return null;
  return ICON_MAP.get(key) || Fallback;
}

/** Clean custom dropdown replacing native <select> */
export function StyledSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  className = '',
  buttonClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const selected = options.find((opt) => String(opt.value) === String(value));

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-slate-800 shadow-2xs transition hover:border-slate-300 focus:border-[#5F9C3F] focus:outline-none ${buttonClassName}`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#5F9C3F]' : ''
          }`}
        />
      </button>

      <div
        className={`absolute left-0 top-[calc(100%+4px)] z-50 max-h-56 min-w-full w-max max-w-[280px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl transition-all duration-150 ease-out origin-top ${
          open
            ? 'scale-y-100 opacity-100 pointer-events-auto'
            : 'scale-y-95 opacity-0 pointer-events-none'
        }`}
      >
        {options.map((opt) => {
          const isActive = String(opt.value) === String(value);
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                isActive
                  ? 'bg-[#EFF5E8] font-bold text-[#1F3314]'
                  : 'font-medium text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{opt.label}</span>
              {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-[#5F9C3F]" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Trigger button + smooth slide-in Drawer with 120+ searchable icons */
export function IconPickerButton({
  value,
  onChange,
  allowNone = false,
  compact = false,
  title = 'Choose Icon',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    if (!open) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    ICON_CATALOG.forEach((i) => set.add(i.category));
    return [...set];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ICON_CATALOG.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const currentMeta = value && value !== 'none' ? ICON_META_MAP.get(value) : null;
  const CurrentIcon = currentMeta?.icon || null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-[#5F9C3F] hover:bg-slate-50 ${
          compact ? 'h-7 w-9 justify-center px-1.5' : 'w-full px-2.5 py-1.5 text-xs font-medium'
        }`}
        title={currentMeta ? currentMeta.label : title}
      >
        <span className="inline-flex min-w-0 items-center gap-1.5">
          {CurrentIcon ? (
            <CurrentIcon className="h-3.5 w-3.5 shrink-0 text-[#5F9C3F]" />
          ) : (
            <span className="text-[10px] font-bold text-slate-400">∅</span>
          )}
          {!compact && (
            <span className="truncate">
              {currentMeta ? currentMeta.label : value === 'none' ? 'No Icon' : 'Select Icon'}
            </span>
          )}
        </span>
        {!compact && <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
      </button>

      {/* Smooth Slide-in Icon Picker Drawer */}
      <div
        aria-hidden={!open}
        className={`fixed inset-0 z-[90] flex transition-opacity duration-300 ease-out ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          aria-hidden="true"
        />

        <aside
          className={`relative z-10 flex h-full w-full max-w-[380px] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <p className="text-[11px] text-slate-500">
                {ICON_CATALOG.length}+ curated icons available
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100"
              aria-label="Close icon drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Search & Category Pills */}
          <div className="space-y-2.5 border-b border-slate-100 px-4 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search icons (truck, leaf, shield, phone...)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#5F9C3F] focus:bg-white"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold transition ${
                    category === cat
                      ? 'bg-[#5F9C3F] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Icon Grid */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {allowNone && category === 'All' && !query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('none');
                    setOpen(false);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition ${
                    value === 'none'
                      ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314]'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex h-6 w-6 items-center justify-center text-sm font-bold">∅</span>
                  <span className="w-full truncate text-[9px] font-semibold">None</span>
                </button>
              )}

              {filtered.map(({ key, label, icon: Icon }) => {
                const active = value === key;
                return (
                  <button
                    key={key}
                    type="button"
                    title={label}
                    onClick={() => {
                      onChange(key);
                      setOpen(false);
                    }}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition ${
                      active
                        ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314] shadow-2xs'
                        : 'border-slate-200 text-slate-700 hover:border-[#5F9C3F]/60 hover:bg-[#EFF5E8]/40'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="w-full truncate text-[9px] font-medium">{label}</span>
                  </button>
                );
              })}
            </div>

            {filtered.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-500">
                No icons matched &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
