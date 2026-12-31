import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutTemplate,
  Monitor,
  Package,
  Palette,
  Plus,
  Save,
  Settings,
  Smartphone,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi } from '../../../api/product.api';
import { adminApi } from '../../../api/admin.api';
import { funnelApi } from '../../../api/funnel.api';
import { MediaPickerModal } from './MediaPickerModal';
import {
  DEFAULT_SECTIONS,
  FUNNEL_NICHES,
  FUNNEL_TEMPLATES,
  LAYOUT_ENGINES,
  SECTION_LABELS,
  buildSectionsForTemplate,
  createStarterFunnelDraft,
  getFunnelTemplate,
} from '../../../utils/funnelTemplates';
import { FunnelRenderer } from '../../../components/funnel/FunnelRenderer';
import { formatPrice } from '../../../utils/formatPrice';

const EDITOR_TABS = [
  { id: 'templates', label: 'Templates (20)', icon: LayoutTemplate },
  { id: 'offers', label: 'Packages & Bumps', icon: Package },
  { id: 'sections', label: 'Sections & Order', icon: Layers },
  { id: 'content', label: 'Page Content', icon: FileText },
  { id: 'checkout', label: 'Checkout & Shipping', icon: Settings },
  { id: 'style', label: 'Style & SEO', icon: Palette },
];

const BENEFIT_ICONS = [
  'shield',
  'leaf',
  'truck',
  'sparkles',
  'flame',
  'heart',
  'package',
  'zap',
  'check',
  'award',
  'sun',
  'clock',
  'gift',
  'crown',
  'coffee',
  'battery',
  'mic',
  'phone',
  'refresh',
  'layers',
  'droplet',
  'moon',
  'book',
  'smile',
  'tag',
];

const getUid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeFunnelForEdit = (initialFunnel) => {
  if (!initialFunnel) {
    return createStarterFunnelDraft('organic-honey-pure');
  }
  const tpl = getFunnelTemplate(initialFunnel.templateId);
  const existingSections =
    Array.isArray(initialFunnel.sections) && initialFunnel.sections.length > 0
      ? initialFunnel.sections
      : DEFAULT_SECTIONS.map(({ id, type, enabled }) => ({ id, type, enabled }));

  return {
    ...createStarterFunnelDraft(tpl.id),
    ...initialFunnel,
    packages: (initialFunnel.packages || []).map((pkg) => ({
      ...pkg,
      items: (pkg.items || []).map((it) => ({
        ...it,
        productId: typeof it.productId === 'object' && it.productId ? it.productId._id : it.productId,
      })),
    })),
    orderBumps: (initialFunnel.orderBumps || []).map((b) => ({
      ...b,
      productId: typeof b.productId === 'object' && b.productId ? b.productId._id : b.productId,
    })),
    sections: existingSections,
    checkout: {
      ...createStarterFunnelDraft(tpl.id).checkout,
      ...(initialFunnel.checkout || {}),
    },
    seo: {
      ...createStarterFunnelDraft(tpl.id).seo,
      ...(initialFunnel.seo || {}),
    },
    style: {
      ...tpl.defaultStyle,
      ...(initialFunnel.style || {}),
    },
    content: {
      ...structuredClone(tpl.starterContent),
      ...(initialFunnel.content || {}),
    },
  };
};

/* Mini structural wireframe for each of the 10 full-page architectures */
function TemplateWireframe({ engine, swatches = ['#8E4C52', '#FDFBF7', '#261D1E'] }) {
  const [primary, bg, text] = swatches;
  const isDark = engine === 'obsidian-cyber-tech';
  const mutedLine = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.12)';

  return (
    <div
      className="relative h-28 w-full overflow-hidden rounded-xl border border-slate-200 p-2"
      style={{ backgroundColor: bg }}
    >
      {/* Top Bar */}
      <div
        className={`h-1.5 w-full ${engine === 'bento-modern-saas' ? 'rounded-full' : 'rounded-xs'}`}
        style={{ backgroundColor: primary }}
      />

      {engine === 'cartflows-vsl-longform' && (
        <div className="mt-1.5 flex flex-col items-center gap-1">
          <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: text }} />
          <div className="h-8 w-4/5 rounded-md border" style={{ backgroundColor: primary, opacity: 0.25, borderColor: primary }} />
          <div className="h-2 w-2/5 rounded-full" style={{ backgroundColor: primary }} />
          <div className="mt-0.5 h-5 w-3/5 rounded border border-dashed" style={{ borderColor: primary }} />
        </div>
      )}

      {engine === 'orchard-harvest-poster' && (
        <div className="mt-1.5 space-y-1">
          <div className="relative h-9 w-full rounded-md" style={{ backgroundColor: primary, opacity: 0.35 }} />
          <div className="-mt-2 grid grid-cols-3 gap-1 px-1">
            <div className="h-2.5 rounded bg-white/90 shadow-xs" />
            <div className="h-2.5 rounded bg-white/90 shadow-xs" />
            <div className="h-2.5 rounded bg-white/90 shadow-xs" />
          </div>
          <div className="grid grid-cols-2 gap-1 pt-0.5">
            <div className="h-5 rounded bg-stone-900/80" />
            <div className="h-5 rounded" style={{ backgroundColor: primary, opacity: 0.7 }} />
          </div>
        </div>
      )}

      {engine === 'organic-apothecary' && (
        <div className="mt-1.5 space-y-1.5">
          <div className="grid grid-cols-12 items-center gap-1.5">
            <div className="col-span-6 space-y-1">
              <div className="h-2 w-full rounded" style={{ backgroundColor: text }} />
              <div className="h-2 w-2/3 rounded-full" style={{ backgroundColor: primary }} />
            </div>
            <div className="col-span-6 h-11 rounded-t-full rounded-b-md" style={{ backgroundColor: primary, opacity: 0.3 }} />
          </div>
          <div className="h-5 rounded border border-dashed" style={{ borderColor: primary, backgroundColor: mutedLine }} />
        </div>
      )}

      {engine === 'bento-modern-saas' && (
        <div className="mt-1.5 space-y-1">
          <div className="grid grid-cols-12 gap-1">
            <div className="col-span-7 h-10 rounded-md border border-black/10 p-1" style={{ backgroundColor: mutedLine }}>
              <div className="h-1.5 w-4/5 rounded" style={{ backgroundColor: text }} />
              <div className="mt-1.5 h-2 w-1/2 rounded" style={{ backgroundColor: primary }} />
            </div>
            <div className="col-span-5 h-10 rounded-md" style={{ backgroundColor: primary, opacity: 0.3 }} />
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div className="h-6 rounded-md" style={{ backgroundColor: primary, opacity: 0.85 }} />
            <div className="col-span-2 h-6 rounded-md" style={{ backgroundColor: mutedLine }} />
          </div>
        </div>
      )}

      {engine === 'royal-heritage-crest' && (
        <div className="mt-1.5 space-y-1">
          <div className="rounded-lg border-2 p-1" style={{ borderColor: primary }}>
            <div className="grid grid-cols-2 gap-1">
              <div className="space-y-1">
                <div className="h-1.5 w-4/5 rounded" style={{ backgroundColor: text }} />
                <div className="h-2 w-1/2 rounded" style={{ backgroundColor: primary }} />
              </div>
              <div className="h-7 rounded" style={{ backgroundColor: primary, opacity: 0.28 }} />
            </div>
          </div>
          <div className="mx-auto h-5 w-4/5 rounded border" style={{ borderColor: primary, opacity: 0.6 }} />
        </div>
      )}

      {engine === 'clinical-derma-lab' && (
        <div className="mt-1.5 space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <div className="space-y-1">
              <div className="h-2 w-full rounded" style={{ backgroundColor: text }} />
              <div className="h-2 w-1/2 rounded" style={{ backgroundColor: primary }} />
            </div>
            <div className="h-8 rounded-md" style={{ backgroundColor: primary, opacity: 0.25 }} />
          </div>
          <div className="space-y-1 border-l-2 pl-1.5" style={{ borderColor: primary }}>
            <div className="h-2 w-3/4 rounded" style={{ backgroundColor: mutedLine }} />
            <div className="h-2 w-5/6 rounded" style={{ backgroundColor: mutedLine }} />
          </div>
        </div>
      )}

      {engine === 'gourmet-kitchen-zine' && (
        <div className="mt-1.5 space-y-1.5">
          <div className="grid grid-cols-2 overflow-hidden rounded-md border" style={{ borderColor: mutedLine }}>
            <div className="p-1 space-y-1">
              <div className="h-1.5 w-4/5 rounded" style={{ backgroundColor: text }} />
              <div className="h-2 w-3/5 rounded" style={{ backgroundColor: primary }} />
            </div>
            <div className="h-9" style={{ backgroundColor: primary, opacity: 0.4 }} />
          </div>
          <div className="h-6 rounded-md bg-stone-900" />
        </div>
      )}

      {engine === 'editorial-book-academy' && (
        <div className="mt-1.5 space-y-1.5">
          <div className="grid grid-cols-12 items-center gap-1.5">
            <div className="col-span-4 h-10 rounded shadow" style={{ backgroundColor: primary, opacity: 0.35 }} />
            <div className="col-span-8 space-y-1 border-l-2 pl-1.5" style={{ borderColor: primary }}>
              <div className="h-1.5 w-4/5 rounded" style={{ backgroundColor: text }} />
              <div className="h-1.5 w-3/5 rounded" style={{ backgroundColor: mutedLine }} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1">
            <div className="h-4 rounded" style={{ backgroundColor: mutedLine }} />
            <div className="h-4 rounded" style={{ backgroundColor: mutedLine }} />
          </div>
        </div>
      )}

      {(engine === 'obsidian-cyber-tech' || engine === 'maison-editorial-magazine') && (
        <div className="mt-1.5 space-y-1.5">
          <div className="grid grid-cols-12 items-center gap-1.5">
            <div className={`col-span-6 space-y-1 ${engine === 'maison-editorial-magazine' ? 'order-2' : ''}`}>
              <div className="h-2 w-full rounded" style={{ backgroundColor: isDark ? '#fff' : text }} />
              <div className="h-1.5 w-3/4 rounded" style={{ backgroundColor: mutedLine }} />
              <div className="h-2 w-3/5 rounded" style={{ backgroundColor: primary }} />
            </div>
            <div
              className={`col-span-6 h-10 rounded-md ${engine === 'maison-editorial-magazine' ? 'order-1' : ''}`}
              style={{ backgroundColor: primary, opacity: 0.32 }}
            />
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div className="h-5 rounded" style={{ backgroundColor: mutedLine }} />
            <div className="h-5 rounded" style={{ backgroundColor: mutedLine }} />
            <div className="h-5 rounded" style={{ backgroundColor: mutedLine }} />
          </div>
        </div>
      )}
    </div>
  );
}

export function FunnelEditorStudio({ initialFunnel = null, onBack, onSaved }) {
  const isEdit = Boolean(initialFunnel?._id);
  const [form, setForm] = useState(() => normalizeFunnelForEdit(initialFunnel));
  const [activeTab, setActiveTab] = useState(isEdit ? 'offers' : 'templates');
  const [viewMode, setViewMode] = useState('split'); // edit | split | preview
  const [mobilePane, setMobilePane] = useState('controls'); // controls | preview (<1024px)
  const [previewDevice, setPreviewDevice] = useState('desktop'); // desktop | mobile
  const [nicheFilter, setNicheFilter] = useState('ALL');
  const [productSearch, setProductSearch] = useState('');
  const [quickProductId, setQuickProductId] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [mediaTarget, setMediaTarget] = useState(null);

  const { data: catalogData } = useQuery({
    queryKey: ['admin', 'funnel-products-catalog'],
    queryFn: () => productApi.getProducts({ limit: 100 }),
  });

  const products = useMemo(() => catalogData?.products || [], [catalogData?.products]);
  const productMap = useMemo(
    () => new Map(products.map((p) => [String(p._id), p])),
    [products]
  );

  // Hydrate productId objects for live preview so images/titles resolve in FunnelRenderer
  const previewFunnel = useMemo(
    () => ({
      ...form,
      packages: (form.packages || []).map((pkg) => ({
        ...pkg,
        items: (pkg.items || []).map((it) => ({
          ...it,
          productId: productMap.get(String(it.productId)) || it.productId,
        })),
      })),
      orderBumps: (form.orderBumps || []).map((b) => ({
        ...b,
        productId: productMap.get(String(b.productId)) || b.productId,
      })),
    }),
    [form, productMap]
  );

  const filteredTemplates = useMemo(
    () =>
      nicheFilter === 'ALL'
        ? FUNNEL_TEMPLATES
        : FUNNEL_TEMPLATES.filter((t) => t.niche === nicheFilter),
    [nicheFilter]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const setContentSection = (sectionKey, patch) => {
    setForm((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        [sectionKey]: {
          ...(prev.content?.[sectionKey] || {}),
          ...patch,
        },
      },
    }));
  };

  const applyTemplate = (tpl, includeStarterContent = false) => {
    setForm((prev) => ({
      ...prev,
      templateId: tpl.id,
      niche: tpl.niche,
      style: { ...tpl.defaultStyle },
      sections: buildSectionsForTemplate(tpl, prev.sections),
      ...(includeStarterContent
        ? {
            title: prev._id ? prev.title : tpl.name,
            content: structuredClone(tpl.starterContent),
            seo: {
              ...prev.seo,
              metaTitle: tpl.starterContent.hero.headline,
              metaDescription: tpl.starterContent.hero.subheadline,
              ogImage: tpl.starterContent.hero.heroImageUrl,
            },
          }
        : {}),
    }));
    toast.success(
      includeStarterContent
        ? `Loaded "${tpl.name}" design & starter copy`
        : `Applied "${tpl.name}" structural layout & colors`
    );
  };

  const handleImageUpload = async (file, onUrl, fieldKey) => {
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const files = await adminApi.uploadImages([file], {
        preset: 'original',
        fit: 'inside',
        quality: 85,
      });
      if (files?.[0]?.url) {
        onUrl(files[0].url);
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingField('');
    }
  };

  /* ── Packages Helpers ── */
  const generateQuickPacks = () => {
    const prod = productMap.get(String(quickProductId)) || products[0];
    if (!prod) {
      toast.error('No active products available in catalog');
      return;
    }
    const unitRegular = Number(prod.basePrice || prod.discountPrice || 500);
    const unitOffer = Number(prod.discountPrice || prod.basePrice || 500);
    const imgUrl = prod.images?.find((i) => i.isPrimary)?.url || prod.images?.[0]?.url || '';

    const packs = [
      {
        id: getUid('pkg'),
        name: `1× ${prod.title}`,
        subtitle: 'Starter Single Pack',
        badgeText: '',
        isDefault: false,
        isPopular: false,
        items: [{ productId: prod._id, variantId: null, quantity: 1 }],
        regularPrice: unitRegular,
        offerPrice: unitOffer,
        freeShipping: false,
        imageUrl: imgUrl,
      },
      {
        id: getUid('pkg'),
        name: `2× ${prod.title} (Duo Pack)`,
        subtitle: 'Save Extra + Most Ordered',
        badgeText: 'MOST POPULAR',
        isDefault: true,
        isPopular: true,
        items: [{ productId: prod._id, variantId: null, quantity: 2 }],
        regularPrice: unitRegular * 2,
        offerPrice: Math.round(unitOffer * 2 * 0.9),
        freeShipping: true,
        imageUrl: imgUrl,
      },
      {
        id: getUid('pkg'),
        name: `3× ${prod.title} (Family Saver)`,
        subtitle: 'Maximum Discount + Free Delivery',
        badgeText: 'BEST VALUE',
        isDefault: false,
        isPopular: false,
        items: [{ productId: prod._id, variantId: null, quantity: 3 }],
        regularPrice: unitRegular * 3,
        offerPrice: Math.round(unitOffer * 3 * 0.82),
        freeShipping: true,
        imageUrl: imgUrl,
      },
    ];

    setForm((prev) => ({
      ...prev,
      packages: packs,
      content: {
        ...prev.content,
        hero: {
          ...prev.content?.hero,
          priceLabel: `৳ ${unitOffer.toLocaleString()}`,
          originalPriceLabel: unitRegular > unitOffer ? `৳ ${unitRegular.toLocaleString()}` : '',
        },
      },
    }));
    toast.success(`Generated 1×, 2×, and 3× packs for "${prod.title}"`);
  };

  const addEmptyPackage = () => {
    const firstProd = products[0];
    if (!firstProd) {
      toast.error('Create a product in catalog first');
      return;
    }
    const unitOffer = Number(firstProd.discountPrice || firstProd.basePrice || 0);
    setForm((prev) => ({
      ...prev,
      packages: [
        ...(prev.packages || []),
        {
          id: getUid('pkg'),
          name: `${firstProd.title} Offer Pack`,
          subtitle: '',
          badgeText: prev.packages.length === 0 ? 'RECOMMENDED' : '',
          isDefault: prev.packages.length === 0,
          isPopular: prev.packages.length === 0,
          items: [{ productId: firstProd._id, variantId: null, quantity: 1 }],
          regularPrice: Number(firstProd.basePrice || unitOffer),
          offerPrice: unitOffer,
          freeShipping: false,
          imageUrl: '',
        },
      ],
    }));
  };

  const updatePackageField = (pkgId, patch) => {
    setForm((prev) => ({
      ...prev,
      packages: prev.packages.map((p) => {
        if (p.id !== pkgId) {
          return patch.isDefault ? { ...p, isDefault: false } : p;
        }
        return { ...p, ...patch };
      }),
    }));
  };

  const addOrderBump = () => {
    const prod = products[Math.min(1, Math.max(0, products.length - 1))];
    if (!prod) {
      toast.error('Create a product in catalog first');
      return;
    }
    const base = Number(prod.basePrice || prod.discountPrice || 300);
    const offer = Math.round(Number(prod.discountPrice || base) * 0.8);
    setForm((prev) => ({
      ...prev,
      orderBumps: [
        ...(prev.orderBumps || []),
        {
          id: getUid('bump'),
          productId: prod._id,
          variantId: null,
          quantity: 1,
          badgeText: 'ONE-TIME OFFER',
          headline: `Add ${prod.title} at 20% Off!`,
          description: `Grab ${prod.title} with this order and pay zero extra delivery cost.`,
          regularPrice: base,
          offerPrice: offer,
          imageUrl: '',
          preChecked: false,
          enabled: true,
        },
      ],
    }));
  };

  const handleSave = async (targetStatus = null) => {
    if (!form.title.trim()) {
      toast.error('Funnel title is required');
      return;
    }
    if (!form.packages || form.packages.length === 0) {
      toast.error('Please add at least one product package under "Packages & Bumps"');
      setActiveTab('offers');
      return;
    }

    const payload = {
      title: form.title.trim(),
      slug: form.slug?.trim() || undefined,
      status: targetStatus || form.status || 'DRAFT',
      templateId: form.templateId,
      niche: form.niche,
      seo: form.seo,
      packages: form.packages.map((p) => ({
        ...p,
        items: (p.items || []).filter((it) => it.productId),
      })),
      orderBumps: (form.orderBumps || []).filter((b) => b.productId),
      checkout: form.checkout,
      sections: form.sections,
      content: form.content,
      style: form.style,
    };

    setSaving(true);
    try {
      const res = isEdit
        ? await funnelApi.updateFunnel(form._id, payload)
        : await funnelApi.createFunnel(payload);
      const saved = res.funnel;
      setForm(normalizeFunnelForEdit(saved));
      toast.success(
        targetStatus === 'ACTIVE'
          ? 'Funnel published live!'
          : isEdit
            ? 'Funnel changes saved!'
            : 'Funnel created!'
      );
      onSaved?.(saved);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save funnel');
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (index, dir) => {
    const nextIdx = index + dir;
    setForm((prev) => {
      if (nextIdx < 0 || nextIdx >= prev.sections.length) return prev;
      const copy = [...prev.sections];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return { ...prev, sections: copy };
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Studio Sticky Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div className="min-w-0">
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Funnel Name"
              className="w-full max-w-xs truncate border-b border-transparent bg-transparent text-sm font-bold text-slate-900 outline-none focus:border-rose-400 sm:text-base"
            />
            <p className="truncate text-[11px] text-slate-500">
              URL:{' '}
              {form.slug ? (
                <a
                  href={`/lp/${form.slug}${form.status !== 'ACTIVE' ? '?preview=1' : ''}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-indigo-600 hover:underline"
                >
                  {typeof window !== 'undefined' ? window.location.origin : ''}/lp/{form.slug}
                </a>
              ) : (
                <span className="font-mono text-indigo-600">
                  {typeof window !== 'undefined' ? window.location.origin : ''}/lp/(auto-on-save)
                </span>
              )}{' '}
              · {LAYOUT_ENGINES[getFunnelTemplate(form.templateId).layoutEngine]?.label}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode */}
          <div className="hidden items-center rounded-xl border border-slate-200 bg-slate-50 p-1 lg:flex">
            {[
              { id: 'edit', label: 'Editor' },
              { id: 'split', label: 'Split View' },
              { id: 'preview', label: 'Full Preview' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  viewMode === m.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {viewMode !== 'edit' && (
            <div className="hidden items-center rounded-xl border border-slate-200 bg-slate-50 p-1 lg:flex">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`rounded-lg p-1.5 ${
                  previewDevice === 'desktop' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
                title="Desktop Preview"
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`rounded-lg p-1.5 ${
                  previewDevice === 'mobile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
                title="Mobile 390px Preview"
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {form.slug && (
            <a
              href={`/lp/${form.slug}?preview=1`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open
            </a>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('ACTIVE')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            <Zap className="h-3.5 w-3.5" /> {form.status === 'ACTIVE' ? 'Update Live' : 'Publish Live'}
          </button>
        </div>
      </div>

      {/* Mobile/Tablet Segmented Toggle (<1024px): Editor Controls | Live Preview + Device Toggle */}
      <div className="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xs lg:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <button
            type="button"
            onClick={() => setMobilePane('controls')}
            className={`min-h-[36px] flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              mobilePane === 'controls'
                ? 'bg-zinc-900 text-white shadow-2xs'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            Editor Controls
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              mobilePane === 'preview'
                ? 'bg-zinc-900 text-white shadow-2xs'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> Live Preview
          </button>
        </div>

        {mobilePane === 'preview' && (
          <div className="flex shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setPreviewDevice('desktop')}
              className={`rounded-md p-1.5 ${
                previewDevice === 'desktop' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
              title="Desktop Preview"
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('mobile')}
              className={`rounded-md p-1.5 ${
                previewDevice === 'mobile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
              title="Mobile 390px Preview"
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Editor + Live Preview Grid */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT PANE: EDITOR */}
        {(viewMode !== 'preview' || mobilePane === 'controls') && (
          <div
            className={`min-w-0 space-y-4 rounded-xl border border-zinc-200 bg-white p-4 ${
              mobilePane === 'preview' ? 'hidden' : 'block'
            } ${
              viewMode === 'preview'
                ? 'lg:hidden'
                : viewMode === 'split'
                ? 'lg:col-span-5 lg:block xl:col-span-4'
                : 'lg:col-span-12 lg:block'
            }`}
          >
            {/* Tab Pills */}
            <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto border-b border-zinc-200 pb-3 sm:flex-wrap">
              {EDITOR_TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-5 pr-1 lg:max-h-[calc(100dvh-205px)] lg:overflow-y-auto">
              {/* TAB 1: TEMPLATES (20 DESIGNS) */}
              {activeTab === 'templates' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {FUNNEL_NICHES.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => setNicheFilter(n.id)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          nicheFilter === n.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {n.label}
                      </button>
                    ))}
                  </div>

                  <div className={`grid gap-3 ${viewMode === 'edit' ? 'sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
                    {filteredTemplates.map((tpl) => {
                      const active = form.templateId === tpl.id;
                      return (
                        <div
                          key={tpl.id}
                          className={`rounded-2xl border p-3 transition ${
                            active ? 'border-rose-600 bg-rose-50/40 ring-1 ring-rose-600' : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <TemplateWireframe engine={tpl.layoutEngine} swatches={tpl.swatches} />
                          <div className="mt-2.5 flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-slate-900">{tpl.name}</p>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
                                {tpl.layoutLabel} · {tpl.niche.replace('_', ' ')}
                              </p>
                            </div>
                            <div className="flex gap-1">
                              {tpl.swatches.map((hex) => (
                                <span
                                  key={hex}
                                  className="h-3.5 w-3.5 rounded-full border border-black/10"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">{tpl.description}</p>
                          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => applyTemplate(tpl, false)}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {active ? 'Re-apply Design' : 'Apply Design'}
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTemplate(tpl, true)}
                              className="rounded-lg bg-slate-900 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                            >
                              Design + Copy
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: PRODUCTS, PACKAGES & BUMPS */}
              {activeTab === 'offers' && (
                <div className="space-y-6">
                  {/* 1-click Auto Package Builder */}
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-rose-800">
                      Quick Setup (Single-Product Funnel Generator)
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Pick your primary product to auto-create 1× Starter, 2× Most Popular (-10% + Free Ship), and 3× Family Saver (-18% + Free Ship) tiers.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Filter catalog products..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none sm:w-44"
                      />
                      <select
                        value={quickProductId || products[0]?._id || ''}
                        onChange={(e) => setQuickProductId(e.target.value)}
                        className="min-w-[180px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none"
                      >
                        {filteredProducts.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.title} ({formatPrice(p.discountPrice ?? p.basePrice)} · Stock: {p.totalStock})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={generateQuickPacks}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-800"
                      >
                        <Layers className="h-3.5 w-3.5" /> Generate 3 Tiers
                      </button>
                    </div>
                  </div>

                  {/* Packages List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">
                        Offer Packages & Bundles ({form.packages.length})
                      </h3>
                      <button
                        type="button"
                        onClick={addEmptyPackage}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Package
                      </button>
                    </div>

                    {form.packages.map((pkg, pkgIdx) => (
                      <div key={pkg.id} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">Package #{pkgIdx + 1}</span>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="flex items-center gap-1 text-[11px] font-semibold">
                              <input
                                type="checkbox"
                                checked={Boolean(pkg.isDefault)}
                                onChange={(e) => updatePackageField(pkg.id, { isDefault: e.target.checked })}
                              />
                              Default
                            </label>
                            <label className="flex items-center gap-1 text-[11px] font-semibold">
                              <input
                                type="checkbox"
                                checked={Boolean(pkg.isPopular)}
                                onChange={(e) => updatePackageField(pkg.id, { isPopular: e.target.checked })}
                              />
                              Popular
                            </label>
                            <label className="flex items-center gap-1 text-[11px] font-semibold">
                              <input
                                type="checkbox"
                                checked={Boolean(pkg.freeShipping)}
                                onChange={(e) => updatePackageField(pkg.id, { freeShipping: e.target.checked })}
                              />
                              Free Ship
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  packages: prev.packages.filter((p) => p.id !== pkg.id),
                                }))
                              }
                              className="rounded-lg p-1 text-rose-600 hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-3">
                          <input
                            type="text"
                            value={pkg.name}
                            onChange={(e) => updatePackageField(pkg.id, { name: e.target.value })}
                            placeholder="Package Name"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            value={pkg.subtitle || ''}
                            onChange={(e) => updatePackageField(pkg.id, { subtitle: e.target.value })}
                            placeholder="Subtitle (e.g. Most Ordered)"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            value={pkg.badgeText || ''}
                            onChange={(e) => updatePackageField(pkg.id, { badgeText: e.target.value })}
                            placeholder="Badge (e.g. BEST VALUE)"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500">Regular Price (৳)</label>
                            <input
                              type="number"
                              min="0"
                              value={pkg.regularPrice}
                              onChange={(e) => updatePackageField(pkg.id, { regularPrice: Number(e.target.value) })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500">Funnel Offer Price (৳)</label>
                            <input
                              type="number"
                              min="0"
                              value={pkg.offerPrice}
                              onChange={(e) => updatePackageField(pkg.id, { offerPrice: Number(e.target.value) })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-700"
                            />
                          </div>
                        </div>

                        {/* Items inside this package (single or multi-product bundle) */}
                        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700">Included Store Products</span>
                            <button
                              type="button"
                              onClick={() => {
                                const first = products[0];
                                if (!first) return;
                                updatePackageField(pkg.id, {
                                  items: [...(pkg.items || []), { productId: first._id, variantId: null, quantity: 1 }],
                                });
                              }}
                              className="text-[11px] font-bold text-rose-700 hover:underline"
                            >
                              + Add Bundle Item
                            </button>
                          </div>

                          {(pkg.items || []).map((item, itIdx) => {
                            const prod = productMap.get(String(item.productId));
                            return (
                              <div key={itIdx} className="flex flex-wrap items-center gap-2">
                                <select
                                  value={String(item.productId || '')}
                                  onChange={(e) => {
                                    const next = [...pkg.items];
                                    next[itIdx] = { ...item, productId: e.target.value, variantId: null };
                                    updatePackageField(pkg.id, { items: next });
                                  }}
                                  className="min-w-[160px] flex-1 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                                >
                                  <option value="">Select Product...</option>
                                  {products.map((p) => (
                                    <option key={p._id} value={p._id}>
                                      {p.title}
                                    </option>
                                  ))}
                                </select>
                                {prod?.variants?.length > 0 && (
                                  <select
                                    value={String(item.variantId || '')}
                                    onChange={(e) => {
                                      const next = [...pkg.items];
                                      next[itIdx] = { ...item, variantId: e.target.value || null };
                                      updatePackageField(pkg.id, { items: next });
                                    }}
                                    className="w-36 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                                  >
                                    <option value="">Any Variant</option>
                                    {prod.variants.map((v) => (
                                      <option key={v._id} value={v._id}>
                                        {v.sku || v.color || v.size || 'Variant'}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                <input
                                  type="number"
                                  min="1"
                                  max="99"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const next = [...pkg.items];
                                    next[itIdx] = { ...item, quantity: Math.max(1, Number(e.target.value)) };
                                    updatePackageField(pkg.id, { items: next });
                                  }}
                                  className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-center text-xs"
                                  title="Quantity"
                                />
                                {(pkg.items || []).length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePackageField(pkg.id, {
                                        items: pkg.items.filter((_, idx) => idx !== itIdx),
                                      })
                                    }
                                    className="text-rose-500 hover:text-rose-700"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* CartFlows Order Bumps */}
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Checkout Order Bumps / Add-Ons ({(form.orderBumps || []).length})
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Dashed 1-click upsell checkboxes displayed right inside checkout.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addOrderBump}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Order Bump
                      </button>
                    </div>

                    {(form.orderBumps || []).map((bump) => (
                      <div key={bump.id} className="space-y-2.5 rounded-2xl border border-dashed border-amber-400 bg-amber-50/40 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <select
                            value={String(bump.productId || '')}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.map((b) =>
                                  b.id === bump.id ? { ...b, productId: e.target.value, variantId: null } : b
                                ),
                              }))
                            }
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                          >
                            {products.map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.title} ({formatPrice(p.discountPrice ?? p.basePrice)})
                              </option>
                            ))}
                          </select>
                          <label className="flex items-center gap-1 text-[11px] font-semibold">
                            <input
                              type="checkbox"
                              checked={Boolean(bump.preChecked)}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  orderBumps: prev.orderBumps.map((b) =>
                                    b.id === bump.id ? { ...b, preChecked: e.target.checked } : b
                                  ),
                                }))
                              }
                            />
                            Pre-Checked
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.filter((b) => b.id !== bump.id),
                              }))
                            }
                            className="rounded p-1 text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            value={bump.headline}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.map((b) =>
                                  b.id === bump.id ? { ...b, headline: e.target.value } : b
                                ),
                              }))
                            }
                            placeholder="Bump Checkbox Headline"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            value={bump.badgeText}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                orderBumps: prev.orderBumps.map((b) =>
                                  b.id === bump.id ? { ...b, badgeText: e.target.value } : b
                                ),
                              }))
                            }
                            placeholder="Badge (e.g. ONE-TIME OFFER)"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={bump.description}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              orderBumps: prev.orderBumps.map((b) =>
                                b.id === bump.id ? { ...b, description: e.target.value } : b
                              ),
                            }))
                          }
                          placeholder="Short persuasive bump description..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        />

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500">Qty</label>
                            <input
                              type="number"
                              min="1"
                              value={bump.quantity || 1}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  orderBumps: prev.orderBumps.map((b) =>
                                    b.id === bump.id ? { ...b, quantity: Number(e.target.value) } : b
                                  ),
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500">Regular (৳)</label>
                            <input
                              type="number"
                              min="0"
                              value={bump.regularPrice}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  orderBumps: prev.orderBumps.map((b) =>
                                    b.id === bump.id ? { ...b, regularPrice: Number(e.target.value) } : b
                                  ),
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500">Bump Price (৳)</label>
                            <input
                              type="number"
                              min="0"
                              value={bump.offerPrice}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  orderBumps: prev.orderBumps.map((b) =>
                                    b.id === bump.id ? { ...b, offerPrice: Number(e.target.value) } : b
                                  ),
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-amber-700"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: SECTIONS & ORDER */}
              {activeTab === 'sections' && (
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-500">
                    Toggle page blocks on/off and reorder them top-to-bottom for maximum conversion.
                  </p>
                  {form.sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
                    >
                      <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                        <input
                          type="checkbox"
                          checked={sec.enabled !== false}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              sections: prev.sections.map((s) =>
                                s.id === sec.id ? { ...s, enabled: e.target.checked } : s
                              ),
                            }))
                          }
                        />
                        {SECTION_LABELS[sec.type] || sec.type}
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.sections.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 4: PAGE CONTENT */}
              {activeTab === 'content' && (
                <div className="space-y-5 text-xs">
                  {/* Announcement & Countdown */}
                  <div className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
                    <h4 className="font-bold text-slate-900">Announcement Bar & Countdown</h4>
                    <input
                      type="text"
                      value={form.content.announcement?.text || ''}
                      onChange={(e) => setContentSection('announcement', { text: e.target.value })}
                      placeholder="Top urgency bar copy"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 font-semibold">
                        <input
                          type="checkbox"
                          checked={Boolean(form.content.announcement?.showCountdown)}
                          onChange={(e) =>
                            setContentSection('announcement', { showCountdown: e.target.checked })
                          }
                        />
                        Show Live Countdown
                      </label>
                      <input
                        type="datetime-local"
                        value={
                          form.content.announcement?.endsAt
                            ? String(form.content.announcement.endsAt).slice(0, 16)
                            : ''
                        }
                        onChange={(e) =>
                          setContentSection('announcement', {
                            endsAt: e.target.value ? new Date(e.target.value).toISOString() : '',
                          })
                        }
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5"
                      />
                    </div>
                  </div>

                  {/* Hero Editor */}
                  <div className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
                    <h4 className="font-bold text-slate-900">Hero Banner & Media</h4>
                    <input
                      type="text"
                      value={form.content.hero?.badge || ''}
                      onChange={(e) => setContentSection('hero', { badge: e.target.value })}
                      placeholder="Eyebrow Badge"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                    <input
                      type="text"
                      value={form.content.hero?.headline || ''}
                      onChange={(e) => setContentSection('hero', { headline: e.target.value })}
                      placeholder="Main Headline"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-bold"
                    />
                    <textarea
                      rows={2}
                      value={form.content.hero?.subheadline || ''}
                      onChange={(e) => setContentSection('hero', { subheadline: e.target.value })}
                      placeholder="Subheadline"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={form.content.hero?.priceLabel || ''}
                        onChange={(e) => setContentSection('hero', { priceLabel: e.target.value })}
                        placeholder="Offer Price Label (e.g. ৳ 1,290)"
                        className="rounded-lg border border-slate-200 px-3 py-2"
                      />
                      <input
                        type="text"
                        value={form.content.hero?.originalPriceLabel || ''}
                        onChange={(e) => setContentSection('hero', { originalPriceLabel: e.target.value })}
                        placeholder="Regular Price Label"
                        className="rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={form.content.hero?.ctaText || ''}
                        onChange={(e) => setContentSection('hero', { ctaText: e.target.value })}
                        placeholder="Primary CTA Text"
                        className="rounded-lg border border-slate-200 px-3 py-2"
                      />
                      <input
                        type="text"
                        value={form.content.hero?.videoUrl || ''}
                        onChange={(e) => setContentSection('hero', { videoUrl: e.target.value })}
                        placeholder="YouTube / Vimeo URL (optional)"
                        className="rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                      <input
                        type="text"
                        value={form.content.hero?.heroImageUrl || ''}
                        onChange={(e) => setContentSection('hero', { heroImageUrl: e.target.value })}
                        placeholder="Hero Image URL"
                        className="min-w-0 w-full rounded-lg border border-slate-200 px-3 py-2 sm:w-auto sm:flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setMediaTarget({ type: 'hero' })}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Images className="h-3.5 w-3.5" />
                        Gallery
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 font-semibold text-white hover:bg-slate-800">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingField === 'hero' ? '...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(
                              e.target.files?.[0],
                              (url) => setContentSection('hero', { heroImageUrl: url }),
                              'hero'
                            )
                          }
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={(form.content.hero?.trustPills || []).join(', ')}
                      onChange={(e) =>
                        setContentSection('hero', {
                          trustPills: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Trust Pills (comma-separated)"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>

                  {/* Problem vs Solution */}
                  <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                    <h4 className="font-bold text-slate-900">Problem vs Solution Section</h4>
                    <input
                      type="text"
                      value={form.content.problemSolution?.heading || ''}
                      onChange={(e) => setContentSection('problemSolution', { heading: e.target.value })}
                      placeholder="Heading"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold"
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-semibold text-rose-700">Problems (1 per line)</label>
                        <textarea
                          rows={3}
                          value={(form.content.problemSolution?.problems || []).join('\n')}
                          onChange={(e) =>
                            setContentSection('problemSolution', {
                              problems: e.target.value.split('\n'),
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 p-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-emerald-700">Solutions (1 per line)</label>
                        <textarea
                          rows={3}
                          value={(form.content.problemSolution?.solutions || []).join('\n')}
                          onChange={(e) =>
                            setContentSection('problemSolution', {
                              solutions: e.target.value.split('\n'),
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 p-2"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Benefits */}
                  <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">Benefits Grid</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setContentSection('benefits', {
                            items: [
                              ...(form.content.benefits?.items || []),
                              { icon: 'sparkles', title: 'New Benefit', description: 'Benefit explanation...' },
                            ],
                          })
                        }
                        className="font-bold text-rose-700 hover:underline"
                      >
                        + Add Benefit
                      </button>
                    </div>
                    {(form.content.benefits?.items || []).map((b, i) => (
                      <div key={i} className="grid grid-cols-1 gap-1.5 rounded-lg bg-slate-50 p-2 sm:grid-cols-12">
                        <select
                          value={b.icon || 'sparkles'}
                          onChange={(e) => {
                            const next = [...form.content.benefits.items];
                            next[i] = { ...b, icon: e.target.value };
                            setContentSection('benefits', { items: next });
                          }}
                          className="rounded border border-slate-200 bg-white px-1.5 py-1 sm:col-span-3"
                        >
                          {BENEFIT_ICONS.map((ic) => (
                            <option key={ic} value={ic}>
                              {ic}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={b.title}
                          onChange={(e) => {
                            const next = [...form.content.benefits.items];
                            next[i] = { ...b, title: e.target.value };
                            setContentSection('benefits', { items: next });
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-1 font-semibold sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={b.description}
                          onChange={(e) => {
                            const next = [...form.content.benefits.items];
                            next[i] = { ...b, description: e.target.value };
                            setContentSection('benefits', { items: next });
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-1 sm:col-span-4"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setContentSection('benefits', {
                              items: form.content.benefits.items.filter((_, idx) => idx !== i),
                            })
                          }
                          className="flex items-center justify-end text-rose-600 sm:col-span-1 sm:justify-center"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Gallery */}
                  <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">Gallery Images</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setContentSection('gallery', {
                            images: [...(form.content.gallery?.images || []), { url: '', caption: '' }],
                          })
                        }
                        className="font-bold text-rose-700 hover:underline"
                      >
                        + Add Image
                      </button>
                    </div>
                    {(form.content.gallery?.images || []).map((img, i) => (
                      <div key={i} className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 p-2">
                        <ImageIcon className="h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={img.url}
                          onChange={(e) => {
                            const next = [...form.content.gallery.images];
                            next[i] = { ...img, url: e.target.value };
                            setContentSection('gallery', { images: next });
                          }}
                          placeholder="Image URL"
                          className="min-w-[140px] flex-1 rounded border border-slate-200 bg-white px-2 py-1"
                        />
                        <input
                          type="text"
                          value={img.caption}
                          onChange={(e) => {
                            const next = [...form.content.gallery.images];
                            next[i] = { ...img, caption: e.target.value };
                            setContentSection('gallery', { images: next });
                          }}
                          placeholder="Caption"
                          className="w-36 rounded border border-slate-200 bg-white px-2 py-1"
                        />
                        <button
                          type="button"
                          title="Choose from Gallery"
                          onClick={() => setMediaTarget({ type: 'gallery', index: i })}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-slate-700 hover:bg-slate-100"
                        >
                          <Images className="h-3.5 w-3.5" />
                        </button>
                        <label className="cursor-pointer rounded bg-slate-900 px-2 py-1 text-white">
                          Up
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleImageUpload(
                                e.target.files?.[0],
                                (url) => {
                                  const next = [...form.content.gallery.images];
                                  next[i] = { ...img, url };
                                  setContentSection('gallery', { images: next });
                                },
                                `gal-${i}`
                              )
                            }
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setContentSection('gallery', {
                              images: form.content.gallery.images.filter((_, idx) => idx !== i),
                            })
                          }
                          className="text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Comparison Table */}
                  <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">Comparison Rows</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setContentSection('comparison', {
                            rows: [
                              ...(form.content.comparison?.rows || []),
                              { feature: 'Quality Feature', ours: '100% Pure', others: 'Standard' },
                            ],
                          })
                        }
                        className="font-bold text-rose-700 hover:underline"
                      >
                        + Add Row
                      </button>
                    </div>
                    {(form.content.comparison?.rows || []).map((r, i) => (
                      <div key={i} className="grid grid-cols-1 gap-1.5 rounded-lg bg-slate-50 p-2 sm:grid-cols-12 sm:rounded-none sm:bg-transparent sm:p-0">
                        <input
                          type="text"
                          value={r.feature}
                          onChange={(e) => {
                            const next = [...form.content.comparison.rows];
                            next[i] = { ...r, feature: e.target.value };
                            setContentSection('comparison', { rows: next });
                          }}
                          className="rounded border border-slate-200 px-2 py-1 sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={r.ours}
                          onChange={(e) => {
                            const next = [...form.content.comparison.rows];
                            next[i] = { ...r, ours: e.target.value };
                            setContentSection('comparison', { rows: next });
                          }}
                          className="rounded border border-emerald-200 bg-emerald-50/40 px-2 py-1 sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={r.others}
                          onChange={(e) => {
                            const next = [...form.content.comparison.rows];
                            next[i] = { ...r, others: e.target.value };
                            setContentSection('comparison', { rows: next });
                          }}
                          className="rounded border border-slate-200 px-2 py-1 sm:col-span-3"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setContentSection('comparison', {
                              rows: form.content.comparison.rows.filter((_, idx) => idx !== i),
                            })
                          }
                          className="flex justify-end text-rose-600 sm:col-span-1 sm:justify-center"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Timeline Steps */}
                  <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">Timeline / Story Steps</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setContentSection('timeline', {
                            steps: [
                              ...(form.content.timeline?.steps || []),
                              { stepLabel: 'Step', title: 'Step Title', description: 'Details...' },
                            ],
                          })
                        }
                        className="font-bold text-rose-700 hover:underline"
                      >
                        + Add Step
                      </button>
                    </div>
                    {(form.content.timeline?.steps || []).map((st, i) => (
                      <div key={i} className="grid grid-cols-1 gap-1.5 rounded-lg bg-slate-50 p-2 sm:grid-cols-12 sm:rounded-none sm:bg-transparent sm:p-0">
                        <input
                          type="text"
                          value={st.stepLabel}
                          onChange={(e) => {
                            const next = [...form.content.timeline.steps];
                            next[i] = { ...st, stepLabel: e.target.value };
                            setContentSection('timeline', { steps: next });
                          }}
                          className="rounded border border-slate-200 px-2 py-1 font-semibold sm:col-span-3"
                        />
                        <input
                          type="text"
                          value={st.title}
                          onChange={(e) => {
                            const next = [...form.content.timeline.steps];
                            next[i] = { ...st, title: e.target.value };
                            setContentSection('timeline', { steps: next });
                          }}
                          className="rounded border border-slate-200 px-2 py-1 sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={st.description}
                          onChange={(e) => {
                            const next = [...form.content.timeline.steps];
                            next[i] = { ...st, description: e.target.value };
                            setContentSection('timeline', { steps: next });
                          }}
                          className="rounded border border-slate-200 px-2 py-1 sm:col-span-4"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setContentSection('timeline', {
                              steps: form.content.timeline.steps.filter((_, idx) => idx !== i),
                            })
                          }
                          className="flex justify-end text-rose-600 sm:col-span-1 sm:justify-center"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Customer Reviews */}
                  <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">Customer Reviews</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setContentSection('reviews', {
                            items: [
                              ...(form.content.reviews?.items || []),
                              { name: 'Customer Name', city: 'Dhaka', rating: 5, comment: 'Great product!', verified: true },
                            ],
                          })
                        }
                        className="font-bold text-rose-700 hover:underline"
                      >
                        + Add Review
                      </button>
                    </div>
                    {(form.content.reviews?.items || []).map((rev, i) => (
                      <div key={i} className="space-y-1.5 rounded-lg bg-slate-50 p-2">
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={rev.name}
                            onChange={(e) => {
                              const next = [...form.content.reviews.items];
                              next[i] = { ...rev, name: e.target.value };
                              setContentSection('reviews', { items: next });
                            }}
                            placeholder="Buyer Name"
                            className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 font-semibold"
                          />
                          <input
                            type="text"
                            value={rev.city || ''}
                            onChange={(e) => {
                              const next = [...form.content.reviews.items];
                              next[i] = { ...rev, city: e.target.value };
                              setContentSection('reviews', { items: next });
                            }}
                            placeholder="City"
                            className="w-28 rounded border border-slate-200 bg-white px-2 py-1"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setContentSection('reviews', {
                                items: form.content.reviews.items.filter((_, idx) => idx !== i),
                              })
                            }
                            className="text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={rev.comment}
                          onChange={(e) => {
                            const next = [...form.content.reviews.items];
                            next[i] = { ...rev, comment: e.target.value };
                            setContentSection('reviews', { items: next });
                          }}
                          className="w-full rounded border border-slate-200 bg-white px-2 py-1"
                        />
                      </div>
                    ))}
                  </div>

                  {/* FAQs */}
                  <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">FAQ Items</h4>
                      <button
                        type="button"
                        onClick={() =>
                          setContentSection('faq', {
                            items: [
                              ...(form.content.faq?.items || []),
                              { question: 'New Question?', answer: 'Clear answer...' },
                            ],
                          })
                        }
                        className="font-bold text-rose-700 hover:underline"
                      >
                        + Add FAQ
                      </button>
                    </div>
                    {(form.content.faq?.items || []).map((fq, i) => (
                      <div key={i} className="space-y-1 rounded-lg bg-slate-50 p-2">
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={fq.question}
                            onChange={(e) => {
                              const next = [...form.content.faq.items];
                              next[i] = { ...fq, question: e.target.value };
                              setContentSection('faq', { items: next });
                            }}
                            className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setContentSection('faq', {
                                items: form.content.faq.items.filter((_, idx) => idx !== i),
                              })
                            }
                            className="text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={fq.answer}
                          onChange={(e) => {
                            const next = [...form.content.faq.items];
                            next[i] = { ...fq, answer: e.target.value };
                            setContentSection('faq', { items: next });
                          }}
                          className="w-full rounded border border-slate-200 bg-white px-2 py-1"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: CHECKOUT & SHIPPING */}
              {activeTab === 'checkout' && (
                <div className="space-y-4 text-xs">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold">Checkout Heading</label>
                      <input
                        type="text"
                        value={form.checkout.heading}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, checkout: { ...p.checkout, heading: e.target.value } }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Order Button Text</label>
                      <input
                        type="text"
                        value={form.checkout.ctaText}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, checkout: { ...p.checkout, ctaText: e.target.value } }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold">Guarantee Line</label>
                    <input
                      type="text"
                      value={form.checkout.guaranteeText}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, checkout: { ...p.checkout, guaranteeText: e.target.value } }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-bold">Inside Dhaka (৳)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.checkout.dhakaShippingFee}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            checkout: { ...p.checkout, dhakaShippingFee: Number(e.target.value) },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Outside Dhaka (৳)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.checkout.outsideDhakaShippingFee}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            checkout: { ...p.checkout, outsideDhakaShippingFee: Number(e.target.value) },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Free Ship Above (৳)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.checkout.freeShippingAbove}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            checkout: { ...p.checkout, freeShippingAbove: Number(e.target.value) },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold">WhatsApp Hotline</label>
                      <input
                        type="text"
                        value={form.checkout.whatsappNumber || ''}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, checkout: { ...p.checkout, whatsappNumber: e.target.value } }))
                        }
                        placeholder="+88017..."
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Direct Call Hotline</label>
                      <input
                        type="text"
                        value={form.checkout.callNumber || ''}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, checkout: { ...p.checkout, callNumber: e.target.value } }))
                        }
                        placeholder="017..."
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 font-semibold sm:grid-cols-2">
                    {[
                      ['allowCod', 'Allow Cash on Delivery'],
                      ['allowSslcommerz', 'Allow SSLCommerz / bKash'],
                      ['allowCoupon', 'Show Coupon Code Input'],
                      ['showEmailField', 'Show Optional Email Field'],
                      ['showNotesField', 'Show Order Notes Field'],
                      ['showStickyMobileBar', 'Sticky Mobile Buy Bar'],
                    ].map(([key, label]) => (
                      <label key={key} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(form.checkout[key])}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              checkout: { ...p.checkout, [key]: e.target.checked },
                            }))
                          }
                        />
                        {label}
                      </label>
                    ))}
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                    <label className="block font-bold">After Order Completion</label>
                    <select
                      value={form.checkout.thankYouMode || 'REDIRECT_ORDER_SUCCESS'}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          checkout: { ...p.checkout, thankYouMode: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <option value="REDIRECT_ORDER_SUCCESS">Redirect to Standard Order Success Page</option>
                      <option value="INLINE_THANK_YOU">Show Branded Funnel Inline Thank-You Page</option>
                    </select>
                  </div>
                </div>
              )}

              {/* TAB 6: STYLE & SEO */}
              {activeTab === 'style' && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      ['primaryColor', 'Primary Color'],
                      ['accentColor', 'Accent / Badge Color'],
                      ['bgColor', 'Page Background'],
                      ['surfaceColor', 'Card Surface'],
                      ['textColor', 'Text Color'],
                    ].map(([key, label]) => (
                      <div key={key}>
                        <label className="mb-1 block font-bold">{label}</label>
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1">
                          <input
                            type="color"
                            value={form.style[key] || '#8E4C52'}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                style: { ...p.style, [key]: e.target.value },
                              }))
                            }
                            className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                          />
                          <span className="font-mono text-[11px]">{form.style[key]}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold">Font Pairing</label>
                      <select
                        value={form.style.fontPairing || 'sans'}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            style: { ...p.style, fontPairing: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      >
                        <option value="sans">Modern Clean Sans</option>
                        <option value="serif">Editorial Luxury Serif</option>
                        <option value="bold">High-Impact Bold</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Button Radius</label>
                      <select
                        value={form.style.buttonRadius || 'rounded'}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            style: { ...p.style, buttonRadius: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      >
                        <option value="rounded">Modern Rounded</option>
                        <option value="pill">Smooth Pill</option>
                        <option value="sharp">Sharp Streetwear</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-slate-200 pt-3">
                    <div>
                      <label className="mb-1 block font-bold">
                        Custom Funnel URL Slug ({typeof window !== 'undefined' ? window.location.origin : ''}/lp/...)
                      </label>
                      <input
                        type="text"
                        value={form.slug || ''}
                        onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                        placeholder="sundarban-honey-offer"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">SEO Meta Title</label>
                      <input
                        type="text"
                        value={form.seo?.metaTitle || ''}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, seo: { ...p.seo, metaTitle: e.target.value } }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">SEO Meta Description</label>
                      <textarea
                        rows={2}
                        value={form.seo?.metaDescription || ''}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            seo: { ...p.seo, metaDescription: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* RIGHT PANE: LIVE WYSIWYG PREVIEW */}
        {(viewMode !== 'edit' || mobilePane === 'preview') && (
          <div
            className={`min-w-0 rounded-xl border border-zinc-200 bg-zinc-100/80 p-3 ${
              mobilePane === 'controls' ? 'hidden' : 'block'
            } ${
              viewMode === 'edit'
                ? 'lg:hidden'
                : viewMode === 'split'
                ? 'lg:col-span-7 lg:block xl:col-span-8'
                : 'lg:col-span-12 lg:block'
            }`}
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600">
                <Eye className="h-3.5 w-3.5 text-zinc-500" />
                Live Funnel Preview ({previewDevice === 'mobile' ? 'Mobile 390px' : 'Desktop'})
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <Check className="h-3.5 w-3.5" /> Interactive Package &amp; Bump Math
              </span>
            </div>
            <div
              className={`funnel-preview-canvas mx-auto max-w-full overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-sm transition-all lg:max-h-[calc(100dvh-180px)] ${
                previewDevice === 'mobile' ? 'w-full max-w-[390px]' : 'w-full'
              }`}
            >
              <FunnelRenderer funnel={previewFunnel} isPreview />
            </div>
          </div>
        )}
      </div>

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        onClose={() => setMediaTarget(null)}
        title="Select Image from Gallery"
        onSelect={(url) => {
          if (mediaTarget?.type === 'hero') {
            setContentSection('hero', { heroImageUrl: url });
          } else if (mediaTarget?.type === 'gallery' && typeof mediaTarget.index === 'number') {
            const next = [...(form.content.gallery?.images || [])];
            if (next[mediaTarget.index]) {
              next[mediaTarget.index] = { ...next[mediaTarget.index], url };
              setContentSection('gallery', { images: next });
            }
          }
          setMediaTarget(null);
        }}
      />
    </div>
  );
}
