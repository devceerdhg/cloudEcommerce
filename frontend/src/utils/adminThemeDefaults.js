export const ADMIN_THEME_MODES = [
  { id: 'light', label: 'Light' },
  { id: 'semi-dark', label: 'Semi-Dark' },
  { id: 'dark', label: 'Dark' },
];

export const ADMIN_FONT_OPTIONS = [
  {
    id: 'dm-sans',
    label: 'DM Sans (Soft & Friendly)',
    stack: '"DM Sans", "Hind Siliguri", "Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: 'jakarta',
    label: 'Plus Jakarta Sans (Warm Modern)',
    stack: '"Plus Jakarta Sans", "Hind Siliguri", "DM Sans", system-ui, sans-serif',
  },
  {
    id: 'inter',
    label: 'Clean Studio Sans',
    stack: '"DM Sans", "Hind Siliguri", "Inter", system-ui, sans-serif',
  },
  {
    id: 'grotesk',
    label: 'Space Grotesk (Modern Tech)',
    stack: '"Space Grotesk", "Hind Siliguri", "DM Sans", system-ui, sans-serif',
  },
  {
    id: 'editorial',
    label: 'Lora & DM Sans (Editorial)',
    stack: '"DM Sans", "Hind Siliguri", system-ui, sans-serif',
  },
];

export const ADMIN_RADIUS_OPTIONS = [
  { id: 'sharp', label: 'Crisp (8px)', px: '8px' },
  { id: 'modern', label: 'Modern (12px)', px: '12px' },
  { id: 'soft', label: 'Soft (16px)', px: '16px' },
];

export const ADMIN_WIDTH_OPTIONS = [
  { id: 'standard', label: 'Standard (1440px)', className: 'max-w-[1440px]' },
  { id: 'wide', label: 'Wide (1920px)', className: 'max-w-[1920px]' },
  { id: 'fluid', label: 'Full Fluid (100%)', className: 'max-w-none' },
];

export const ADMIN_GLASS_OPTIONS = [
  {
    id: 'off',
    label: 'Off',
    description: 'Solid surfaces everywhere for maximum battery & contrast.',
  },
  {
    id: 'desktop',
    label: 'Desktop Only',
    badge: 'Recommended',
    description: 'Frosted glass on desktop (>=1024px), crisp solid UI on phones.',
  },
  {
    id: 'all',
    label: 'All Devices',
    description: 'Frosted glass on desktop + 60fps translucent frost on mobile.',
  },
];

export const normalizeAdminGlassMode = (value) => {
  if (value === false || value === 'off') return 'off';
  if (value === 'desktop') return 'desktop';
  return 'all';
};

export const ADMIN_PREMADE_THEMES = [
  {
    id: 'light-studio',
    name: 'Soft Studio Daylight',
    mode: 'light',
    description: 'Low-glare daylight workspace with warm slate ink and soft indigo accent.',
    colors: {
      primaryColor: '#4263EB',
      bgColor: '#F6F7FA',
      surfaceColor: '#FFFFFF',
      sidebarColor: '#FBFCFE',
      sidebarTextColor: '#3B495E',
      textColor: '#243042',
      mutedTextColor: '#55657A',
      borderColor: '#E5EAF0',
    },
    fontId: 'dm-sans',
    radiusId: 'modern',
    contentWidth: 'wide',
  },
  {
    id: 'light-warm',
    name: 'Warm Ivory Atelier',
    mode: 'light',
    description: 'Soft ivory canvas with velvety rosewood brand accent.',
    colors: {
      primaryColor: '#9E4D58',
      bgColor: '#F9F7F4',
      surfaceColor: '#FFFFFF',
      sidebarColor: '#FDFCFB',
      sidebarTextColor: '#3F3336',
      textColor: '#2A2123',
      mutedTextColor: '#66575A',
      borderColor: '#EAE2DD',
    },
    fontId: 'dm-sans',
    radiusId: 'modern',
    contentWidth: 'wide',
  },
  {
    id: 'light-forest',
    name: 'Nordic Sage Light',
    mode: 'light',
    description: 'Calm botanical sage-tinted background with deep forest green.',
    colors: {
      primaryColor: '#1E563F',
      bgColor: '#F4F7F5',
      surfaceColor: '#FFFFFF',
      sidebarColor: '#FBFDFC',
      sidebarTextColor: '#2E3F36',
      textColor: '#1E2B24',
      mutedTextColor: '#56695E',
      borderColor: '#DFE7E2',
    },
    fontId: 'dm-sans',
    radiusId: 'soft',
    contentWidth: 'wide',
  },
  {
    id: 'semi-slate',
    name: 'Midnight Slate (Semi-Dark)',
    mode: 'semi-dark',
    description: 'Soft slate sidebar paired with a calm, readable daylight workspace.',
    colors: {
      primaryColor: '#3B82F6',
      bgColor: '#F4F6F9',
      surfaceColor: '#FFFFFF',
      sidebarColor: '#232936',
      sidebarTextColor: '#D3DCE8',
      textColor: '#243042',
      mutedTextColor: '#55657A',
      borderColor: '#E5EAF0',
    },
    fontId: 'dm-sans',
    radiusId: 'modern',
    contentWidth: 'wide',
  },
  {
    id: 'semi-espresso',
    name: 'Warm Espresso (Semi-Dark)',
    mode: 'semi-dark',
    description: 'Warm espresso sidebar with ivory canvas & amber-gold accent.',
    colors: {
      primaryColor: '#B46927',
      bgColor: '#F9F7F3',
      surfaceColor: '#FFFFFF',
      sidebarColor: '#2C2421',
      sidebarTextColor: '#E4DBD5',
      textColor: '#28201D',
      mutedTextColor: '#665A54',
      borderColor: '#E6E0D8',
    },
    fontId: 'jakarta',
    radiusId: 'modern',
    contentWidth: 'wide',
  },
  {
    id: 'dark-graphite',
    name: 'Soft Graphite Dark',
    mode: 'dark',
    description: 'Comfortable low-glare graphite dark mode — zero harsh pitch black.',
    colors: {
      primaryColor: '#60A5FA',
      bgColor: '#181C24',
      surfaceColor: '#212631',
      sidebarColor: '#1D222C',
      sidebarTextColor: '#CBD5E1',
      textColor: '#E5E7EB',
      mutedTextColor: '#9AA8BC',
      borderColor: '#2E3545',
    },
    fontId: 'dm-sans',
    radiusId: 'modern',
    contentWidth: 'wide',
  },
  {
    id: 'dark-nordic',
    name: 'Nordic Teal Dark',
    mode: 'dark',
    description: 'Deep ocean-slate dark workspace with soft teal highlights.',
    colors: {
      primaryColor: '#2DD4BF',
      bgColor: '#131A22',
      surfaceColor: '#1A232E',
      sidebarColor: '#161E28',
      sidebarTextColor: '#CBD5E1',
      textColor: '#E2E8F0',
      mutedTextColor: '#94A8BD',
      borderColor: '#283546',
    },
    fontId: 'grotesk',
    radiusId: 'modern',
    contentWidth: 'wide',
  },
];

export const DEFAULT_ADMIN_THEME_CONFIG = {
  presetId: 'light-studio',
  mode: 'light',
  glassmorphism: 'desktop',
  colors: { ...ADMIN_PREMADE_THEMES[0].colors },
  fontId: 'dm-sans',
  radiusId: 'modern',
  contentWidth: 'wide',
};

export const ADMIN_THEME_STORAGE_KEY = 'maison_admin_theme_v2';

export const mergeAdminThemeConfig = (raw = {}) => {
  const base = DEFAULT_ADMIN_THEME_CONFIG;
  return {
    ...base,
    ...(raw || {}),
    colors: {
      ...base.colors,
      ...(raw?.colors || {}),
    },
  };
};

export const loadCachedAdminTheme = () => {
  if (typeof window === 'undefined') return DEFAULT_ADMIN_THEME_CONFIG;
  try {
    const raw = JSON.parse(localStorage.getItem(ADMIN_THEME_STORAGE_KEY) || 'null');
    return raw ? mergeAdminThemeConfig(raw) : DEFAULT_ADMIN_THEME_CONFIG;
  } catch {
    return DEFAULT_ADMIN_THEME_CONFIG;
  }
};

export const saveCachedAdminTheme = (cfg) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ADMIN_THEME_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
};
