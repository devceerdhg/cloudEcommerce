import {
  AlignLeft,
  Clock,
  CreditCard,
  FormInput,
  GalleryHorizontal,
  Heading,
  HelpCircle,
  Image as ImageIcon,
  LayoutGrid,
  Minus,
  MousePointerClick,
  PanelTop,
  Quote,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Square,
  Type,
  Video,
} from 'lucide-react';

export const WIDGET_ICON_MAP = {
  HEADING: Heading,
  RICH_TEXT: AlignLeft,
  IMAGE: ImageIcon,
  BUTTON: MousePointerClick,
  ICON_BOX: Sparkles,
  VIDEO: Video,
  SPACER: Square,
  DIVIDER: Minus,
  HERO_SLIDER: GalleryHorizontal,
  COUNTDOWN: Clock,
  FAQ: HelpCircle,
  TABS: PanelTop,
  TESTIMONIAL: Quote,
  PRICING: CreditCard,
  MARQUEE: Type,
  PRODUCT_GRID: ShoppingBag,
  CATEGORY_GRID: LayoutGrid,
  PRODUCT_SPOTLIGHT: ShoppingBag,
  FORM: FormInput,
  TRUST_STRIP: ShieldCheck,
};

export function getWidgetIcon(widgetType) {
  return WIDGET_ICON_MAP[widgetType] || LayoutGrid;
}
