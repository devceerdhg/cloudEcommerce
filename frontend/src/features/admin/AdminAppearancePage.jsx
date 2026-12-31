import { useState } from 'react';
import {
  LayoutTemplate,
  FileText,
  Plus,
  Pencil,
  Trash2,
  Upload,
  X,
  Info,
  ExternalLink,
  Check,
  Grid,
  PanelsTopLeft,
  Images,
  Crop,
  SlidersHorizontal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { DEFAULT_CUSTOMER_REVIEW_IMAGES, useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';
import { ThemeManagerPanel } from './components/ThemeManagerPanel';
import { MediaPickerModal } from './components/MediaPickerModal';
import { ImageCropModal } from '../../components/common/ImageCropModal';

const EMPTY_SLIDE = {
  imageUrl: '',
  mobileImageUrl: '',
  eyebrow: '',
  title: '',
  subtitle: '',
  ctaText: 'Shop Now',
  linkUrl: '/shop',
  animation: 'fade',
  imageFit: 'cover',
  imagePosition: 'center',
  bgColor: '#0F172A',
  showTextOverlay: true,
  active: true,
};

const IMAGE_FIT_OPTIONS = [
  { value: 'cover', label: 'Cover (Fill Container)' },
  { value: 'contain', label: 'Contain / Fit (Show Full Image)' },
  { value: 'fill', label: 'Stretch to Fill' },
];

const IMAGE_POSITION_OPTIONS = [
  { value: 'center', label: 'Center' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
  { value: 'left top', label: 'Top Left' },
  { value: 'right top', label: 'Top Right' },
  { value: 'left bottom', label: 'Bottom Left' },
  { value: 'right bottom', label: 'Bottom Right' },
];

const ANIMATION_OPTIONS = [
  { value: 'fade', label: 'Smooth Fade' },
  { value: 'slide-left', label: 'Slide Horizontal' },
  { value: 'zoom-in', label: 'Soft Zoom In' },
  { value: 'slide-up', label: 'Rise Up' },
];

const CARD_DESIGNS = [
  {
    id: 'theme-default',
    name: 'Theme Default',
    desc: 'Use the active theme’s native product card design.',
  },
  {
    id: 'default',
    name: 'Classic Minimal',
    desc: 'Square image, title, category, price & circular quick-add icon.',
  },
  {
    id: 'action-buttons',
    name: 'Add To Cart + Quick Order',
    desc: 'Title, category, price with stacked Add To Cart & Quick Order buttons.',
  },
  {
    id: 'editorial-overlay',
    name: 'Boutique Editorial',
    desc: '4:5 portrait lookbook image with hover Quick Add & serif title.',
  },
  {
    id: 'compact-dual',
    name: 'Spec + Dual Pill CTA',
    desc: 'Rating stars, stock count, and side-by-side Bag & Buy Now pills.',
  },
];

const PRODUCT_PAGE_DESIGNS = [
  {
    id: 'theme-default',
    name: 'Theme Default',
    desc: 'Use the active theme’s native single product page design.',
  },
  {
    id: 'default',
    name: 'Editorial Classic',
    desc: 'Classic 2-column 4:5 gallery, price box, specifications card & full-width reviews.',
  },
  {
    id: 'trust-showcase',
    name: 'Trust & Showcase',
    desc: 'Zoomable gallery, 6 service guarantees, customer review stories, tabbed specs & related sidebar.',
  },
  {
    id: 'minimal-boutique',
    name: 'Minimal Boutique Split',
    desc: 'Sticky gallery with side thumbnails, accordion details (Specs & Delivery) & clean flow.',
  },
];

function ProductPageDesignMiniPreview({ id }) {
  return (
    <div className="mx-auto w-full max-w-[196px] overflow-hidden rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] p-2 text-left shadow-2xs">
      <div className="grid grid-cols-12 gap-1.5">
        {/* Left Gallery Mini */}
        <div className="col-span-5 space-y-1">
          <div className="relative aspect-[4/4.5] overflow-hidden rounded-lg border border-[#E6DCDF] bg-white">
            <img loading="lazy" decoding="async"
              src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=200&q=70"
              alt=""
              className="h-full w-full object-cover"
            />
            {id === 'trust-showcase' && (
              <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-[7px] text-[#1F171A] shadow">
                🔍
              </span>
            )}
          </div>
          <div className="flex gap-1">
            <span className="h-2.5 w-2.5 rounded border border-[#C25972] bg-white" />
            <span className="h-2.5 w-2.5 rounded border border-[#E6DCDF] bg-white" />
          </div>
        </div>

        {/* Right Details Mini */}
        <div className="col-span-7 space-y-1">
          <div className="h-1.5 w-10 rounded bg-[#C25972]/40" />
          <div className="h-2 w-full rounded bg-[#1F171A]" />
          {id === 'trust-showcase' && (
            <div className="grid grid-cols-2 gap-0.5 pt-0.5">
              <div className="h-1.5 rounded bg-[#F9EEF1]" />
              <div className="h-1.5 rounded bg-[#F9EEF1]" />
              <div className="h-1.5 rounded bg-[#F9EEF1]" />
              <div className="h-1.5 rounded bg-[#F9EEF1]" />
            </div>
          )}
          <div className="h-2 w-12 rounded bg-[#C25972]" />
          <div className="h-3.5 w-full rounded-full bg-[#1F171A]" />
          {id === 'minimal-boutique' && (
            <div className="space-y-0.5 pt-0.5">
              <div className="h-1.5 w-full rounded border border-[#E6DCDF] bg-white" />
              <div className="h-1.5 w-full rounded border border-[#E6DCDF] bg-white" />
            </div>
          )}
        </div>
      </div>

      {/* Bottom section preview */}
      {id === 'trust-showcase' ? (
        <div className="mt-1.5 space-y-1 border-t border-[#E6DCDF] pt-1.5">
          <div className="grid grid-cols-4 gap-1">
            <div className="h-3 rounded bg-[#F9EEF1]" />
            <div className="h-3 rounded bg-[#F9EEF1]" />
            <div className="h-3 rounded bg-[#F9EEF1]" />
            <div className="h-3 rounded bg-[#F9EEF1]" />
          </div>
          <div className="grid grid-cols-12 gap-1">
            <div className="col-span-7 h-4 rounded border border-[#E6DCDF] bg-white" />
            <div className="col-span-5 h-4 rounded border border-[#E6DCDF] bg-white" />
          </div>
        </div>
      ) : (
        <div className="mt-1.5 h-3.5 rounded border border-[#E6DCDF] bg-white" />
      )}
    </div>
  );
}

function CardDesignMiniPreview({ id }) {
  return (
    <div className="mx-auto w-full max-w-[168px] overflow-hidden rounded-xl border border-[#E6DCDF] bg-white p-2 text-left shadow-2xs">
      {/* Mini Image */}
      <div
        className={`relative overflow-hidden rounded-lg bg-[#F9EEF1] ${
          id === 'editorial-overlay' ? 'aspect-[4/4.3]' : 'aspect-[4/3]'
        }`}
      >
        <img loading="lazy" decoding="async"
          src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=70"
          alt=""
          className="h-full w-full object-cover"
        />
        <span className="absolute left-1.5 top-1.5 rounded-full bg-[#C25972] px-1.5 py-0.5 text-[8px] font-bold text-white">
          -15%
        </span>
        <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[8px] text-[#C25972]">
          ♥
        </span>
        {id === 'editorial-overlay' && (
          <div className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-white/95 py-1 text-center text-[8px] font-bold uppercase tracking-wider text-[#1F171A]">
            Quick Add
          </div>
        )}
      </div>

      {/* Mini Body */}
      {id === 'default' && (
        <div className="pt-2">
          <div className="truncate text-[10px] font-semibold text-[#1F171A]">Sony WH-1000XM5</div>
          <div className="text-[8px] text-[#6B5B61]">Electronics</div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#C25972]">৳32,990</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C25972] text-[9px] text-white">
              🛒
            </span>
          </div>
        </div>
      )}

      {id === 'action-buttons' && (
        <div className="pt-2">
          <div className="truncate text-[10px] font-semibold text-[#1F171A]">Sony WH-1000XM5</div>
          <div className="text-[8px] text-[#6B5B61]">Electronics</div>
          <div className="mt-0.5 text-[10px] font-bold text-[#C25972]">৳32,990</div>
          <div className="mt-1.5 space-y-1">
            <div className="rounded-md bg-[#C25972] py-1 text-center text-[8px] font-semibold text-white">
              Add To Cart
            </div>
            <div className="rounded-md border border-[#1F171A] py-1 text-center text-[8px] font-semibold text-[#1F171A]">
              Quick Order
            </div>
          </div>
        </div>
      )}

      {id === 'editorial-overlay' && (
        <div className="pt-2 text-center">
          <div className="text-[7px] font-bold uppercase tracking-widest text-[#C25972]">
            Electronics
          </div>
          <div className="truncate font-serif text-[10px] font-semibold text-[#1F171A]">
            Sony WH-1000XM5
          </div>
          <div className="mt-0.5 text-[10px] font-bold text-[#1F171A]">৳32,990</div>
        </div>
      )}

      {id === 'compact-dual' && (
        <div className="pt-2">
          <div className="flex items-center justify-between text-[8px] text-[#6B5B61]">
            <span>ELECTRONICS</span>
            <span className="font-semibold text-[#1F171A]">★ 4.8</span>
          </div>
          <div className="truncate text-[10px] font-semibold text-[#1F171A]">Sony WH-1000XM5</div>
          <div className="mt-0.5 flex items-baseline justify-between">
            <span className="text-[10px] font-bold text-[#C25972]">৳32,990</span>
            <span className="text-[8px] text-[#6B5B61]">12 left</span>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1">
            <div className="rounded-full bg-[#F9EEF1] py-1 text-center text-[8px] font-semibold text-[#A44259]">
              Bag
            </div>
            <div className="rounded-full bg-[#1F171A] py-1 text-center text-[8px] font-semibold text-white">
              Buy Now
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAppearancePage() {
  const { prompt } = useConfirm();
  const currentUser = useAuthStore((s) => s.user);
  const canCustomize = hasPermission(currentUser, 'themes.customize_builder');
  const canUploadMedia = hasPermission(currentUser, 'media.upload');
  const {
    storefrontCms,
    updateCms,
    addHeroSlide,
    updateHeroSlide,
    deleteHeroSlide,
    resetDemoSlides,
    addCustomerReviewImage,
    updateCustomerReviewImage,
    deleteCustomerReviewImage,
    resetCustomerReviewImages,
  } = useAdminMockStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState(null);
  const [slideForm, setSlideForm] = useState(EMPTY_SLIDE);
  const [uploading, setUploading] = useState(false);
  const [reviewForm, setReviewForm] = useState({ imageUrl: '', author: '', caption: '' });
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [uploadingReview, setUploadingReview] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState(null);
  const [cropState, setCropState] = useState(null);
  const [showSliderSettings, setShowSliderSettings] = useState(false);
  const [appearanceTab, setAppearanceTab] = useState('themes');
  const [newSliderName, setNewSliderName] = useState('');
  const [renamingSliderId, setRenamingSliderId] = useState(null);
  const [renamingSliderName, setRenamingSliderName] = useState('');

  // Multi-slider list (auto-seeds from legacy heroSlides so zero data loss)
  const heroSliders =
    Array.isArray(storefrontCms.heroSliders) && storefrontCms.heroSliders.length > 0
      ? storefrontCms.heroSliders
      : [
          {
            id: 'main-hero',
            name: 'Homepage Hero Slider',
            slides: storefrontCms.heroSlides || [],
          },
        ];

  const [selectedSliderId, setSelectedSliderId] = useState(heroSliders[0]?.id || 'main-hero');
  const activeSlider =
    heroSliders.find((s) => s.id === selectedSliderId) || heroSliders[0];
  const slides = activeSlider?.slides || [];

  const reviewImages = storefrontCms.customerReviewImages ?? DEFAULT_CUSTOMER_REVIEW_IMAGES;
  const reviewCarouselEnabled = storefrontCms.customerReviewCarouselEnabled !== false;
  const hideOutOfStock = Boolean(storefrontCms.hideOutOfStock);
  const activeCardStyle = storefrontCms.productCardStyle || 'theme-default';
  const activeProductPageStyle = storefrontCms.productPageStyle || 'theme-default';

  const saveSliders = (nextSliders) => {
    const firstSlides = nextSliders[0]?.slides || [];
    updateCms({ heroSliders: nextSliders, heroSlides: firstSlides });
  };

  const activeSliderSettings = {
    autoplay: true,
    intervalSec: 5,
    pauseOnHover: true,
    showArrows: true,
    showDots: true,
    desktopRatio: '16/5.5',
    mobileRatio: '4/3',
    borderRadius: 24,
    ...(activeSlider?.settings || {}),
  };

  const updateActiveSliderSettings = (patch) => {
    const nextSliders = heroSliders.map((sl) =>
      sl.id !== activeSlider.id
        ? sl
        : {
            ...sl,
            settings: { ...activeSliderSettings, ...patch },
          }
    );
    saveSliders(nextSliders);
  };

  const handleCreateSlider = (e) => {
    e.preventDefault();
    const name = newSliderName.trim();
    if (!name) return;
    const id = `slider-${Date.now()}`;
    const next = [...heroSliders, { id, name, slides: [] }];
    saveSliders(next);
    setSelectedSliderId(id);
    setNewSliderName('');
    toast.success(`Slider "${name}" created`);
  };

  const handleRenameSlider = (id) => {
    const name = renamingSliderName.trim();
    if (!name) return;
    const next = heroSliders.map((s) => (s.id === id ? { ...s, name } : s));
    saveSliders(next);
    setRenamingSliderId(null);
    setRenamingSliderName('');
    toast.success('Slider renamed');
  };

  const handleDeleteSlider = (slider) => {
    if (heroSliders.length <= 1) {
      toast.error('At least one slider is required');
      return;
    }
    const next = heroSliders.filter((s) => s.id !== slider.id);
    saveSliders(next);
    if (selectedSliderId === slider.id) {
      setSelectedSliderId(next[0]?.id || '');
    }
    toast.success(`Slider "${slider.name}" deleted`);
  };

  const openAddSlide = () => {
    setEditingSlideId(null);
    setSlideForm(EMPTY_SLIDE);
    setModalOpen(true);
  };

  const openEditSlide = (slide) => {
    setEditingSlideId(slide.id);
    setSlideForm({
      imageUrl: slide.imageUrl || '',
      mobileImageUrl: slide.mobileImageUrl || '',
      eyebrow: slide.eyebrow || '',
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      ctaText: slide.ctaText || '',
      linkUrl: slide.linkUrl || '',
      animation: slide.animation || 'fade',
      imageFit: slide.imageFit || 'cover',
      imagePosition: slide.imagePosition || 'center',
      bgColor: slide.bgColor || '#0F172A',
      showTextOverlay: slide.showTextOverlay !== false,
      active: slide.active !== false,
    });
    setModalOpen(true);
  };

  const handleImageUpload = (e, targetField = 'imageUrl') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isMobile = targetField === 'mobileImageUrl';
    setCropState({
      file,
      imageSrc: '',
      targetField,
      targetWidth: isMobile ? 800 : 1440,
      targetHeight: isMobile ? 600 : 520,
      title: isMobile ? 'Crop Mobile Banner (800×600)' : 'Crop Desktop Banner (1440×520)',
    });
  };

  const handleOpenRecrop = (targetField = 'imageUrl') => {
    const url = slideForm[targetField];
    if (!url) return;
    const isMobile = targetField === 'mobileImageUrl';
    setCropState({
      file: null,
      imageSrc: url,
      targetField,
      targetWidth: isMobile ? 800 : 1440,
      targetHeight: isMobile ? 600 : 520,
      title: isMobile ? 'Re-crop Mobile Banner (800×600)' : 'Re-crop Desktop Banner (1440×520)',
    });
  };

  const handleCropConfirm = async (processedFile, meta) => {
    const targetField = cropState?.targetField || 'imageUrl';
    setCropState(null);
    if (!processedFile) return;
    setUploading(true);
    try {
      const uploaded = await adminApi.uploadImages([processedFile], {
        preset: 'original',
        quality: 88,
      });
      if (uploaded?.[0]?.url) {
        setSlideForm((prev) => ({ ...prev, [targetField]: uploaded[0].url }));
        const suffix =
          meta?.mode === 'cropped'
            ? ` (${meta.width}×${meta.height})`
            : meta?.mode === 'skipped-resized'
            ? ` (Resized max 1500px → ${meta.width}×${meta.height})`
            : '';
        toast.success(
          `${targetField === 'mobileImageUrl' ? 'Mobile' : 'Desktop'} banner uploaded${suffix}`
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveSlide = (e) => {
    e.preventDefault();
    if (!slideForm.imageUrl.trim()) {
      toast.error('Please upload or provide a banner image URL');
      return;
    }

    const nextSliders = heroSliders.map((slider) => {
      if (slider.id !== activeSlider.id) return slider;
      const curSlides = Array.isArray(slider.slides) ? slider.slides : [];
      if (editingSlideId) {
        return {
          ...slider,
          slides: curSlides.map((s) => (s.id === editingSlideId ? { ...s, ...slideForm } : s)),
        };
      }
      return {
        ...slider,
        slides: [...curSlides, { id: `slide-${Date.now()}`, ...slideForm }],
      };
    });
    saveSliders(nextSliders);
    toast.success(editingSlideId ? 'Slide updated' : 'Slide added');
    setModalOpen(false);
  };

  const handleToggleSlideActive = (slide) => {
    const nextSliders = heroSliders.map((slider) =>
      slider.id !== activeSlider.id
        ? slider
        : {
            ...slider,
            slides: (slider.slides || []).map((s) =>
              s.id === slide.id ? { ...s, active: s.active === false } : s
            ),
          }
    );
    saveSliders(nextSliders);
  };

  const handleDeleteSlide = (slideId) => {
    const nextSliders = heroSliders.map((slider) =>
      slider.id !== activeSlider.id
        ? slider
        : {
            ...slider,
            slides: (slider.slides || []).filter((s) => s.id !== slideId),
          }
    );
    saveSliders(nextSliders);
    toast.success('Slide deleted');
  };

  const addBulkReviewImages = (urls, { author = '', caption = '' } = {}) => {
    const cleanUrls = (urls || []).map((u) => String(u || '').trim()).filter(Boolean);
    if (cleanUrls.length === 0) return;
    const ts = Date.now();
    const newItems = cleanUrls.map((url, idx) => ({
      id: `crev-${ts}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      imageUrl: url,
      author: author.trim(),
      caption: caption.trim(),
      active: true,
    }));
    updateCms({
      customerReviewImages: [...reviewImages, ...newItems],
    });
    toast.success(
      newItems.length > 1
        ? `${newItems.length} review images added`
        : 'Customer review image added'
    );
    setReviewForm({ imageUrl: '', author: '', caption: '' });
  };

  const handleReviewImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadingReview(true);
    try {
      const filesToUpload = editingReviewId ? [files[0]] : files;
      const uploaded = await adminApi.uploadImages(filesToUpload);
      const urls = (Array.isArray(uploaded) ? uploaded : uploaded?.files || [])
        .map((f) => f?.url)
        .filter(Boolean);
      if (urls.length === 0) return;
      if (editingReviewId) {
        setReviewForm((prev) => ({ ...prev, imageUrl: urls[0] }));
        toast.success('Review image uploaded');
      } else if (urls.length > 1) {
        addBulkReviewImages(urls, {
          author: reviewForm.author,
          caption: reviewForm.caption,
        });
      } else {
        setReviewForm((prev) => ({ ...prev, imageUrl: urls[0] }));
        toast.success('Review image uploaded');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingReview(false);
    }
  };

  const handleAddReviewImage = (e) => {
    e.preventDefault();
    if (!reviewForm.imageUrl.trim()) {
      toast.error('Please upload or paste a review image URL');
      return;
    }
    const payload = {
      imageUrl: reviewForm.imageUrl.trim(),
      author: reviewForm.author.trim(),
      caption: reviewForm.caption.trim(),
    };
    if (editingReviewId) {
      updateCustomerReviewImage(editingReviewId, payload);
      toast.success('Customer review image updated');
      setEditingReviewId(null);
    } else {
      addCustomerReviewImage(payload);
      toast.success('Customer review image added');
    }
    setReviewForm({ imageUrl: '', author: '', caption: '' });
  };

  const openEditReviewImage = (item) => {
    setEditingReviewId(item.id);
    setReviewForm({
      imageUrl: item.imageUrl || '',
      author: item.author || '',
      caption: item.caption || '',
    });
  };

  const cancelEditReviewImage = () => {
    setEditingReviewId(null);
    setReviewForm({ imageUrl: '', author: '', caption: '' });
  };

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Appearance, Website Themes &amp; CMS
        </h1>
        <p className="text-xs text-slate-500">
          Switch between Default Boutique &amp; Marketplace Pro themes, customize colors, headers, banners, hero sliders, and CMS pages
        </p>
      </div>

      {/* Top Tab Switcher */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5">
        <button
          type="button"
          onClick={() => setAppearanceTab('themes')}
          className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none ${
            appearanceTab === 'themes'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          Store Themes &amp; Marketplace
        </button>
        <button
          type="button"
          onClick={() => setAppearanceTab('cms')}
          className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none ${
            appearanceTab === 'cms'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          Sliders And Layouts
        </button>
      </div>

      {appearanceTab === 'themes' && <ThemeManagerPanel />}

      {appearanceTab === 'cms' && (
        <div className="space-y-6">
      {/* Multi-Slider Manager */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <LayoutTemplate className="h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Sliders Library</h2>
              <p className="text-xs text-slate-500">
                Create multiple reusable sliders and assign them in Theme Settings or Page Builder
              </p>
            </div>
          </div>

          {canCustomize && (
            <form onSubmit={handleCreateSlider} className="flex w-full items-center gap-2 sm:w-auto">
              <input
                value={newSliderName}
                onChange={(e) => setNewSliderName(e.target.value)}
                placeholder="New slider name..."
                className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500 focus:bg-white sm:w-48 sm:flex-none"
              />
              <button
                type="submit"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                <Plus className="h-3.5 w-3.5" /> Create Slider
              </button>
            </form>
          )}
        </div>

        {/* Sliders List Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {heroSliders.map((sl) => {
            const isActive = sl.id === activeSlider?.id;
            const isRenaming = renamingSliderId === sl.id;
            return (
              <div
                key={sl.id}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition ${
                  isActive
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                }`}
              >
                {isRenaming ? (
                  <div className="flex items-center gap-1">
                    <input
                      value={renamingSliderName}
                      onChange={(e) => setRenamingSliderName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameSlider(sl.id);
                        if (e.key === 'Escape') setRenamingSliderId(null);
                      }}
                      className="min-w-0 w-28 rounded border border-indigo-300 bg-white px-2 py-0.5 text-xs outline-none sm:w-36"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleRenameSlider(sl.id)}
                      className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedSliderId(sl.id)}
                    className="inline-flex items-center gap-1.5 font-bold"
                  >
                    <span>{sl.name}</span>
                    <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {sl.slides?.length || 0}
                    </span>
                  </button>
                )}

                {!isRenaming && canCustomize && (
                  <div className="ml-1 flex items-center gap-0.5 border-l border-slate-200 pl-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingSliderId(sl.id);
                        setRenamingSliderName(sl.name);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                      title="Rename slider"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    {heroSliders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSlider(sl)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete slider"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Active Slider Header */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <h3 className="text-xs font-bold text-slate-900">
              Slides in &ldquo;{activeSlider?.name}&rdquo;
            </h3>
            <p className="text-[11px] text-slate-500">
              Desktop: 1440×520 px · Mobile: 800×600 px · ID:{' '}
              <code className="rounded bg-slate-100 px-1 font-mono">{activeSlider?.id}</code>
            </p>
          </div>
          {canCustomize && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSliderSettings((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  showSliderSettings
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Slider Settings
              </button>
              <button
                type="button"
                onClick={openAddSlide}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add Slide
              </button>
            </div>
          )}
        </div>

        {/* Per-Slider Settings Panel */}
        {showSliderSettings && (
          <div className="mt-4 grid gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
            {/* Playback */}
            <div className="space-y-2.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Playback
              </p>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700">
                <span>Auto Slide</span>
                <input
                  type="checkbox"
                  checked={activeSliderSettings.autoplay !== false}
                  onChange={(e) => updateActiveSliderSettings({ autoplay: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700">
                <span>Pause on Hover</span>
                <input
                  type="checkbox"
                  checked={activeSliderSettings.pauseOnHover !== false}
                  onChange={(e) => updateActiveSliderSettings({ pauseOnHover: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                  <span>Slide Interval</span>
                  <span className="font-mono">{Number(activeSliderSettings.intervalSec) || 5}s</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={12}
                  step={0.5}
                  value={Number(activeSliderSettings.intervalSec) || 5}
                  onChange={(e) => updateActiveSliderSettings({ intervalSec: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            {/* Navigation */}
            <div className="space-y-2.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Navigation
              </p>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700">
                <span>Prev / Next Arrows</span>
                <input
                  type="checkbox"
                  checked={activeSliderSettings.showArrows !== false}
                  onChange={(e) => updateActiveSliderSettings({ showArrows: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700">
                <span>Indicator Dots</span>
                <input
                  type="checkbox"
                  checked={activeSliderSettings.showDots !== false}
                  onChange={(e) => updateActiveSliderSettings({ showDots: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>

            {/* Aspect Ratios */}
            <div className="space-y-2.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Container Ratio
              </p>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Desktop Ratio
                </label>
                <CustomSelect
                  value={activeSliderSettings.desktopRatio || '16/5.5'}
                  onChange={(desktopRatio) => updateActiveSliderSettings({ desktopRatio })}
                  options={[
                    { value: '16/5.5', label: 'Wide Banner (16:5.5)' },
                    { value: '16/6', label: 'Standard Wide (16:6)' },
                    { value: '16/7', label: 'Medium (16:7)' },
                    { value: '21/9', label: 'Cinematic (21:9)' },
                    { value: '16/9', label: 'Classic (16:9)' },
                    { value: 'auto', label: 'Auto (Fit Image)' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Mobile Ratio
                </label>
                <CustomSelect
                  value={activeSliderSettings.mobileRatio || '4/3'}
                  onChange={(mobileRatio) => updateActiveSliderSettings({ mobileRatio })}
                  options={[
                    { value: '4/3', label: 'Landscape (4:3)' },
                    { value: '1/1', label: 'Square (1:1)' },
                    { value: '16/9', label: 'Wide (16:9)' },
                    { value: '3/4', label: 'Portrait (3:4)' },
                    { value: 'auto', label: 'Auto (Fit Image)' },
                  ]}
                />
              </div>
            </div>

            {/* Border Radius */}
            <div className="space-y-2.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Appearance
              </p>
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                  <span>Corner Radius</span>
                  <span className="font-mono">{Number(activeSliderSettings.borderRadius ?? 24)}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={36}
                  step={2}
                  value={Number(activeSliderSettings.borderRadius ?? 24)}
                  onChange={(e) => updateActiveSliderSettings({ borderRadius: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
              <p className="text-[10.5px] leading-relaxed text-slate-500">
                Changes save automatically and apply only to <strong>{activeSlider?.name}</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Slides List */}
        {slides.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center text-xs text-slate-500">
            No slides in &ldquo;{activeSlider?.name}&rdquo; yet. Click <strong>Add Slide</strong> to create one.
          </div>
        ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
            >
              <div
                className="relative h-36"
                style={{ backgroundColor: slide.bgColor || '#0F172A' }}
              >
                <img loading="lazy" decoding="async"
                  src={slide.imageUrl}
                  alt={slide.title || `Slide ${idx + 1}`}
                  style={{
                    objectFit: slide.imageFit || 'cover',
                    objectPosition: slide.imagePosition || 'center',
                  }}
                  className="h-full w-full"
                />
                {slide.showTextOverlay && (
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent p-3 text-white">
                    {slide.eyebrow && (
                      <span className="text-[10px] uppercase tracking-wider text-white/80">
                        {slide.eyebrow}
                      </span>
                    )}
                    <p className="truncate text-sm font-bold">{slide.title || 'Untitled Slide'}</p>
                  </div>
                )}
                <span className="absolute left-2.5 top-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-white">
                  #{idx + 1} · {slide.showTextOverlay ? 'Image + Text' : 'Image Only'} · {slide.animation || 'fade'}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={!canCustomize}
                    onClick={() => canCustomize && handleToggleSlideActive(slide)}
                    className="disabled:cursor-default"
                  >
                    <StatusBadge status={slide.active !== false ? 'ACTIVE' : 'INACTIVE'} />
                  </button>

                  {slide.linkUrl && (
                    <span className="inline-flex items-center gap-1 truncate font-mono text-[11px] text-slate-500">
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      {slide.linkUrl}
                    </span>
                  )}
                </div>

                {canCustomize && (
                  <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditSlide(slide)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSlide(slide.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Product Card Design Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <Grid className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Product Archive Card Design</h2>
            <p className="text-xs text-slate-500">
              Choose how products appear across the Shop archive, Category pages, and Homepage
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CARD_DESIGNS.map((design) => {
            const isSelected = activeCardStyle === design.id;
            return (
              <button
                key={design.id}
                type="button"
                disabled={!canCustomize}
                onClick={() => {
                  if (!canCustomize) return;
                  updateCms({ productCardStyle: design.id });
                  toast.success(`Product card style switched to "${design.name}"`);
                }}
                className={`flex flex-col rounded-2xl border p-4 text-left transition disabled:cursor-default ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{design.name}</span>
                  {isSelected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{design.desc}</p>
                <div className="mt-auto pt-3">
                  <CardDesignMiniPreview id={design.id} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Single Product Page Layout Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <PanelsTopLeft className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Single Product Page Layout</h2>
            <p className="text-xs text-slate-500">
              Choose the layout template for individual product detail pages (Editorial Classic is default)
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRODUCT_PAGE_DESIGNS.map((design) => {
            const isSelected = activeProductPageStyle === design.id;
            return (
              <button
                key={design.id}
                type="button"
                disabled={!canCustomize}
                onClick={() => {
                  if (!canCustomize) return;
                  updateCms({ productPageStyle: design.id });
                  toast.success(`Single product layout switched to "${design.name}"`);
                }}
                className={`flex flex-col rounded-2xl border p-4 text-left transition disabled:cursor-default ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{design.name}</span>
                  {isSelected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{design.desc}</p>
                <div className="mt-auto pt-3">
                  <ProductPageDesignMiniPreview id={design.id} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Out-of-Stock Product Visibility */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Hide Out-of-Stock Products
              </h2>
              <StatusBadge status={hideOutOfStock ? 'ACTIVE' : 'INACTIVE'} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Globally hide sold-out products (stock &le; 0) across Homepage, Shop/Archive, Category &amp; Search pages.
              You can override this per section inside Theme Customizer.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={hideOutOfStock}
            disabled={!canCustomize}
            onClick={() => {
              if (!canCustomize) return;
              const next = !hideOutOfStock;
              updateCms({ hideOutOfStock: next });
              toast.success(
                next
                  ? 'Out-of-stock products will be hidden globally'
                  : 'Out-of-stock products are now visible globally'
              );
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              hideOutOfStock ? 'bg-indigo-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                hideOutOfStock ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Customer Review Showcase Carousel Manager */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Images className="h-5 w-5 text-indigo-600" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Customer Review Showcase Carousel
                </h2>
                <StatusBadge status={reviewCarouselEnabled ? 'ACTIVE' : 'INACTIVE'} />
              </div>
              <p className="text-xs text-slate-500">
                Manage review screenshots &amp; customer photos shown in the &ldquo;Trust &amp; Showcase&rdquo; product layout
              </p>
            </div>
          </div>

          {canCustomize && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={reviewCarouselEnabled}
                onClick={() => {
                  const next = !reviewCarouselEnabled;
                  updateCms({ customerReviewCarouselEnabled: next });
                  toast.success(
                    next
                      ? 'Customer Review Showcase Carousel activated'
                      : 'Customer Review Showcase Carousel deactivated'
                  );
                }}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  reviewCarouselEnabled
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span
                  className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors ${
                    reviewCarouselEnabled ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      reviewCarouselEnabled ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                {reviewCarouselEnabled ? 'Active' : 'Inactive'}
              </button>

              <button
                type="button"
                onClick={() => {
                  resetCustomerReviewImages();
                  toast.success('Demo review images restored');
                }}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Restore Demo
              </button>
            </div>
          )}
        </div>

        <div className={reviewCarouselEnabled ? '' : 'opacity-60 transition-opacity'}>

        {/* Add New Review Image Form */}
        {canCustomize && (
        <form
          onSubmit={handleAddReviewImage}
          className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <label className="mb-1 block text-[11px] font-semibold text-slate-700">
              Review Image URL, Upload (Multiple) or Gallery
            </label>
            <div className="flex flex-wrap gap-2 sm:flex-nowrap">
              <input
                value={reviewForm.imageUrl}
                onChange={(e) => setReviewForm((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="https://... or upload"
                className="h-9 min-w-0 w-full basis-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500 sm:w-auto sm:basis-auto sm:flex-1"
              />
              <button
                type="button"
                onClick={() =>
                  setMediaPickerTarget(editingReviewId ? 'review-single' : 'review-multiple')
                }
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                title="Select from Media Gallery"
              >
                <Images className="h-3.5 w-3.5" />
                Gallery
              </button>
              {canUploadMedia && (
                <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingReview ? '...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple={!editingReviewId}
                    onChange={handleReviewImageUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-slate-700">
              Customer Name (Optional)
            </label>
            <input
              value={reviewForm.author}
              onChange={(e) => setReviewForm((p) => ({ ...p, author: e.target.value }))}
              placeholder="e.g. Nusrat Jahan"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-semibold text-slate-700">
              Caption (Optional)
            </label>
            <input
              value={reviewForm.caption}
              onChange={(e) => setReviewForm((p) => ({ ...p, caption: e.target.value }))}
              placeholder="Short note"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            <button
              type="submit"
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-indigo-600"
            >
              {editingReviewId ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Save
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" /> Add Image
                </>
              )}
            </button>
            {editingReviewId && (
              <button
                type="button"
                onClick={cancelEditReviewImage}
                title="Cancel edit"
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </form>
        )}

        {/* Review Images Grid */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {reviewImages.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col overflow-hidden rounded-xl border bg-slate-50 ${
                editingReviewId === item.id
                  ? 'border-indigo-500 ring-1 ring-indigo-500'
                  : 'border-slate-200'
              }`}
            >
              <div className="aspect-[4/5] bg-slate-200">
                <img loading="lazy" decoding="async"
                  src={item.imageUrl}
                  alt={item.author || 'Customer review'}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-2 p-3 text-xs">
                <div>
                  {item.author ? (
                    <p className="truncate font-semibold text-slate-900">{item.author}</p>
                  ) : (
                    <p className="truncate text-[11px] italic text-slate-400">No name</p>
                  )}
                  {item.caption && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">{item.caption}</p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1 border-t border-slate-200 pt-2">
                  <button
                    type="button"
                    disabled={!canCustomize}
                    onClick={() =>
                      canCustomize &&
                      updateCustomerReviewImage(item.id, { active: item.active === false })
                    }
                    className="disabled:cursor-default"
                  >
                    <StatusBadge status={item.active !== false ? 'ACTIVE' : 'INACTIVE'} />
                  </button>
                  {canCustomize && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditReviewImage(item)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200/70"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingReviewId === item.id) cancelEditReviewImage();
                          deleteCustomerReviewImage(item.id);
                          toast.success('Review image removed');
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        </div>
      </div>

        </div>
      )}

      {/* Add / Edit Slide Modal */}
      {modalOpen && canCustomize && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2.5 sm:p-4">
          <div className="animate-modal-pop max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:max-h-[90dvh] sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editingSlideId ? 'Edit Hero Slide' : 'Add Hero Slide'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSlide} className="mt-4 space-y-4 text-xs">
              {/* Upload / Desktop & Mobile Image URLs */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">Desktop Banner Image (Required)</p>
                    <p className="text-[11px] text-slate-500">
                      Recommended: <strong>1440 × 520 px</strong> (16:5.5 wide, auto{' '}
                      <code>object-cover</code>)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMediaPickerTarget('slide-desktop')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      <Images className="h-3.5 w-3.5" />
                      Gallery
                    </button>
                    {canUploadMedia && (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-indigo-600">
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? 'Uploading...' : 'Upload Desktop'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, 'imageUrl')}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={slideForm.imageUrl}
                  onChange={(e) => setSlideForm({ ...slideForm, imageUrl: e.target.value })}
                  placeholder="Desktop image URL..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                />

                {slideForm.imageUrl && (
                  <div
                    className="relative h-32 overflow-hidden rounded-xl border border-slate-200"
                    style={{ backgroundColor: slideForm.bgColor || '#0F172A' }}
                  >
                    <img
                      loading="lazy"
                      decoding="async"
                      src={slideForm.imageUrl}
                      alt="Desktop preview"
                      style={{
                        objectFit: slideForm.imageFit || 'cover',
                        objectPosition: slideForm.imagePosition || 'center',
                      }}
                      className="h-full w-full"
                    />
                    <button
                      type="button"
                      onClick={() => handleOpenRecrop('imageUrl')}
                      className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/85 px-2.5 py-1 text-[10.5px] font-semibold text-white hover:bg-indigo-600"
                    >
                      <Crop className="h-3 w-3" /> Crop / Resize
                    </button>
                  </div>
                )}

                {/* Image Fit / Position / Background */}
                <div className="grid gap-2.5 border-t border-slate-200 pt-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Image Fit Mode
                    </label>
                    <CustomSelect
                      value={slideForm.imageFit || 'cover'}
                      onChange={(imageFit) => setSlideForm({ ...slideForm, imageFit })}
                      options={IMAGE_FIT_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Focal Position
                    </label>
                    <CustomSelect
                      value={slideForm.imagePosition || 'center'}
                      onChange={(imagePosition) => setSlideForm({ ...slideForm, imagePosition })}
                      options={IMAGE_POSITION_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Background Color
                    </label>
                    <div className="flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5">
                      <input
                        type="color"
                        value={slideForm.bgColor || '#0F172A'}
                        onChange={(e) => setSlideForm({ ...slideForm, bgColor: e.target.value })}
                        className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[10.5px] uppercase text-slate-600">
                        {slideForm.bgColor || '#0F172A'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">Mobile Banner Image (Optional)</p>
                      <p className="text-[11px] text-slate-500">
                        Recommended: <strong>800 × 600 px</strong> (4:3 ratio for phones)
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMediaPickerTarget('slide-mobile')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        <Images className="h-3.5 w-3.5" />
                        Gallery
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100">
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? 'Uploading...' : 'Upload Mobile'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageUpload(e, 'mobileImageUrl')}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={slideForm.mobileImageUrl}
                    onChange={(e) =>
                      setSlideForm({ ...slideForm, mobileImageUrl: e.target.value })
                    }
                    placeholder="Optional mobile image URL (defaults to desktop image)..."
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                  />
                  {slideForm.mobileImageUrl && (
                    <div
                      className="relative mt-2 h-28 overflow-hidden rounded-xl border border-slate-200"
                      style={{ backgroundColor: slideForm.bgColor || '#0F172A' }}
                    >
                      <img
                        loading="lazy"
                        decoding="async"
                        src={slideForm.mobileImageUrl}
                        alt="Mobile preview"
                        style={{
                          objectFit: slideForm.imageFit || 'cover',
                          objectPosition: slideForm.imagePosition || 'center',
                        }}
                        className="h-full w-full"
                      />
                      <button
                        type="button"
                        onClick={() => handleOpenRecrop('mobileImageUrl')}
                        className="absolute bottom-2 right-2 inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900/85 px-2.5 py-1 text-[10.5px] font-semibold text-white hover:bg-indigo-600"
                      >
                        <Crop className="h-3 w-3" /> Crop / Resize
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Link URL & Animation */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Slide Click Link (Optional)
                  </label>
                  <input
                    type="text"
                    value={slideForm.linkUrl}
                    onChange={(e) => setSlideForm({ ...slideForm, linkUrl: e.target.value })}
                    placeholder="/shop or /category/electronics"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Slide Transition Animation
                  </label>
                  <CustomSelect
                    value={slideForm.animation}
                    onChange={(animation) => setSlideForm({ ...slideForm, animation })}
                    options={ANIMATION_OPTIONS}
                  />
                </div>
              </div>

              {/* Mode Toggle */}
              <div className="flex flex-wrap gap-5 pt-1">
                <label className="flex items-center gap-2 font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={slideForm.showTextOverlay}
                    onChange={(e) =>
                      setSlideForm({ ...slideForm, showTextOverlay: e.target.checked })
                    }
                    className="rounded border-slate-300"
                  />
                  Show Text Overlay on Banner (Uncheck for Image-Only Slide)
                </label>

                <label className="flex items-center gap-2 font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={slideForm.active}
                    onChange={(e) => setSlideForm({ ...slideForm, active: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  Active
                </label>
              </div>

              {slideForm.showTextOverlay && (
                <div className="grid gap-3 rounded-xl border border-slate-200 p-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Eyebrow Text</label>
                    <input
                      value={slideForm.eyebrow}
                      onChange={(e) => setSlideForm({ ...slideForm, eyebrow: e.target.value })}
                      placeholder="Today Best Deal"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Button Label</label>
                    <input
                      value={slideForm.ctaText}
                      onChange={(e) => setSlideForm({ ...slideForm, ctaText: e.target.value })}
                      placeholder="Shop Now"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">Main Headline</label>
                    <input
                      value={slideForm.title}
                      onChange={(e) => setSlideForm({ ...slideForm, title: e.target.value })}
                      placeholder="NEW ARRIVALS WINTER SALE"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">Subtitle</label>
                    <textarea
                      rows={2}
                      value={slideForm.subtitle}
                      onChange={(e) => setSlideForm({ ...slideForm, subtitle: e.target.value })}
                      placeholder="Short promotional description..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600"
                >
                  {editingSlideId ? 'Update Slide' : 'Add Slide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaPickerTarget)}
        onClose={() => setMediaPickerTarget(null)}
        multiple={mediaPickerTarget === 'review-multiple'}
        title={
          mediaPickerTarget === 'review-multiple'
            ? 'Select Review Images from Gallery'
            : mediaPickerTarget === 'slide-desktop'
            ? 'Select Desktop Banner Image'
            : mediaPickerTarget === 'slide-mobile'
            ? 'Select Mobile Banner Image'
            : 'Select Review Image'
        }
        onSelect={(url) => {
          if (mediaPickerTarget === 'slide-desktop') {
            setSlideForm((prev) => ({ ...prev, imageUrl: url }));
            setMediaPickerTarget(null);
            setCropState({
              file: null,
              imageSrc: url,
              targetField: 'imageUrl',
              targetWidth: 1440,
              targetHeight: 520,
              title: 'Crop Desktop Banner (1440×520)',
            });
            return;
          } else if (mediaPickerTarget === 'slide-mobile') {
            setSlideForm((prev) => ({ ...prev, mobileImageUrl: url }));
            setMediaPickerTarget(null);
            setCropState({
              file: null,
              imageSrc: url,
              targetField: 'mobileImageUrl',
              targetWidth: 800,
              targetHeight: 600,
              title: 'Crop Mobile Banner (800×600)',
            });
            return;
          } else if (mediaPickerTarget === 'review-single') {
            setReviewForm((prev) => ({ ...prev, imageUrl: url }));
          } else if (mediaPickerTarget === 'review-multiple') {
            addBulkReviewImages(Array.isArray(url) ? url : [url], {
              author: reviewForm.author,
              caption: reviewForm.caption,
            });
          }
          setMediaPickerTarget(null);
        }}
        onSelectMultiple={(urls) => {
          if (mediaPickerTarget === 'review-multiple') {
            addBulkReviewImages(urls, {
              author: reviewForm.author,
              caption: reviewForm.caption,
            });
          }
          setMediaPickerTarget(null);
        }}
      />
      <ImageCropModal
        open={Boolean(cropState)}
        file={cropState?.file}
        imageSrc={cropState?.imageSrc}
        targetWidth={cropState?.targetWidth || 1440}
        targetHeight={cropState?.targetHeight || 520}
        maxSkipSize={1500}
        title={cropState?.title || 'Crop & Resize Image'}
        onClose={() => setCropState(null)}
        onConfirm={handleCropConfirm}
      />
    </div>
  );
}
