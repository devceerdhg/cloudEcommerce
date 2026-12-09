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
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';

const EMPTY_SLIDE = {
  imageUrl: '',
  mobileImageUrl: '',
  eyebrow: '',
  title: '',
  subtitle: '',
  ctaText: 'Shop Now',
  linkUrl: '/shop',
  animation: 'fade',
  showTextOverlay: true,
  active: true,
};

const ANIMATION_OPTIONS = [
  { value: 'fade', label: 'Smooth Fade' },
  { value: 'slide-left', label: 'Slide Horizontal' },
  { value: 'zoom-in', label: 'Soft Zoom In' },
  { value: 'slide-up', label: 'Rise Up' },
];

const CARD_DESIGNS = [
  {
    id: 'default',
    name: 'Classic Minimal (Default)',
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

function CardDesignMiniPreview({ id }) {
  return (
    <div className="mx-auto w-full max-w-[168px] overflow-hidden rounded-xl border border-[#E6DCDF] bg-white p-2 text-left shadow-2xs">
      {/* Mini Image */}
      <div
        className={`relative overflow-hidden rounded-lg bg-[#F9EEF1] ${
          id === 'editorial-overlay' ? 'aspect-[4/4.3]' : 'aspect-[4/3]'
        }`}
      >
        <img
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
  const {
    storefrontCms,
    updateCms,
    addHeroSlide,
    updateHeroSlide,
    deleteHeroSlide,
    resetDemoSlides,
    addCmsPage,
    toggleCmsPageStatus,
  } = useAdminMockStore();

  const [announcementText, setAnnouncementText] = useState(storefrontCms.announcementText);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState(null);
  const [slideForm, setSlideForm] = useState(EMPTY_SLIDE);
  const [uploading, setUploading] = useState(false);

  const slides = storefrontCms.heroSlides || [];
  const activeCardStyle = storefrontCms.productCardStyle || 'default';

  const handleSaveAnnouncement = (e) => {
    e.preventDefault();
    updateCms({ announcementText });
    toast.success('Announcement bar updated');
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
      showTextOverlay: slide.showTextOverlay !== false,
      active: slide.active !== false,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e, targetField = 'imageUrl') => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = await adminApi.uploadImages([files[0]]);
      if (uploaded?.[0]?.url) {
        setSlideForm((prev) => ({ ...prev, [targetField]: uploaded[0].url }));
        toast.success(
          targetField === 'mobileImageUrl' ? 'Mobile banner uploaded' : 'Desktop banner uploaded'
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

    if (editingSlideId) {
      updateHeroSlide(editingSlideId, slideForm);
      toast.success('Hero slide updated');
    } else {
      addHeroSlide(slideForm);
      toast.success('Hero slide added');
    }
    setModalOpen(false);
  };

  const handleAddPage = () => {
    const title = window.prompt('New Page Title (e.g. Size Guide):');
    if (!title || !title.trim()) return;
    const slug = `/${title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    addCmsPage({ title: title.trim(), slug, status: 'DRAFT' });
    toast.success(`Page "${title.trim()}" created as Draft`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Appearance &amp; Hero Slider
        </h1>
        <p className="text-xs text-slate-500">
          Customize homepage hero slider banners, announcement strip, and storefront pages
        </p>
      </div>

      {/* Hero Slider Manager */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <LayoutTemplate className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Homepage Hero Slider</h2>
              <p className="text-xs text-slate-500">
                Supports image + text overlay or image-only banners with clickable links
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetDemoSlides();
                toast.success('Demo slides restored');
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Restore Demo Slides
            </button>
            <button
              type="button"
              onClick={openAddSlide}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" /> Add Slide
            </button>
          </div>
        </div>

        {/* Image Dimensions Guideline */}
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <div>
            <p className="font-semibold">Banner Image Dimensions &amp; Fit Guidelines</p>
            <p className="mt-0.5 text-indigo-900/80">
              <strong>Desktop:</strong> <strong>1440 × 520 px</strong> (16:5.5 wide banner, min 1200 px wide) · <strong>Mobile:</strong> <strong>800 × 600 px</strong> (4:3 ratio, optional separate upload). Max 5MB (JPG, PNG, WEBP) with auto <code className="rounded bg-white/80 px-1 py-0.5 font-mono">object-cover</code>.
            </p>
          </div>
        </div>

        {/* Slides List */}
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
            >
              <div className="relative h-36 bg-slate-900">
                <img
                  src={slide.imageUrl}
                  alt={slide.title || `Slide ${idx + 1}`}
                  className="h-full w-full object-cover"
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
                    onClick={() => updateHeroSlide(slide.id, { active: !slide.active })}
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
                    onClick={() => {
                      deleteHeroSlide(slide.id);
                      toast.success('Slide deleted');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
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
                onClick={() => {
                  updateCms({ productCardStyle: design.id });
                  toast.success(`Product card style switched to "${design.name}"`);
                }}
                className={`flex flex-col rounded-2xl border p-4 text-left transition ${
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

      {/* Announcement Bar & Store Pages */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveAnnouncement}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-sm font-bold text-slate-900">Top Announcement Strip</h2>
          <div className="text-xs">
            <label className="mb-1.5 block font-semibold text-slate-700">Banner Text</label>
            <input
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
          >
            Save Announcement
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Store Pages</h2>
            </div>
            <button
              type="button"
              onClick={handleAddPage}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" /> New Page
            </button>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {storefrontCms.pages.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <p className="font-mono text-[11px] text-slate-400">
                    {p.slug} · Updated {p.updatedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    toggleCmsPageStatus(p.id);
                    toast.success('Page visibility updated');
                  }}
                >
                  <StatusBadge status={p.status === 'PUBLISHED' ? 'ACTIVE' : 'INACTIVE'} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add / Edit Slide Modal */}
      {modalOpen && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="animate-modal-pop max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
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
                  <div className="relative h-28 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                    <img
                      src={slideForm.imageUrl}
                      alt="Desktop preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="border-t border-slate-200 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">Mobile Banner Image (Optional)</p>
                      <p className="text-[11px] text-slate-500">
                        Recommended: <strong>800 × 600 px</strong> (4:3 ratio for phones)
                      </p>
                    </div>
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

                  <input
                    type="text"
                    value={slideForm.mobileImageUrl}
                    onChange={(e) =>
                      setSlideForm({ ...slideForm, mobileImageUrl: e.target.value })
                    }
                    placeholder="Optional mobile image URL (defaults to desktop image)..."
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                  />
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
                  <select
                    value={slideForm.animation}
                    onChange={(e) => setSlideForm({ ...slideForm, animation: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                  >
                    {ANIMATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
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
    </div>
  );
}
